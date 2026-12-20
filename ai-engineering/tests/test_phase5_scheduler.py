"""Controlled FS development scheduler and policy; no provider quota or real recipients."""
import asyncio
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import pytest
from fastapi.testclient import TestClient

from test_phase3b_fs_integration import seeded
from tokorina_ai.market_intelligence.api import create_app
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.dashboard import latest
from tokorina_ai.market_intelligence.notification_policy import DecisionStore, NotificationPolicy, public_facts
from tokorina_ai.market_intelligence.phase4_development import run_development
from tokorina_ai.market_intelligence.phase5_development import Clock, ControlledRunner, prepare, demonstrate
from tokorina_ai.market_intelligence.scheduler import ScheduleStore, ScheduledWorkflow, build_scheduler, worker
from tokorina_ai.market_intelligence.storage import Storage

ROOT = Path(__file__).resolve().parents[2]


def policy(cfg, **updates):
    now = datetime.now(timezone.utc)
    value = {'contract_version':'rina-notification-policy-1.0','version':'DEVELOPMENT-test',
        'data_mode':'authorized_development_export','enabled':True,'approval_reference':'DEVELOPMENT ONLY',
        'reviewed_at':now.isoformat(),'valid_from':now.isoformat(),'valid_until':(now+timedelta(days=2)).isoformat(),
        'channels':['fonnte','telegram'],'modes':['material_change'],'minimum_change_rupiah':'1000',
        'delivery_windows':[{'start':'00:00','end':'23:59'}],**updates}
    path=cfg.market_db_path.parent/'notification-policy.json'
    path.write_text(json.dumps(value))
    return cfg.model_copy(update={'notification_policy_path':path})


@pytest.fixture
def setup_flow(seeded):
    *_,cfg=seeded
    cfg=policy(cfg)
    now=datetime.now(timezone.utc).replace(second=0,microsecond=0)+timedelta(minutes=2)
    clock=Clock(now)
    times=','.join(sorted((now+timedelta(minutes=i)).astimezone(ZoneInfo('Asia/Jakarta')).strftime('%H:%M') for i in range(3)))
    cfg=cfg.model_copy(update={'scheduler_enabled':True,'market_analysis_schedule':times,
        'scheduler_recovery_attempts':1,'scheduler_recovery_delay_seconds':1})
    runner=ControlledRunner();flow=ScheduledWorkflow(cfg,runner=runner,clock=clock)
    flow.journal.register(cfg,clock())
    return cfg,clock,runner,flow


def job_id(at):return 'rinainsight-'+at.astimezone(ZoneInfo('Asia/Jakarta')).strftime('%H:%M')


def test_timezone_normalization_and_persistent_identity(cfg):
    cfg=type(cfg).model_validate(cfg.model_dump()|{'market_analysis_schedule':'18:00,6:0,06:00,12:00'})
    assert cfg.market_analysis_schedule=='06:00,12:00,18:00'
    now=datetime(2026,12,18,22,0,tzinfo=timezone.utc)
    schedule=build_scheduler(cfg,lambda:None)
    fires=sorted(job.trigger.get_next_fire_time(None,now) for job in schedule.get_jobs())
    assert fires[0].hour==6 and fires[0].day==19 and fires[0].utcoffset().total_seconds()==25200
    store=ScheduleStore(Storage(cfg.market_db_path));store.register(cfg,now)
    before=store.state(now)['jobs'];ScheduleStore(Storage(cfg.market_db_path)).register(cfg,now)
    assert store.state(now)['jobs']==before and len(before)==3
    assert store.state(now)['next_scheduled_analysis'] is None


async def test_completed_job_drives_preview_then_identical_run_is_suppressed(setup_flow):
    cfg,clock,runner,flow=setup_flow
    first=await flow.trigger(job_id(clock()),clock())
    assert first['status']=='completed' and all(d['eligible'] for d in first['decisions'])
    assert all(d['eligible_product_count']==2 for d in first['decisions'])
    assert 'Rp82.000' in first['notification_previews']['fonnte']
    before=runner.calls
    same=await ScheduledWorkflow(cfg,runner=runner,clock=clock).trigger(job_id(clock()),clock())
    assert same['code']=='DUPLICATE_SCHEDULED_SLOT' and runner.calls==before
    clock.now+=timedelta(minutes=1)
    second=await flow.trigger(job_id(clock()),clock())
    assert not any(d['eligible'] for d in second['decisions']) and second['notification_previews']=={}
    assert flow.storage.rows('notifications')==[]


