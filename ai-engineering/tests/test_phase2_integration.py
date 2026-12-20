import json
from datetime import datetime,timedelta,timezone
from decimal import Decimal
from argparse import Namespace
import pytest
from pydantic import ValidationError
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.agent import Agent,tool_schemas
from tokorina_ai.market_intelligence.controlled import DemoCatalog,demo_snapshot,demo_policy
from tokorina_ai.market_intelligence.catalog import Catalog
from tokorina_ai.market_intelligence.evaluation import chronological_split,evaluate_development
from tokorina_ai.market_intelligence.fixtures import offline_dependencies
from tokorina_ai.market_intelligence.models_v2 import ScenarioRange
from tokorina_ai.market_intelligence.impact import estimate_impact
from tokorina_ai.market_intelligence.pricing_v2 import recommend_price
from tokorina_ai.market_intelligence.notifications import notification_text
from tokorina_ai.market_intelligence.stored_notifications import load_completed_analysis
from tokorina_ai.market_intelligence.schemas import Analysis
from test_phase2_quantitative import NOW
from test_phase2_impact import observation,event_for


def test_real_contract_legacy_compatibility_and_authorization(cfg,tmp_path):
    snapshot=demo_snapshot(NOW)
    data=snapshot.model_dump(mode='json')
    data['data_mode']='actual_authorized'
    for row in data['catalogue']:
        for mapping in row['materials']:mapping['verification']='reviewed'
    path=tmp_path/'authorized-v2.json';path.write_text(json.dumps(data))
    cfg=cfg.model_copy(update={'market_catalog_path':path,'market_catalog_authorized':True})
    catalog=Catalog(cfg)
    assert catalog.get('SYN-CEMENT-01').base_units_per_pricing_unit==40
    assert catalog.get('SYN-CEMENT-01').contract_version=='rina-market-input-2.0'
    # Data is still an explicitly synthetic test of the actual-data contract.
    data['data_mode']='synthetic_fixture';path.write_text(json.dumps(data))
    with pytest.raises(SafeError,match='INVALID_CATALOG'):Catalog(cfg)


async def test_reject_broad_query_before_external_call(cfg,catalog,evidence):
    deps=offline_dependencies(cfg)
    agent=Agent(cfg,catalog,deps['llm'],deps['web'],evidence)
    with pytest.raises(SafeError,match='QUERY_TOO_BROAD'):
        await agent.tool('search_supplier_announcements',{'query':'semen baja PVC seluruh harga Indonesia'})
    assert deps['web'].calls==0


async def test_tool_registry_has_no_coefficient_or_recipient_arguments(cfg,catalog,evidence):
    deps=offline_dependencies(cfg)
    agent=Agent(cfg,catalog,deps['llm'],deps['web'],evidence)
    with pytest.raises(SafeError,match='INVALID_TOOL_ARGUMENTS'):
        await agent.tool('estimate_market_impact',{'product_id':'SYN-CEMENT-01','transmission':1,'new_cost':100000})
    names={t['function']['name'] for t in tool_schemas()}
    assert 'search_supplier_announcements' in names and 'extract_quantitative_evidence' in names
    assert 'send_message' not in names and 'execute_sql' not in names


def test_multiple_factor_overlap_and_total_allocation(cfg):
    policy=demo_policy(NOW)
    factor=policy.products[0].factors[0].model_dump()
    data=policy.model_dump()
    other=dict(factor,material_id='resin',overlap_group='energy_component')
    data['products'][0]['factors'].append(other)
    with pytest.raises(ValidationError):type(policy).model_validate(data)
    other['overlap_group']='resin_component';other['exposure']=Decimal('0.7')
    with pytest.raises(ValidationError):type(policy).model_validate(data)


def test_negative_scenario_range_orders_low_high_correctly(cfg):
    p=demo_snapshot(NOW).products()[0];o=observation()
    o.change_percent=Decimal('-10')
    estimate=estimate_impact(p,[event_for(o)],[o],NOW,cfg,demo_policy(NOW),True)
    assert estimate.change_range==ScenarioRange(low=-3,base=-2,high=-1)
    result=recommend_price(p,[event_for(o)],estimate,cfg)
    assert result.scenario_prices['low']<=result.scenario_prices['base']<=result.scenario_prices['high']


def test_preview_explicit_scenario_and_private_costs(cfg):
    p=demo_snapshot(NOW).products()[0];o=observation();event=event_for(o)
    estimate=estimate_impact(p,[event],[o],NOW,cfg,demo_policy(NOW),True)
    r=recommend_price(p,[event],estimate,cfg)
    from test_phase2_quantitative import source
    s=source(o.quotation)
    a=Analysis(analysis_id='fixture',analysis_timestamp=NOW,timezone='Asia/Jakarta',run_status='completed',catalog_mode='synthetic_fixture',
        market_summary='SYNTHETIC',news_analyzed_count=1,sources=[s],relevant_events=[event],product_recommendations=[r],limitations=[],tool_activity=[],usage={})
    text=notification_text(a)
    assert 'Skenario bersyarat' in text and 'Bukan interval kepercayaan' in text
    assert 'Rp79.500' in text and 'Rp65.000' not in text and '65000' not in text
    assert 'Harga toko tidak diubah otomatis.' in text


def test_chronological_group_holdout_and_unavailable_outcomes():
    start=datetime(2026,1,1,tzinfo=timezone.utc)
    def row(key,issued,outcome,group=None):return {'id':key,'source_event_group':group or key,'feature_available_at':start+timedelta(days=issued-1),
        'issued_at':start+timedelta(days=issued),'outcome_observed_at':start+timedelta(days=outcome)}
    rows=[row('train',1,2),row('validation',11,12),row('holdout',21,22),row('late-label',2,15),row('dup-a',2,3,'same-event'),row('dup-b',12,13,'same-event')]
    split=chronological_split(rows,start+timedelta(days=10),start+timedelta(days=20),start+timedelta(days=30))
    assert split['train']==['train'] and split['validation']==['validation'] and split['holdout']==['holdout']
    assert len(split['quarantined'])==2


def test_future_feature_leakage_rejected():
    row={'id':'p','source_event_group':'e','feature_available_at':NOW+timedelta(days=1),'issued_at':NOW,'outcome_observed_at':NOW+timedelta(days=2)}
    with pytest.raises(SafeError,match='LEAKAGE'):chronological_split([row],NOW+timedelta(days=3),NOW+timedelta(days=4),NOW+timedelta(days=5))


async def test_evaluation_reports_only_synthetic_case_correctness(cfg):
    result=await evaluate_development(cfg)
    assert result['case_count']==result['passed_cases']==6
    assert result['external_api_calls']==0 and result['messages_sent']==0
    assert 'blocked' in result['real_historical_forecast_evaluation']


async def test_provider_failure_retains_partial_sources_without_completed_analysis(cfg):
    from tokorina_ai.market_intelligence.agent import execute
    from tokorina_ai.market_intelligence.fixtures import FixtureLLM
    from tokorina_ai.market_intelligence.storage import Storage
    class FailsAfterSearch(FixtureLLM):
        async def step(self,*args):
            if self.iteration==0:return await super().step(*args)
            raise SafeError('NVIDIA_UNAVAILABLE',{'http_status':503})
    deps=offline_dependencies(cfg);deps['llm']=FailsAfterSearch()
    with pytest.raises(SafeError):await execute(cfg,fixture=True,**deps)
    store=Storage(cfg.market_db_path);row=store.runs()[0]
    assert row['status']=='failed'
    assert store.result(row['id'])['result']['partial_source_count']==1
    assert len(store.rows('sources',row['id']))==1
