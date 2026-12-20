import asyncio
import json
from datetime import datetime
from zoneinfo import ZoneInfo

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr

from tokorina_ai.market_intelligence.agent import Agent, execute
from tokorina_ai.market_intelligence.api import create_app, install
from tokorina_ai.market_intelligence.catalog import Catalog
from tokorina_ai.market_intelligence.config import SafeError, Settings
from tokorina_ai.market_intelligence.fixtures import offline_dependencies, FixtureLLM
from tokorina_ai.market_intelligence.scheduler import build_scheduler, worker
from tokorina_ai.market_intelligence.storage import Storage


async def test_end_to_end_offline_persistence_reload(cfg):
    result, delivery = await execute(cfg, fixture=True, **offline_dependencies(cfg))
    assert result.run_status == "completed" and result.catalog_mode == "synthetic_fixture"
    assert result.product_recommendations[0].recommended_selling_price is None
    store = Storage(cfg.market_db_path)
    assert store.result(result.analysis_id)["status"] == "completed"
    assert len(store.rows("sources", result.analysis_id)) == 1
    assert len(store.rows("recommendations", result.analysis_id)) == 2
    assert delivery["fonnte"]["status"] == "dry_run"
    assert not store.rows("notifications")


async def test_no_significant_findings(cfg):
    class NoEvents(FixtureLLM):
        async def step(self, messages, tools):
            if not self.iteration:
                return await super().step(messages, tools)
            return {"calls": [{"id": "n", "name": "save_market_insight", "arguments": {"market_summary": "Tidak ada temuan signifikan.", "relevant_events": []}}], "wire": None}
    deps = offline_dependencies(cfg)
    deps["llm"] = NoEvents()
    result, delivery = await execute(cfg, fixture=True, **deps)
    assert result.run_status == "no_significant_findings" and not result.product_recommendations


async def test_no_hpp_in_model_context(cfg):
    class Inspect(FixtureLLM):
        async def step(self, messages, tools):
            context = json.dumps(messages)
            assert "65000" not in context and "current_acquisition_cost" not in context
            return await super().step(messages, tools)
    deps = offline_dependencies(cfg)
    deps["llm"] = Inspect()
    await execute(cfg, fixture=True, **deps)


@pytest.mark.parametrize("name,args,code", [("execute_shell", {}, "UNKNOWN_TOOL"), ("get_product_catalog", {"sql": "SELECT *"}, "INVALID_TOOL_ARGUMENTS"), ("read_article", {"source_id": "fabricated"}, "UNKNOWN_SOURCE"), ("get_product_price", {"product_id": "fake"}, "UNKNOWN_PRODUCT"), ("save_market_insight", {"market_summary": "fake", "relevant_events": []}, "SEARCH_REQUIRED")])
async def test_registry_restrictions(cfg, catalog, evidence, name, args, code):
    deps = offline_dependencies(cfg)
    agent = Agent(cfg, catalog, deps["llm"], deps["web"], evidence)
    with pytest.raises(SafeError, match=code):
        await agent.tool(name, args)


async def test_iteration_limit_and_failure_history(cfg):
    class Loop(FixtureLLM):
        async def step(self, *args):
            return {"calls": [{"id": "bad", "name": "unknown_tool", "arguments": {}}], "wire": None}
    cfg = cfg.model_copy(update={"agent_max_iterations": 2})
    deps = offline_dependencies(cfg)
    deps["llm"] = Loop()
    with pytest.raises(SafeError, match="ITERATION_BUDGET"):
        await execute(cfg, fixture=True, **deps)
    assert Storage(cfg.market_db_path).runs()[0]["status"] == "failed"


async def test_run_timeout_and_lease_release(cfg):
    class Slow(FixtureLLM):
        async def step(self, *args):
            await asyncio.sleep(10)
    cfg = cfg.model_copy(update={"agent_timeout_seconds": 1})
    deps = offline_dependencies(cfg)
    deps["llm"] = Slow()
    with pytest.raises(SafeError, match="RUN_TIMEOUT"):
        await execute(cfg, fixture=True, **deps)
    store = Storage(cfg.market_db_path)
    assert store.runs()[0]["status"] == "failed"
    assert store.acquire("analysis", "next", 1)


def test_multiworker_lease_and_restart(cfg):
    one, two = Storage(cfg.market_db_path), Storage(cfg.market_db_path)
    assert one.acquire("analysis", "owner-one", 20)
    assert not two.acquire("analysis", "owner-two", 20)
    two.release("analysis", "wrong-owner")
    assert not two.acquire("analysis", "owner-two", 20)
    one.release("analysis", "owner-one")
    assert two.acquire("analysis", "owner-two", 20)


def test_expired_lease_recovery(cfg):
    store = Storage(cfg.market_db_path)
    assert store.acquire("analysis", "old", -1)
    assert store.acquire("analysis", "new", 20)


