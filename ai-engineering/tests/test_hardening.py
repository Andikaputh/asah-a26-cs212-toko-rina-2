import logging

import httpx
import pytest
from pydantic import SecretStr, ValidationError

from tokorina_ai.market_intelligence.agent import execute
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.fixtures import offline_dependencies
from tokorina_ai.market_intelligence.notifications import TelegramProvider, FonnteProvider
from tokorina_ai.market_intelligence.privacy import protect_provider_logs, ProviderRedaction
from tokorina_ai.market_intelligence.schemas import InsightDraft


async def test_library_logs_redact_bot_token(cfg, caplog):
    caplog.set_level(logging.INFO, logger="httpx")
    p = TelegramProvider(cfg, httpx.AsyncClient(transport=httpx.MockTransport(lambda r:
        httpx.Response(200, json={"ok": True, "result": {"message_id": 1}}))))
    try:
        await p.send("123456789", "test")
        assert "test-telegram-not-a-key" not in caplog.text
        assert "[REDACTED]" in caplog.text
    finally:
        await p.close()


def test_redaction_filters_do_not_grow_per_run(cfg):
    for _ in range(10):
        protect_provider_logs(cfg)
    assert len([f for f in logging.getLogger("httpx").filters if isinstance(f, ProviderRedaction)]) == 1


@pytest.mark.parametrize("provider_cls,secret_field,code", [(FonnteProvider, "fonnte_api_token", "FONNTE_API_TOKEN"), (TelegramProvider, "telegram_bot_token", "TELEGRAM_BOT_TOKEN")])
async def test_notification_missing_key(cfg, provider_cls, secret_field, code):
    cfg = cfg.model_copy(update={secret_field: SecretStr("")})
    p = provider_cls(cfg)
    try:
        with pytest.raises(SafeError, match="MISSING_" + code):
            await p.connectivity()
    finally:
        await p.close()


async def test_unrelated_article_rejected(evidence, catalog, event):
    source = next(iter(evidence.sources.values()))
    source.supporting_evidence = "Pertandingan sepak bola dimenangkan oleh tim tuan rumah."
    event.evidence[0].excerpt = source.supporting_evidence
    with pytest.raises(SafeError, match="MATERIAL_NOT_SUPPORTED"):
        evidence.validate_draft(InsightDraft(market_summary="test", relevant_events=[event]), catalog)


async def test_old_republished_event_uncertain(evidence, catalog, event):
    from datetime import date
    source = next(iter(evidence.sources.values()))
    source.supporting_evidence += " Peristiwa 2020-01-01."
    event.event_date = date(2020, 1, 1)
    draft = evidence.validate_draft(InsightDraft(market_summary="test", relevant_events=[event]), catalog)
    assert draft.relevant_events[0].impact_direction == "uncertain"


async def test_notification_failure_does_not_undo_analysis(cfg):
    class FailedDispatcher:
        async def dispatch(self, *args):
            return {"fonnte": {"status": "unknown", "code": "MOCK_TIMEOUT"}}
    analysis, delivery = await execute(cfg, fixture=True, dispatcher=FailedDispatcher(), **offline_dependencies(cfg))
    from tokorina_ai.market_intelligence.storage import Storage
    assert analysis.run_status == "completed" and Storage(cfg.market_db_path).result(analysis.analysis_id)["status"] == "completed"
    assert delivery["fonnte"]["status"] == "unknown"


def test_invalid_missing_cost_or_material(cfg, catalog):
    from tokorina_ai.market_intelligence.schemas import Product
    p = catalog.get("SYN-CEMENT-01").model_dump()
    for change in ({"current_acquisition_cost": None}, {"retail_price": 0}, {"materials": [" "]}):
        with pytest.raises(ValidationError):
            Product.model_validate(p | change)


async def test_regulatory_claim_requires_primary_source(evidence, catalog, event):
    event.summary = "Klaim kebijakan semen yang belum terverifikasi resmi."
    draft = evidence.validate_draft(InsightDraft(market_summary="test", relevant_events=[event]), catalog)
    assert draft.relevant_events[0].impact_direction == "uncertain"
