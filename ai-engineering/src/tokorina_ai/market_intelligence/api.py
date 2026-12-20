import hmac
from contextlib import asynccontextmanager
from uuid import uuid4

from fastapi import APIRouter, Depends, FastAPI, HTTPException
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.security import APIKeyHeader

from .agent import execute
from .config import SafeError, Settings
from .storage import Storage


def create_router(cfg, storage=None, fixture=False, runner=execute):
    storage = storage or Storage(cfg.market_db_path)
    header = APIKeyHeader(name="X-Service-Token", auto_error=False)

    def authorize(token: str | None = Depends(header)):
        expected = cfg.ai_service_token.get_secret_value()
        if not expected:
            raise HTTPException(503, "SERVICE_AUTH_NOT_CONFIGURED")
        if not token or not hmac.compare_digest(token.encode(), expected.encode()):
            raise HTTPException(401, "UNAUTHENTICATED")

    # Every route, including readiness, is private. Public liveness added by host.
    router = APIRouter(prefix="/api/v1/market-intelligence", dependencies=[Depends(authorize)])

    @router.get("/health")
    def health():
        return {"status": "service_up", "scheduler_managed_by": "separate_worker",
            "live_notifications_enabled": cfg.notification_enabled and not cfg.dry_run,
            "live_provider_verification": "not_implied_by_health"}

    @router.post("/run")
    async def run():
        # Durable cooldown across processes; no arbitrary query/URL/scenario/recipient body.
        if not storage.acquire("api-trigger-cooldown", str(uuid4()), 60):
            raise HTTPException(429, "TRIGGER_RATE_LIMIT")
        analysis, delivery = await runner(cfg, storage=storage, fixture=fixture)
        return {"analysis": analysis.model_dump(mode="json"), "notifications": delivery}

    @router.get("/runs")
    def runs():
        return storage.runs()

    @router.get("/runs/{analysis_id}")
    def result(analysis_id: str):
        return storage.result(analysis_id)

    @router.get("/news")
    def news(analysis_id: str):
        return storage.rows("sources", analysis_id)

    @router.get("/insights")
    def insights(analysis_id: str):
        return storage.rows("events", analysis_id)

    @router.get("/recommendations")
    def recommendations(analysis_id: str):
        return storage.rows("recommendations", analysis_id)

    @router.get("/notifications")
    def notifications():
        return storage.rows("notifications")

    from .dashboard import install_dashboard
    install_dashboard(router,storage,cfg)

    return router


def install(app: FastAPI, cfg=None, storage=None, fixture=False, runner=execute):
    """Mount on existing AE app without replacing its lifespan or Main AI routes.
    FS must restrict the server-to-server token to owner/admin operations.
    """
    cfg = cfg or Settings()
    app.include_router(create_router(cfg, storage, fixture,runner))

    @app.exception_handler(SafeError)
    async def safe_error(request, exc):
        status = 404 if exc.code == "UNKNOWN_RUN" else 409 if exc.code in ("ANALYSIS_ALREADY_RUNNING","ANALYSIS_INCOMPLETE") else 503
        return JSONResponse(status_code=status, content={"code": exc.code, "manual_workflow_available": True})


def create_app(cfg=None, fixture=False,runner=execute):
    # Standalone development host only. No duplicate Main AI implementation.
    app = FastAPI(title="RinaInsight development host", docs_url=None, redoc_url=None, openapi_url=None)
    install(app, cfg, fixture=fixture,runner=runner)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request, exc):
        return JSONResponse(status_code=422, content={"code": "INVALID_REQUEST"})

    @app.get("/health")
    def liveness():
        return {"status": "service_up"}

    return app
