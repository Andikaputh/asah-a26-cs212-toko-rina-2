"""Synthetic disposable exports only; none represents actual store access."""
import copy
import hashlib
import json
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from argparse import Namespace

from fastapi.testclient import TestClient
import pytest

from tokorina_ai.market_intelligence.agent import execute
from tokorina_ai.market_intelligence.api import create_app
from tokorina_ai.market_intelligence.catalog import Catalog
from tokorina_ai.market_intelligence.cli import command
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.impact import estimate_impact
from tokorina_ai.market_intelligence.notifications import notification_text
from tokorina_ai.market_intelligence.pricing_v2 import recommend_price
from tokorina_ai.market_intelligence.snapshots import FSExport, SnapshotLoader, adapt_export, pricing_configuration
from tokorina_ai.market_intelligence.schemas import Event
from tokorina_ai.market_intelligence.evidence import EvidenceStore
from tokorina_ai.market_intelligence.fixtures import fixture_url, URL, EXCERPT
from tokorina_ai.market_intelligence.storage import Storage
from test_phase21_recovery import Web, scripted, SEARCH, call


def export(now=None):
    now=now or datetime.now(timezone.utc)
    return {'export_version':'fs-rina-private-export-1.0','snapshot_id':'SYNTHETIC-CONTRACT-ONLY',
        'snapshot_version':'disposable-v1','snapshot_timestamp':now.isoformat(),
        'data_mode':'authorized_development_export','authorization_reference':'SYNTHETIC test; no real authorization/data implied',
        'pricing_effective_at':(now-timedelta(minutes=1)).isoformat(),
        'items':[{'id':'SYN-CEMENT-01','barcode':'SYNTHETIC-NOT-A-BARCODE','name':'SYNTHETIC Semen contract',
            'category':'SYNTHETIC building materials','base_uom':'KG','sell_price':'1950','buy_price':'12345',
            'uomList':[{'code':'SAK','conversion':'40','price':'78000'}]}],
        'reviewed_products':[{'product_id':'SYN-CEMENT-01','specification':'SYNTHETIC semen 40kg',
            'pricing_uom':'SAK','uom_provenance':'SYNTHETIC 40KG per SAK reviewed fixture',
            'materials':[{'material_id':'semen','aliases':['cement'],'verification':'reviewed',
                          'provenance':'SYNTHETIC mapping only','primary':True}],
            'supplier_reference':'PRIVATE_SYN_SUPPLIER','wholesale_price':'75000',
            'wholesale_provenance':'SYNTHETIC approved wholesale for SAK'}],
        'current_costs':[{'product_id':'SYN-CEMENT-01','cost':'65000','unit':'SAK','currency':'IDR',
            'kind':'latest_acquisition','observed_at':(now-timedelta(minutes=2)).isoformat(),
            'effective_at':(now-timedelta(days=1)).isoformat(),'reviewed':True,'provenance':'PRIVATE_SYN_COST_DOC'}],
        'purchase_observations':[
            {'id':'SYN-CEMENT-01','price':price,'uom':'SAK','purchase_reference':'PRIVATE_SYN_PUR-'+str(i),
             'invoice_reference':'PRIVATE_SYN_INVOICE-'+str(i),'supplier_reference':'PRIVATE_SYN_SUPPLIER',
             'currency':'IDR','observed_at':(now-timedelta(hours=2-i)).isoformat(),
             'effective_date':(now-timedelta(days=2-i)).date().isoformat(),'verification':'reviewed',
             'provenance':'PRIVATE_SYN_SUPPLIER_HISTORY','cost_kind':'latest_acquisition'}
            for i,price in enumerate(['65000','68250'])]}


def write(tmp_path,data):
    path=tmp_path/'private-disposable-export.json'
    path.write_text(json.dumps(data),encoding='utf-8')
    return path


def settings(cfg,path,**updates):
    return cfg.model_copy(update={'market_catalog_authorized':True,'market_catalog_path':path,
        'market_snapshot_mode':'authorized_development_export',**updates})


def policy(now=None):
    now=now or datetime.now(timezone.utc)
    return {'contract_version':'rina-pricing-policy-1.0','policy_version':'SYNTHETIC-POLICY-v1',
        'data_mode':'authorized_development_export','approval_reference':'SYNTHETIC approval only',
        'provenance':'PRIVATE_SYN_MARGIN_POLICY','approved_at':(now-timedelta(days=1)).isoformat(),
        'valid_from':(now-timedelta(days=1)).isoformat(),'valid_until':(now+timedelta(days=1)).isoformat(),
        'recommendation_validity_hours':24,
        'tariffs':{'retail':{'minimum_margin':'0.05','rounding':'500','maximum_change_percent':'20'},
                   'wholesale':{'minimum_margin':'0.05','rounding':'1000','maximum_change_percent':'20'}}}


