"""No real keys, recipients or provider requests in this regression module."""
import asyncio
import hashlib
import json
import shutil
from datetime import datetime,timedelta,timezone
from pathlib import Path

import httpx
import pytest
from pydantic import SecretStr
from test_phase3b_fs_integration import seeded
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.notifications import Outcome,NotificationDispatcher
from tokorina_ai.market_intelligence.phase4_development import run_development,DevelopmentModel,DevelopmentWeb,development_url
from tokorina_ai.market_intelligence.agent import execute
from tokorina_ai.market_intelligence.catalog import Catalog
from tokorina_ai.market_intelligence.evidence import EvidenceStore
from tokorina_ai.market_intelligence.phase5_development import Clock
from tokorina_ai.market_intelligence.scheduler import ScheduleStore,ScheduledWorkflow,trigger_for,worker
from tokorina_ai.market_intelligence.scheduled_profiles import DAILY,authorize_live,live_settings,write_policy,provider_preflight,profile_settings
from tokorina_ai.market_intelligence.scheduled_delivery import digest_prefix,scheduled_digest
from tokorina_ai.market_intelligence.storage import Storage

@pytest.fixture(autouse=True)
def no_network(monkeypatch):
    async def denied(*args,**kwargs):raise AssertionError('No real provider request in scheduler regressions')
    monkeypatch.setattr(httpx.AsyncClient,'send',denied)

@pytest.fixture
def profile(seeded,tmp_path):
    seed,snapshot,_,cfg=seeded;runtime=tmp_path/'profile-runtime';runtime.mkdir();shutil.copytree(seed,runtime/'fs-data')
    (runtime/'runtime.json').write_text(json.dumps({'kind':'rinainsight-phase4-disposable-development','actual_store_data':False,'ai_service_token':'test-service-not-a-key'}))
    (runtime/'snapshot.json').write_text(snapshot.model_dump_json())
    now=datetime.now(timezone.utc);policy=runtime/'scheduled-demo-policy.json';write_policy(policy,now,now+timedelta(hours=24),'TEST-CONTROLLED-ONLY')
    return cfg.model_copy(update={'market_db_path':runtime/'advisory.sqlite3','scheduler_runtime':runtime,'scheduler_profile':'controlled-demo',
        'scheduler_enabled':True,'market_analysis_schedule':DAILY,'notification_policy_path':policy,'scheduler_consent_path':runtime/'scheduled-live-consent.json',
        'fonnte_target_phone':SecretStr('6280000000000'),'telegram_chat_id':SecretStr('1000000000')})

def next_due(cfg,now=None):
    now=now or datetime.now(timezone.utc)
    return min(trigger_for(cfg,t).get_next_fire_time(None,now+timedelta(minutes=1)) for t in cfg.market_analysis_schedule.split(','))
def ident(due):return 'rinainsight-'+due.strftime('%H:%M')
def live(cfg):
    cfg=cfg.model_copy(update={'scheduler_profile':'scheduled-live'})
    now=datetime.now(timezone.utc)
    cfg.scheduler_consent_path.write_text(json.dumps({'kind':'supervised-development-scheduler-consent','actual_store_data':False,'recipient_ownership_confirmed':True,
        'consent_reference':'EXPLICIT SYNTHETIC TEST CONSENT','valid_from':now.isoformat(),'valid_until':(now+timedelta(hours=24)).isoformat(),'schedule':DAILY,
        'recipients':{c:hashlib.sha256(getattr(cfg,n).get_secret_value().encode()).hexdigest() for c,n in [('fonnte','fonnte_target_phone'),('telegram','telegram_chat_id')]}}))
    return live_settings(cfg)
class FakeProvider:
    def __init__(self,status='accepted'):self.calls=[];self.status=status
    async def send(self,target,text):self.calls.append(text);return Outcome(self.status,'TEST_PROVIDER_'+self.status.upper())
