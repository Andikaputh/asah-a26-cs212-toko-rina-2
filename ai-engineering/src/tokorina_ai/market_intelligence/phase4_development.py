"""Explicitly isolated connected UI development; zero external provider calls."""
import argparse
import asyncio
import hashlib
import json
import secrets
from datetime import datetime,timezone
from pathlib import Path

from .agent import execute
from .catalog import Catalog
from .config import Settings,SafeError
from .evidence import EvidenceStore,canonical_url
from .fs_development import seed_development,export_development,write_new_json

URL='https://example.com/development-semen-market'
EXCERPT='DEVELOPMENT: berita terkontrol tentang semen dan energi Indonesia untuk pengujian integrasi; bukan berita pasar nyata.'


async def development_url(url):
    if url!=URL:raise SafeError('DEVELOPMENT_SOURCE_ONLY')
    return canonical_url(url)


class DevelopmentModel:
    def __init__(self,ids,scenario='success'):
        self.ids,self.scenario,self.turn=ids,scenario,0
        self.usage={'total_tokens':0,'mode':'controlled_development_no_external_calls'}
    async def step(self,messages,tools):
        self.turn+=1
        await asyncio.sleep(.25)
        if self.scenario=='provider503' and self.turn==2:raise SafeError('NVIDIA_UNAVAILABLE',{'category':'controlled_provider_unavailable','http_status':503})
        if self.scenario=='timeout' and self.turn==2:raise SafeError('NVIDIA_TIMEOUT_OR_CONNECTION',{'category':'controlled_request_timeout'})
        sid=hashlib.sha256(URL.encode()).hexdigest()[:20]
        if self.turn==1:name,args='search_news',{'query':'semen Indonesia'}
        elif self.turn==2:name,args='read_article',{'source_id':sid}
        else:name,args='save_market_insight',{'market_summary':'Perbandingan biaya dan harga dari database FS development. Bukti publik di bawah adalah skenario uji, bukan riset pasar live.',
            'relevant_events':[{'event_id':'FSDEV-EVENT','headline':'Semen: bandingkan biaya sebelum memperbarui harga jual',
                'summary':'Evaluasi terkontrol menggunakan catatan pembelian development dan kebijakan yang ditinjau. Verifikasi kondisi pasar dan supplier sebelum mengambil keputusan nyata.',
                'affected_materials':['semen'],'product_ids':self.ids,'impact_direction':'uncertain','geographic_relevance':'Indonesia',
                'evidence':[{'source_id':sid,'excerpt':EXCERPT}],
                'uncertainties':['Sumber contoh development, bukan pemberitaan atau penawaran supplier nyata.']} ]}
        return {'calls':[{'id':'development-'+str(self.turn),'name':name,'arguments':args}],'wire':None}


class DevelopmentWeb:
    async def search(self,query,kind):return [{'url':URL,'title':'Sumber contoh development: semen dan energi Indonesia',
        'content':EXCERPT,'published_date':datetime.now(timezone.utc).isoformat()}]
    async def extract(self,source,evidence):return await evidence.replace_extract(source.id,EXCERPT)


async def run_development(cfg,*,scenario='success',**kwargs):
    if cfg.notification_enabled or cfg.notification_consent_confirmed or cfg.scheduler_enabled or not cfg.dry_run:
        raise SafeError('DEVELOPMENT_SAFETY_FLAGS_REQUIRED')
    catalog=Catalog(cfg)
    if catalog.data_mode!='authorized_development_export':raise SafeError('DEVELOPMENT_SNAPSHOT_ONLY')
    return await execute(cfg,fixture=False,storage=kwargs.get('storage'),resume_id=kwargs.get('resume_id'),run_id=kwargs.get('run_id'),
        llm=DevelopmentModel(list(catalog.products),scenario),web=DevelopmentWeb(),
        evidence=EvidenceStore(cfg,url_validator=development_url))


def settings(runtime):
    runtime=Path(runtime).resolve()
    meta=json.loads((runtime/'runtime.json').read_text(encoding='utf-8'))
    if meta.get('kind')!='rinainsight-phase4-disposable-development' or meta.get('actual_store_data') is not False:
        raise SafeError('DEVELOPMENT_RUNTIME_REQUIRED')
    return Settings(_env_file=None,notification_enabled=False,notification_consent_confirmed=False,
        scheduler_enabled=False,dry_run=True,market_db_path=runtime/'advisory.sqlite3',
        market_catalog_authorized=True,market_catalog_path=runtime/'snapshot.json',market_snapshot_mode='authorized_development_export',
        market_pricing_policy_authorized=True,market_pricing_policy_path=runtime/'fs-data/pricing-policy.json',
        ai_service_token=meta['ai_service_token'])


def prepare(repo,runtime):
    runtime=Path(runtime).resolve();runtime.mkdir(parents=True,exist_ok=True)
    seed_development(repo,runtime/'fs-data')
    snapshot,proof=export_development(runtime/'fs-data',authorized=True)
    write_new_json(runtime/'snapshot.json',snapshot.model_dump(mode='json'))
    accounts=[];credentials={}
    for role,user in [('admin','admin_dev'),('owner','owner_dev'),('kasir','kasir_dev'),('pencatat','pencatat_dev')]:
        password=secrets.token_urlsafe(18);credentials[user]=password
        salt=secrets.token_hex(16)
        accounts.append({'username':user,'salt':salt,'password_hash':hashlib.scrypt(password.encode(),salt=bytes.fromhex(salt),n=16384,r=8,p=1,dklen=32).hex(),
            'role':role,'status':'active','authenticated':True,'display_name':role.title()+' Development',
            'permissions':['market:read','market:analyze'] if role in ('owner','admin') else []})
    write_new_json(runtime/'runtime.json',{'kind':'rinainsight-phase4-disposable-development','actual_store_data':False,
        'ai_service_token':secrets.token_urlsafe(32),'accounts':accounts,'source_provenance':proof})
    write_new_json(runtime/'credentials.json',credentials)
    cfg=settings(runtime)
    a,_=asyncio.run(run_development(cfg))
    return {'prepared':True,'runtime':str(runtime),'analysis_id':a.analysis_id,'mode':'controlled_development','external_api_calls':0,
            'credentials_file':str(runtime/'credentials.json'),'messages_sent':0}


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('command',choices=['prepare','serve']);parser.add_argument('--runtime',required=True)
    parser.add_argument('--development-data',action='store_true');parser.add_argument('--repo-root')
    parser.add_argument('--port',type=int,default=8104);parser.add_argument('--scenario',choices=['success','provider503','timeout'],default='success')
    args=parser.parse_args()
    if not args.development_data:raise SafeError('EXPLICIT_DEVELOPMENT_DATA_REQUIRED')
    if args.command=='prepare':
        if not args.repo_root:raise SafeError('FS_REPOSITORY_ROOT_REQUIRED')
        print(json.dumps(prepare(args.repo_root,args.runtime)))
    else:
        import uvicorn
        from .api import create_app
        cfg=settings(args.runtime)
        async def runner(config,**kwargs):return await run_development(config,scenario=args.scenario,**kwargs)
        uvicorn.run(create_app(cfg,runner=runner),host='127.0.0.1',port=args.port,access_log=False,log_level='warning')


if __name__=='__main__':main()