def test_catalog_requires_authorization(cfg):
    with pytest.raises(SafeError, match="CATALOG_NOT_AUTHORIZED"):
        Catalog(cfg)


def test_actual_snapshot_read_only(cfg, tmp_path):
    source = Catalog(cfg, True)
    path = tmp_path / "authorized.json"
    content = json.dumps([p.model_dump(mode="json") for p in source.products.values()])
    path.write_text(content)
    cfg = cfg.model_copy(update={"market_catalog_path": path, "market_catalog_authorized": True})
    assert Catalog(cfg).mode == "authorized_snapshot"
    assert path.read_text() == content


def test_private_api_role_boundary_and_no_mutation(cfg):
    app = create_app(cfg, fixture=True)
    with TestClient(app) as client:
        base = "/api/v1/market-intelligence"
        assert client.get("/health").json() == {"status": "service_up"}
        for path in ("health", "runs", "runs/fake", "news?analysis_id=fake", "recommendations?analysis_id=fake", "notifications"):
            assert client.get(base + "/" + path).status_code == 401
        assert client.post(base + "/run", headers={"X-Role": "admin"}).status_code == 401
        assert client.get(base + "/runs", headers={"X-Service-Token": "wrong"}).status_code == 401
        assert client.get(base + "/runs", headers={"X-Service-Token": "test-service-not-a-key"}).status_code == 200
        assert client.post(base + "/recommendations/apply", headers={"X-Service-Token": "test-service-not-a-key"}).status_code == 404
        assert "test-nvidia" not in client.get(base + "/health", headers={"X-Service-Token": "test-service-not-a-key"}).text


def test_api_missing_service_token_closed(cfg):
    cfg = cfg.model_copy(update={"ai_service_token": SecretStr("")})
    with TestClient(create_app(cfg)) as client:
        assert client.get("/api/v1/market-intelligence/runs").status_code == 503


def test_mount_preserves_main_ai_routes(cfg):
    app = FastAPI()
    @app.get("/existing-main-ai")
    def existing():
        return {"preserved": True}
    install(app, cfg)
    with TestClient(app) as client:
        assert client.get("/existing-main-ai").json()["preserved"] is True


async def test_api_analysis_and_durable_cooldown(cfg):
    from tokorina_ai.market_intelligence.api import create_router
    async def runner(settings, **kwargs):
        return await execute(settings, **kwargs, **offline_dependencies(settings))
    app = FastAPI()
    app.include_router(create_router(cfg, fixture=True, runner=runner))
    import httpx
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        headers = {"X-Service-Token": "test-service-not-a-key"}
        first = await client.post("/api/v1/market-intelligence/run", headers=headers)
        assert first.status_code == 200
        second = await client.post("/api/v1/market-intelligence/run", headers=headers)
        assert second.status_code == 429


def test_scheduler_timezone_and_slots(cfg):
    s = build_scheduler(cfg, lambda: None)
    jobs = s.get_jobs()
    assert len(jobs) == 3
    local = datetime(2026, 12, 18, 5, 30, tzinfo=ZoneInfo("Asia/Jakarta"))
    times = [job.trigger.get_next_fire_time(None, local) for job in jobs]
    assert sorted(t.hour for t in times) == [6, 12, 18]
    assert all(t.utcoffset().total_seconds() == 25200 for t in times)
    assert all(job.max_instances == 1 and job.coalesce for job in jobs)


async def test_scheduler_disabled_and_graceful_stop(cfg):
    with pytest.raises(SafeError, match="SCHEDULER_DISABLED"):
        await worker(cfg)
    stop = asyncio.Event()
    stop.set()
    await worker(cfg.model_copy(update={"scheduler_enabled": True}), fixture=True, stop=stop)


async def test_scheduler_actually_executes_offline_job(cfg, monkeypatch):
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    from tokorina_ai.market_intelligence import scheduler as module
    stop = asyncio.Event()
    observed = []
    def immediate(settings, job):
        scheduler = AsyncIOScheduler(timezone=ZoneInfo(settings.timezone))
        scheduler.add_job(job, "date", run_date=datetime.now(ZoneInfo(settings.timezone)),
            id="test-immediate", max_instances=1, coalesce=True)
        return scheduler
    monkeypatch.setattr(module, "build_scheduler", immediate)
    async def runner(settings, **kwargs):
        result = await execute(settings, **kwargs, **offline_dependencies(settings))
        observed.append(result[0].analysis_id)
        stop.set()
        return result
    await asyncio.wait_for(worker(cfg.model_copy(update={"scheduler_enabled": True}), fixture=True,
        stop=stop, runner=runner), timeout=5)
    assert len(observed) == 1
    assert Storage(cfg.market_db_path).result(observed[0])["status"] == "completed"