def inputs(flow,slot):
    with flow.storage.connection() as db:row=db.execute('SELECT path FROM scheduled_inputs WHERE slot=?',(slot,)).fetchone()
    return flow.cfg.model_copy(update={'market_catalog_path':Path(row['path'])})

async def test_scheduled_digest_repeats_unchanged_valid_facts_once_per_new_slot_and_channel(profile):
    cfg=live(profile);clock=Clock(next_due(cfg));providers={'fonnte':FakeProvider(),'telegram':FakeProvider()}
    flow=ScheduledWorkflow(cfg,clock=clock,runner=run_development,providers=providers);flow.journal.register(cfg,clock())
    first=await flow.trigger(ident(clock()),clock());assert first['status']=='completed' and first['messages_sent']==2
    slot=flow.journal.slot_key(ident(clock()),clock());prepared=inputs(flow,slot)
    duplicate=await scheduled_digest(Storage(cfg.market_db_path),prepared,first['analysis_id'],slot,clock(),providers=providers)
    assert all(r['code']=='DUPLICATE_OR_PREVIOUSLY_AMBIGUOUS' for r in duplicate['notifications'].values())
    assert all(len(p.calls)==1 for p in providers.values())
    clock.now=next_due(cfg,clock());second=await flow.trigger(ident(clock()),clock())
    assert second['status']=='completed' and second['messages_sent']==2
    assert all(len(p.calls)==2 for p in providers.values())
    assert all('DEVELOPMENT TEST' in text and 'UJI DEVELOPMENT' in text for p in providers.values() for text in p.calls)
    assert len(flow.storage.rows('notifications'))==4

async def test_successful_no_change_summary_with_real_validated_sources_is_eligible(profile):
    cfg=live(profile);clock=Clock(next_due(cfg));providers={'fonnte':FakeProvider(),'telegram':FakeProvider()}
    async def no_changes(config,**kw):
        class NoChangeModel(DevelopmentModel):
            async def step(self,messages,tools):
                response=await super().step(messages,tools)
                for call in response['calls']:
                    if call['name']=='save_market_insight':call['arguments']={'market_summary':'DEVELOPMENT: tidak ada dampak relevan pada katalog.','relevant_events':[]}
                return response
        return await execute(config,**kw,llm=NoChangeModel(list(Catalog(config).products)),web=DevelopmentWeb(),evidence=EvidenceStore(config,url_validator=development_url))
    flow=ScheduledWorkflow(cfg,runner=no_changes,clock=clock,providers=providers);flow.journal.register(cfg,clock())
    result=await flow.trigger(ident(clock()),clock());assert result['status']=='completed',result
    assert result['messages_sent']==2
    assert 'Belum ada temuan signifikan' in providers['telegram'].calls[0]

async def test_no_evidence_never_creates_a_successful_digest(profile):
    cfg=live(profile);clock=Clock(next_due(cfg));providers={'fonnte':FakeProvider(),'telegram':FakeProvider()}
    async def missing(config,**kw):
        a,_=await run_development(config,**kw);a=a.model_copy(update={'run_status':'no_significant_findings','relevant_events':[],'product_recommendations':[],'sources':[]});kw['storage'].save(a);return a,{}
    flow=ScheduledWorkflow(cfg,runner=missing,clock=clock,providers=providers);flow.journal.register(cfg,clock())
    result=await flow.trigger(ident(clock()),clock());assert result['code']=='SCHEDULED_DIGEST_EVIDENCE_UNAVAILABLE';assert all(not p.calls for p in providers.values());assert not flow.storage.rows('notifications')

