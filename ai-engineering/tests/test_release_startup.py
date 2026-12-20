"""Presentation startup must not turn provider failure into a fake successful job."""
import asyncio
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest
from test_phase3b_fs_integration import seeded
from test_scheduled_profiles import profile
from tokorina_ai.market_intelligence import scheduled_profiles as module
from tokorina_ai.market_intelligence.fs_development import seed_development


def test_purchase_ddl_comes_from_canonical_migrations_without_connection_ddl(tmp_path):
    root = tmp_path / 'schema-source'
    target = root / 'fullstack/backend/database'
    target.mkdir(parents=True)
    actual = Path(__file__).resolve().parents[2] / 'fullstack/backend/database'
    (target / 'schema.sql').write_bytes((actual / 'schema.sql').read_bytes())
    (target / 'migrations.js').write_bytes((actual / 'migrations.js').read_bytes())
    (target / 'dbConnection.js').write_text('// No duplicated purchase DDL here', encoding='utf-8')
    result = seed_development(root, tmp_path / 'new-disposable-runtime')
    assert result['actual_store_data'] is False


def test_provider_failure_keeps_start_readonly_and_never_runs_worker(profile, monkeypatch):
    cfg = profile.model_copy(update={'scheduler_profile':'scheduled-research'})
    monkeypatch.setattr(module, 'profile_settings', lambda *args: cfg)
    monkeypatch.setattr(module, 'validate_start_inputs', lambda *args: None)
    class FreePort:
        def __enter__(self): return self
        def __exit__(self, *args): pass
        def bind(self, *args): pass
    monkeypatch.setattr(module, 'socket', SimpleNamespace(socket=FreePort))
    async def failed(*args, **kwargs):
        return {'passed':False,'providers':{'nvidia':{'status':'blocked','stage':'generation'}},'messages_sent':0}
    seen = []
    async def app(config, args, worker_blocked=None):
        seen.append(worker_blocked)
        assert not config.scheduler_enabled
        assert not config.notification_enabled
        assert not config.notification_consent_confirmed
        assert config.dry_run
    async def forbidden(*args, **kwargs):
        raise AssertionError('Worker must never run after preflight failure')
    monkeypatch.setattr(module, 'provider_preflight', failed)
    monkeypatch.setattr(module, 'start_stack', app)
    monkeypatch.setattr(module, 'run_worker', forbidden)
    monkeypatch.setattr(sys, 'argv', ['scheduler','start','--runtime',str(cfg.scheduler_runtime),
        '--repo-root',str(Path(__file__).parents[2]),'--profile','scheduled-research'])
    module.main()
    assert seen == ['LIVE_PREFLIGHT_FAILED_NO_SCHEDULER_STARTED']


async def test_provider_blocked_app_waits_for_explicit_stop(tmp_path):
    class Alive:
        def poll(self): return None
    task = asyncio.create_task(module.wait_without_worker(tmp_path, 0, [Alive()]))
    await asyncio.sleep(.05)
    assert not task.done()
    (tmp_path / 'worker-stop.request').write_text('operator stop', encoding='utf-8')
    await asyncio.wait_for(task, 1)
