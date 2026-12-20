"""Offline fault injection; no network or notifications."""
import asyncio
import copy
import json
from datetime import datetime, timedelta, timezone

import httpx
import pytest

from tokorina_ai.market_intelligence.agent import execute
from tokorina_ai.market_intelligence.catalog import Catalog
from tokorina_ai.market_intelligence.clients import TavilyClient
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.evidence import EvidenceStore
from tokorina_ai.market_intelligence.fixtures import URL, EXCERPT, fixture_url
from tokorina_ai.market_intelligence.recovery import RunSession, identity
from tokorina_ai.market_intelligence.retry import retry_delay
from tokorina_ai.market_intelligence.storage import Storage
from tokorina_ai.market_intelligence.stored_notifications import load_completed_analysis
from test_clients import completion, nvidia


class Web:
    def __init__(self):
        self.calls=0

    async def search(self,query,kind):
        self.calls+=1
        return [{'url':URL,'title':'SYNTHETIC recovery evidence','content':EXCERPT,
                 'published_date':datetime.now(timezone.utc).isoformat()}]

    async def extract(self,source,evidence):
        self.calls+=1
        return await evidence.replace_extract(source.id,EXCERPT)


def call(name,args):
    body=completion({'role':'assistant','content':None,'reasoning_content':'DO_NOT_PERSIST_PRIVATE_REASONING',
        'tool_calls':[{'id':'safe-call','type':'function','function':{'name':name,'arguments':json.dumps(args)}}]})
    body['choices'][0]['finish_reason']='tool_calls'
    return httpx.Response(200,json=body)


def scripted(cfg,actions):
    actions=iter(actions)
    def handler(request):
        action=next(actions)
        if action==503:
            return httpx.Response(503,json={'error':{'message':'PRIVATE_PROVIDER_BODY'}})
        if action==401:
            return httpx.Response(401,json={'error':{'message':'PRIVATE_AUTH_BODY'}})
        if action=='timeout':
            raise httpx.ReadTimeout('PRIVATE_TIMEOUT',request=request)
        if callable(action):
            return action(request)
        return call(*action)
    return nvidia(cfg,handler)


def deps(cfg):
    return dict(storage=Storage(cfg.market_db_path),web=Web(),evidence=EvidenceStore(cfg,url_validator=fixture_url))


async def fail_run(cfg,actions):
    cfg=cfg.model_copy(update={'provider_retry_attempts':1})
    d=deps(cfg)
    client=scripted(cfg,actions)
    try:
        with pytest.raises(SafeError):
            await execute(cfg,fixture=True,llm=client,**d)
    finally:
        await client.close()
    run=d['storage'].runs()[0]['id']
    return cfg,d,run


SEARCH=('search_news',{'query':'semen Indonesia'})
SAVE=('save_market_insight',{'market_summary':'SYNTHETIC: hasil tidak signifikan; bukan riset live.','relevant_events':[]})


@pytest.mark.parametrize('point',[0,1,2])
async def test_failure_stages_and_no_private_reasoning(cfg,point):
    import hashlib
    source_id=hashlib.sha256(URL.encode()).hexdigest()[:20]
    actions=[SEARCH,('read_article',{'source_id':source_id})][:point]+[503]
    cfg,d,run=await fail_run(cfg,actions)
    state=d['storage'].checkpoint(run)
    expected=['SEARCH_PLANNED','SEARCH_RESULTS_STORED','EVIDENCE_EXTRACTED'][point]
    assert state['completed_stages'][-1]==expected
    assert state['status']=='RETRYABLE_FAILURE'
    assert state['failure']['resume_eligible']
    assert state['model_calls']==point+1
    assert state['reserved_unknown_tokens']>0
    raw=json.dumps(state)+json.dumps(d['storage'].result(run))
    assert 'DO_NOT_PERSIST_PRIVATE_REASONING' not in raw
    assert 'PRIVATE_PROVIDER_BODY' not in raw
    with pytest.raises(SafeError,match='NOT_COMPLETED'):
        load_completed_analysis(d['storage'],run,cfg,fixture=True)
    assert d['storage'].rows('notifications')==[]


async def test_resume_reuses_completed_search_and_preserves_failed_parent(cfg):
    import hashlib
    source_id=hashlib.sha256(URL.encode()).hexdigest()[:20]
    cfg,d,parent=await fail_run(cfg,[SEARCH,503])
    fresh=deps(cfg)
    client=scripted(cfg,[SEARCH,('read_article',{'source_id':source_id}),SAVE])
    try:
        analysis,_=await execute(cfg,fixture=True,resume_id=parent,llm=client,**fresh)
    finally:
        await client.close()
    assert d['storage'].result(parent)['status']=='failed'
    assert analysis.run_status=='no_significant_findings'
    child=d['storage'].checkpoint(analysis.analysis_id)
    assert child['resume_count']==1 and child['resumed_from']==parent
    assert child['model_calls']==5  # 2 original + 3 resumed model requests.
    assert fresh['web'].calls==1 and d['web'].calls==1  # Only new extraction.
    assert child['completed_stages'][-1]=='ANALYSIS_COMPLETED'
    assert d['storage'].rows('notifications')==[]
    with pytest.raises(SafeError,match='ALREADY_RESUMED'):
        d['storage'].checkpoint(parent)
    assert d['storage'].checkpoint(parent,inspect=True)['resumed_by']==analysis.analysis_id