async def test_failed_analysis_never_invokes_dispatch_and_new_profile_does_not_auto_retry(profile):
    cfg=live(profile);clock=Clock(next_due(cfg));providers={'fonnte':FakeProvider(),'telegram':FakeProvider()}
    async def failed(config,**kw):raise SafeError('NVIDIA_TIMEOUT_OR_CONNECTION')
    flow=ScheduledWorkflow(cfg,runner=failed,clock=clock,providers=providers);flow.journal.register(cfg,clock())
    result=await flow.trigger(ident(clock()),clock());assert result['status']=='failed';assert not flow.storage.rows('notifications');assert all(not p.calls for p in providers.values())
    assert await flow.recover_due()==[]

async def test_unknown_channel_receipt_remains_reserved_and_other_channel_is_independent(profile):
    cfg=live(profile);clock=Clock(next_due(cfg));providers={'fonnte':FakeProvider('unknown'),'telegram':FakeProvider()}
    flow=ScheduledWorkflow(cfg,runner=run_development,clock=clock,providers=providers);flow.journal.register(cfg,clock())
    result=await flow.trigger(ident(clock()),clock());slot=flow.journal.slot_key(ident(clock()),clock())
    assert result['notifications']['fonnte']['status']=='unknown' and result['notifications']['telegram']['status']=='accepted'
    again=await scheduled_digest(Storage(cfg.market_db_path),inputs(flow,slot),result['analysis_id'],slot,clock(),providers=providers)
    assert all(v['status']=='skipped' for v in again['notifications'].values());assert all(len(p.calls)==1 for p in providers.values())

async def test_snapshot_refresh_is_read_only_and_a_new_immutable_snapshot_per_slot(profile):
    source=profile.scheduler_runtime/'fs-data/rina-development.sqlite3';before=source.read_bytes();clock=Clock(next_due(profile));flow=ScheduledWorkflow(profile,runner=run_development,clock=clock);flow.journal.register(profile,clock())
    a=await flow.trigger(ident(clock()),clock());assert a['status']=='completed';first=flow.storage.result(a['analysis_id'])['result']['catalogue_snapshot_id']
    clock.now=next_due(profile,clock());b=await flow.trigger(ident(clock()),clock());assert b['status']=='completed';assert first!=flow.storage.result(b['analysis_id'])['result']['catalogue_snapshot_id'];assert source.read_bytes()==before
    assert not flow.storage.rows('notifications')

@pytest.mark.parametrize('field,value',[('actual_store_data',True),('recipient_ownership_confirmed',False),('valid_until','2000-01-01T00:00:00+00:00')])
def test_live_consent_invalid_or_expired_blocks_before_worker(profile,field,value):
    cfg=live(profile);grant=json.loads(cfg.scheduler_consent_path.read_text());grant[field]=value;cfg.scheduler_consent_path.write_text(json.dumps(grant))
    with pytest.raises(SafeError,match='SCHEDULER_RECIPIENT_CONSENT'):authorize_live(cfg)

def test_changed_target_missing_consent_actual_store_or_disabled_flags_cannot_activate(profile):
    with pytest.raises(SafeError):authorize_live(profile.model_copy(update={'scheduler_profile':'scheduled-live'}))
    cfg=live(profile)
    for update in [{'telegram_chat_id':SecretStr('2000000000')},{'market_snapshot_mode':'actual_authorized'},{'dry_run':True},{'market_analysis_schedule':'07:00'},{'fonnte_recipient_allowlist':SecretStr('6299999999999')}]:
        with pytest.raises(SafeError):authorize_live(cfg.model_copy(update=update))

def test_monitoring_has_real_lease_only_channels_and_three_daily_titles(profile):
    cfg=live(profile);now=datetime.now(timezone.utc);journal=ScheduleStore(Storage(cfg.market_db_path));journal.register(cfg,now)
    assert not journal.state(now)['enabled'] and journal.state(now)['active_notification_channels']==[]
    journal.worker_lease('test-worker',now);assert journal.state(now)['enabled'];assert journal.state(now)['active_notification_channels']==['fonnte','telegram']
    assert journal.state(now)['daily_schedule']==['06:00','12:00','18:00'];assert journal.state(now)['next_scheduled_analysis']
    assert not journal.state(now+timedelta(seconds=31))['enabled'];assert not journal.state(now+timedelta(seconds=31))['active_notification_channels']
    assert 'Morning Market Insight' in digest_prefix('rinainsight-06:00@2026-12-19T23:00:00+00:00')
    assert 'Midday Market Update' in digest_prefix('rinainsight-12:00@2026-12-19T05:00:00+00:00')
    assert 'Evening Market Insight' in digest_prefix('rinainsight-18:00@2026-12-19T11:00:00+00:00')

