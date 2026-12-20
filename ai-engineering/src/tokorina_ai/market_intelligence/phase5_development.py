"""Explicit, bounded Phase 5 demonstrations. Never constructs live research clients."""
import argparse
import asyncio
import hashlib
import json
import shutil
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from .config import SafeError
from .dashboard import completed
from .fs_development import export_development, write_new_json, digest
from .phase4_development import prepare as prepare_phase4, settings, run_development
from .scheduler import ScheduledWorkflow, worker
from .storage import Storage


def development_settings(runtime):
    cfg = settings(runtime)
    policy = Path(runtime) / 'notification-policy.json'
    return cfg.model_copy(update={'notification_policy_path': policy if policy.exists() else None})


def prepare(repo, runtime):
    result = prepare_phase4(repo, runtime)
    now = datetime.now(timezone.utc)
    write_new_json(Path(runtime) / 'notification-policy.json', {
        'contract_version': 'rina-notification-policy-1.0', 'version': 'DEVELOPMENT-ONLY-1',
        'data_mode': 'authorized_development_export', 'enabled': True,
        'approval_reference': 'CONTROLLED DEVELOPMENT POLICY ONLY; NOT OWNER PRODUCTION APPROVAL',
        'reviewed_at': now.isoformat(), 'valid_from': now.isoformat(), 'valid_until': (now + timedelta(hours=24)).isoformat(),
        'channels': ['fonnte', 'telegram'], 'modes': ['material_change'], 'minimum_change_rupiah': '1000',
        'delivery_windows': [{'start': '00:00', 'end': '23:59'}], 'allow_qualitative_events': False})
    return {**result, 'scheduler_enabled': False, 'policy': 'DEVELOPMENT-ONLY-1', 'live_delivery_enabled': False}


def revised_snapshot(runtime, name, *, changed_cost=False, missing_evidence=False):
    """Create a new disposable scenario with explicit source/review provenance.
    Never modify the original FS seed or accept an arbitrary database path.
    """
    runtime = Path(runtime).resolve()
    meta = json.loads((runtime / 'runtime.json').read_text())
    if meta.get('kind') != 'rinainsight-phase4-disposable-development' or meta.get('actual_store_data') is not False:
        raise SafeError('DEVELOPMENT_RUNTIME_REQUIRED')
    if name not in ('case-c', 'case-g'):
        raise SafeError('DEVELOPMENT_SCENARIO_REQUIRED')
    destination = runtime / (name + '-fs-data')
    shutil.copytree(runtime / 'fs-data', destination)  # New scenario only; refuses existing destination.
    dbpath = destination / 'rina-development.sqlite3'
    manifest_path, review_path = destination / 'seed-manifest.json', destination / 'review.json'
    manifest = json.loads(manifest_path.read_text()); review = json.loads(review_path.read_text())
    if manifest.get('actual_store_data') is not False or manifest.get('kind') != 'disposable-fs-schema-development':
        raise SafeError('DEVELOPMENT_MANIFEST_REQUIRED')
    if changed_cost:
        with sqlite3.connect(dbpath) as db:
            db.row_factory = sqlite3.Row
            row = db.execute("SELECT * FROM purchases WHERE id='PUR-DEV-INC-NEW'").fetchone()
            lines = json.loads(row['items_json']); lines[0]['price'] = 69875
            db.execute('UPDATE purchases SET items_json=? WHERE id=?', (json.dumps(lines), row['id']))
            for approval in review['purchases']:
                if approval['purchase_id'] == row['id']:
                    approval['source_digest'] = digest({'purchase_id': row['id'], 'invoice': row['invoice_no'], 'supplier': row['supplier_name'], 'line': lines[0]})
    if missing_evidence:
        review['purchases'] = []  # No reviewed cost evidence; no numeric advice may be inferred.
    manifest.update(version='FSDEV-' + name, database_sha256=hashlib.sha256(dbpath.read_bytes()).hexdigest())
    manifest_path.write_text(json.dumps(manifest), encoding='utf-8')
    review_path.write_text(json.dumps(review), encoding='utf-8')
    snapshot, proof = export_development(destination, authorized=True)
    path = runtime / (name + '-snapshot.json')
    write_new_json(path, snapshot.model_dump(mode='json'))
    return path, proof


class Clock:
    def __init__(self, now): self.now = now
    def __call__(self): return self.now


