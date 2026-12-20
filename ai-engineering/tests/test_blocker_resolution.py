"""Provider reliability regressions; mocked transport, no credentials or quota."""
import json
import ssl
from types import SimpleNamespace
import httpx
import pytest
from openai import APITimeoutError, APIConnectionError
from pydantic import ValidationError
from tokorina_ai.market_intelligence.config import Settings, SafeError
from tokorina_ai.market_intelligence.provider_timeouts import nvidia_timeout
from tokorina_ai.market_intelligence.diagnostics import classify_exception
from tokorina_ai.market_intelligence.provider_preflight import extract_first_valid

def test_separate_connect_and_generation_read_timeouts():
    cfg = Settings(_env_file=None,request_timeout_seconds=45,nvidia_read_timeout_seconds=120)
    limits = nvidia_timeout(cfg)
    assert limits.connect == 10 and limits.read == 120
    assert limits.write == 15 and limits.pool == 5
    assert cfg.agent_timeout_seconds == 600 and cfg.provider_retry_attempts == 3
    assert nvidia_timeout(Settings(_env_file=None,request_timeout_seconds=47)).read == 47

@pytest.mark.parametrize('field,value',[('provider_connect_timeout_seconds',0),('provider_connect_timeout_seconds',31),('nvidia_read_timeout_seconds',121)])
def test_timeout_bounds(field,value):
    with pytest.raises(ValidationError): Settings(_env_file=None,**{field:value})

@pytest.mark.parametrize('kind,phase',[(httpx.ConnectTimeout,'connect'),(httpx.ReadTimeout,'read'),(httpx.WriteTimeout,'write'),(httpx.PoolTimeout,'pool')])
def test_timeout_phase_without_private_text(kind,phase):
    request = httpx.Request('POST','https://integrate.api.nvidia.com/v1/chat/completions')
    error = APITimeoutError(request=request)
    error.__cause__ = kind('SECRET REQUEST DETAILS',request=request)
    result = classify_exception(error)
    assert result['category'] == 'request_timeout' and result['timeout_phase'] == phase
    assert 'SECRET' not in json.dumps(result)

def test_connection_failures_do_not_invent_provider_outage():
    error=APIConnectionError(request=httpx.Request('POST','https://integrate.api.nvidia.com/v1/chat/completions'))
    result=classify_exception(error)
    assert result['category']=='connection_failure' and 'http_status' not in result

def test_nonblocking_tls_want_read_does_not_misclassify_read_timeout():
    request=httpx.Request('POST','https://integrate.api.nvidia.com/v1/chat/completions')
    error=APITimeoutError(request=request)
    error.__cause__=httpx.ReadTimeout('private',request=request)
    error.__cause__.__cause__=ssl.SSLWantReadError()
    result=classify_exception(error)
    assert result['timeout_phase']=='read' and 'connection_stage' not in result

class Evidence:
    def __init__(self):self.sources={}
    async def add(self,row):
        source=SimpleNamespace(id=row['id'],warnings=[],supporting_evidence='search snippet',extraction_status='snippet')
        self.sources[source.id]=source
        return source

class Web:
    def __init__(self,errors):self.errors=errors;self.calls=[]
    async def extract(self,source,evidence):
        self.calls.append(source.id)
        error=self.errors.get(source.id)
        if error:raise SafeError(error)
        source.supporting_evidence='Actual extracted article, independently validated.'
        source.extraction_status='extracted'

async def test_one_failed_article_does_not_block_valid_independent_source():
    web=Web({'first':'EXTRACTION_UNAVAILABLE'});evidence=Evidence()
    result=await extract_first_valid(web,evidence,[{'id':'first'},{'id':'second'},{'id':'third'}])
    assert result['extract_observed'] and web.calls==['first','second']
    assert result['source_attempts'][0]['code']=='EXTRACTION_UNAVAILABLE'

async def test_all_failed_articles_abstain_with_bounded_attempts():
    web=Web({str(i):'EXTRACTION_UNAVAILABLE' for i in range(10)})
    with pytest.raises(SafeError,match='TAVILY_NO_EXTRACTED_EVIDENCE') as error:
        await extract_first_valid(web,Evidence(),[{'id':str(i)} for i in range(10)])
    assert len(web.calls)==3 and len(error.value.diagnostics['source_attempts'])==3

@pytest.mark.parametrize('code',['TAVILY_AUTH','TAVILY_RATE_LIMIT','TAVILY_TIMEOUT_OR_CONNECTION','SEARCH_BUDGET_EXHAUSTED','SSRF_BLOCKED'])
async def test_systemic_or_security_failure_does_not_consume_alternative_source_budget(code):
    web=Web({'first':code})
    with pytest.raises(SafeError,match=code):await extract_first_valid(web,Evidence(),[{'id':'first'},{'id':'second'}])
    assert web.calls==['first']

async def test_search_snippet_never_counts_as_extraction():
    class NoExtract(Web):
        async def extract(self,*args):pass
    with pytest.raises(SafeError,match='TAVILY_NO_EXTRACTED_EVIDENCE'):await extract_first_valid(NoExtract({}),Evidence(),[{'id':'first'}])

async def test_slow_read_hard_crash_does_not_reset_cumulative_budget(cfg):
    import copy,time
    from test_phase21_recovery import session,fixture_url
    from tokorina_ai.market_intelligence.catalog import Catalog
    from tokorina_ai.market_intelligence.evidence import EvidenceStore
    from tokorina_ai.market_intelligence.recovery import validate_resume
    cfg=cfg.model_copy(update={'request_timeout_seconds':30,'nvidia_read_timeout_seconds':120})
    current=session(cfg);current.before_model_request([],100)
    state=copy.deepcopy(current.state);state['pending_io_since']=time.time()-121;state['active_seconds']=1
    restored=await validate_resume(state,Catalog(cfg,True),cfg,None,EvidenceStore(cfg,url_validator=fixture_url))
    assert restored['active_seconds']>=121 and restored['unknown_requests']==1

def test_transport_tuning_preserves_existing_recovery_identity(cfg):
    from tokorina_ai.market_intelligence.catalog import Catalog
    from tokorina_ai.market_intelligence.recovery import identity
    original=identity(Catalog(cfg,True),cfg,None)
    tuned=cfg.model_copy(update={'provider_connect_timeout_seconds':15,'nvidia_read_timeout_seconds':120})
    assert identity(Catalog(tuned,True),tuned,None)==original