async def test_actual_apscheduler_date_execution_preserves_daily_cron_and_releases_worker(profile):
    stop=asyncio.Event();task=asyncio.create_task(worker(profile,runner=run_development,stop=stop,demonstrate_now=True));journal=ScheduleStore(Storage(profile.market_db_path))
    try:
        for _ in range(80):
            await asyncio.sleep(.1)
            if any(r['status']=='completed' for r in journal.rows()):break
        assert journal.state()['enabled'];assert any(r['status']=='completed' for r in journal.rows());assert len(journal.state()['jobs'])==3
        with pytest.raises(SafeError,match='SCHEDULER_WORKER_ALREADY_RUNNING'):await worker(profile,runner=run_development,stop=asyncio.Event())
    finally:stop.set();await task
    assert not journal.state()['enabled'];assert not Storage(profile.market_db_path).rows('notifications')

async def test_real_provider_preflight_failure_has_no_synthetic_success_or_send(profile):
    result=await provider_preflight(profile)
    assert not result['passed'] and result['messages_sent']==0 and result['model_substitution'] is False
    assert result['providers']['nvidia']['status']=='blocked';assert not Storage(profile.market_db_path).rows('notifications')

def test_launcher_blocks_before_worker_on_failed_live_preflight(profile,monkeypatch):
    import sys
    from tokorina_ai.market_intelligence import scheduled_profiles as module
    cfg=live(profile).model_copy(update={'notification_enabled':False,'notification_consent_confirmed':False,'dry_run':True,'scheduler_enabled':False})
    monkeypatch.setattr(module,'profile_settings',lambda *args:cfg)
    async def blocked(*args):return {'passed':False,'providers':{'nvidia':{'status':'blocked'}},'messages_sent':0}
    async def forbidden(*args):raise AssertionError('Worker must not start after failed preflight')
    monkeypatch.setattr(module,'provider_preflight',blocked);monkeypatch.setattr(module,'run_worker',forbidden)
    monkeypatch.setattr(sys,'argv',['scheduler','worker','--runtime',str(cfg.scheduler_runtime),'--repo-root',str(Path(__file__).parents[2]),'--profile','scheduled-live'])
    with pytest.raises(SafeError,match='LIVE_PREFLIGHT_FAILED_NO_SCHEDULER_STARTED'):module.main()
    assert not ScheduleStore(Storage(cfg.market_db_path)).state()['enabled']

def test_invalid_local_policy_blocks_before_any_live_provider_preflight(profile,monkeypatch):
    import sys
    from tokorina_ai.market_intelligence import scheduled_profiles as module
    cfg=live(profile);raw=json.loads(cfg.notification_policy_path.read_text());raw['valid_until']='2000-01-01T00:00:00+00:00';cfg.notification_policy_path.write_text(json.dumps(raw))
    monkeypatch.setattr(module,'profile_settings',lambda *args:cfg)
    async def forbidden(*args):raise AssertionError('Invalid inputs must not consume live quota')
    monkeypatch.setattr(module,'provider_preflight',forbidden)
    monkeypatch.setattr(sys,'argv',['scheduler','worker','--runtime',str(cfg.scheduler_runtime),'--repo-root',str(Path(__file__).parents[2]),'--profile','scheduled-live'])
    with pytest.raises(SafeError,match='NOTIFICATION_POLICY_INVALID'):module.main()
