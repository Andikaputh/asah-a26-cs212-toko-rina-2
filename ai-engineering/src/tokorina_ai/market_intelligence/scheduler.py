"""One APScheduler worker, durable slot identity and bounded recovery.

Production activation stays blocked in Phase 5. SQLite rehydrates cron definitions,
not serialized callables. A claimed slot is never blindly replayed after a crash.
"""
import asyncio
import inspect
import hashlib
import re
import signal
import time
from datetime import datetime, timezone, timedelta
from pathlib import Path
from uuid import uuid4
from zoneinfo import ZoneInfo

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger

from . import research_gate
from .agent import execute
from .config import SafeError
from .notification_policy import DecisionStore
from .recovery import TRANSIENT
from .storage import Storage

WORKER_HEARTBEAT_SECONDS = 10
WORKER_LEASE_SECONDS = 30


def utc_now():
    return datetime.now(timezone.utc)


def trigger_for(cfg, value):
    hour, minute = (int(n) for n in value.split(':'))
    return CronTrigger(hour=hour, minute=minute, timezone=ZoneInfo(cfg.timezone))


def build_scheduler(cfg, job):
    scheduler = AsyncIOScheduler(timezone=ZoneInfo(cfg.timezone))
    for value in sorted(set(cfg.market_analysis_schedule.split(','))):
        async def invoke(ident='rinainsight-' + value):
            result = job(job_id=ident) if 'job_id' in inspect.signature(job).parameters else job()
            if inspect.isawaitable(result):
                await result
        scheduler.add_job(invoke, trigger_for(cfg, value), id='rinainsight-' + value,
            max_instances=1, coalesce=True, misfire_grace_time=max(1, cfg.scheduler_misfire_grace_seconds))
    return scheduler


