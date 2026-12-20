import json
import logging
import httpx
import pytest
from openai import APIConnectionError, APITimeoutError

from tokorina_ai.market_intelligence.clients import NvidiaClient, TavilyClient
from tokorina_ai.market_intelligence.config import SafeError, Settings
from tokorina_ai.market_intelligence.diagnostics import classify_exception
from tokorina_ai.market_intelligence.agent import Agent
from tokorina_ai.market_intelligence.evidence import EvidenceStore, canonical_url
from tokorina_ai.market_intelligence.fixtures import FixtureLLM, FixtureWeb, EXCERPT, URL
from test_clients import nvidia, completion


def test_timeout_profile_and_bounds():
    cfg=Settings(_env_file=None,request_timeout_seconds=90,agent_timeout_seconds=600)
    assert cfg.nvidia_reasoning_effort=='low' and cfg.agent_max_output_tokens==4096
    from pydantic import ValidationError
    with pytest.raises(ValidationError): Settings(_env_file=None,request_timeout_seconds=121)
    with pytest.raises(ValidationError): Settings(_env_file=None,agent_timeout_seconds=601)


@pytest.mark.parametrize('cls,category',[(APITimeoutError,'request_timeout'),(APIConnectionError,'connection_failure')])
def test_connection_and_timeout_distinct(cls,category):
    request=httpx.Request('POST','https://integrate.api.nvidia.com/v1/chat/completions')
    exc=cls(request=request)
    assert classify_exception(exc)['category']==category


async def test_reasoning_preserved_only_ephemerally(cfg,catalog,evidence):
    private='PRIVATE_REASONING_MUST_NOT_PERSIST'
    requests=[]
    def handler(request):
        body=json.loads(request.content)
        requests.append(body)
        assert body['reasoning_effort']=='low'
        if len(requests)==1:
            call={'id':'s','type':'function','function':{'name':'search_news','arguments':json.dumps({'query':'semen Indonesia'})}}
        else:
            assert any(m.get('reasoning_content')==private for m in body['messages'])
            call={'id':'save','type':'function','function':{'name':'save_market_insight','arguments':json.dumps({'market_summary':'Tidak ada temuan signifikan.','relevant_events':[]})}}
        response=completion({'role':'assistant','content':None,'tool_calls':[call],'reasoning_content':private})
        response['choices'][0]['finish_reason']='tool_calls'
        return httpx.Response(200,json=response)
    client=nvidia(cfg,handler)
    try:
        result=await Agent(cfg,catalog,client,FixtureWeb(),evidence).run('test')
        assert private not in result.model_dump_json()
        assert len(requests)==2
        assert client.usage['request_diagnostics'][0]['reasoning_chars']==len(private)
    finally: await client.close()


@pytest.mark.parametrize('reason,content,category',[('internal reasoning','', 'reasoning_token_exhaustion'),('', 'partial', 'output_truncated')])
async def test_length_is_not_structured_parse_failure(cfg,reason,content,category):
    response=completion({'role':'assistant','content':content,'reasoning_content':reason})
    response['choices'][0]['finish_reason']='length'
    client=nvidia(cfg,lambda r:httpx.Response(200,json=response))
    try:
        with pytest.raises(SafeError,match='NVIDIA_OUTPUT_TRUNCATED') as error:
            await client.step([{'role':'system','content':'test'}],[])
        assert error.value.diagnostics['category']==category
        assert 'internal reasoning' not in json.dumps(error.value.diagnostics)
    finally: await client.close()


async def test_retryable_503_then_success(cfg):
    count=0
    def handler(request):
        nonlocal count
        count+=1
        return httpx.Response(503,json={'error':{'message':'do not export this'}}) if count==1 else httpx.Response(200,json=completion())
    client=nvidia(cfg,handler)
    try:
        await client.step([{'role':'system','content':'test'}],[])
        assert count==2 and client.usage['request_diagnostics'][0]['category']=='provider_unavailable'
    finally: await client.close()


async def test_nonretryable_422_classified(cfg):
    count=0
    def handler(request):
        nonlocal count
        count+=1
        return httpx.Response(422,json={'error':{'param':'reasoning_effort','message':'private detail'}})
    client=nvidia(cfg,handler)
    try:
        with pytest.raises(SafeError) as exc:
            await client.step([{'role':'system','content':'test'}],[])
        assert exc.value.diagnostics['parameter']=='reasoning_effort' and count==1
        assert 'private detail' not in json.dumps(exc.value.diagnostics)
    finally: await client.close()


@pytest.mark.parametrize('payload,code', [({'results':[],'failed_results':[{'error':'unreachable'}]},'EXTRACTION_UNAVAILABLE'),
    ({'results':[]},'EXTRACTION_EMPTY_CONTENT'),({'results':'invalid'},'EXTRACTION_INVALID_RESPONSE'),
    ({'results':[{'url':URL,'raw_content':'  '}]},'EXTRACTION_EMPTY_CONTENT')])