def event(source_id):
    return Event(event_id='SYNTHETIC',headline='SYNTHETIC semen',summary='SYNTHETIC semen; bukan analisis live.',
        affected_materials=['semen'],product_ids=['SYN-CEMENT-01'],impact_direction='increase',
        geographic_relevance='Indonesia',evidence=[{'source_id':source_id,'excerpt':EXCERPT}])


def test_mapping_uom_tariffs_cost_and_history_are_read_only(cfg,tmp_path):
    data=export();path=write(tmp_path,data);before=path.read_bytes()
    catalog=Catalog(settings(cfg,path))
    p=catalog.get('SYN-CEMENT-01')
    assert catalog.mode=='authorized_development_export'
    assert p.unit=='SAK' and p.base_uom=='KG' and p.base_units_per_pricing_unit==40
    assert p.current_acquisition_cost==65000 and p.current_acquisition_cost!=Decimal(data['items'][0]['buy_price'])
    assert p.retail_price==78000 and p.wholesale_price==75000
    assert len(p.supplier_history)==2 and p.supplier_history[-1].cost==68250
    assert p.material_mappings[0].aliases==['cement']
    assert path.read_bytes()==before


def test_base_cost_conversion(cfg,tmp_path):
    data=export();data['current_costs'][0].update(cost='1625',unit='KG')
    p=Catalog(settings(cfg,write(tmp_path,data))).get('SYN-CEMENT-01')
    assert p.current_acquisition_cost==65000


@pytest.mark.parametrize('kind',['inventory_hpp','weighted_average','future_quote','missing','unreviewed'])
def test_unknown_acquisition_cost_preserves_product_and_blocks_pricing(cfg,tmp_path,kind):
    data=export()
    if kind=='missing':data['current_costs']=[]
    elif kind=='unreviewed':data['current_costs'][0]['reviewed']=False
    else:data['current_costs'][0]['kind']=kind
    p=Catalog(settings(cfg,write(tmp_path,data))).get('SYN-CEMENT-01')
    assert p.current_acquisition_cost is None and p.acquisition_cost_status=='unknown'
    e=event('SYNTHETIC')
    impact=estimate_impact(p,[e],[],datetime.now(timezone.utc),cfg)
    assert impact.evidence_class=='INSUFFICIENT_EVIDENCE'
    assert recommend_price(p,[e],impact,cfg).recommended_selling_price is None


def test_no_arbitrary_price_policy_for_authorized_export(cfg,tmp_path):
    cfg=settings(cfg,write(tmp_path,export()))
    catalog=Catalog(cfg);effective=pricing_configuration(catalog,cfg)
    p=catalog.get('SYN-CEMENT-01');e=event('SYNTHETIC')
    impact=estimate_impact(p,[e],[],datetime.now(timezone.utc),effective)
    assert impact.method=='direct_supplier'
    assert recommend_price(p,[e],impact,effective).recommended_selling_price is None
    assert not effective.pricing_numeric_authorized


def test_approved_tariff_policies_and_price_engine(cfg,tmp_path):
    cfg=settings(cfg,write(tmp_path,export()))
    pfile=tmp_path/'private-policy.json';pfile.write_text(json.dumps(policy()))
    cfg=cfg.model_copy(update={'market_pricing_policy_authorized':True,'market_pricing_policy_path':pfile})
    catalog=Catalog(cfg);effective=pricing_configuration(catalog,cfg)
    p=catalog.get('SYN-CEMENT-01');e=event('SYNTHETIC')
    impact=estimate_impact(p,[e],[],datetime.now(timezone.utc),effective)
    assert recommend_price(p,[e],impact,effective,'retail').recommended_selling_price==82000
    assert recommend_price(p,[e],impact,effective,'wholesale').recommended_selling_price==79000


@pytest.mark.parametrize('change', ['unauthorized','mode','version','stale','future','naive','duplicate',
    'unknown_id','unit','currency','future_cost','wholesale_provenance','supplier','sensitive_extra','missing_name'])
def test_snapshot_rejections_are_atomic(cfg,tmp_path,change):
    data=export();path=write(tmp_path,data);loader=SnapshotLoader()
    good=loader.load(path,authorized=True,mode='authorized_development_export')
    mode='authorized_development_export';authorized=True
    if change=='unauthorized':authorized=False
    elif change=='mode':mode='actual_authorized'
    elif change=='version':data['export_version']='wrong'
    elif change=='stale':data['snapshot_timestamp']=(datetime.now(timezone.utc)-timedelta(days=2)).isoformat()
    elif change=='future':data['snapshot_timestamp']=(datetime.now(timezone.utc)+timedelta(days=2)).isoformat()
    elif change=='naive':data['snapshot_timestamp']='2026-12-18T00:00:00'
    elif change=='duplicate':data['items']*=2
    elif change=='unknown_id':data['purchase_observations'][0]['id']='NOT-IN-CATALOGUE'
    elif change=='unit':data['items'][0]['base_uom']='invalid_unit'
    elif change=='currency':data['current_costs'][0]['currency']='USD'
    elif change=='future_cost':data['current_costs'][0]['observed_at']=(datetime.now(timezone.utc)+timedelta(days=1)).isoformat()
    elif change=='wholesale_provenance':data['reviewed_products'][0]['wholesale_provenance']=None
    elif change=='supplier':data['purchase_observations'][0]['supplier_reference']='UNREVIEWED-OTHER-SUPPLIER'
    elif change=='sensitive_extra':data['customers']=[{'name':'SHOULD_NEVER_BE_ACCEPTED'}]
    elif change=='missing_name':del data['items'][0]['name']
    path.write_text(json.dumps(data))
    with pytest.raises(SafeError):
        loader.load(path,authorized=authorized,mode=mode)
    assert loader.current is good