class ScheduleStore:
    def __init__(self, storage, clock_mode='system'):
        self.storage = storage
        self.clock_mode = clock_mode
        with storage.connection() as db:
            db.executescript('''
                CREATE TABLE IF NOT EXISTS scheduler_configuration(id INTEGER PRIMARY KEY CHECK(id=1),enabled INTEGER,timezone TEXT,updated REAL);
                CREATE TABLE IF NOT EXISTS scheduled_jobs(id TEXT PRIMARY KEY,time TEXT,timezone TEXT,next_fire REAL);
                CREATE TABLE IF NOT EXISTS scheduled_executions(slot TEXT PRIMARY KEY,job_id TEXT,scheduled REAL,status TEXT,code TEXT,analysis_id TEXT,attempt INTEGER,expires REAL,updated REAL,retry_after REAL);
                CREATE TABLE IF NOT EXISTS scheduled_attempts(slot TEXT,attempt INTEGER,analysis_id TEXT,status TEXT,code TEXT,created REAL,PRIMARY KEY(slot,attempt));
                CREATE TABLE IF NOT EXISTS scheduled_clock_context(slot TEXT PRIMARY KEY,mode TEXT);
                CREATE TABLE IF NOT EXISTS scheduled_inputs(slot TEXT PRIMARY KEY,path TEXT);
                CREATE TABLE IF NOT EXISTS supervised_jobs(id TEXT PRIMARY KEY,time TEXT,timezone TEXT);
                CREATE TABLE IF NOT EXISTS scheduler_profile_state(id INTEGER PRIMARY KEY CHECK(id=1),profile TEXT,channels TEXT,live INTEGER);
            ''')

    @staticmethod
    def slot_key(job_id, due):
        if due.tzinfo is None or due.second or due.microsecond:
            raise SafeError('INVALID_SCHEDULED_SLOT')
        return job_id + '@' + due.astimezone(timezone.utc).isoformat()

    def register(self, cfg, now):
        missed = []
        values = cfg.market_analysis_schedule.split(',')
        identities = ['rinainsight-' + t for t in values]
        with self.storage.connection() as db:
            db.execute('BEGIN IMMEDIATE')
            for value, ident in zip(values, identities):
                old = db.execute('SELECT * FROM scheduled_jobs WHERE id=?', (ident,)).fetchone()
                if old and old['timezone'] == cfg.timezone and old['next_fire'] < now.timestamp():
                    due = datetime.fromtimestamp(old['next_fire'], timezone.utc)
                    if (now - due).total_seconds() <= cfg.scheduler_misfire_grace_seconds:
                        missed.append((ident, due))
                    else:
                        db.execute('INSERT OR IGNORE INTO scheduled_executions VALUES(?,?,?,?,?,?,?,?,?,?)',
                            (self.slot_key(ident, due), ident, due.timestamp(), 'missed', 'MISSED_SLOT_NOT_REPLAYED', None, 0, 0, now.timestamp(), None))
                        db.execute('INSERT OR IGNORE INTO scheduled_clock_context VALUES(?,?)', (self.slot_key(ident, due), self.clock_mode))
                next_fire = trigger_for(cfg, value).get_next_fire_time(None, now)
                db.execute('INSERT OR REPLACE INTO scheduled_jobs VALUES(?,?,?,?)', (ident, value, cfg.timezone, next_fire.timestamp()))
            import json
            db.execute('INSERT OR REPLACE INTO scheduler_profile_state VALUES(1,?,?,?)', (cfg.scheduler_profile,json.dumps(['fonnte','telegram'] if cfg.scheduler_profile=='scheduled-live' else []),int(cfg.scheduler_profile=='scheduled-live' and cfg.notification_enabled and cfg.notification_consent_confirmed and not cfg.dry_run)))
            db.execute('DELETE FROM scheduled_jobs WHERE id NOT IN (' + ','.join('?' for _ in identities) + ')', identities)
            db.execute('INSERT INTO scheduler_configuration VALUES(1,0,?,?) ON CONFLICT(id) DO UPDATE SET timezone=excluded.timezone,updated=excluded.updated', (cfg.timezone, now.timestamp()))
        return missed  # At most one coalesced missed slot per job, never an hours-long replay loop.

    def worker_lease(self, owner, now, release=False):
        with self.storage.connection() as db:
            db.execute('BEGIN IMMEDIATE')
            old = db.execute("SELECT * FROM leases WHERE name='rinainsight-worker'").fetchone()
            if release:
                db.execute("DELETE FROM leases WHERE name='rinainsight-worker' AND owner=?", (owner,))
                if old and old['owner'] == owner:
                    db.execute('UPDATE scheduler_configuration SET enabled=0,updated=? WHERE id=1', (now.timestamp(),))
                return True
            if old and old['owner'] != owner and old['expires'] > now.timestamp():
                return False
            db.execute("INSERT OR REPLACE INTO leases VALUES('rinainsight-worker',?,?)", (owner, now.timestamp() + WORKER_LEASE_SECONDS))
            db.execute('UPDATE scheduler_configuration SET enabled=1,updated=? WHERE id=1', (now.timestamp(),))
            return True

    def claim(self, cfg, job_id, due, now, recover=False):
        slot, ident = self.slot_key(job_id, due), str(uuid4())
        with self.storage.connection() as db:
            db.execute('BEGIN IMMEDIATE')
            old = db.execute('SELECT * FROM scheduled_executions WHERE slot=?', (slot,)).fetchone()
            if old and not recover:
                return None, 'DUPLICATE_SCHEDULED_SLOT'
            if recover and (not old or old['status'] not in ('retryable', 'interrupted') or old['attempt'] > cfg.scheduler_recovery_attempts or old['retry_after'] > now.timestamp()):
                return None, 'RECOVERY_NOT_ELIGIBLE'
            active = db.execute("SELECT 1 FROM scheduled_executions WHERE status='running'").fetchone()
            analysis_lease = db.execute("SELECT expires FROM leases WHERE name='analysis'").fetchone()
            if active or analysis_lease and analysis_lease['expires'] > time.time():
                if not old:
                    db.execute('INSERT INTO scheduled_executions VALUES(?,?,?,?,?,?,?,?,?,?)', (slot, job_id, due.timestamp(), 'skipped', 'OVERLAPPING_EXECUTION', None, 0, 0, now.timestamp(), None))
                    db.execute('INSERT OR REPLACE INTO scheduled_clock_context VALUES(?,?)', (slot, self.clock_mode))
                return None, 'OVERLAPPING_EXECUTION'
            if not recover and (due > now or (now - due).total_seconds() > cfg.scheduler_misfire_grace_seconds):
                return None, 'SCHEDULED_SLOT_NOT_DUE'
            attempt, parent = (old['attempt'] + 1, old['analysis_id']) if old else (1, None)
            db.execute('INSERT OR REPLACE INTO scheduled_executions VALUES(?,?,?,?,?,?,?,?,?,?)',
                (slot, job_id, due.timestamp(), 'running', None, ident, attempt, now.timestamp() + cfg.agent_timeout_seconds + 150, now.timestamp(), None))
            db.execute('INSERT INTO scheduled_attempts VALUES(?,?,?,?,?,?)', (slot, attempt, ident, 'running', None, now.timestamp()))
            db.execute('INSERT OR REPLACE INTO scheduled_clock_context VALUES(?,?)', (slot, self.clock_mode))
        return {'slot': slot, 'analysis_id': ident, 'attempt': attempt, 'parent': parent}, None

    def finish(self, claim, status, code, now, cfg):
        retry_at = now.timestamp() + cfg.scheduler_recovery_delay_seconds if status in ('retryable', 'interrupted') else None
        with self.storage.connection() as db:
            changed = db.execute("UPDATE scheduled_executions SET status=?,code=?,expires=0,updated=?,retry_after=? WHERE slot=? AND analysis_id=? AND status='running'",
                (status, code, now.timestamp(), retry_at, claim['slot'], claim['analysis_id'])).rowcount
            if not changed:
                raise SafeError('SCHEDULED_ATTEMPT_FENCED')
            db.execute('UPDATE scheduled_attempts SET status=?,code=? WHERE slot=? AND attempt=?', (status, code, claim['slot'], claim['attempt']))

    def rows(self, limit=10):
        with self.storage.connection() as db:
            return [dict(r) for r in db.execute("SELECT e.job_id,e.scheduled,e.status,e.code,e.analysis_id,e.attempt,e.updated,COALESCE(c.mode,'system') AS clock_mode FROM scheduled_executions e LEFT JOIN scheduled_clock_context c ON c.slot=e.slot ORDER BY e.rowid DESC LIMIT ?", (limit,))]

    def state(self, now=None):
        now = now or utc_now()
        with self.storage.connection() as db:
            config = db.execute('SELECT * FROM scheduler_configuration WHERE id=1').fetchone()
            lease = db.execute("SELECT expires FROM leases WHERE name='rinainsight-worker'").fetchone()
            active = bool(config and config['enabled'] and lease and lease['expires'] > now.timestamp())
            jobs = [dict(r) for r in db.execute('SELECT id,time,timezone,next_fire FROM scheduled_jobs ORDER BY id')]
            success = db.execute("SELECT e.analysis_id,e.updated,COALESCE(c.mode,'system') AS clock_mode FROM scheduled_executions e LEFT JOIN scheduled_clock_context c ON c.slot=e.slot WHERE e.status='completed' ORDER BY e.rowid DESC LIMIT 1").fetchone()
            failure = db.execute("SELECT code FROM scheduled_attempts WHERE status IN ('failed','retryable','interrupted','blocked') ORDER BY rowid DESC LIMIT 1").fetchone()
            current = db.execute("SELECT analysis_id,status,scheduled FROM scheduled_executions WHERE status='running' ORDER BY rowid DESC LIMIT 1").fetchone()
            profile = db.execute('SELECT * FROM scheduler_profile_state WHERE id=1').fetchone()
            last_notification = db.execute('SELECT analysis_id,channel,status,code,created FROM notifications ORDER BY id DESC LIMIT 1').fetchone()
            import json
            channels = json.loads(profile['channels']) if profile else []
        return {'contract_version': 'rina-monitoring-1.0', 'enabled': active, 'worker_state': 'running' if active else 'disabled',
            'timezone': config['timezone'] if config else 'Asia/Jakarta',
            'profile': profile['profile'] if profile else 'controlled', 'daily_schedule': [j['time'] for j in jobs],
            'active_notification_channels': channels if active and profile and profile['live'] else [],
            'last_notification': dict(last_notification) if last_notification else None,
            'next_scheduled_analysis': datetime.fromtimestamp(min(j['next_fire'] for j in jobs), timezone.utc).isoformat() if active and jobs else None,
            'last_completed_analysis': dict(success) if success else None, 'last_failure_category': failure['code'] if failure else None,
            'current_run': dict(current) if current else None,
            'jobs': jobs, 'execution_history': self.rows(), 'notification_eligibility': DecisionStore(self.storage).latest(),
            'production_activation_allowed': False}


