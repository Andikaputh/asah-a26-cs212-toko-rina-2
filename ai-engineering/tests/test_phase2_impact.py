from datetime import datetime,timedelta,timezone
from decimal import Decimal
import pytest
from pydantic import ValidationError
from tokorina_ai.market_intelligence.controlled import demo_snapshot,demo_policy,DemoCatalog,run_controlled
from tokorina_ai.market_intelligence.impact import estimate_impact,conflicting
from tokorina_ai.market_intelligence.pricing_v2 import recommend_price
from tokorina_ai.market_intelligence.quantitative import extract_observations
from tokorina_ai.market_intelligence.models_v2 import ScenarioPolicy,HistoricalForecastContract
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.contracts_v2 import CatalogueSnapshot
from test_phase2_quantitative import source,NOW


def event_for(obs):
    from tokorina_ai.market_intelligence.schemas import Event
    return Event(event_id='SYN-EVENT',headline='SYNTHETIC',summary='Simulasi energi pada semen.',affected_materials=['energi'],
        product_ids=['SYN-CEMENT-01'],impact_direction='increase',geographic_relevance='Indonesia',
        evidence=[{'source_id':obs.source_id,'excerpt':obs.quotation[:250]}])


def observation():
    text='Pada 2026-12-18 harga energi pasar: Indonesia; grade: ENERGY-TEST; dari Rp1.000 per kWh menjadi Rp1.100 per kWh.'
    return extract_observations(source(text),'energi',{'energi'},now=NOW)[0]


@pytest.mark.parametrize('new_cost,expected',[('68250','82000'),('62500','75000'),('65000','78000')])
def test_direct_increase_decrease_no_change(cfg,new_cost,expected):
    product=demo_snapshot(NOW,new_cost).products()[0]
    estimate=estimate_impact(product,[],[],NOW,cfg,fixture_mode=True)
    result=recommend_price(product,[],estimate,cfg,today=NOW.date())
    assert estimate.evidence_class=='VERIFIED_SUPPLIER_COST_CHANGE' and result.recommended_selling_price==Decimal(expected)
    assert result.approval_status=='pending' and product.current_acquisition_cost==65000
    if new_cost=='68250':assert result.unrounded_price==81900


@pytest.mark.parametrize('field,value',[('currency','USD'),('specification','wrong-grade'),('supplier_reference','wrong-supplier'),('verified',False),('unit','BATANG')])
def test_supplier_context_mismatch_abstains(cfg,field,value):
    p=demo_snapshot(NOW,'68250').products()[0]
    setattr(p.supplier_history[-1],field,value)
    assert estimate_impact(p,[],[],NOW,cfg,fixture_mode=True).new_acquisition_cost is None


def test_future_information_never_used_for_past_analysis(cfg):
    p=demo_snapshot(NOW,'68250').products()[0]
    p.supplier_history[-1].observed_at=NOW+timedelta(days=1)
    assert estimate_impact(p,[],[],NOW,cfg,fixture_mode=True).new_acquisition_cost is None


def test_known_future_effective_cost_has_dated_horizon(cfg):
    p=demo_snapshot(NOW,'68250').products()[0]
    p.supplier_history[-1].effective_date=(NOW+timedelta(days=3)).date()
    impact=estimate_impact(p,[],[],NOW,cfg,fixture_mode=True)
    assert impact.effective_date==(NOW+timedelta(days=3)).date() and impact.horizon=='next_procurement_from_supplier_effective_date'


def test_supplier_uom_conversion_requires_provenance(cfg):
    p=demo_snapshot(NOW,'68250').products()[0]
    for row in p.supplier_history:row.unit='KG';row.cost=row.cost/40
    impact=estimate_impact(p,[],[],NOW,cfg,fixture_mode=True)
    assert impact.new_acquisition_cost==68250
    p.uom_provenance=None
    assert estimate_impact(p,[],[],NOW,cfg,fixture_mode=True).new_acquisition_cost is None


def test_approved_sensitivity_not_confidence_interval(cfg):
    p=demo_snapshot(NOW).products()[0]
    o=observation()
    impact=estimate_impact(p,[event_for(o)],[o],NOW,cfg,demo_policy(NOW),True)
    assert impact.change_range.model_dump()=={'low':Decimal('1'),'base':Decimal('2'),'high':Decimal('3')}
    result=recommend_price(p,[event_for(o)],impact,cfg,today=NOW.date())
    assert result.scenario_prices=={'low':Decimal('79000'),'base':Decimal('79500'),'high':Decimal('80500')}
    assert result.evidence_status=='scenario' and result.assumptions and result.calculation_input_refs