@pytest.mark.parametrize('scenario,code',[('provider503','NVIDIA_UNAVAILABLE'),('timeout','NVIDIA_TIMEOUT_OR_CONNECTION')])
async def test_provider_failure_bounded_resume_preserves_failed_parent(setup_flow,scenario,code):
    cfg,clock,runner,flow=setup_flow
    successful,_=await run_development(cfg.model_copy(update={'scheduler_enabled':False}))
    runner.scenario=scenario
    result=await flow.trigger(job_id(clock()),clock())
    assert result['status']=='retryable' and result['code']==code
    assert latest(flow.storage)['analysis']['analysis_id']==successful.analysis_id
    assert await flow.recover_due()==[]
    runner.scenario='success';clock.now+=timedelta(seconds=2)
    resumed=(await flow.recover_due())[0]
    assert resumed['status']=='completed' and resumed['analysis_id']!=result['analysis_id']
    assert flow.storage.result(result['analysis_id'])['status']=='failed'
    assert flow.storage.checkpoint(resumed['analysis_id'],inspect=True)['resume_count']==1
    assert await flow.recover_due()==[] and flow.storage.rows('notifications')==[]


@pytest.mark.parametrize('code',['TOKEN_BUDGET_EXHAUSTED','WEB_REQUEST_BUDGET_EXHAUSTED','DRAFT_REQUIRED','INVALID_EVIDENCE'])
async def test_permanent_failure_never_loops_or_notifies(setup_flow,code):
    cfg,clock,runner,flow=setup_flow
    async def fail(*args,**kwargs):raise SafeError(code)
    flow.runner=fail
    result=await flow.trigger(job_id(clock()),clock())
    assert result['status']=='failed' and result['code']==code
    clock.now+=timedelta(minutes=1)
    assert await flow.recover_due()==[]
    assert DecisionStore(flow.storage).latest()==[] and flow.storage.rows('notifications')==[]


@pytest.mark.parametrize('condition',['stale','missing','unauthorized','policy_missing','policy_stale','actual_store'])
async def test_input_gates_block_before_controlled_runner(setup_flow,condition):
    cfg,clock,runner,flow=setup_flow
    if condition=='stale':
        clock.now+=timedelta(days=1)
    elif condition=='missing':cfg=cfg.model_copy(update={'market_catalog_path':cfg.market_catalog_path.parent/'absent.json'})
    elif condition=='unauthorized':cfg=cfg.model_copy(update={'market_catalog_authorized':False})
    elif condition=='policy_missing':cfg=cfg.model_copy(update={'market_pricing_policy_authorized':False})
    elif condition=='policy_stale':
        value=json.loads(cfg.market_pricing_policy_path.read_text());value['valid_until']='2020-01-01T00:00:00Z';cfg.market_pricing_policy_path.write_text(json.dumps(value))
    else:cfg=cfg.model_copy(update={'market_snapshot_mode':'actual_authorized'})
    flow.cfg=cfg
    value=await flow.trigger(job_id(clock()),clock())
    assert value['status']=='blocked' and runner.calls==0
    if condition=='stale':assert value['code']=='SNAPSHOT_STALE_OR_FUTURE'
    assert DecisionStore(flow.storage).latest()==[]


async def test_overlap_and_worker_singleton_are_cross_instance(setup_flow):
    cfg,clock,runner,flow=setup_flow
    runner.entered,runner.release=asyncio.Event(),asyncio.Event()
    due=clock();task=asyncio.create_task(flow.trigger(job_id(due),due));await runner.entered.wait()
    duplicate=await ScheduledWorkflow(cfg,runner=runner,clock=clock).trigger(job_id(due),due)
    assert duplicate['code']=='DUPLICATE_SCHEDULED_SLOT'
    clock.now+=timedelta(minutes=1)
    overlap=await ScheduledWorkflow(cfg,runner=runner,clock=clock).trigger(job_id(clock()),clock())
    assert overlap['code']=='OVERLAPPING_EXECUTION'
    runner.release.set();assert (await task)['status']=='completed'
    assert runner.calls==1
    assert flow.journal.worker_lease('worker-one',clock())
    assert not ScheduleStore(flow.storage).worker_lease('worker-two',clock())
    clock.now+=timedelta(seconds=31)
    assert not flow.journal.state(clock())['enabled']
    assert flow.journal.worker_lease('worker-two',clock())
    flow.journal.worker_lease('worker-two',clock(),release=True)


def test_missed_runs_coalesce_and_recent_miss_is_eligible(setup_flow):
    cfg,clock,runner,flow=setup_flow
    due=clock()
    clock.now+=timedelta(seconds=30)
    missed=flow.journal.register(cfg,clock())
    assert len(missed)==1 and missed[0][1]==due
    clock.now+=timedelta(hours=3)
    assert flow.journal.register(cfg,clock())==[]
    assert any(row['status']=='missed' for row in flow.journal.rows())


