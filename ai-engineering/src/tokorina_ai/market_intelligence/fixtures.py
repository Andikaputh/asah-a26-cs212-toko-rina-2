"""Deterministic OFFLINE tests/demo only. No claim of actual news or inference."""
import hashlib
import json
from datetime import datetime, timezone

from .evidence import EvidenceStore, canonical_url

URL = "https://example.com/rinainsight-synthetic-fixture"
EXCERPT = "SIMULASI SINTETIS: biaya energi berpotensi memengaruhi semen; dampak biaya supplier belum diketahui."


class FixtureWeb:
    calls = 0

    async def search(self, query, kind="news"):
        self.calls += 1
        return [{"url": URL, "title": "FIXTURE SINTETIS — bukan berita nyata", "content": EXCERPT,
            "published_date": datetime.now(timezone.utc).date().isoformat()}]

    async def close(self):
        pass


class FixtureLLM:
    usage = {"provider": "scripted_fixture", "live_inference": False}

    def __init__(self):
        self.iteration = 0

    async def step(self, messages, tools):
        self.iteration += 1
        if self.iteration == 1:
            return {"calls": [{"id": "fixture-search", "name": "search_news", "arguments": {"query": "SIMULASI energi semen Indonesia"}}], "wire": None}
        draft = {"market_summary": "SIMULASI OFFLINE: bukti arah saja, tanpa rekomendasi harga nominal.", "relevant_events": [{
            "event_id": "SYNTHETIC-EVENT-1", "headline": "SIMULASI SINTETIS — bukan peristiwa pasar nyata",
            "summary": "Skenario uji energi dan semen; tidak menyatakan kejadian nyata.",
            "affected_materials": ["semen"], "product_ids": ["SYN-CEMENT-01"], "impact_direction": "increase",
            "geographic_relevance": "Indonesia — fixture", "evidence": [{"source_id": hashlib.sha256(URL.encode()).hexdigest()[:20], "excerpt": EXCERPT}],
            "uncertainties": ["Sumber dan produk hanya fixture sintetis untuk pengujian."]}],
            "limitations": ["Tanpa API live; tidak boleh digunakan untuk keputusan bisnis."]}
        return {"calls": [{"id": "fixture-save", "name": "save_market_insight", "arguments": draft}], "wire": None}

    async def close(self):
        pass


async def fixture_url(url):
    # Narrow test-only stand-in for DNS; cannot approve another URL.
    if url != URL:
        from .config import SafeError
        raise SafeError("NON_FIXTURE_URL")
    return canonical_url(url)


def offline_dependencies(cfg):
    return dict(llm=FixtureLLM(), web=FixtureWeb(), evidence=EvidenceStore(cfg, url_validator=fixture_url))
