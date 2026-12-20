"""Actual repository DDL + controlled seed rows; no real store data/providers."""
import asyncio
import hashlib
import json
import os
import socket
import subprocess
import threading
import time
from datetime import datetime,timedelta,timezone
from pathlib import Path

import pytest
import uvicorn
from fastapi.testclient import TestClient

from tokorina_ai.market_intelligence.agent import execute
from tokorina_ai.market_intelligence.api import create_app
from tokorina_ai.market_intelligence.catalog import Catalog
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.evidence import EvidenceStore
from tokorina_ai.market_intelligence.fixtures import EXCERPT,URL,fixture_url
from tokorina_ai.market_intelligence.fs_development import seed_development,export_development,write_new_json
from tokorina_ai.market_intelligence.notifications import notification_text
from tokorina_ai.market_intelligence.storage import Storage

ROOT=Path(__file__).resolve().parents[2]


@pytest.fixture
def seeded(tmp_path,cfg):
    seed=tmp_path/'disposable-fs';manifest=seed_development(ROOT,seed)
    snapshot,provenance=export_development(seed,authorized=True)
    path=tmp_path/'private-snapshot.json';write_new_json(path,snapshot.model_dump(mode='json'))
    cfg=cfg.model_copy(update={'market_catalog_authorized':True,'market_catalog_path':path,
        'market_snapshot_mode':'authorized_development_export','market_pricing_policy_authorized':True,
        'market_pricing_policy_path':seed/'pricing-policy.json'})
    return seed,snapshot,provenance,cfg


class ControlledLLM:
    def __init__(self,catalog):
        self.turn=0;self.products=list(catalog.products);self.payloads=[]
        self.usage={'total_tokens':0,'mode':'controlled_development_no_external_inference'}
    async def step(self,messages,tools):
        self.payloads.append(json.dumps(messages,ensure_ascii=False));self.turn+=1
        source=hashlib.sha256(URL.encode()).hexdigest()[:20]
        if self.turn==1:name,args='search_news',{'query':'semen Indonesia'}
        elif self.turn==2:name,args='read_article',{'source_id':source}
        else:name,args='save_market_insight',{'market_summary':'DEVELOPMENT controlled evidence; bukan prakiraan pasar nyata.',
            'relevant_events':[{'event_id':'DEV-EVENT','headline':'DEVELOPMENT semen','summary':'DEVELOPMENT controlled supplier comparison.',
                'affected_materials':['semen'],'product_ids':self.products,'impact_direction':'increase','geographic_relevance':'Indonesia',
                'evidence':[{'source_id':source,'excerpt':EXCERPT}]}]}
        return {'calls':[{'id':'dev-'+str(self.turn),'name':name,'arguments':args}],'wire':None}


class ControlledWeb:
    def __init__(self):self.queries=[]
    async def search(self,query,kind):
        self.queries.append(query)
        return [{'url':URL,'title':'DEVELOPMENT controlled news','content':EXCERPT,'published_date':datetime.now(timezone.utc).isoformat()}]
    async def extract(self,source,evidence):return await evidence.replace_extract(source.id,EXCERPT)


async def controlled_run(cfg,storage=None):
    catalog=Catalog(cfg);model=ControlledLLM(catalog);web=ControlledWeb()
    analysis,delivery=await execute(cfg,fixture=False,storage=storage,llm=model,web=web,
        evidence=EvidenceStore(cfg,url_validator=fixture_url))
    return analysis,delivery,model,web


def test_actual_fs_schema_export_and_read_only_provenance(seeded):
    directory,snapshot,proof,cfg=seeded
    before=hashlib.sha256((directory/'rina-development.sqlite3').read_bytes()).hexdigest()
    again,proof=export_development(directory,authorized=True)
    assert proof['source_database_unchanged'] and before==proof['source_database_sha256']
    assert proof['schema_sha256']==hashlib.sha256((ROOT/'fullstack/backend/database/schema.sql').read_bytes()).hexdigest()
    catalog=Catalog(cfg)
    assert set(catalog.products)=={'DEV-INC','DEV-DEC','DEV-STABLE','DEV-MISSING'}
    assert catalog.get('DEV-INC').base_units_per_pricing_unit==40
    assert catalog.get('DEV-INC').current_acquisition_cost==65000
    assert catalog.get('DEV-INC').retail_price==78000 and catalog.get('DEV-INC').wholesale_price==75000
    assert len(snapshot.supplier_history)==6 and not proof['actual_store_data']
    data=snapshot.model_dump_json()
    for hidden in ['13131','PRIVATE_CUSTOMER_SENTINEL','PRIVATE_CONTACT_SENTINEL','PRIVATE_DEVELOPMENT_SUPPLIER_SENTINEL','buy_price_at_sale']:
        assert hidden not in data