async def test_restart_reconciles_saved_result_without_new_analysis(setup_flow):
    cfg,clock,runner,flow=setup_flow
    claim,_=flow.journal.claim(cfg,job_id(clock()),clock(),clock())
    analysis,_=await runner(cfg,storage=flow.storage,run_id=claim['analysis_id'])
    clock.now+=timedelta(seconds=cfg.agent_timeout_seconds+151)
    await ScheduledWorkflow(cfg,runner=runner,clock=clock).reconcile()
    assert runner.calls==1 and flow.journal.rows()[0]['code']=='RECOVERED_PERSISTED_RESULT'
    assert flow.journal.rows()[0]['analysis_id']==analysis.analysis_id
    assert await flow.recover_due()==[]


async def test_notification_policy_review_thresholds_channels_and_windows(seeded):
    *_,cfg=seeded
    a,_=await run_development(cfg);now=datetime.now(timezone.utc)+timedelta(seconds=1)
    cfg=policy(cfg,channels=['telegram'],delivery_windows=[{'start':'22:00','end':'04:00'}])
    store=Storage(cfg.market_db_path);decisions=DecisionStore(store)
    midday=now.astimezone(ZoneInfo('Asia/Jakarta')).replace(hour=12,minute=0)
    # Keep policy valid while selecting a same-day approved test clock.
    if midday<now:midday+=timedelta(days=1)
    result=await decisions.process(cfg,a.analysis_id,midday)
    assert result['decisions'][0]['reasons']==['OUTSIDE_APPROVED_WINDOW']
    cfg=policy(cfg,channels=['telegram'],minimum_change_rupiah='10000')
    result=await decisions.process(cfg,a.analysis_id,now)
    assert len(result['decisions'])==1 and not result['decisions'][0]['eligible']
    cfg=policy(cfg,channels=['telegram'],minimum_change_rupiah=None,minimum_change_percent='3')
    result=await decisions.process(cfg,a.analysis_id,now)
    assert result['decisions'][0]['eligible'] and set(result['notification_previews'])=={'telegram'}
    # Previews do not enroll or send to either channel; eligibility is Telegram-only.
    assert store.rows('notifications')==[]
    with pytest.raises(SafeError,match='DRY_RUN'):
        await decisions.process(cfg.model_copy(update={'notification_consent_confirmed':True}),a.analysis_id,now)


async def test_daily_digest_is_explicit_once_per_local_day(seeded):
    *_,cfg=seeded
    a,_=await run_development(cfg);cfg=policy(cfg,modes=['daily_digest'],channels=['fonnte'])
    now=datetime.now(timezone.utc)+timedelta(seconds=1);decisions=DecisionStore(Storage(cfg.market_db_path))
    first=await decisions.process(cfg,a.analysis_id,now)
    assert first['decisions'][0]['eligible'] and 'DAILY_DIGEST' in first['decisions'][0]['reasons']
    assert not (await decisions.process(cfg,a.analysis_id,now+timedelta(seconds=1)))['decisions'][0]['eligible']


async def test_insufficient_evidence_abstains_and_policy_default_is_disabled(seeded):
    *_,cfg=seeded
    a,_=await run_development(cfg.model_copy(update={'market_pricing_policy_authorized':False}))
    assert all(r.recommended_selling_price is None for r in a.product_recommendations)
    decisions=DecisionStore(Storage(cfg.market_db_path));now=datetime.now(timezone.utc)+timedelta(seconds=1)
    assert all(d['reasons']==['POLICY_NOT_CONFIGURED'] for d in (await decisions.process(cfg,a.analysis_id,now))['decisions'])
    cfg=policy(cfg)
    assert all(d['reasons']==['INSUFFICIENT_EVIDENCE'] and not d['eligible'] for d in (await decisions.process(cfg,a.analysis_id,now))['decisions'])


async def test_monitoring_endpoint_is_private_and_sanitized(setup_flow):
    cfg,clock,runner,flow=setup_flow
    await flow.trigger(job_id(clock()),clock())
    with TestClient(create_app(cfg)) as client:
        url='/api/v1/market-intelligence/dashboard/monitoring'
        assert client.get(url).status_code==401
        result=client.get(url,headers={'X-Service-Token':cfg.ai_service_token.get_secret_value()})
        assert result.status_code==200
        data=result.json();assert not data['enabled'] and not data['production_activation_allowed']
        for secret in ['current_acquisition_cost','estimated_new_acquisition_cost','SUP-DEV-001','68250',cfg.ai_service_token.get_secret_value()]:assert secret not in result.text


async def test_explicit_disabled_and_production_worker_gates(cfg):
    with pytest.raises(SafeError,match='SCHEDULER_DISABLED'):await worker(cfg)
    with pytest.raises(SafeError,match='PRODUCTION_SCHEDULER_NOT_APPROVED'):
        await worker(cfg.model_copy(update={'scheduler_enabled':True,'market_snapshot_mode':'actual_authorized'}))