def test_unknown_mapping_and_no_wholesale_substitution(cfg,tmp_path):
    data=export();data['reviewed_products']=[];data['purchase_observations']=[];data['current_costs']=[]
    p=Catalog(settings(cfg,write(tmp_path,data))).get('SYN-CEMENT-01')
    assert p.material_mappings[0].verification=='unknown' and p.materials==['unknown']
    assert p.specification=='' and p.wholesale_price is None


@pytest.mark.parametrize('change',['mode','expiry','missing_tariff','margin','unapproved'])
def test_policy_reject_or_blocks_invalid_approval(cfg,tmp_path,change):
    cfg=settings(cfg,write(tmp_path,export()));data=policy();authorized=True
    if change=='mode':data['data_mode']='actual_authorized'
    elif change=='expiry':data['valid_until']=(datetime.now(timezone.utc)-timedelta(days=1)).isoformat()
    elif change=='missing_tariff':data['tariffs']={}
    elif change=='margin':data['tariffs']['retail']['target_margin']='0.01'
    elif change=='unapproved':authorized=False
    path=tmp_path/'policy.json';path.write_text(json.dumps(data))
    cfg=cfg.model_copy(update={'market_pricing_policy_path':path,'market_pricing_policy_authorized':authorized})
    if authorized:
        with pytest.raises(SafeError,match='POLICY_INVALID'):pricing_configuration(Catalog(cfg),cfg)
    else:
        assert not pricing_configuration(Catalog(cfg),cfg).pricing_numeric_authorized


async def test_end_to_end_contract_privacy_and_previews(cfg,tmp_path):
    data=export();data['current_costs'][0]['cost']='53123'
    cfg=settings(cfg,write(tmp_path,data))
    requests=[];source_id=hashlib.sha256(URL.encode()).hexdigest()[:20]
    e=event(source_id)
    actions=iter([SEARCH,('read_article',{'source_id':source_id}),
                  ('save_market_insight',{'market_summary':'SYNTHETIC contract pipeline only','relevant_events':[e.model_dump(mode='json')]})])
    def step(request):
        requests.append(json.loads(request.content))
        return call(*next(actions))
    from test_clients import nvidia
    client=nvidia(cfg,step)
    try:
        analysis,_=await execute(cfg,fixture=False,llm=client,web=Web(),
            evidence=EvidenceStore(cfg,url_validator=fixture_url))
    finally:
        await client.close()
    assert analysis.catalogue_data_mode=='authorized_development_export'
    assert analysis.catalogue_snapshot_id=='SYNTHETIC-CONTRACT-ONLY'
    assert analysis.catalogue_snapshot_version=='disposable-v1'
    assert all(r.recommended_selling_price is None for r in analysis.product_recommendations)
    payload=json.dumps(requests)
    for private in ('53123','12345','PRIVATE_SYN_SUPPLIER','PRIVATE_SYN_COST_DOC','PRIVATE_SYN_INVOICE','PRIVATE_SYN_MARGIN_POLICY'):
        assert private not in payload
    preview=notification_text(analysis)
    assert '53123' not in preview and 'UJI DEVELOPMENT' in preview
    assert Storage(cfg.market_db_path).rows('notifications')==[]


def test_existing_private_http_gate_and_no_mutation_endpoints(cfg,tmp_path):
    cfg=settings(cfg,write(tmp_path,export()))
    with TestClient(create_app(cfg)) as client:
        path='/api/v1/market-intelligence/recommendations?analysis_id=test'
        assert client.get(path).status_code==401
        assert client.get(path,headers={'X-Role':'admin'}).status_code==401
        assert client.get(path,headers={'X-Service-Token':cfg.ai_service_token.get_secret_value()}).status_code==200
        assert client.post('/api/v1/market-intelligence/prices',headers={'X-Service-Token':cfg.ai_service_token.get_secret_value()},json={'price':1}).status_code==404


async def test_snapshot_cli_shows_only_sanitized_metadata(cfg,tmp_path):
    cfg=settings(cfg,write(tmp_path,export()))
    result=await command(Namespace(command='snapshot-check',fixture=False),cfg)
    assert result['valid'] and not result['actual_store_access_verified']
    assert '65000' not in json.dumps(result)