class ScheduledWorkflow:
    def __init__(self, cfg, *, storage=None, runner=execute, clock=utc_now, fixture=False, providers=None):
        self.cfg, self.runner, self.clock, self.fixture = cfg, runner, clock, fixture
        self.providers = providers
        self.storage = storage or Storage(cfg.market_db_path)
        self.journal = ScheduleStore(self.storage, 'system' if clock is utc_now else 'controlled_development')

    def validate_inputs(self, cfg=None):
        cfg = cfg or self.cfg
        from .catalog import Catalog
        from .snapshots import SnapshotLoader, pricing_configuration, ApprovedPricingPolicy
        if not self.fixture:
            if cfg.scheduler_profile=='scheduled-live':
                from .scheduled_profiles import authorize_live
                authorize_live(cfg,self.clock())
            if cfg.market_snapshot_mode != 'authorized_development_export' or self.runner is execute and cfg.scheduler_profile not in ('scheduled-live','scheduled-research'):
                raise SafeError('PRODUCTION_SCHEDULER_NOT_APPROVED')
            SnapshotLoader().load(cfg.market_catalog_path, authorized=cfg.market_catalog_authorized,
                mode=cfg.market_snapshot_mode, max_age_hours=cfg.market_catalog_max_age_hours, now=self.clock())
            self.input_digest = hashlib.sha256(cfg.market_catalog_path.read_bytes()).hexdigest()
            if not cfg.market_pricing_policy_authorized or not cfg.market_pricing_policy_path:
                raise SafeError('SCHEDULER_PRICING_POLICY_REQUIRED')
            try:
                policy = ApprovedPricingPolicy.model_validate_json(cfg.market_pricing_policy_path.read_text(encoding='utf-8'))
                if policy.data_mode != cfg.market_snapshot_mode or not policy.approved_at <= self.clock() or not policy.valid_from <= self.clock() <= policy.valid_until:
                    raise ValueError
            except Exception:
                raise SafeError('PRICING_POLICY_INVALID_OR_UNAUTHORIZED') from None
        catalog = Catalog(cfg, self.fixture)
        return pricing_configuration(catalog, cfg)

    async def notify(self, cfg, analysis_id, slot):
        if cfg.scheduler_profile in ('controlled-demo','scheduled-live','scheduled-research'):
            from .scheduled_delivery import scheduled_digest
            return await scheduled_digest(self.storage,cfg,analysis_id,slot,self.clock(),providers=self.providers,clock_mode=self.journal.clock_mode)
        return await DecisionStore(self.storage).process(cfg,analysis_id,self.clock(),clock_mode=self.journal.clock_mode)

    async def trigger(self, job_id, due, *, recover=False):
        if not self.cfg.scheduler_enabled:
            raise SafeError('SCHEDULER_DISABLED')
        if self.cfg.scheduler_profile!='scheduled-live' and (self.cfg.notification_enabled or self.cfg.notification_consent_confirmed or not self.cfg.dry_run):
            raise SafeError('PHASE5_REQUIRES_DRY_RUN_DELIVERY')
        now = self.clock()
        with self.storage.connection() as db:
            job = db.execute('SELECT * FROM scheduled_jobs WHERE id=?', (job_id,)).fetchone() or db.execute('SELECT * FROM supervised_jobs WHERE id=?',(job_id,)).fetchone()
        if not job or due.astimezone(ZoneInfo(job['timezone'])).strftime('%H:%M') != job['time']:
            raise SafeError('SCHEDULED_JOB_NOT_CONFIGURED')
        claim, code = self.journal.claim(self.cfg, job_id, due, now, recover)
        if not claim:
            return {'status': 'skipped', 'code': code, 'messages_sent': 0}
        try:
            with self.storage.connection() as db:
                next_fire = trigger_for(self.cfg, job['time']).get_next_fire_time(due, now)
                db.execute('UPDATE scheduled_jobs SET next_fire=? WHERE id=?', (next_fire.timestamp(), job_id))
            inputs=self.cfg
            if self.cfg.scheduler_profile in ('controlled-demo','scheduled-live','scheduled-research'):
                from .scheduled_profiles import refresh_snapshot
                inputs=refresh_snapshot(self.cfg,claim['slot'])
                with self.storage.connection() as db:db.execute('INSERT OR REPLACE INTO scheduled_inputs VALUES(?,?)',(claim['slot'],str(inputs.market_catalog_path)))
            prepared = self.validate_inputs(inputs)
            # The worker owns scheduling; an individual analysis never starts a scheduler.
            analysis, _ = await self.runner(prepared.model_copy(update={'scheduler_enabled':False,'notification_enabled':False,'notification_consent_confirmed':False,'dry_run':True}), storage=self.storage, fixture=self.fixture,
                run_id=claim['analysis_id'], resume_id=claim['parent'] if recover else None)
            if analysis.analysis_id != claim['analysis_id'] or self.storage.result(analysis.analysis_id)['status'] not in ('completed', 'no_significant_findings'):
                raise SafeError('SCHEDULED_ANALYSIS_INCOMPLETE')
            research_gate.require_accepted(self.cfg, self.storage.result(analysis.analysis_id)['result'])
            if not self.fixture and hashlib.sha256(prepared.market_catalog_path.read_bytes()).hexdigest() != self.input_digest:
                raise SafeError('SCHEDULED_INPUT_CHANGED')
            result = await self.notify(prepared,analysis.analysis_id,claim['slot'])
            self.journal.finish(claim, 'completed', 'COMPLETED_SCHEDULED_LIVE' if self.cfg.scheduler_profile=='scheduled-live' else 'COMPLETED_DRY_RUN', self.clock(), self.cfg)
            return {'status': 'completed', **result}
        except asyncio.CancelledError:
            self.journal.finish(claim, 'interrupted', 'RUN_INTERRUPTED', self.clock(), self.cfg)
            raise
        except Exception as exc:
            code = exc.code if isinstance(exc, SafeError) and re.fullmatch('[A-Z_]{1,100}', exc.code) else 'SCHEDULED_RUN_FAILED'
            resumable = False
            try:
                state = self.storage.checkpoint(claim['analysis_id'], inspect=True)
                resumable = code in TRANSIENT and state.get('failure', {}).get('resume_eligible', False)
            except SafeError:
                pass
            status = 'retryable' if resumable and claim['attempt'] <= self.cfg.scheduler_recovery_attempts else 'failed'
            if code.startswith(('SNAPSHOT_', 'SCHEDULER_PRICING_', 'PRICING_POLICY_', 'CATALOG_', 'INVALID_CATALOG', 'PRODUCTION_SCHEDULER_')):
                status = 'blocked'
            self.journal.finish(claim, status, code, self.clock(), self.cfg)
            return {'status': status, 'code': code, 'analysis_id': claim['analysis_id'], 'messages_sent': 0}
        finally:
            with self.storage.connection() as db:
                next_fire = trigger_for(self.cfg, job['time']).get_next_fire_time(due, self.clock())
                db.execute('UPDATE scheduled_jobs SET next_fire=? WHERE id=?', (next_fire.timestamp(), job_id))

    async def reconcile(self):
        now = self.clock()
        with self.storage.connection() as db:
            lease = db.execute("SELECT expires FROM leases WHERE name='analysis'").fetchone()
            if lease and lease['expires'] > time.time():
                return
            rows = [dict(r) for r in db.execute("SELECT * FROM scheduled_executions WHERE status='running' AND expires<=?", (now.timestamp(),))]
        for row in rows:
            try:
                record = self.storage.result(row['analysis_id'])
            except SafeError:
                record = {'status': 'missing'}
            claim = {'slot': row['slot'], 'analysis_id': row['analysis_id'], 'attempt': row['attempt']}
            finished = record['status'] in ('completed', 'no_significant_findings')
            if finished and not research_gate.accepts(self.cfg, record['result']):
                self.journal.finish(claim, 'failed', research_gate.INCOMPLETE, now, self.cfg)
            elif finished:
                with self.storage.connection() as db:stored_input=db.execute('SELECT path FROM scheduled_inputs WHERE slot=?',(row['slot'],)).fetchone()
                prepared=self.cfg.model_copy(update={'market_catalog_path':Path(stored_input['path'])}) if stored_input else self.cfg
                await self.notify(prepared,row['analysis_id'],row['slot'])
                self.journal.finish(claim, 'completed', 'RECOVERED_PERSISTED_RESULT', now, self.cfg)
            else:
                with self.storage.connection() as db:
                    db.execute("UPDATE runs SET status='interrupted' WHERE id=? AND status='running'", (row['analysis_id'],))
                resumable = False
                try:
                    state = self.storage.checkpoint(row['analysis_id'], inspect=True)
                    resumable = state['status'] in ('running', 'RETRYABLE_FAILURE') and not state.get('resumed_by')
                except SafeError:
                    pass
                self.journal.finish(claim, 'interrupted' if resumable and row['attempt'] <= self.cfg.scheduler_recovery_attempts else 'failed', 'RUN_INTERRUPTED', now, self.cfg)

    async def recover_due(self):
        await self.reconcile()
        with self.storage.connection() as db:
            rows = [dict(r) for r in db.execute("SELECT * FROM scheduled_executions WHERE status IN ('retryable','interrupted') AND retry_after<=? AND attempt<=? ORDER BY updated LIMIT 3", (self.clock().timestamp(), self.cfg.scheduler_recovery_attempts))]
        return [await self.trigger(r['job_id'], datetime.fromtimestamp(r['scheduled'], timezone.utc), recover=True) for r in rows]