async def test_extraction_stage_codes(cfg,evidence,payload,code):
    client=TavilyClient(cfg,httpx.AsyncClient(transport=httpx.MockTransport(lambda r:httpx.Response(200,json=payload))))
    try:
        with pytest.raises(SafeError,match=code): await client.extract(next(iter(evidence.sources.values())),evidence)
    finally: await client.close()


@pytest.mark.parametrize('returned',[URL+'/', URL+'#section',URL.replace('example.com','www.example.com')])
async def test_safe_url_aliases(cfg,evidence,returned):
    async def public(url): return canonical_url(url)
    evidence.url_validator=public
    payload={'results':[{'url':'https://unrelated.example.com/other','raw_content':'wrong'},{'url':returned,'raw_content':EXCERPT}]}
    client=TavilyClient(cfg,httpx.AsyncClient(transport=httpx.MockTransport(lambda r:httpx.Response(200,json=payload))))
    try:
        result=await client.extract(next(iter(evidence.sources.values())),evidence)
        assert result.extraction_status=='extracted' and result.supporting_evidence==EXCERPT
    finally: await client.close()


@pytest.mark.parametrize('returned',['https://evil.example.com/other','https://127.0.0.1/','https://example.com/unrelated','https://example.com/rinainsight-synthetic-fixture?token=secret'])
async def test_unproven_redirect_never_accepted(cfg,evidence,returned):
    client=TavilyClient(cfg,httpx.AsyncClient(transport=httpx.MockTransport(lambda r:httpx.Response(200,json={'results':[{'url':returned,'raw_content':EXCERPT}]}))))
    try:
        with pytest.raises(SafeError,match='REDIRECTED'): await client.extract(next(iter(evidence.sources.values())),evidence)
    finally: await client.close()


async def test_failed_search_cannot_be_reported_as_no_findings(cfg,catalog,evidence):
    class FailedWeb:
        async def search(self,*args): raise SafeError('TAVILY_AUTH')
    agent=Agent(cfg,catalog,FixtureLLM(),FailedWeb(),evidence)
    with pytest.raises(SafeError): await agent.tool('search_news',{'query':'semen Indonesia'})
    with pytest.raises(SafeError,match='SEARCH_REQUIRED'):
        await agent.tool('save_market_insight',{'market_summary':'Tidak ada perubahan.','relevant_events':[]})


def test_private_reasoning_never_in_sdk_logs(cfg,caplog):
    from tokorina_ai.market_intelligence.privacy import protect_provider_logs
    protect_provider_logs(cfg)
    caplog.set_level(logging.DEBUG,logger='openai._base_client')
    logging.getLogger('openai._base_client').debug("request {'reasoning_content':'VERY_PRIVATE_TRACE'}")
    assert 'VERY_PRIVATE_TRACE' not in caplog.text


async def test_tavily_probe_continues_after_inaccessible_article(cfg,monkeypatch):
    from tokorina_ai.market_intelligence import clients, evidence as module
    from tokorina_ai.market_intelligence.diagnostics import probe_tavily
    async def public(url): return canonical_url(url)
    evidence=EvidenceStore(cfg,url_validator=public)
    class FakeClient:
        calls=0
        def __init__(self,cfg): pass
        async def search(self,query,kind):
            self.calls+=1
            return [{'url':'https://example.com/a','title':'A','content':'Semen berita cuplikan A.'},
                {'url':'https://example.com/b','title':'B','content':'Semen berita cuplikan B.'}]
        async def extract(self,source,store):
            self.calls+=1
            if source.url.endswith('/a'): raise SafeError('EXTRACTION_UNAVAILABLE')
            return await store.replace_extract(source.id,'Semen isi artikel B tersedia.')
        async def close(self): pass
    monkeypatch.setattr(clients,'TavilyClient',FakeClient)
    monkeypatch.setattr(module,'EvidenceStore',lambda cfg:evidence)
    report=await probe_tavily(cfg)
    assert report['extract_observed'] and len(report['searches'])==2
    assert any(r.get('code')=='EXTRACTION_UNAVAILABLE' for r in report['extractions'])
    assert any(r.get('status')=='observed' for r in report['extractions'])