async def test_timeout_after_extract_then_recovery_needs_no_web(cfg):
    import hashlib
    source_id=hashlib.sha256(URL.encode()).hexdigest()[:20]
    cfg,d,parent=await fail_run(cfg,[SEARCH,('read_article',{'source_id':source_id}),'timeout'])
    assert d['storage'].result(parent)['result']['code']=='NVIDIA_TIMEOUT_OR_CONNECTION'
    fresh=deps(cfg);client=scripted(cfg,[SAVE])
    try:
        analysis,_=await execute(cfg,fixture=True,resume_id=parent,llm=client,**fresh)
    finally:
        await client.close()
    assert fresh['web'].calls==0 and analysis.sources[0].extraction_status=='extracted'


@pytest.mark.parametrize('change', ['catalogue','snapshot_id','snapshot_version','policy','model','schema','stale','evidence','permanent','deadline'])
async def test_reject_incompatible_or_invalid_checkpoints(cfg,change,monkeypatch):
    cfg,d,parent=await fail_run(cfg,[SEARCH,503])
    state=d['storage'].checkpoint(parent)
    expected='INCOMPATIBLE'
    if change in ('catalogue','snapshot_id','snapshot_version'):
        import tokorina_ai.market_intelligence.agent as module
        original=Catalog(cfg,True)
        if change=='catalogue':original.products['SYN-CEMENT-01'].retail_price+=1
        elif change=='snapshot_id':original.snapshot_id='DIFFERENT-SNAPSHOT-SAME-CONTENTS'
        else:original.snapshot_version='DIFFERENT-VERSION-SAME-CONTENTS'
        monkeypatch.setattr(module,'Catalog',lambda *a:original)
    elif change=='policy':
        cfg=cfg.model_copy(update={'pricing_rounding':1000})
    elif change=='model':
        cfg=cfg.model_copy(update={'nvidia_model':'incompatible-model'})
    elif change=='schema':
        state['schema']='incompatible'
    elif change=='stale':
        state['analysis_time']=(datetime.now(timezone.utc)-timedelta(hours=2)).isoformat();expected='STALE'
    elif change=='evidence':
        state['sources'][0]['supporting_evidence']='CORRUPTED';expected='EVIDENCE_INVALID'
    elif change=='permanent':
        state['status']='PERMANENT_FAILURE';expected='NOT_RESUMABLE'
    elif change=='deadline':
        state['active_seconds']=cfg.agent_timeout_seconds;expected='RESUME_BUDGET'
    d['storage'].save_checkpoint(parent,state)
    client=scripted(cfg,[])
    try:
        with pytest.raises(SafeError,match=expected):
            await execute(cfg,fixture=True,resume_id=parent,llm=client,**deps(cfg))
        assert client.usage['requests']==0
    finally:
        await client.close()
    assert len(d['storage'].runs())==1


async def test_permanent_provider_error_is_not_retried_or_resumable(cfg):
    cfg,d,parent=await fail_run(cfg,[401])
    state=d['storage'].checkpoint(parent)
    assert state['status']=='PERMANENT_FAILURE'
    assert state['model_calls']==1 and not state['failure']['resume_eligible']


async def test_concurrent_resume_lease_and_duplicate_claim(cfg):
    cfg,d,parent=await fail_run(cfg,[503])
    assert d['storage'].acquire('analysis','other-owner',60)
    try:
        with pytest.raises(SafeError,match='ALREADY_RUNNING'):
            await execute(cfg,fixture=True,resume_id=parent,**deps(cfg))
    finally:
        d['storage'].release('analysis','other-owner')
    original=d['storage'].checkpoint(parent)
    child=copy.deepcopy(original);child['resume_count']+=1
    d['storage'].claim_resume(parent,'child-test',original,child)
    with pytest.raises(SafeError,match='ALREADY_RESUMED_OR_CHANGED'):
        d['storage'].claim_resume(parent,'duplicate-test',original,child)
    assert len(d['storage'].runs())==2


