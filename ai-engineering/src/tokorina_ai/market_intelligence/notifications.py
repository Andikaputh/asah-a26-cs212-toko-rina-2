import hashlib
import json
import re
from dataclasses import dataclass, field
from datetime import datetime, timezone
import time
from typing import Protocol

import httpx

from .clients import bounded_json, http_error
from .config import SafeError, require_secret
from .privacy import protect_provider_logs


@dataclass
class Outcome:
    status: str
    code: str
    provider_message_id: str | None = field(default=None, repr=False)
    http_status: int | None = None
    latency_ms: int | None = None
    notification_timestamp: str | None = None

    def public(self):
        return {"status":self.status,"code":self.code,"http_status":self.http_status,
            "latency_ms":self.latency_ms,"notification_timestamp":self.notification_timestamp,
            "provider_message_id_recorded":self.provider_message_id is not None}


class NotificationProvider(Protocol):
    async def connectivity(self) -> dict: ...
    async def send(self, recipient: str, message: str) -> Outcome: ...


class Provider:
    def __init__(self, cfg, http=None):
        protect_provider_logs(cfg)
        self.cfg = cfg
        self.http = http or httpx.AsyncClient(timeout=cfg.request_timeout_seconds, follow_redirects=False, trust_env=False)

    async def close(self):
        await self.http.aclose()

    async def request(self, url, **kwargs):
        self.last_http_status = None
        async with self.http.stream("POST", url, **kwargs) as response:
            self.last_http_status = response.status_code
            if response.status_code != 200:
                raise http_error(response.status_code, "NOTIFICATION")
            return await bounded_json(response, 100_000)

    def outcome(self, status, code, provider_message_id=None):
        return Outcome(status,code,provider_message_id=provider_message_id,
            http_status=getattr(self,'last_http_status',None))


class FonnteProvider(Provider):
    def headers(self):
        return {"Authorization": require_secret(self.cfg.fonnte_api_token, "FONNTE_API_TOKEN")}

    async def connectivity(self):
        try:
            data = await self.request("https://api.fonnte.com/device", headers=self.headers())
            if data.get("status") is not True:
                raise SafeError("FONNTE_AUTH_OR_ACCOUNT_ERROR")
            try:
                quota_available = int(data.get("quota", "0")) > 0
            except (TypeError, ValueError):
                quota_available = False
            return {"authenticated": True, "device_connected": data.get("device_status") == "connect",
                "quota_available": quota_available, "message_sent": False}
        except httpx.HTTPError:
            raise SafeError("FONNTE_CONNECTIVITY_ERROR") from None

    async def send(self, recipient, message):
        try:
            state = await self.connectivity()
            if not state["device_connected"]:
                return Outcome("failed", "FONNTE_DEVICE_DISCONNECTED")
            if not state["quota_available"]:
                return Outcome("failed", "FONNTE_QUOTA_UNAVAILABLE")
            data = await self.request(self.cfg.fonnte_api_url, headers=self.headers(),
                data={"target": recipient, "message": message, "countryCode": "0", "connectOnly": "true", "preview": "false"})
            if data.get("status") is not True:
                return self.outcome("failed", "FONNTE_REJECTED")
            # Send response proves acceptance only. No fabricated delivery receipts.
            ids = data.get('id',[])
            private_id = str(ids[0])[:200] if isinstance(ids,list) and len(ids)==1 and isinstance(ids[0],(str,int)) else None
            if data.get("process") == "pending":
                return self.outcome("queued", "FONNTE_QUEUED_DELIVERY_UNVERIFIED",private_id)
            return self.outcome("accepted", "FONNTE_ACCEPTED_DELIVERY_UNVERIFIED",private_id)
        except SafeError as exc:
            if "AUTH" in exc.code or "RATE_LIMIT" in exc.code:
                return self.outcome("failed", exc.code)
            return self.outcome("unknown", exc.code)
        except (httpx.HTTPError, ValueError):
            return self.outcome("unknown", "FONNTE_AMBIGUOUS_NO_RETRY")


class TelegramProvider(Provider):
    def url(self, method):
        return "https://api.telegram.org/bot" + require_secret(self.cfg.telegram_bot_token, "TELEGRAM_BOT_TOKEN") + "/" + method

    async def connectivity(self):
        try:
            data = await self.request(self.url("getMe"))
            if data.get("ok") is not True:
                raise SafeError("TELEGRAM_AUTH_REJECTED")
            return {"authenticated": True, "message_sent": False}
        except httpx.HTTPError:
            raise SafeError("TELEGRAM_CONNECTIVITY_ERROR") from None

    async def private_chat_ids(self):
        # Explicit local CLI only; never exposed through API or persisted to logs.
        data = await self.request(self.url("getUpdates"), json={"timeout": 0, "limit": 20})
        if data.get("ok") is not True:
            raise SafeError("TELEGRAM_UPDATES_REJECTED")
        return sorted({str(row["message"]["chat"]["id"]) for row in data.get("result", [])
            if row.get("message", {}).get("chat", {}).get("type") == "private"})

    async def send(self, recipient, message):
        try:
            data = await self.request(self.url("sendMessage"), json={"chat_id": recipient, "text": message,
                "link_preview_options": {"is_disabled": True}, "protect_content": True})
            if data.get("ok") is True and isinstance(data.get("result", {}).get("message_id"), int):
                return self.outcome("accepted", "TELEGRAM_ACCEPTED_READ_UNVERIFIED",str(data['result']['message_id']))
            return self.outcome("failed", "TELEGRAM_REJECTED")
        except SafeError as exc:
            return self.outcome("failed" if "RATE_LIMIT" in exc.code or "AUTH" in exc.code or "REQUEST_REJECTED" in exc.code else "unknown", exc.code)
        except (httpx.HTTPError, ValueError):
            return self.outcome("unknown", "TELEGRAM_AMBIGUOUS_NO_RETRY")