async def test_fs_rows_drive_pricing_previews_and_external_payload_minimization(seeded):
    directory,snapshot,proof,cfg=seeded
    a,delivery,llm,web=await controlled_run(cfg)
    observed={r.product_id:r.recommended_selling_price for r in a.product_recommendations if r.tariff=='retail'}
    assert {k:str(v) if v is not None else None for k,v in observed.items()}=={
        'DEV-INC':'82000','DEV-DEC':'75000','DEV-STABLE':'78000','DEV-MISSING':None}
    assert a.catalogue_snapshot_id==snapshot.snapshot_id and a.catalogue_data_mode=='authorized_development_export'
    payload=' '.join(llm.payloads+web.queries)
    for private in ['65000','68250','62500','13131','SUP-DEV-001','INV-DEV','PRIVATE_CUSTOMER_SENTINEL','FSDEV-pricing-v1',cfg.ai_service_token.get_secret_value()]:
        assert private not in payload
    preview=notification_text(a)
    assert 'EKSPOR DEVELOPMENT' in preview and '13131' not in preview
    assert all(result['status']=='dry_run' for result in delivery.values())
    assert Storage(cfg.market_db_path).rows('notifications')==[]


async def test_missing_policy_preserves_null_advice(seeded):
    *_,cfg=seeded
    cfg=cfg.model_copy(update={'market_pricing_policy_authorized':False})
    a,*_=await controlled_run(cfg)
    assert all(r.recommended_selling_price is None for r in a.product_recommendations)


@pytest.mark.parametrize('condition',['unauthorized','bad_unit','stale_review','changed_binding','changed_database','wrong_manifest'])
def test_export_rejects_invalid_or_unauthorized_development_inputs(seeded,condition):
    directory,*_=seeded
    if condition=='unauthorized':
        with pytest.raises(SafeError,match='NOT_AUTHORIZED'):export_development(directory)
        return
    review_path=directory/'review.json';review=json.loads(review_path.read_text())
    if condition=='bad_unit':review['products'][0]['pricing_uom']='INVALID_UOM'
    elif condition=='stale_review':review['reviewed_at']='2020-01-01T00:00:00Z'
    elif condition=='changed_binding':review['purchases'][0]['supplier_id']='UNKNOWN-SUPPLIER'
    elif condition=='changed_database':
        with (directory/'rina-development.sqlite3').open('ab') as f:f.write(b'CHANGED')
    elif condition=='wrong_manifest':
        p=directory/'seed-manifest.json';data=json.loads(p.read_text());data['actual_store_data']=True;p.write_text(json.dumps(data))
    review_path.write_text(json.dumps(review))
    with pytest.raises(SafeError):export_development(directory,authorized=True)


def test_missing_source_extensions_stay_missing(seeded):
    directory,*_=seeded
    path=directory/'review.json';review=json.loads(path.read_text());review['products']=[];review['purchases']=[]
    path.write_text(json.dumps(review))
    snapshot,proof=export_development(directory,authorized=True)
    assert all(p.current_acquisition_cost is None and p.wholesale_price is None and p.specification=='' for p in snapshot.products())
    assert all(p.materials==['unknown'] for p in snapshot.products())
    assert snapshot.supplier_history==[] and proof['gaps']


def test_seed_and_export_never_overwrite_existing_files(seeded,tmp_path):
    directory,*_=seeded
    original=(directory/'rina-development.sqlite3').read_bytes()
    with pytest.raises(FileExistsError):seed_development(ROOT,directory)
    assert (directory/'rina-development.sqlite3').read_bytes()==original
    p=tmp_path/'keep.json';p.write_text('KEEP')
    with pytest.raises(FileExistsError):write_new_json(p,{'replace':True})
    assert p.read_text()=='KEEP'