@pytest.mark.parametrize('field,value',[('currency','USD'),('unit','TON'),('specification','wrong-grade'),('market','not Indonesia'),('observation_date',None),('comparison_period','annual'),('source_domain','unapproved.example.com')])
def test_scenario_incompatible_observation_abstains(cfg,field,value):
    p=demo_snapshot(NOW).products()[0]
    o=observation();setattr(o,field,value)
    result=estimate_impact(p,[event_for(o)],[o],NOW,cfg,demo_policy(NOW),True)
    assert result.new_acquisition_cost is None


def test_no_approved_coefficient_means_no_price(cfg):
    p=demo_snapshot(NOW).products()[0];o=observation()
    impact=estimate_impact(p,[event_for(o)],[o],NOW,cfg,fixture_mode=True)
    assert impact.new_acquisition_cost is None
    assert recommend_price(p,[event_for(o)],impact,cfg).recommended_selling_price is None


@pytest.mark.parametrize('mutation',['overlap','sum','transmission','future_approval'])
def test_invalid_or_future_policy(cfg,mutation):
    policy=demo_policy(NOW)
    data=policy.model_dump()
    factor=data['products'][0]['factors'][0]
    if mutation=='future_approval':
        policy.approved_at=NOW+timedelta(days=1)
        p=demo_snapshot(NOW).products()[0];o=observation()
        with pytest.raises(SafeError):estimate_impact(p,[event_for(o)],[o],NOW,cfg,policy,True)
        return
    if mutation=='overlap':data['products'][0]['factors'].append(factor.copy())
    elif mutation=='sum':factor['exposure']=Decimal('1.1')
    else:factor['transmission']['high']=Decimal('1.1')
    with pytest.raises(ValidationError):ScenarioPolicy.model_validate(data)


def test_conflicting_same_period_observations_abstain(cfg):
    p=demo_snapshot(NOW).products()[0];o=observation()
    other=o.model_copy(update={'observation_id':'different','change_percent':Decimal('-10')})
    assert conflicting([o,other])
    impact=estimate_impact(p,[event_for(o)],[o,other],NOW,cfg,demo_policy(NOW),True)
    assert impact.evidence_class=='CONFLICTING_EVIDENCE' and impact.new_acquisition_cost is None


def test_maximum_price_change_blocks_not_clamps(cfg):
    p=demo_snapshot(NOW,'68250').products()[0]
    cfg=cfg.model_copy(update={'pricing_max_change_percent':Decimal('5')})
    result=recommend_price(p,[],estimate_impact(p,[],[],NOW,cfg,fixture_mode=True),cfg)
    assert result.recommended_selling_price is None and any('batas perubahan' in message for message in result.uncertainties)


def test_synthetic_cannot_impersonate_real_snapshot():
    data=demo_snapshot(NOW).model_dump()
    data['data_mode']='actual_authorized'
    with pytest.raises(ValidationError):CatalogueSnapshot.model_validate(data)


def test_historical_model_contract_refuses_leakage():
    with pytest.raises(ValidationError):HistoricalForecastContract(product_id='p',currency='IDR',unit='SAK',issued_at=NOW,
        training_cutoff=NOW+timedelta(days=1),target_effective_date=NOW.date(),predicted_acquisition_cost=65000,
        model_version='fixture-contract-only',evaluation_reference='not-trained')


async def test_workflow_a_controlled_demonstration(cfg):
    result=await run_controlled(cfg,now=NOW)
    cases=result['results']
    retail=lambda key:next(r for r in cases[key]['analysis']['product_recommendations'] if r['tariff']=='retail')
    assert retail('A-increase')['recommended_selling_price']=='82000'
    assert retail('B-decrease')['recommended_selling_price']=='75000'
    assert retail('D-missing')['recommended_selling_price'] is None
    assert retail('E-conflict')['evidence_class']=='CONFLICTING_EVIDENCE'
    assert all(v['messages_sent']==0 and v['external_api_calls']==0 for v in cases.values())


@pytest.mark.parametrize('stamp',[None,NOW-timedelta(days=2),NOW+timedelta(days=1)])
def test_price_snapshot_must_be_available_and_fresh(cfg,stamp):
    p=demo_snapshot(NOW,'68250').products()[0]
    p.snapshot_timestamp=stamp
    assert estimate_impact(p,[],[],NOW,cfg,fixture_mode=True).new_acquisition_cost is None


def test_declared_metric_ton_to_pricing_sack_conversion(cfg):
    p=demo_snapshot(NOW,'68250').products()[0]
    for row in p.supplier_history:row.unit='metric ton';row.cost=row.cost*1000/40
    estimate=estimate_impact(p,[],[],NOW,cfg,fixture_mode=True)
    assert estimate.new_acquisition_cost==68250
    assert recommend_price(p,[],estimate,cfg).recommended_selling_price==82000