def notification_text(analysis):
    """Mobile plain text from validated data. No HPP fields or arbitrary text input."""
    def clean(value, limit):
        text = " ".join(str(value).split()).replace('HPP','biaya perolehan')
        if len(text) <= limit: return text
        cut = text[:limit-1]
        boundary = max(cut.rfind('. '),cut.rfind('? '),cut.rfind('! '))
        if boundary >= limit // 3: return cut[:boundary+1] + ' …'
        return cut.rsplit(' ',1)[0] + '…'
    def money(value): return "Rp" + f"{value:,.0f}".replace(",", ".")
    def units(value): return len(value.encode("utf-16-le")) // 2
    stamp = analysis.analysis_timestamp.strftime("%d-%m-%Y %H:%M")
    zone = "WIB" if analysis.timezone == "Asia/Jakarta" else analysis.timezone
    catalog = ("SINTETIS — bukan data toko" if analysis.catalog_mode == "synthetic_fixture" else
               "EKSPOR DEVELOPMENT — belum validasi toko nyata" if analysis.catalog_mode=='authorized_development_export' else "katalog berizin")
    header = f"RinaInsight AI\nUJI DEVELOPMENT — bukan instruksi perubahan harga.\nAnalisis tersimpan: {stamp} {zone}\nKatalog: {catalog}"
    footer = "Tindakan yang disarankan: periksa berita dan minta penawaran supplier terbaru sebelum mengambil keputusan.\nSaran saja; semua rekomendasi menunggu persetujuan. Harga toko tidak diubah otomatis."
    directions = {"increase":"Potensi kenaikan","decrease":"Potensi penurunan","stable":"Belum ada dampak signifikan","uncertain":"Dampak belum pasti"}
    statuses = {"scenario":"Skenario berizin, bukan prediksi","confirmed_cost_change":"Perubahan biaya terverifikasi","directional":"Perlu dipantau; bukti harga belum cukup","uncertain":"Bukti harga belum cukup","no_significant_impact":"Belum ada dampak signifikan"}
    source_map = {source.id:source for source in analysis.sources}
    blocks=[]
    for index,event in enumerate(analysis.relevant_events,1):
        lines=[f"BERITA {index}: {clean(event.headline,130)}",clean(event.summary,220),directions[event.impact_direction]]
        lines.append("Periode dampak: " + (clean(event.expected_impact_period,100) if event.expected_impact_period else "belum dapat dipastikan"))
        if event.uncertainties: lines.append("Catatan: " + clean("; ".join(event.uncertainties[:2]),200))
        used=set()
        for link in event.evidence:
            if link.source_id in used: continue
            used.add(link.source_id)
            source=source_map[link.source_id]
            date=source.published_at.date().isoformat() if source.published_at else "belum tersedia"
            lines.append(f"Sumber berita ({date}): {source.url}")
        blocks.append("\n".join(lines))
    for recommendation in analysis.product_recommendations:
        r=recommendation
        tariff="eceran" if r.tariff=="retail" else "grosir"
        lines=[f"PRODUK: {clean(r.product_name,70)} / {r.unit} ({tariff})",
            f"Harga sekarang: {money(r.current_selling_price)}",directions[r.impact_direction]+" — "+statuses[r.evidence_status]]
        if r.recommended_selling_price is None:
            lines.append("Saran harga: belum dapat dihitung karena bukti perubahan biaya belum cukup.")
        else:
            lines.append("Saran harga: "+money(r.recommended_selling_price))
            if r.price_difference is not None:lines.append('Selisih: '+money(r.price_difference))
            if r.recommended_price_change_percent is not None:
                lines.append("Perubahan harga jual: "+str(r.recommended_price_change_percent).replace(".",",")+"%")
        if r.scenario_prices:
            lines.append('Skenario bersyarat rendah/dasar/tinggi: '+' / '.join(money(r.scenario_prices[key]) for key in ('low','base','high')))
            lines.append('Bukan interval kepercayaan. Verifikasi asumsi sebelum memakai saran.')
        if r.evidence_status=='scenario' and r.assumptions:lines.append('Asumsi skenario: '+clean('; '.join(r.assumptions),220))
        if r.effective_date:lines.append('Berlaku pada biaya supplier: '+r.effective_date.isoformat())
        if r.recommended_review_date:lines.append('Tinjau kembali: '+r.recommended_review_date.isoformat())
        if r.recommendation_valid_until:lines.append('Saran valid sampai: '+r.recommendation_valid_until.isoformat())
        blocks.append("\n".join(lines))
    if not blocks: blocks=["Belum ada temuan signifikan yang tervalidasi."]
    selected=[header]
    omitted=0
    for block in blocks:
        if units("\n\n".join(selected+[block,footer]))<=3750: selected.append(block)
        else: omitted+=1
    if omitted: selected.append("Sebagian rincian tersimpan di riwayat analisis lokal karena batas panjang pesan.")
    selected.append(footer)
    return "\n\n".join(selected)