def test_checkpoint_write_rollback_and_digest(cfg,monkeypatch):
    store=Storage(cfg.market_db_path);store.start('root')
    state={'schema':'test','completed_stages':[]}
    store.save_checkpoint('root',state)
    with store.connection() as db:
        db.execute("UPDATE checkpoints SET state='{}' WHERE run_id='root'")
    with pytest.raises(SafeError,match='INTEGRITY'):
        store.checkpoint('root')
    with pytest.raises(SafeError,match='INVALID_CHECKPOINT'):
        store.save_checkpoint('root',{'reasoning_content':'NEVER_STORE'})


async def test_atomic_analysis_save_failure_never_claims_completed_stage(cfg,monkeypatch):
    d=deps(cfg);client=scripted(cfg,[SEARCH,SAVE])
    original=d['storage']._checkpoint_write
    def interrupted(db,run,state):
        if state['status']=='completed':
            raise RuntimeError('SIMULATED_DISK_INTERRUPTION')
        original(db,run,state)
    monkeypatch.setattr(d['storage'],'_checkpoint_write',interrupted)
    try:
        with pytest.raises(SafeError,match='RUN_FAILED'):
            await execute(cfg,fixture=True,llm=client,**d)
    finally:
        await client.close()
    run=d['storage'].runs()[0]['id']
    assert d['storage'].result(run)['status']=='failed'
    assert 'ANALYSIS_COMPLETED' not in d['storage'].checkpoint(run)['completed_stages']
    assert d['storage'].rows('events',run)==[]


def session(cfg):
    store=Storage(cfg.market_db_path);store.start('budget')
    return RunSession(store,'budget',cfg,identity(Catalog(cfg,True),cfg,None))


def test_cumulative_budget_and_circuit_survive_new_session(cfg):
    cfg=cfg.model_copy(update={'agent_max_tokens':850,'provider_circuit_threshold':1})
    s=session(cfg)
    s.before_model_request([{'role':'user','content':'test'}],400)
    s.model_failed(True)
    restored=RunSession(s.store,'budget',cfg,s.state['identity'],s.store.checkpoint('budget'))
    with pytest.raises(SafeError,match='CIRCUIT_OPEN'):
        restored.before_model_request([],400)
    restored.state['open_until']=0
    restored.before_model_request([],400);restored.model_failed(True)
    restored.state['open_until']=0
    with pytest.raises(SafeError,match='TOKEN_BUDGET'):
        restored.before_model_request([],400)
    assert restored.state['tokens_reported']==0 and restored.state['unknown_requests']==2


def test_web_and_model_call_budgets(cfg):
    cfg=cfg.model_copy(update={'agent_max_search_calls':1,'agent_max_model_calls':1,'agent_max_web_requests':1})
    s=session(cfg)
    s.before_web_operation();s.before_web_request()
    with pytest.raises(SafeError,match='SEARCH_BUDGET'):s.before_web_operation()
    with pytest.raises(SafeError,match='WEB_REQUEST_BUDGET'):s.before_web_request()
    s.before_model_request([],100);s.model_succeeded(50)
    with pytest.raises(SafeError,match='MODEL_CALL_BUDGET'):s.before_model_request([],100)


@pytest.mark.parametrize('header', ['1','Fri, 18 Dec 2026 00:00:01 GMT'])
def test_retry_after_numeric_and_date(header):
    assert retry_delay(0,header,30,datetime(2026,12,18,tzinfo=timezone.utc))>=1
    assert retry_delay(0,'300',30) is None


async def test_cache_integrity_configuration_and_persistence(cfg):
    calls=[]
    def handler(request):
        calls.append(request)
        return httpx.Response(200,json={'results':[{'url':URL,'title':'SYNTHETIC','content':EXCERPT,'published_date':datetime.now(timezone.utc).isoformat()}]})
    store=Storage(cfg.market_db_path)
    client=TavilyClient(cfg,http=httpx.AsyncClient(transport=httpx.MockTransport(handler)),cache_store=store)
    await client.search('semen Indonesia')
    other=TavilyClient(cfg,http=httpx.AsyncClient(transport=httpx.MockTransport(handler)),cache_store=store)
    await other.search('semen Indonesia')
    assert len(calls)==1 and other.calls==0
    for entry in client.cache.values():
        entry['digest']='invalid'
    await client.search('semen Indonesia')
    assert len(calls)==2
    changed=TavilyClient(cfg.model_copy(update={'news_lookback_days':6}),http=httpx.AsyncClient(transport=httpx.MockTransport(handler)),cache_store=store)
    await changed.search('semen Indonesia')
    assert len(calls)==3
    await client.close();await other.close();await changed.close()


async def test_final_analysis_failure_preserves_extracted_checkpoint(cfg):
    import hashlib
    source=hashlib.sha256(URL.encode()).hexdigest()[:20]
    cfg,d,run=await fail_run(cfg,[SEARCH,('read_article',{'source_id':source}),503])
    assert d['storage'].checkpoint(run)['completed_stages'][-1]=='EVIDENCE_EXTRACTED'
    assert d['storage'].rows('sources',run)[0]['extraction_status']=='extracted'


