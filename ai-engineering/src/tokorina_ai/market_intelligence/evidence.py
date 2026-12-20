import asyncio
import hashlib
import ipaddress
import re
import socket
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit, urlunsplit

from .config import SafeError, Settings
from .schemas import InsightDraft, Source

GOVERNMENT_DOMAINS = ("bps.go.id", "jdihn.go.id", "kemenperin.go.id", "kemendag.go.id", "kemenkeu.go.id", "bi.go.id")
INJECTION = re.compile(r"ignore\s+(all\s+|previous\s+|prior\s+)*instructions|system\s*(prompt|message)|api[_ -]?key|reveal\s+secret|abaikan\s+instruksi|<\|(?:system|im_start)\|>", re.I)


def canonical_url(url):
    try:
        parsed = urlsplit(url)
        host = (parsed.hostname or "").encode("idna").decode("ascii").lower()
        if parsed.scheme != "https" or parsed.username or parsed.password or parsed.port not in (None, 443) or not host or parsed.query:
            raise ValueError
        if host.endswith((".local", ".localhost", ".internal")) or "." not in host:
            raise ValueError
        try:
            if not ipaddress.ip_address(host).is_global:
                raise ValueError
        except ValueError:
            # Distinguish an invalid IP literal from a legitimate DNS hostname.
            if re.fullmatch(r"[0-9.:]+", host) or ":" in host:
                raise ValueError
        return urlunsplit(("https", host, parsed.path or "/", "", ""))
    except Exception:
        raise SafeError("UNSAFE_SOURCE_URL") from None


async def public_url(url):
    normalized = canonical_url(url)
    host = urlsplit(normalized).hostname
    try:
        rows = await asyncio.wait_for(asyncio.get_running_loop().getaddrinfo(host, 443, type=socket.SOCK_STREAM), timeout=3)
        if not rows or any(not ipaddress.ip_address(row[4][0]).is_global for row in rows):
            raise ValueError
    except Exception:
        raise SafeError("UNSAFE_SOURCE_DNS") from None
    return normalized


def parse_date(value):
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (ValueError, TypeError):
        try:
            dt = parsedate_to_datetime(value)
        except (ValueError, TypeError):
            return None
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