def fingerprint(analysis):
    # Exclude generated IDs/time/prose, retain evidence identity and numeric changes.
    data = {"catalog_mode": analysis.catalog_mode,
        "sources": sorted((s.url, str(s.published_at), s.content_digest) for s in analysis.sources if any(s.id == l.source_id for e in analysis.relevant_events for l in e.evidence)),
        "recommendations": sorted((r.product_id, r.tariff, r.impact_direction, r.evidence_status,
            str(r.recommended_selling_price), str(r.estimated_cost_change_percent)) for r in analysis.product_recommendations)}
    return hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()


class NotificationDispatcher:
    def __init__(self, cfg, storage, providers=None):
        self.cfg, self.storage = cfg, storage
        self.providers = providers or {"fonnte": FonnteProvider(cfg), "telegram": TelegramProvider(cfg)}

    def recipient(self, channel):
        if channel == "fonnte":
            target = self.cfg.fonnte_target_phone.get_secret_value()
            allow = self.cfg.fonnte_recipient_allowlist.get_secret_value().split(",")
            valid = re.fullmatch(r"[1-9][0-9]{7,14}", target)
        else:
            target = self.cfg.telegram_chat_id.get_secret_value()
            allow = self.cfg.telegram_recipient_allowlist.get_secret_value().split(",")
            valid = re.fullmatch(r"[1-9][0-9]{0,19}", target)  # private chats only
        if not valid or target not in [a.strip() for a in allow]:
            raise SafeError("RECIPIENT_NOT_ALLOWLISTED")
        return target

    async def dispatch(self, analysis, mode=None, live_authorized=False, *, scheduled_slot=None):
        mode = mode or self.cfg.notification_provider
        if mode not in ("fonnte", "telegram", "both"):
            raise SafeError("INVALID_NOTIFICATION_PROVIDER")
        channels = ["fonnte", "telegram"] if mode == "both" else [mode]
        if analysis.run_status not in ('completed','no_significant_findings'):
            return {c:{'status':'blocked','code':'ANALYSIS_NOT_COMPLETED'} for c in channels}
        if not (live_authorized and self.cfg.notification_enabled and self.cfg.notification_consent_confirmed and not self.cfg.dry_run):
            return {c: {"status": "dry_run", "code": "LIVE_DELIVERY_DISABLED"} for c in channels}
        if not analysis.relevant_events and scheduled_slot is None:
            return {c: {"status": "skipped", "code": "NO_SIGNIFICANT_FINDINGS"} for c in channels}
        from .stored_notifications import validate_preview
        preview = notification_text(analysis)
        if scheduled_slot is not None:
            from .scheduled_delivery import digest_prefix
            preview = digest_prefix(scheduled_slot) + preview
        validate_preview(preview, analysis, self.cfg)
        results = {}
        for channel in channels:
            try:
                recipient = self.recipient(channel)
                key = (self.storage.reserve_scheduled_notification(analysis.analysis_id, channel, recipient, scheduled_slot) if scheduled_slot is not None else self.storage.reserve_notification(analysis.analysis_id, channel, recipient, fingerprint(analysis)))
                if key is None:
                    results[channel] = {"status": "skipped", "code": "DUPLICATE_OR_PREVIOUSLY_AMBIGUOUS"}
                    continue
                started = time.monotonic()
                outcome = await self.providers[channel].send(recipient, preview)
                outcome.latency_ms = round((time.monotonic()-started)*1000)
                outcome.notification_timestamp = datetime.now(timezone.utc).isoformat()
                self.storage.finish_notification(key, outcome.status, outcome.code, receipt={
                    "provider_message_id":outcome.provider_message_id,"latency_ms":outcome.latency_ms,
                    "http_status":outcome.http_status,"notification_timestamp":outcome.notification_timestamp})
                results[channel] = outcome.public()
            except SafeError as exc:
                results[channel] = {"status": "failed", "code": exc.code}
            except Exception:
                # Reservation stays unknown if provider or persistence fails.
                results[channel] = {"status": "unknown", "code": "DELIVERY_UNVERIFIED_NO_RETRY"}
        return results

    async def close(self):
        for provider in self.providers.values():
            if hasattr(provider, "close"):
                await provider.close()