async def test_dashboard_http_contract_pagination_denial_and_hpp_exclusion(seeded):
    *_,cfg=seeded
    a,*_=await controlled_run(cfg)
    store=Storage(cfg.market_db_path);store.start('incomplete');store.fail('incomplete','NVIDIA_UNAVAILABLE')
    with TestClient(create_app(cfg)) as client:
        headers={'X-Service-Token':cfg.ai_service_token.get_secret_value()};prefix='/api/v1/market-intelligence/dashboard'
        assert client.get(prefix+'/latest').status_code==401
        assert client.get(prefix+'/latest',headers={'X-Role':'admin'}).status_code==401
        latest=client.get(prefix+'/latest',headers=headers).json()
        assert latest['latest_attempt']['id']=='incomplete' and latest['analysis']['analysis_id']==a.analysis_id
        serialized=json.dumps(latest)
        for hidden in ['current_acquisition_cost','estimated_new_acquisition_cost','SUP-DEV-001','INV-DEV','13131']:
            assert hidden not in serialized
        page=client.get(prefix+'/history?limit=1&offset=0',headers=headers).json()
        assert page['pagination']['total']==2 and page['pagination']['has_more']
        assert len(client.get(prefix+'/history?limit=1&offset=1',headers=headers).json()['items'])==1
        assert client.get(prefix+'/history?limit=101',headers=headers).status_code==422
        assert client.get(prefix+'/analyses/incomplete',headers=headers).status_code==409
        assert client.get(prefix+'/analyses/missing',headers=headers).status_code==404
        assert client.get(prefix+'/notifications',headers=headers).json()['items']==[]


def test_existing_snapshot_cli_consumes_fs_schema_export(seeded):
    *_,cfg=seeded
    env=dict(os.environ);env.update(PYTHONPATH=str(ROOT/'ai-engineering/src'),MARKET_CATALOG_PATH=str(cfg.market_catalog_path),
        MARKET_CATALOG_AUTHORIZED='true',MARKET_SNAPSHOT_MODE='authorized_development_export',
        NOTIFICATION_ENABLED='false',NOTIFICATION_CONSENT_CONFIRMED='false',SCHEDULER_ENABLED='false',DRY_RUN='true')
    import sys
    p=subprocess.run([sys.executable,'-m','tokorina_ai.market_intelligence.cli','snapshot-check'],cwd=ROOT/'ai-engineering',env=env,capture_output=True,text=True,timeout=20)
    assert p.returncode==0
    result=json.loads(p.stdout);assert result['valid'] and result['product_count']==4 and not result['actual_store_access_verified']


def test_express_bridge_against_actual_local_ai_service(seeded,tmp_path):
    *_,cfg=seeded
    from tokorina_ai.market_intelligence.notifications import notification_text
    captured=[]
    async def runner(settings,**kwargs):
        a,delivery,llm,web=await controlled_run(settings,kwargs.get('storage'))
        captured.append({'analysis_id':a.analysis_id,'previews':{'fonnte':notification_text(a),'telegram':notification_text(a)}})
        return a,delivery
    app=create_app(cfg,runner=runner)
    sock=socket.socket();sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    server=uvicorn.Server(uvicorn.Config(app,log_level='critical',access_log=False))
    thread=threading.Thread(target=server.run,kwargs={'sockets':[sock]},daemon=True);thread.start()
    deadline=time.monotonic()+10
    while not server.started and time.monotonic()<deadline:time.sleep(.01)
    assert server.started,'Local HTTP service did not start'
    env=dict(os.environ)
    # Normal installations resolve the existing backend dependency locally. The
    # shared workspace fallback is read-only and never modifies the original repo.
    deps=Path(r'E:\Capstone\Capstone-Project-ASAH-Toko-Rina\fullstack\backend\node_modules')
    if not (ROOT/'fullstack/backend/node_modules/express').exists() and deps.exists():env['NODE_PATH']=str(deps)
    env.update(RINA_TEST_AI_BASE=f'http://127.0.0.1:{port}',RINA_TEST_AI_TOKEN=cfg.ai_service_token.get_secret_value(),
        RINA_TEST_SNAPSHOT=str(cfg.market_catalog_path),RINA_TEST_POLICY=str(cfg.market_pricing_policy_path))
    try:
        result=subprocess.run(['node','--test',str(ROOT/'fullstack/backend/integrations/rinainsight/developmentBridge.test.cjs')],
            cwd=ROOT,env=env,capture_output=True,text=True,timeout=60)
        (tmp_path/'private-node-test.txt').write_text(result.stdout+result.stderr)
        assert result.returncode==0,'Express contract suite failed; inspect private local test output'
        assert captured and set(captured[0]['previews'])=={'fonnte','telegram'}
        assert Storage(cfg.market_db_path).rows('notifications')==[]
    finally:
        server.should_exit=True;thread.join(timeout=10);sock.close()