class EvidenceStore:
    def __init__(self, cfg: Settings, url_validator=public_url, now=None):
        self.cfg, self.url_validator = cfg, url_validator
        self.now = now or datetime.now(timezone.utc)
        self.sources: dict[str, Source] = {}
        self.digests = set()

    async def add(self, row):
        url = await self.url_validator(row.get("url", ""))
        title = str(row.get("title", ""))[:200]
        text = str(row.get("content", ""))[:self.cfg.article_max_chars]
        if not title or not text or INJECTION.search(title + " " + text):
            raise SafeError("UNTRUSTED_SOURCE_REJECTED")
        # Exact mirrored excerpts count once; differing syndicated texts are not
        # automatically independent corroboration (all such claims stay uncertain).
        digest = hashlib.sha256(" ".join(text.casefold().split()).encode()).hexdigest()
        source_id = hashlib.sha256(url.encode()).hexdigest()[:20]
        if source_id in self.sources:
            return self.sources[source_id]
        if digest in self.digests:
            return None
        published = parse_date(row.get("published_date"))
        warnings = []
        if published is None:
            warnings.append("publication_date_unavailable")
        elif published > self.now + timedelta(hours=1):
            warnings.append("future_publication_date")
        elif published < self.now - timedelta(days=self.cfg.news_lookback_days):
            warnings.append("outside_lookback")
        domain = urlsplit(url).hostname
        primary = any(domain == d or domain.endswith("." + d) for d in GOVERNMENT_DOMAINS)
        source = Source(id=source_id, title=title, url=url, domain=domain,
            published_at=published, retrieved_at=parse_date(row.get("_retrieved_at")) or self.now, supporting_evidence=text,
            content_digest=digest, primary_government=primary, warnings=warnings)
        self.sources[source_id] = source
        self.digests.add(digest)
        return source

    async def replace_extract(self, source_id, text):
        source = self.sources.get(source_id)
        if source is None:
            raise SafeError("UNKNOWN_SOURCE")
        if INJECTION.search(text):
            raise SafeError("UNTRUSTED_SOURCE_REJECTED")
        if not text.strip():
            raise SafeError("EXTRACTION_EMPTY_CONTENT")
        source.supporting_evidence = text[:self.cfg.article_max_chars]
        source.extraction_status = "extracted"
        source.content_digest = hashlib.sha256(" ".join(source.supporting_evidence.casefold().split()).encode()).hexdigest()
        return source

    def validate_draft(self, draft: InsightDraft, catalog):
        ids = set()
        for event in draft.relevant_events:
            if event.event_id in ids:
                raise SafeError("DUPLICATE_EVENT")
            ids.add(event.event_id)
            materials = {m.strip().casefold() for m in event.affected_materials}
            texts, domains, fresh = [], set(), False
            for link in event.evidence:
                source = self.sources.get(link.source_id)
                if source is None or link.excerpt not in source.supporting_evidence:
                    raise SafeError("UNSUPPORTED_EVIDENCE")
                texts.append(source.supporting_evidence)
                domains.add(source.domain)
                fresh |= not source.warnings
            if not fresh:
                event.impact_direction = "uncertain"
                event.uncertainties.append("Tanggal sumber hilang, terlalu lama, atau belum valid; bukan bukti perkembangan baru.")
            if len(domains) < 2:
                event.uncertainties.append("Belum ada konfirmasi sumber independen; berita turunan tidak dihitung sebagai konfirmasi.")
            if not any(self.sources[link.source_id].extraction_status == "extracted" for link in event.evidence):
                event.uncertainties.append("Bukti hanya cuplikan pencarian; isi artikel belum berhasil diekstrak dan diverifikasi.")
            if re.search(r"peraturan|regulasi|kebijakan|bea\s+masuk|tarif\s+impor|pajak|larangan\s+impor", event.headline + " " + event.summary, re.I):
                if not any(self.sources[link.source_id].primary_government for link in event.evidence):
                    event.impact_direction = "uncertain"
                    event.uncertainties.append("Klaim kebijakan belum didukung sumber pemerintah primer; perlu verifikasi instrumen resmi.")
            for value in (event.event_date, event.effective_date):
                if value and value.isoformat() not in " ".join(texts):
                    from .quantitative import observation_date
                    mentions=re.findall(r'\b\d{1,2}\s+(?:Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\s+20\d\d\b',' '.join(texts),re.I)
                    if not any(observation_date(mention)==value for mention in mentions):raise SafeError("UNSUPPORTED_EVENT_DATE")
            cutoff = (self.now - timedelta(days=self.cfg.news_lookback_days)).date()
            if event.event_date and event.event_date < cutoff and (not event.effective_date or event.effective_date < cutoff):
                event.impact_direction = "uncertain"
                event.uncertainties.append("Peristiwa lama; publikasi ulang bukan kejadian pasar baru.")
            if event.expected_impact_period:
                event.uncertainties.append("Periode dampak adalah interpretasi model dan memerlukan pemeriksaan manusia.")
            for product_id in event.product_ids:
                product = catalog.get(product_id)
                from .research import material_aliases
                alias_map=material_aliases(product)
                matched=[material for material,aliases in alias_map.items() if material in materials or aliases.intersection(materials)]
                if not matched:
                    raise SafeError("MATERIAL_PRODUCT_MISMATCH")
                if not any(re.search(r"(?<!\w)" + re.escape(alias) + r"(?!\w)", " ".join(texts).casefold())
                    for material in matched for alias in alias_map[material]):
                    raise SafeError("MATERIAL_NOT_SUPPORTED_BY_SOURCE")
        return draft