class ControlledRunner:
    def __init__(self):
        self.calls, self.scenario = 0, 'success'
        self.entered = self.release = None
    async def __call__(self, cfg, **kwargs):
        self.calls += 1
        if self.entered:
            self.entered.set(); await self.release.wait()
        return await run_development(cfg.model_copy(update={'scheduler_enabled': False}), scenario=self.scenario, **kwargs)


async def demonstrate(runtime):
    runtime = Path(runtime).resolve(); cfg = development_settings(runtime)
    if cfg.notification_policy_path is None:
        raise SafeError('PHASE5_DEVELOPMENT_PREPARE_REQUIRED')
    source = runtime / 'fs-data/rina-development.sqlite3'
    source_hash = hashlib.sha256(source.read_bytes()).hexdigest()
    start = datetime.now(timezone.utc).replace(second=0, microsecond=0) + timedelta(minutes=2)
    clock, runner = Clock(start), ControlledRunner()
    slots = [start + timedelta(minutes=i) for i in range(9)]
    times = sorted({s.astimezone(ZoneInfo(cfg.timezone)).strftime('%H:%M') for s in slots})
    cfg = cfg.model_copy(update={'scheduler_enabled': True, 'market_analysis_schedule': ','.join(times),
        'scheduler_recovery_attempts': 1, 'scheduler_recovery_delay_seconds': 1})
    flow = ScheduledWorkflow(cfg, runner=runner, clock=clock)
    flow.journal.register(cfg, clock())
    ident = lambda due: 'rinainsight-' + due.astimezone(ZoneInfo(cfg.timezone)).strftime('%H:%M')
    cases = {}

    async def run_at(index, target=flow):
        clock.now = slots[index]
        return await target.trigger(ident(slots[index]), slots[index])

    cases['A'] = await run_at(0)
    assert cases['A']['status'] == 'completed' and all(d['eligible'] for d in cases['A']['decisions'])
    cases['B'] = await run_at(1)
    assert not any(d['eligible'] for d in cases['B']['decisions'])
    changed_path, changed_proof = revised_snapshot(runtime, 'case-c', changed_cost=True)
    changed_cfg = cfg.model_copy(update={'market_catalog_path': changed_path})
    changed_flow = ScheduledWorkflow(changed_cfg, runner=runner, clock=clock)
    cases['C'] = await run_at(2, changed_flow)
    a = completed(flow.storage, cases['C']['analysis_id'])
    assert next(r['recommended_selling_price'] for r in a['recommendations'] if r['product_id'] == 'DEV-INC' and r['tariff'] == 'retail') == '84000'
    assert any(d['eligible'] and 'MATERIAL_CHANGE' in d['reasons'] for d in cases['C']['decisions'])
    runner.scenario = 'provider503'
    cases['D'] = await run_at(3, changed_flow)
    assert cases['D']['status'] == 'retryable'
    runner.scenario = 'success'; clock.now += timedelta(seconds=2)
    cases['D_recovery'] = await changed_flow.recover_due()
    assert cases['D_recovery'][0]['status'] == 'completed'

    # Advance only the controlled clock: keep the snapshot internally coherent
    # so this exercises freshness, not an unrelated schema validation failure.
    stale_flow = ScheduledWorkflow(cfg, runner=runner, clock=clock)
    clock.now = slots[4] + timedelta(days=1)
    before = runner.calls
    cases['E'] = await stale_flow.trigger(ident(clock()), clock())
    assert cases['E']['status'] == 'blocked' and cases['E']['code'] == 'SNAPSHOT_STALE_OR_FUTURE' and runner.calls == before

    runner.entered, runner.release = asyncio.Event(), asyncio.Event()
    task = asyncio.create_task(run_at(5, changed_flow)); await runner.entered.wait()
    clock.now = slots[6]
    overlap = ScheduledWorkflow(changed_cfg, runner=runner, clock=clock)
    cases['F_overlap'] = await overlap.trigger(ident(slots[6]), slots[6])
    assert cases['F_overlap']['code'] == 'OVERLAPPING_EXECUTION'
    runner.release.set(); cases['F'] = await task
    runner.entered = runner.release = None
    calls = runner.calls
    restarted = ScheduledWorkflow(changed_cfg, runner=runner, clock=clock)
    cases['F_restart'] = await restarted.trigger(ident(slots[5]), slots[5])
    assert cases['F_restart']['code'] == 'DUPLICATE_SCHEDULED_SLOT' and runner.calls == calls

    missing_path, missing_proof = revised_snapshot(runtime, 'case-g', missing_evidence=True)
    missing_flow = ScheduledWorkflow(cfg.model_copy(update={'market_catalog_path': missing_path}), runner=runner, clock=clock)
    cases['G'] = await run_at(7, missing_flow)
    all_missing = completed(flow.storage, cases['G']['analysis_id'])
    assert all(r['recommended_selling_price'] is None for r in all_missing['recommendations'])
    assert not any(d['eligible'] for d in cases['G']['decisions'])

    # Simulate loss of the process after the result is durably saved but before
    # the scheduled attempt finishes. Reconciliation must not run the model again.
    clock.now = slots[8]
    claim, _ = restarted.journal.claim(changed_cfg, ident(slots[8]), slots[8], clock())
    persisted, _ = await runner(changed_cfg, storage=flow.storage, run_id=claim['analysis_id'])
    clock.now += timedelta(seconds=changed_cfg.agent_timeout_seconds + 151)
    calls = runner.calls
    await restarted.reconcile()
    assert runner.calls == calls and restarted.journal.rows(1)[0]['code'] == 'RECOVERED_PERSISTED_RESULT'
    cases['F_persisted_recovery'] = {'analysis_id': persisted.analysis_id, 'code': 'RECOVERED_PERSISTED_RESULT', 'additional_model_executions': 0}
    assert hashlib.sha256(source.read_bytes()).hexdigest() == source_hash
    assert flow.storage.rows('notifications') == []
    return {'mode': 'controlled_development', 'cases': cases, 'external_api_calls': 0, 'messages_sent': 0,
        'source_fs_database_unchanged': True, 'case_c_export_read_only': changed_proof['source_database_unchanged'],
        'case_g_export_read_only': missing_proof['source_database_unchanged'], 'monitoring': restarted.journal.state(),
        'production_scheduler_enabled': False}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('command', choices=['prepare', 'demo', 'worker', 'status'])
    parser.add_argument('--runtime', required=True); parser.add_argument('--repo-root')
    parser.add_argument('--development-data', action='store_true')
    parser.add_argument('--enable-development-scheduler', action='store_true')
    parser.add_argument('--duration-seconds', type=int, default=30)
    parser.add_argument('--times', default='06:00,12:00,18:00')
    args = parser.parse_args()
    try:
        if not args.development_data:
            raise SafeError('EXPLICIT_DEVELOPMENT_DATA_REQUIRED')
        if args.command == 'prepare':
            if not args.repo_root: raise SafeError('FS_REPOSITORY_ROOT_REQUIRED')
            result = prepare(args.repo_root, args.runtime)
        elif args.command == 'demo':
            result = asyncio.run(demonstrate(args.runtime))
        elif args.command == 'status':
            result = ScheduledWorkflow(development_settings(args.runtime)).journal.state()
        else:
            if not args.enable_development_scheduler or not 1 <= args.duration_seconds <= 300:
                raise SafeError('BOUNDED_DEVELOPMENT_SCHEDULER_REQUIRED')
            cfg = development_settings(args.runtime)
            cfg = type(cfg).model_validate(cfg.model_dump() | {'scheduler_enabled': True, 'market_analysis_schedule': args.times})
            async def bounded_worker():
                stop = asyncio.Event()
                async def stop_later():
                    await asyncio.sleep(args.duration_seconds); stop.set()
                timer = asyncio.create_task(stop_later())
                try: await worker(cfg, stop=stop, runner=run_development)
                finally: timer.cancel(); await asyncio.gather(timer, return_exceptions=True)
            asyncio.run(bounded_worker())
            result = {'worker': 'stopped', 'bounded_seconds': args.duration_seconds, 'messages_sent': 0}
        print(json.dumps(result, ensure_ascii=True, indent=2))
    except SafeError as exc:
        print(json.dumps({'status': 'blocked', 'code': exc.code})); raise SystemExit(2)
    except Exception:
        print('{"status":"blocked","code":"DEVELOPMENT_OPERATION_FAILED"}'); raise SystemExit(2)


if __name__ == '__main__': main()