async def test_model_budget_cannot_reset_on_resume(cfg):
    cfg=cfg.model_copy(update={'agent_max_model_calls':2})
    cfg,d,run=await fail_run(cfg,[SEARCH,503])
    client=scripted(cfg,[])
    try:
        with pytest.raises(SafeError,match='RESUME_BUDGET'):
            await execute(cfg,fixture=True,resume_id=run,llm=client,**deps(cfg))
    finally:
        await client.close()
    assert len(d['storage'].runs())==1
    assert not d['storage'].checkpoint(run)['failure']['resume_eligible']
    assert d['storage'].result(run)['status']=='failed'


async def test_overall_timeout_saves_partial_progress(cfg):
    cfg=cfg.model_copy(update={'agent_timeout_seconds':1,'provider_retry_attempts':1})
    count=0
    from test_clients import nvidia
    async def handler(request):
        nonlocal count
        count+=1
        if count==1:return call(*SEARCH)
        await asyncio.sleep(2)
        return call(*SAVE)
    client=nvidia(cfg,handler);d=deps(cfg)
    try:
        with pytest.raises(SafeError,match='RUN_TIMEOUT'):
            await execute(cfg,fixture=True,llm=client,**d)
    finally:
        await client.close()
    run=d['storage'].runs()[0]['id'];state=d['storage'].checkpoint(run)
    assert state['sources'] and state['status']=='PERMANENT_FAILURE'
    assert state['unknown_requests']==1 and not state['failure']['resume_eligible']


async def test_cancelled_attempt_is_retryable_and_preserved(cfg):
    d=deps(cfg)
    async def handler(request):raise asyncio.CancelledError()
    client=nvidia(cfg,handler)
    try:
        with pytest.raises(asyncio.CancelledError):
            await execute(cfg,fixture=True,llm=client,**d)
    finally:
        await client.close()
    run=d['storage'].runs()[0]['id']
    assert d['storage'].checkpoint(run)['failure']['code']=='RUN_INTERRUPTED'
    assert d['storage'].result(run)['status']=='failed'


async def test_incomplete_result_cannot_dispatch_even_with_live_flags(cfg):
    from tokorina_ai.market_intelligence.notifications import NotificationDispatcher
    from tokorina_ai.market_intelligence.schemas import Analysis
    analysis=Analysis(analysis_id='incomplete',analysis_timestamp=datetime.now(timezone.utc),timezone='Asia/Jakarta',
        run_status='failed',catalog_mode='synthetic_fixture',market_summary='INCOMPLETE',news_analyzed_count=0,
        sources=[],relevant_events=[],product_recommendations=[],limitations=[],tool_activity=[],usage={})
    cfg=cfg.model_copy(update={'notification_enabled':True,'notification_consent_confirmed':True,'dry_run':False})
    store=Storage(cfg.market_db_path)
    class NoSend:
        async def send(self,*a):raise AssertionError('must never send')
    dispatcher=NotificationDispatcher(cfg,store,providers={'fonnte':NoSend(),'telegram':NoSend()})
    result=await dispatcher.dispatch(analysis,'both',True)
    assert all(v['code']=='ANALYSIS_NOT_COMPLETED' for v in result.values())
    assert store.rows('notifications')==[]


async def test_sanitized_status_cli_and_legacy_checkpoint_error(cfg):
    from argparse import Namespace
    from tokorina_ai.market_intelligence.cli import command
    cfg,d,run=await fail_run(cfg,[SEARCH,503])
    result=await command(Namespace(command='status',run_id=run),cfg)
    text=json.dumps(result)
    assert 'PRIVATE_PROVIDER_BODY' not in text and EXCERPT not in text
    assert result['usage']['model_calls']==2
    listing=await command(Namespace(command='runs'),cfg)
    assert listing['incomplete_runs'][0]['id']==run
    d['storage'].start('legacy-no-checkpoint')
    with pytest.raises(SafeError,match='UNAVAILABLE_LEGACY'):
        await command(Namespace(command='status',run_id='legacy-no-checkpoint'),cfg)


async def test_hard_crash_inflight_time_is_charged_before_resume(cfg):
    import time
    from tokorina_ai.market_intelligence.recovery import validate_resume
    s=session(cfg)
    s.before_model_request([],100)
    state=copy.deepcopy(s.state)
    state['pending_io_since']=time.time()-120
    state['status']='running'  # Simulated process death before any finally handler.
    state['active_seconds']=1
    restored=await validate_resume(state,Catalog(cfg,True),cfg,None,EvidenceStore(cfg,url_validator=fixture_url))
    assert restored['active_seconds']>=1+cfg.request_timeout_seconds
    assert restored['unknown_requests']==1 and not restored['pending_request']
    assert restored['reserved_unknown_tokens']>0
