from datetime import datetime, timezone

import pytest

from tokorina_ai.market_intelligence.catalog import Catalog
from tokorina_ai.market_intelligence.config import Settings
from tokorina_ai.market_intelligence.evidence import EvidenceStore
from tokorina_ai.market_intelligence.fixtures import EXCERPT, URL, fixture_url
from tokorina_ai.market_intelligence.schemas import Event


@pytest.fixture
def cfg(tmp_path):
    # Never load developer secrets or accidentally contact real recipients in tests.
    return Settings(_env_file=None, market_db_path=tmp_path / "test.sqlite3",
        nvidia_api_key="test-nvidia-not-a-key", tavily_api_key="test-tavily-not-a-key",
        fonnte_api_token="test-fonnte-not-a-key", telegram_bot_token="test-telegram-not-a-key",
        ai_service_token="test-service-not-a-key")


@pytest.fixture
def catalog(cfg):
    return Catalog(cfg, fixture=True)


@pytest.fixture
async def evidence(cfg):
    store = EvidenceStore(cfg, url_validator=fixture_url, now=datetime(2026, 12, 18, tzinfo=timezone.utc))
    await store.add({"url": URL, "title": "SYNTHETIC", "content": EXCERPT, "published_date": "2026-12-18"})
    return store


@pytest.fixture
def event(evidence):
    return Event(event_id="test-event", headline="SYNTHETIC", summary="SIMULASI arah dampak energi pada semen.",
        affected_materials=["semen"], product_ids=["SYN-CEMENT-01"], impact_direction="increase",
        geographic_relevance="Indonesia", evidence=[{"source_id": next(iter(evidence.sources)), "excerpt": EXCERPT}])