async def test_reproducible_complete_cases_a_to_g(tmp_path):
    runtime=tmp_path/'private-runtime';await asyncio.to_thread(prepare,ROOT,runtime)
    result=await demonstrate(runtime)
    assert result['messages_sent']==result['external_api_calls']==0
    assert result['source_fs_database_unchanged'] and not result['monitoring']['enabled']
    assert result['cases']['C']['status']=='completed'
    assert result['cases']['F_persisted_recovery']['additional_model_executions']==0
    assert all(row['clock_mode']=='controlled_development' for row in result['monitoring']['execution_history'])
    assert result['monitoring']['last_completed_analysis']['clock_mode']=='controlled_development'


def test_missing_review_or_materiality_does_not_become_production_default(cfg):
    cfg=policy(cfg);raw=json.loads(cfg.notification_policy_path.read_text())
    raw.pop('minimum_change_rupiah')
    with pytest.raises(ValueError):NotificationPolicy.model_validate(raw)
    assert cfg.nvidia_model=='moonshotai/kimi-k3.1-pro'


async def test_exhausted_recovery_is_finite(setup_flow):
    cfg,clock,runner,flow=setup_flow
    runner.scenario='provider503'
    first=await flow.trigger(job_id(clock()),clock())
    assert first['status']=='retryable'
    clock.now+=timedelta(seconds=2)
    assert (await flow.recover_due())[0]['status']=='failed'
    clock.now+=timedelta(seconds=2)
    assert await flow.recover_due()==[] and runner.calls==2


async def test_interrupted_analysis_resumes_existing_checkpoint_with_no_duplicate_notification(setup_flow):
    from tokorina_ai.market_intelligence.agent import execute
    from tokorina_ai.market_intelligence.catalog import Catalog
    from tokorina_ai.market_intelligence.evidence import EvidenceStore
    from tokorina_ai.market_intelligence.phase4_development import DevelopmentModel,DevelopmentWeb,development_url
    cfg,clock,runner,flow=setup_flow
    entered=asyncio.Event()
    class InterruptedModel(DevelopmentModel):
        async def step(self,*args):
            if self.turn==1:
                entered.set();await asyncio.Event().wait()
            return await super().step(*args)
    async def interrupted(settings,**kwargs):
        return await execute(settings,storage=kwargs['storage'],run_id=kwargs['run_id'],
            llm=InterruptedModel(list(Catalog(settings).products)),web=DevelopmentWeb(),
            evidence=EvidenceStore(settings,url_validator=development_url))
    flow.runner=interrupted
    task=asyncio.create_task(flow.trigger(job_id(clock()),clock()))
    await asyncio.wait_for(entered.wait(),5);task.cancel()
    with pytest.raises(asyncio.CancelledError):await task
    original=flow.journal.rows()[0]
    assert original['status']=='interrupted' and original['code']=='RUN_INTERRUPTED'
    flow.runner=runner;clock.now+=timedelta(seconds=2)
    child=(await flow.recover_due())[0]
    assert child['status']=='completed'
    assert flow.storage.checkpoint(child['analysis_id'],inspect=True)['resumed_from']==original['analysis_id']
    assert flow.storage.result(original['analysis_id'])['status']=='failed'
    assert flow.storage.rows('notifications')==[]


async def test_heartbeat_continues_during_long_recovery_work(setup_flow,monkeypatch):
    from tokorina_ai.market_intelligence import scheduler as module
    cfg,clock,runner,flow=setup_flow
    # Shorten only the test clock interval/lease, not production limits.
    monkeypatch.setattr(module,'WORKER_HEARTBEAT_SECONDS',.02)
    monkeypatch.setattr(module,'WORKER_LEASE_SECONDS',.12)
    entered,release,stop=asyncio.Event(),asyncio.Event(),asyncio.Event()
    original=module.ScheduledWorkflow.recover_due
    async def prolonged(self):
        entered.set();await release.wait()
        return await original(self)
    monkeypatch.setattr(module.ScheduledWorkflow,'recover_due',prolonged)
    cfg=cfg.model_copy(update={'market_analysis_schedule':'06:00,12:00,18:00'})
    task=asyncio.create_task(module.worker(cfg,runner=run_development,stop=stop))
    await asyncio.wait_for(entered.wait(),2)
    try:
        await asyncio.sleep(.25)  # Exceeds the test lease while maintenance remains blocked.
        assert ScheduleStore(flow.storage).state()['enabled'] is True
    finally:
        release.set();stop.set();await asyncio.wait_for(task,3)
    assert ScheduleStore(flow.storage).state()['enabled'] is False