@pytest.mark.parametrize('failure,code',[('rate_limit','RATE_LIMIT'),('timeout','TIMEOUT_OR_CONNECTION')])
async def test_tavily_failure_retries_bounded(cfg,failure,code):
    count=0
    def handler(request):
        nonlocal count
        count+=1
        if failure=='timeout': raise httpx.ReadTimeout('do not log',request=request)
        return httpx.Response(429,json={'error':'temporary'})
    client=TavilyClient(cfg,httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    try:
        with pytest.raises(SafeError,match=code): await client.search('semen Indonesia')
        assert count==3
    finally: await client.close()


async def test_overflow_batch_replies_to_every_native_tool_call(cfg,catalog,evidence):
    class BatchLLM:
        iteration=0
        usage={}
        async def step(self,messages,tools):
            self.iteration+=1
            if self.iteration==1:
                calls=[{'id':f'call-{i}','name':'get_product_catalog','arguments':'{}'} for i in range(9)]
                wire={'role':'assistant','content':None,'tool_calls':[{'id':c['id'],'type':'function','function':{'name':c['name'],'arguments':c['arguments']}} for c in calls]}
                return {'calls':calls,'wire':wire}
            if self.iteration==2:
                replies=[m for m in messages if m['role']=='tool']
                assert len(replies)==9 and len({r['tool_call_id'] for r in replies})==9
                assert 'TOOL_STEP_BUDGET_EXHAUSTED' in replies[-1]['content']
                return {'calls':[{'id':'search','name':'search_news','arguments':{'query':'semen Indonesia'}}],'wire':None}
            return {'calls':[{'id':'save','name':'save_market_insight','arguments':{'market_summary':'Tidak ada temuan signifikan.','relevant_events':[]}}],'wire':None}
    result=await Agent(cfg,catalog,BatchLLM(),FixtureWeb(),evidence).run('batch-test')
    assert result.run_status=='no_significant_findings'
    assert sum(r['code']=='TOOL_STEP_BUDGET_EXHAUSTED' for r in result.tool_activity)==1


async def test_client_retains_all_bounded_native_call_ids(cfg):
    response=completion({'role':'assistant','content':None,'tool_calls':[{'id':f't{i}','type':'function','function':{'name':'get_product_catalog','arguments':'{}'}} for i in range(9)]})
    client=nvidia(cfg,lambda r:httpx.Response(200,json=response))
    try:
        result=await client.step([{'role':'system','content':'test'}],[])
        assert len(result['calls'])==9 and len(result['wire']['tool_calls'])==9
    finally: await client.close()


async def test_failure_history_contains_safe_diagnostics_without_reasoning(cfg):
    from tokorina_ai.market_intelligence.agent import execute
    from tokorina_ai.market_intelligence.fixtures import offline_dependencies
    from tokorina_ai.market_intelligence.storage import Storage
    class FailedLLM:
        usage={'requests':1}
        async def step(self,*args): raise SafeError('NVIDIA_TIMEOUT_OR_CONNECTION',{'category':'request_timeout'})
    deps=offline_dependencies(cfg)
    deps['llm']=FailedLLM()
    with pytest.raises(SafeError): await execute(cfg,fixture=True,**deps)
    store=Storage(cfg.market_db_path)
    result=store.result(store.runs()[0]['id'])['result']
    assert result['diagnostics']['category']=='request_timeout'
    assert result['usage']['requests']==1 and 'reasoning_content' not in json.dumps(result)


async def test_dry_run_previews_both_channels_without_sending(cfg):
    from argparse import Namespace
    from tokorina_ai.market_intelligence.cli import command
    data=await command(Namespace(command='run',fixture=True,offline=True,dry_run=True,notify=None,live=False),cfg)
    assert set(data['notification_previews'])=={'fonnte','telegram'}
    assert all(r['status']=='dry_run' for r in data['notifications'].values())


def test_compact_excerpts_are_bounded_verbatim_material_spans(catalog):
    from tokorina_ai.market_intelligence.agent import article_excerpt
    text='Navigation '*500+' Harga semen naik; biaya supplier belum diketahui. '+'Footer '*800
    result=article_excerpt(text,catalog)
    assert len(result)<=1800 and 'Harga semen naik' in result
    assert all(span in text for span in result.split('\n[...]\n'))


async def test_extraction_prompt_is_compact_but_local_evidence_is_preserved(cfg,catalog,evidence):
    from tokorina_ai.market_intelligence.agent import article_excerpt
    source=next(iter(evidence.sources.values()))
    original=('Harga semen dibahas dalam berita. '*150)[:cfg.article_max_chars]
    await evidence.replace_extract(source.id,original)
    excerpt=article_excerpt(source.supporting_evidence,catalog)
    assert len(excerpt)<=1800 and source.supporting_evidence==original
    assert source.extraction_status=='extracted'


async def test_live_probe_continuation_keeps_tool_definitions(cfg,monkeypatch):
    from tokorina_ai.market_intelligence import diagnostics
    from openai import AsyncOpenAI
    def handler(request):
        body=json.loads(request.content)
        if body.get('tool_choice')=='required':
            message={'role':'assistant','content':None,'reasoning_content':'PRIVATE_CONTEXT',
                'tool_calls':[{'id':'echo-1','type':'function','function':{'name':'echo','arguments':'{"value":"satu"}'}}]}
        else:
            assert body['tools'][0]['function']['name']=='echo'
            assert any(m.get('reasoning_content')=='PRIVATE_CONTEXT' for m in body['messages'])
            assert any(m.get('tool_call_id')=='echo-1' for m in body['messages'])
            message={'role':'assistant','content':'aman'}
        return httpx.Response(200,json=completion(message))
    sdk=AsyncOpenAI(api_key='mock',base_url=cfg.nvidia_base_url,http_client=httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    monkeypatch.setattr(diagnostics,'AsyncOpenAI',lambda **kwargs:sdk)
    report=await diagnostics.probe_nvidia(cfg,cases_to_run={'single_tool'})
    assert report['capabilities']['multi_step']['status']=='observed'
    assert 'PRIVATE_CONTEXT' not in json.dumps(report)
