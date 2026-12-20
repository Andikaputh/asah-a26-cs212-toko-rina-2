"""Natural wall-clock CronTrigger check. Disposable storage; outbound HTTP forbidden."""
import asyncio
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import httpx
from test_phase3b_fs_integration import seeded
from test_scheduled_profiles import profile
from tokorina_ai.market_intelligence.phase4_development import run_development
from tokorina_ai.market_intelligence.scheduler import ScheduleStore, worker
from tokorina_ai.market_intelligence.storage import Storage


async def test_natural_clock_trigger_restores_daily_schedule(profile, monkeypatch):
    async def no_http(*args, **kwargs):
        raise AssertionError('Real network is forbidden in controlled clock verification')
    monkeypatch.setattr(httpx.AsyncClient, 'send', no_http)
    due = (datetime.now(timezone.utc) + timedelta(minutes=1)).replace(second=0, microsecond=0)
    temporary = profile.model_copy(update={
        'market_analysis_schedule': due.astimezone(ZoneInfo('Asia/Jakarta')).strftime('%H:%M'),
        'notification_enabled': False, 'notification_consent_confirmed': False, 'dry_run': True,
    })
    stop = asyncio.Event()
    running = asyncio.create_task(worker(temporary, stop=stop, runner=run_development))
    storage = Storage(temporary.market_db_path)
    state = ScheduleStore(storage)
    try:
        deadline = asyncio.get_running_loop().time() + 85
        while asyncio.get_running_loop().time() < deadline:
            if running.done():
                await running
            with storage.connection() as db:
                rows = db.execute('SELECT status,scheduled FROM scheduled_executions').fetchall()
            if any(r['status'] == 'completed' for r in rows):
                assert datetime.now(timezone.utc) >= due
                assert any(abs(r['scheduled'] - due.timestamp()) < 1 for r in rows)
                break
            await asyncio.sleep(.2)
        else:
            raise AssertionError('Clock-triggered analysis did not complete within 85 seconds')
        with storage.connection() as db:
            assert db.execute('SELECT COUNT(*) FROM runs').fetchone()[0] == 1
    finally:
        stop.set()
        await asyncio.wait_for(running, 30)
        state.register(profile.model_copy(update={'market_analysis_schedule': '06:00,12:00,18:00'}), datetime.now(timezone.utc))
    final = state.state()
    assert not final['enabled']
    assert final['daily_schedule'] == ['06:00', '12:00', '18:00']
