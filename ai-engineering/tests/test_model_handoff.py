import json
import httpx
import pytest
from tokorina_ai.market_intelligence.clients import NvidiaClient
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.model_profiles import KIMI,NEMOTRON,MISTRAL,request_parameters
from test_clients import nvidia,completion

@pytest.mark.parametrize('model,effort',[(KIMI,'low'),(NEMOTRON,'none'),(MISTRAL,'high')])
async def test_model_specific_parameters_and_recorded_usage(cfg,model,effort):
    cfg=cfg.model_copy(update={'nvidia_model':model});bodies=[]
    def handler(request):bodies.append(json.loads(request.content));return httpx.Response(200,json=completion())
    client=nvidia(cfg,handler)
    try:
        await client.step([{'role':'user','content':'test'}],[])
        assert bodies[0]['reasoning_effort']==effort and bodies[0]['model']==model
        assert client.usage['model']==model and client.usage['provider_mode']=='live_nvidia'
    finally:await client.close()

async def test_no_model_switch_inside_native_conversation(cfg):
    client=nvidia(cfg,lambda r:httpx.Response(200,json=completion()))
    try:
        await client.step([{'role':'user','content':'test'}],[])
        cfg.nvidia_model=NEMOTRON
        with pytest.raises(SafeError,match='MODEL_CHANGED_DURING_CONVERSATION'):await client.step([],[])
        assert client.usage['requests']==1
    finally:await client.close()

def test_kimi_option_retained_and_generic_does_not_assume_reasoning_fields(cfg):
    assert request_parameters(cfg)=={'reasoning_effort':'low'}
    assert request_parameters(cfg.model_copy(update={'nvidia_model':'explicit/generic'}))=={}

def test_effective_model_configuration_is_bound_to_recovery(cfg):
    from tokorina_ai.market_intelligence.catalog import Catalog
    from tokorina_ai.market_intelligence.recovery import identity
    cfg=cfg.model_copy(update={'nvidia_model':NEMOTRON});catalog=Catalog(cfg,True)
    assert identity(catalog,cfg,None)!=identity(catalog,cfg.model_copy(update={'nvidia_nemotron_reasoning_effort':'high'}),None)

async def test_live_research_cannot_complete_from_search_snippets(cfg,catalog,evidence):
    from tokorina_ai.market_intelligence.agent import Agent
    from tokorina_ai.market_intelligence.fixtures import FixtureLLM,FixtureWeb,URL,EXCERPT
    agent=Agent(cfg.model_copy(update={'scheduler_profile':'scheduled-research'}),catalog,FixtureLLM(),FixtureWeb(),evidence)
    agent.searched=True
    draft={'market_summary':'Bukti belum cukup; tidak ada saran angka.','relevant_events':[],'limitations':['Belum ada biaya supplier berizin.']}
    with pytest.raises(SafeError,match='LIVE_RESEARCH_EXTRACTION_REQUIRED'):await agent.tool('save_market_insight',draft)
    source=await evidence.add({'url':URL,'title':'Semen Indonesia','content':EXCERPT})
    await evidence.replace_extract(source.id,EXCERPT+' Pasokan semen Indonesia tetap dipantau.')
    assert (await agent.tool('save_market_insight',draft))['validated']
