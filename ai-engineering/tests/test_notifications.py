import json

import httpx
import pytest

from tokorina_ai.market_intelligence.agent import Agent
from tokorina_ai.market_intelligence.fixtures import FixtureLLM, FixtureWeb, offline_dependencies
from tokorina_ai.market_intelligence.notifications import FonnteProvider, TelegramProvider, NotificationDispatcher, Outcome, notification_text
from tokorina_ai.market_intelligence.storage import Storage


async def analysis(cfg, catalog):
    deps = offline_dependencies(cfg)
    return await Agent(cfg, catalog, deps["llm"], deps["web"], deps["evidence"]).run("test-analysis")


def live_cfg(cfg):
    from pydantic import SecretStr
    return cfg.model_copy(update={"dry_run": False, "notification_enabled": True, "notification_consent_confirmed": True,
        "fonnte_target_phone": SecretStr("6280000000000"), "fonnte_recipient_allowlist": SecretStr("6280000000000"),
        "telegram_chat_id": SecretStr("123456789"), "telegram_recipient_allowlist": SecretStr("123456789")})


@pytest.mark.parametrize("profile,send_response,expected", [
    ({"status": True, "device_status": "connect", "quota": "1"}, {"status": True}, "accepted"),
    ({"status": True, "device_status": "connect", "quota": "1"}, {"status": True, "process": "pending"}, "queued"),
    ({"status": True, "device_status": "disconnect", "quota": "1"}, {"status": True}, "failed"),
    ({"status": True, "device_status": "connect", "quota": "0"}, {"status": True}, "failed"),
    ({"status": False, "reason": "token invalid"}, {"status": True}, "failed"),
    ({"status": True, "device_status": "connect", "quota": "1"}, {"status": False}, "failed")])
async def test_fonnte_response_semantics(cfg, profile, send_response, expected):
    requests = []
    def handler(request):
        requests.append(request)
        assert request.headers["authorization"] == "test-fonnte-not-a-key"
        if request.url.path == "/device":
            return httpx.Response(200, json=profile)
        assert b"countryCode=0" in request.content and b"connectOnly=true" in request.content
        return httpx.Response(200, json=send_response)
    provider = FonnteProvider(cfg, httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    try:
        result = await provider.send("6280000000000", "synthetic test")
        assert result.status == expected and result.status != "delivered"
        if profile.get("device_status") != "connect" or profile.get("quota") == "0":
            assert len(requests) == 1
    finally:
        await provider.close()


@pytest.mark.parametrize("provider_cls", [FonnteProvider, TelegramProvider])
async def test_ambiguous_post_not_retried(cfg, provider_cls):
    requests = []
    def handler(request):
        requests.append(request.url.path)
        if request.url.path == "/device":
            return httpx.Response(200, json={"status": True, "device_status": "connect", "quota": "1"})
        raise httpx.ReadTimeout("must not log token", request=request)
    provider = provider_cls(cfg, httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    try:
        result = await provider.send("123456789", "test")
        assert result.status == "unknown"
        assert len(requests) == (2 if provider_cls is FonnteProvider else 1)
    finally:
        await provider.close()


@pytest.mark.parametrize("status,body,outcome", [(200, {"ok": True, "result": {"message_id": 1}}, "accepted"), (200, {"ok": False, "description": "chat not found"}, "failed"), (429, {"ok": False, "parameters": {"retry_after": 30}}, "failed"), (401, {"ok": False}, "failed"), (200, {"ok": True, "result": {}}, "failed")])
async def test_telegram(cfg, status, body, outcome):
    provider = TelegramProvider(cfg, httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(status, json=body))))
    try:
        result = await provider.send("123456789", "test")
        assert result.status == outcome and result.status != "delivered"
    finally:
        await provider.close()


class MockProvider:
    def __init__(self, outcome):
        self.outcome, self.calls = outcome, 0

    async def send(self, recipient, message):
        self.calls += 1
        return self.outcome


async def test_dry_run_hard_guards(cfg, catalog):
    a = await analysis(cfg, catalog)
    provider = MockProvider(Outcome("accepted", "MOCK"))
    dispatcher = NotificationDispatcher(cfg, Storage(cfg.market_db_path), {"fonnte": provider})
    result = await dispatcher.dispatch(a, live_authorized=True)
    assert result["fonnte"]["status"] == "dry_run" and provider.calls == 0


async def test_both_independent_persistent_dedupe(cfg, catalog):
    cfg = live_cfg(cfg)
    a = await analysis(cfg, catalog)
    providers = {"fonnte": MockProvider(Outcome("unknown", "AMBIGUOUS")), "telegram": MockProvider(Outcome("accepted", "MOCK"))}
    store = Storage(cfg.market_db_path)
    d = NotificationDispatcher(cfg, store, providers)
    result = await d.dispatch(a, "both", True)
    assert result["fonnte"]["status"] == "unknown" and result["telegram"]["status"] == "accepted"
    d = NotificationDispatcher(cfg, Storage(cfg.market_db_path), providers)  # restart
    a.analysis_id = "new-run-same-evidence"
    again = await d.dispatch(a, "both", True)
    assert all(r["status"] == "skipped" for r in again.values())
    assert all(p.calls == 1 for p in providers.values())
    rows = store.rows("notifications")
    assert all("recipient_hash" not in r for r in rows)


async def test_unapproved_recipient_blocked(cfg, catalog):
    from pydantic import SecretStr
    cfg = live_cfg(cfg).model_copy(update={"fonnte_recipient_allowlist": SecretStr("")})
    a = await analysis(cfg, catalog)
    p = MockProvider(Outcome("accepted", "MOCK"))
    result = await NotificationDispatcher(cfg, Storage(cfg.market_db_path), {"fonnte": p}).dispatch(a, live_authorized=True)
    assert result["fonnte"]["code"] == "RECIPIENT_NOT_ALLOWLISTED" and p.calls == 0


async def test_formatter_excludes_hpp(cfg, catalog):
    text = notification_text(await analysis(cfg, catalog))
    assert "65000" not in text and "65,000" not in text and "current_acquisition_cost" not in text
    assert "SINTETIS" in text and "https://example.com/" in text