async def worker(cfg, fixture=False, stop=None, runner=execute, clock=utc_now, demonstrate_now=False):
    if not cfg.scheduler_enabled:
        raise SafeError('SCHEDULER_DISABLED')
    if cfg.scheduler_profile=='scheduled-live':
        from .scheduled_profiles import authorize_live
        authorize_live(cfg,clock())
    if not fixture and (cfg.market_snapshot_mode != 'authorized_development_export' or runner is execute and cfg.scheduler_profile not in ('scheduled-live','scheduled-research')):
        raise SafeError('PRODUCTION_SCHEDULER_NOT_APPROVED')
    flow = ScheduledWorkflow(cfg, runner=runner, clock=clock, fixture=fixture)
    if cfg.scheduler_profile in ('controlled-demo','scheduled-live','scheduled-research'):flow.validate_inputs()
    owner = str(uuid4())
    if not flow.journal.worker_lease(owner, clock()):
        raise SafeError('SCHEDULER_WORKER_ALREADY_RUNNING')
    missed = flow.journal.register(cfg, clock())
    flow.journal.worker_lease(owner, clock())
    stop, active = stop or asyncio.Event(), set()

    async def job(job_id=None):
        task = asyncio.current_task(); active.add(task)
        try:
            now = clock().astimezone(ZoneInfo(cfg.timezone))
            if fixture:
                # Preserve the original explicitly synthetic worker contract for
                # injected date jobs. The FS development workflow below never uses it.
                slot = 'scheduled-slot-' + now.strftime('%Y-%m-%dT%H:%M')
                if flow.storage.acquire(slot, owner, 172800):
                    await runner(cfg, storage=flow.storage, fixture=True, live_authorized=False)
            else:
                if job_id is None:
                    raise SafeError('SCHEDULED_JOB_NOT_CONFIGURED')
                hour, minute = (int(n) for n in job_id.removeprefix('rinainsight-').split(':'))
                due = now.replace(hour=hour, minute=minute, second=0, microsecond=0)
                await flow.trigger(job_id, due)
        except SafeError:
            pass
        finally:
            active.discard(task)

    async def heartbeat():
        # Independent of long-running recovery and retained during graceful drain.
        while not stop.is_set() or active:
            if cfg.scheduler_profile=='scheduled-live' and not stop.is_set():
                try:authorize_live(cfg,clock())
                except SafeError:stop.set()
            if not flow.journal.worker_lease(owner, clock()):
                stop.set(); return
            try:
                await asyncio.wait_for(stop.wait(), timeout=WORKER_HEARTBEAT_SECONDS)
                if active:
                    await asyncio.sleep(WORKER_HEARTBEAT_SECONDS)
            except TimeoutError:
                pass

    async def maintain():
        while not stop.is_set():
            if not active:
                task = asyncio.current_task(); active.add(task)
                try:
                    await flow.recover_due()
                    for ident, due in flow.journal.register(cfg, clock()):
                        await flow.trigger(ident, due)
                finally:
                    active.discard(task)
            try:
                await asyncio.wait_for(stop.wait(), timeout=10)
            except TimeoutError:
                pass

    scheduler = build_scheduler(cfg, job)
    loop, previous = asyncio.get_running_loop(), {}
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            previous[sig] = signal.getsignal(sig)
            signal.signal(sig, lambda *_: loop.call_soon_threadsafe(stop.set))
        except ValueError:
            pass
    if demonstrate_now:
        ident='rinainsight-supervised-'+str(uuid4())
        due=clock().replace(second=0,microsecond=0)
        with flow.storage.connection() as db:db.execute('INSERT INTO supervised_jobs VALUES(?,?,?)',(ident,due.astimezone(ZoneInfo(cfg.timezone)).strftime('%H:%M'),cfg.timezone))
        async def demonstrate():
            task=asyncio.current_task();active.add(task)
            try:await flow.trigger(ident,due)
            finally:active.discard(task)
        scheduler.add_job(demonstrate,'date',run_date=clock()+timedelta(seconds=2),id=ident,max_instances=1,misfire_grace_time=cfg.scheduler_misfire_grace_seconds)
    scheduler.start()
    maintenance = asyncio.create_task(maintain())
    pulse = asyncio.create_task(heartbeat())
    try:
        for ident, due in missed:
            await flow.trigger(ident, due)
        await stop.wait()
    finally:
        scheduler.pause()
        if active:
            _, pending = await asyncio.wait(active, timeout=cfg.agent_timeout_seconds + 70)
            for task in pending:
                task.cancel()
            await asyncio.gather(*pending, return_exceptions=True)
        maintenance.cancel(); await asyncio.gather(maintenance, return_exceptions=True)
        pulse.cancel(); await asyncio.gather(pulse, return_exceptions=True)
        scheduler.shutdown(wait=False)
        flow.journal.worker_lease(owner, clock(), release=True)
        for sig, handler in previous.items():
            signal.signal(sig, handler)
