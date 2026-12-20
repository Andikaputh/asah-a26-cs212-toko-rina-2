"""Portable profiles around the existing APScheduler worker and private API.

Live profile is explicitly disposable development, never production authorization.
No fallback research providers or synthetic replacement for failed live research.
"""
import argparse
import asyncio
import hashlib
import json
import logging
import os
import secrets
import signal
import socket
import subprocess
import sys
import time
from datetime import datetime,timedelta,timezone
from pathlib import Path

from pydantic import SecretStr
from .config import SafeError,Settings
from .fs_development import export_development,write_new_json
from .phase4_development import settings,run_development
from .storage import Storage

DAILY='06:00,12:00,18:00'

def runtime_path(runtime):
    path=Path(runtime).resolve()
    try:
        meta=json.loads((path/'runtime.json').read_text(encoding='utf-8'))
        if meta.get('kind')!='rinainsight-phase4-disposable-development' or meta.get('actual_store_data') is not False:raise ValueError
    except Exception:raise SafeError('DISPOSABLE_DEVELOPMENT_RUNTIME_REQUIRED') from None
    return path

def profile_settings(runtime,profile,repo):
    runtime=runtime_path(runtime);repo=Path(repo).resolve()
    if runtime.is_relative_to(repo/'fullstack/frontend'):raise SafeError('PRIVATE_RUNTIME_OUTSIDE_WEB_ROOT_REQUIRED')
    cfg=settings(runtime);local=Settings(_env_file=repo/'ai-engineering/.env')
    names=['nvidia_api_key','nvidia_base_url','nvidia_model','nvidia_mode','nvidia_reasoning_effort','nvidia_nemotron_reasoning_effort','provider_connect_timeout_seconds','nvidia_read_timeout_seconds','tavily_api_key','fonnte_api_token','fonnte_api_url','fonnte_target_phone','telegram_bot_token','telegram_chat_id','fonnte_recipient_allowlist','telegram_recipient_allowlist']
    from .model_profiles import DEVELOPMENT_MODEL
    # An explicit process override wins; a historical .env Kimi value remains
    # supported through RINA_NVIDIA_MODEL without editing private configuration.
    selected=os.environ.get('RINA_NVIDIA_MODEL', DEVELOPMENT_MODEL)
    current=runtime/'current-snapshot.json'
    if not current.exists():write_new_json(current,json.loads((runtime/'snapshot.json').read_text(encoding='utf-8')))
    policy=runtime/('scheduled-live-policy.json' if profile=='scheduled-live' else 'scheduled-research-policy.json' if profile=='scheduled-research' else 'scheduled-demo-policy.json')
    if profile in ('controlled-demo','scheduled-research') and not policy.exists():
        now=datetime.now(timezone.utc);write_policy(policy,now,now+timedelta(hours=24),'SUPERVISED-LIVE-RESEARCH-DRY-RUN' if profile=='scheduled-research' else 'CONTROLLED-DEVELOPMENT-ONLY')
    return cfg.model_copy(update={**{n:getattr(local,n) for n in names},'nvidia_model':selected,'scheduler_profile':profile,'scheduler_runtime':runtime,
        'scheduler_consent_path':runtime/'scheduled-live-consent.json','notification_policy_path':policy,
        'market_analysis_schedule':DAILY,'timezone':'Asia/Jakarta','market_catalog_path':current,
        'provider_retry_attempts':1,'request_timeout_seconds':45,'agent_timeout_seconds':240,
        'agent_max_model_calls':10,'agent_max_search_calls':8,'agent_max_web_requests':12,'agent_max_iterations':8,
        'agent_max_tokens':24000,'scheduler_recovery_attempts':0,
        # Live research may need several articles; the demo keeps its tighter limits.
        **({'agent_max_tokens':48000,'agent_max_search_results':5} if profile!='controlled-demo' else {})})

def write_policy(path,start,end,reference):
    write_new_json(path,{'contract_version':'rina-notification-policy-1.0','version':'SCHEDULED-DEVELOPMENT-1','data_mode':'authorized_development_export',
        'enabled':True,'approval_reference':reference,'reviewed_at':start.isoformat(),'valid_from':start.isoformat(),'valid_until':end.isoformat(),
        'channels':['fonnte','telegram'],'modes':['scheduled_digest'],'timezone':'Asia/Jakarta','delivery_windows':[{'start':'00:00','end':'23:59'}]})

def authorize_live(cfg,now=None,*,check_flags=True):
    now=now or datetime.now(timezone.utc);runtime=runtime_path(cfg.scheduler_runtime)
    if cfg.scheduler_profile!='scheduled-live' or cfg.market_snapshot_mode!='authorized_development_export':raise SafeError('PRODUCTION_SCHEDULER_NOT_APPROVED')
    if cfg.timezone!='Asia/Jakarta' or cfg.market_analysis_schedule!=DAILY:raise SafeError('DAILY_SCHEDULE_NOT_AUTHORIZED')
    try:
        raw_path=Path(cfg.scheduler_consent_path);path=raw_path.resolve()
        if path.parent!=runtime or raw_path.is_symlink():raise ValueError
        grant=json.loads(path.read_text(encoding='utf-8'))
        if grant['kind']!='supervised-development-scheduler-consent' or grant['actual_store_data'] is not False or grant['recipient_ownership_confirmed'] is not True:raise ValueError
        start,end=datetime.fromisoformat(grant['valid_from']),datetime.fromisoformat(grant['valid_until'])
        if not start<=now<=end or end-start>timedelta(hours=24) or grant['schedule']!=DAILY:raise ValueError
        for channel,name in [('fonnte','fonnte_target_phone'),('telegram','telegram_chat_id')]:
            target=getattr(cfg,name).get_secret_value()
            if not target or grant['recipients'][channel]!=hashlib.sha256(target.encode()).hexdigest():raise ValueError
            configured=getattr(cfg,'fonnte_recipient_allowlist' if channel=='fonnte' else 'telegram_recipient_allowlist').get_secret_value()
            if configured.strip() and target not in [value.strip() for value in configured.split(',')]:raise ValueError
            # The private operator grant explicitly enrolls these exact targets.
        if not grant['consent_reference'].strip():raise ValueError
    except Exception:raise SafeError('SCHEDULER_RECIPIENT_CONSENT_REQUIRED_OR_EXPIRED') from None
    if check_flags and not(cfg.scheduler_enabled and cfg.notification_enabled and cfg.notification_consent_confirmed and not cfg.dry_run):raise SafeError('LIVE_PROFILE_FLAGS_REQUIRED')
    return grant

def live_settings(cfg):
    authorize_live(cfg,check_flags=False)
    return cfg.model_copy(update={'scheduler_enabled':True,'notification_enabled':True,'notification_consent_confirmed':True,'dry_run':False,
        'fonnte_recipient_allowlist':SecretStr(cfg.fonnte_target_phone.get_secret_value()),'telegram_recipient_allowlist':SecretStr(cfg.telegram_chat_id.get_secret_value())})

def refresh_snapshot(cfg,slot):
    runtime=runtime_path(cfg.scheduler_runtime)
    snapshot,proof=export_development(runtime/'fs-data',authorized=True)
    if not proof['source_database_unchanged']:raise SafeError('FS_READ_ONLY_EXPORT_REQUIRED')
    target=runtime/'scheduled-snapshots'/(hashlib.sha256(slot.encode()).hexdigest()+'.json')
    if target.exists():raise SafeError('SCHEDULED_SNAPSHOT_ALREADY_EXISTS')
    target.parent.mkdir(parents=True,exist_ok=True);write_new_json(target,snapshot.model_dump(mode='json'))
    temp=runtime/('current-'+secrets.token_hex(8)+'.tmp');temp.write_text(snapshot.model_dump_json(),encoding='utf-8');os.replace(temp,runtime/'current-snapshot.json')
    return cfg.model_copy(update={'market_catalog_path':target})

def validate_start_inputs(cfg):
    """Check reviewed local inputs before spending live provider quota."""
    from .catalog import Catalog
    from .notification_policy import load_policy
    from .snapshots import ApprovedPricingPolicy
    now=datetime.now(timezone.utc)
    Catalog(cfg)
    policy=load_policy(cfg,cfg.market_snapshot_mode,now)
    if not policy or not policy.enabled or 'scheduled_digest' not in policy.modes or set(policy.channels)!={'fonnte','telegram'}:
        raise SafeError('SCHEDULED_DIGEST_POLICY_REQUIRED')
    pricing=ApprovedPricingPolicy.model_validate_json(cfg.market_pricing_policy_path.read_text(encoding='utf-8'))
    if not cfg.market_pricing_policy_authorized or not pricing.approved_at<=now or not pricing.valid_from<=now<=pricing.valid_until:
        raise SafeError('PRICING_POLICY_INVALID_OR_UNAUTHORIZED')
    export_development(Path(cfg.scheduler_runtime)/'fs-data',authorized=True)

async def provider_preflight(cfg,notifications=True):
    from .cli import command
    from .clients import TavilyClient
    from .evidence import EvidenceStore
    from .notifications import FonnteProvider,TelegramProvider,NotificationDispatcher
    checks={}
    async def check(name,call,deadline=105):
        started=time.monotonic()
        try:checks[name]={'status':'observed',**await asyncio.wait_for(call(),deadline)}
        except SafeError as e:checks[name]={'status':'blocked','code':e.code,'diagnostics':e.diagnostics}
        except TimeoutError:checks[name]={'status':'blocked','code':'PROVIDER_PREFLIGHT_DEADLINE_EXCEEDED'}
        except Exception:checks[name]={'status':'blocked','code':'SANITIZED_PROVIDER_PREFLIGHT_FAILURE'}
        checks[name]['seconds']=round(time.monotonic()-started,2)
    bounded=cfg.model_copy(update={'request_timeout_seconds':30,'nvidia_read_timeout_seconds':max(90,cfg.nvidia_read_timeout_seconds or cfg.request_timeout_seconds),'provider_retry_attempts':1,'notification_enabled':False,'notification_consent_confirmed':False,'scheduler_enabled':False,'dry_run':True})
    async def nvidia():return await command(argparse.Namespace(command='provider-check'),bounded)
    async def tavily():
        client=TavilyClient(bounded);evidence=EvidenceStore(bounded)
        try:
            rows=await client.search('perkembangan harga semen besi material bangunan Indonesia terbaru','news')
            if not rows:raise SafeError('TAVILY_NO_SEARCH_EVIDENCE')
            # One search + at most three extractions, within the existing shared
            # operation budget. A per-article failure cannot veto another source.
            from .provider_preflight import extract_first_valid
            return await extract_first_valid(client,evidence,rows)
        finally:await client.close()
    async def notification(channel):
        provider=FonnteProvider(bounded) if channel=='fonnte' else TelegramProvider(bounded)
        try:
            state=await provider.connectivity()
            if channel=='fonnte' and not(state['device_connected'] and state['quota_available']):raise SafeError('FONNTE_NOT_READY')
            if channel=='telegram':
                target=cfg.telegram_chat_id.get_secret_value();chat=await provider.request(provider.url('getChat'),json={'chat_id':target})
                if not(chat.get('ok') and chat.get('result',{}).get('type')=='private' and str(chat['result']['id'])==target):raise SafeError('PRIVATE_CHAT_NOT_VERIFIED')
            return {'authenticated':True,'message_sent':False}
        finally:await provider.close()
    calls=[check('nvidia',nvidia),check('tavily',tavily)]
    if notifications:calls += [check('fonnte',lambda:notification('fonnte')),check('telegram',lambda:notification('telegram'))]
    await asyncio.gather(*calls)
    return {'checked_at':datetime.now(timezone.utc).isoformat(),'providers':checks,'passed':all(v['status']=='observed' for v in checks.values()),'messages_sent':0,'model_substitution':False}

async def run_research(cfg, **kwargs):
    from .agent import execute
    if cfg.scheduler_profile != 'scheduled-research': raise SafeError('SUPERVISED_RESEARCH_PROFILE_REQUIRED')
    # A synthetic development catalogue cannot authorize real supplier costs.
    # Keep all live evidence/impact validation, but require numeric abstention.
    return await execute(cfg.model_copy(update={'market_pricing_policy_authorized':False,'pricing_numeric_authorized':False}), **kwargs)

async def run_worker(cfg,duration,demonstrate=False):
    from .scheduler import worker
    stop=asyncio.Event();request=Path(cfg.scheduler_runtime)/'worker-stop.request'
    request.unlink(missing_ok=True)
    async def stopping():
        deadline=time.monotonic()+duration if duration else float('inf')
        while not stop.is_set():
            if request.exists() or time.monotonic()>=deadline:stop.set();return
            await asyncio.sleep(.25)
    watcher=asyncio.create_task(stopping())
    async def announce():
        from .scheduler import ScheduleStore
        journal=ScheduleStore(Storage(cfg.market_db_path))
        while not stop.is_set():
            state=journal.state()
            if state['enabled']:
                print(json.dumps({'scheduler_status':'running','valid_worker_lease':True,'profile':cfg.scheduler_profile,'daily_schedule':state['daily_schedule'],'timezone':state['timezone'],'next_execution':state['next_scheduled_analysis'],'active_notification_channels':state['active_notification_channels'],'model':cfg.nvidia_model}),flush=True)
                return
            await asyncio.sleep(.1)
    announcer=asyncio.create_task(announce())
    try:await worker(cfg,stop=stop,runner=run_development if cfg.scheduler_profile=='controlled-demo' else run_research if cfg.scheduler_profile=='scheduled-research' else __import__('tokorina_ai.market_intelligence.agent',fromlist=['execute']).execute,demonstrate_now=demonstrate)
    finally:
        watcher.cancel();announcer.cancel();await asyncio.gather(watcher,announcer,return_exceptions=True)

async def wait_without_worker(runtime, duration, processes):
    """Keep the authenticated commerce app available after failed provider checks.

    This path never acquires a worker lease, calls an AI provider, or dispatches
    notifications. The existing stop action still owns shutdown.
    """
    request = Path(runtime) / 'worker-stop.request'
    request.unlink(missing_ok=True)
    deadline = time.monotonic() + duration if duration else float('inf')
    while not request.exists() and time.monotonic() < deadline:
        if any(process.poll() is not None for process in processes):
            raise SafeError('UNIFIED_SERVICE_EXITED_CHECK_PRIVATE_LOGS')
        await asyncio.sleep(.25)


async def start_stack(cfg,args,worker_blocked=None):
    # One launcher owns only its own child processes. Ports/duplicate-worker gates
    # are checked before any provider preflight or process creation.
    runtime=Path(cfg.scheduler_runtime);root=Path(args.repo_root).resolve()
    commands=[([sys.executable,'-m','tokorina_ai.market_intelligence.scheduled_profiles','serve','--runtime',str(runtime),'--profile',args.profile,'--repo-root',str(root)],root),
        (['node','fullstack/backend/server.js'],root),(['node','node_modules/vite/bin/vite.js','--config','vite.unified.config.js','--host','127.0.0.1','--port','5000','--strictPort'],root/'fullstack/frontend')]
    env=os.environ.copy();env.update(PYTHONPATH=str(root/'ai-engineering/src'),RINA_UNIFIED_DEVELOPMENT='true',RINA_UNIFIED_RUNTIME=str(runtime),PORT='5199',RINA_RESEARCH_MODE='controlled_development' if cfg.scheduler_profile=='controlled-demo' else 'live_development',NOTIFICATION_ENABLED='false',NOTIFICATION_CONSENT_CONFIRMED='false',SCHEDULER_ENABLED='false',DRY_RUN='true');env.pop('NODE_PATH',None)
    processes=[];logs=[]
    try:
        for index,(cmd,cwd) in enumerate(commands):
            log=(runtime/f'private-service-{index}.log').open('a',encoding='utf-8');logs.append(log)
            processes.append(subprocess.Popen(cmd,cwd=cwd,env=env,stdout=log,stderr=subprocess.STDOUT,creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0))
        import httpx
        async with httpx.AsyncClient(trust_env=False,timeout=2) as client:
            for attempt in range(100):
                if any(p.poll() is not None for p in processes):raise SafeError('UNIFIED_SERVICE_START_FAILED_CHECK_PRIVATE_LOGS')
                try:
                    checks=await asyncio.gather(client.get('http://127.0.0.1:8104/health'),client.get('http://127.0.0.1:5199/api/rinainsight/session'),client.get('http://127.0.0.1:5000/'))
                    if [r.status_code for r in checks]==[200,401,200]:break
                except httpx.HTTPError:pass
                await asyncio.sleep(.25)
            else:raise SafeError('UNIFIED_SERVICES_NOT_READY')
        print(json.dumps({'application_url':'http://127.0.0.1:5000/','profile':args.profile,'schedule':DAILY,'timezone':'Asia/Jakarta','runtime':str(runtime),'development_roles':['admin','owner','kasir','pencatat'],'credential_file':str(runtime/'application-credentials.json'),'scheduler_status':'inactive: '+worker_blocked if worker_blocked else 'worker starting; verify lease through scheduler-status','stop':'Ctrl+C or the launcher stop action'}),flush=True)
        if worker_blocked:
            await wait_without_worker(runtime,args.duration,processes)
        else:
            await run_worker(cfg,args.duration,args.demonstrate_now)
    finally:
        for p in reversed(processes):
            if p.poll() is None:p.terminate()
        for p in processes:
            try:p.wait(timeout=10)
            except subprocess.TimeoutExpired:p.kill();p.wait()
        for log in logs:log.close()

def main():
    parser=argparse.ArgumentParser();parser.add_argument('command',choices=['start','worker','serve','authorize','preflight','status','stop'])
    parser.add_argument('--runtime',required=True);parser.add_argument('--repo-root',required=True)
    parser.add_argument('--profile',choices=['controlled-demo','scheduled-live','scheduled-research'],default='controlled-demo')
    parser.add_argument('--duration',type=int,default=60);parser.add_argument('--demonstrate-now',action='store_true')
    parser.add_argument('--confirm-recipient-consent',action='store_true');parser.add_argument('--consent-reference',default='')
    args=parser.parse_args();runtime=Path(args.runtime).resolve();root=Path(args.repo_root).resolve()
    if not 0<=args.duration<=86400:raise SafeError('BOUNDED_DURATION_REQUIRED')
    if args.command=='stop':
        runtime_path(runtime);(runtime/'worker-stop.request').write_text('operator requested stop',encoding='utf-8');print('Stop requested; active analysis drains before lease release.');return
    if not (runtime/'runtime.json').exists():
        if args.command!='start' or args.profile not in ('controlled-demo','scheduled-research'):raise SafeError('PREPARE_DISPOSABLE_RUNTIME_FIRST')
        subprocess.run([sys.executable,str(root/'ai-engineering/scripts/prepare-unified-development.py'),'--development-data','--runtime',str(runtime)],check=True,cwd=root)
    cfg=profile_settings(runtime,args.profile,root)
    from .scheduler import ScheduleStore
    journal=ScheduleStore(Storage(cfg.market_db_path))
    if args.command=='status':print(json.dumps(journal.state(),indent=2));return
    if args.command=='authorize':
        if args.profile!='scheduled-live' or not args.confirm_recipient_consent or not args.consent_reference.strip():raise SafeError('EXPLICIT_RECIPIENT_OWNERSHIP_AND_CONSENT_REQUIRED')
        now=datetime.now(timezone.utc);end=now+timedelta(hours=24)
        recipients={channel:hashlib.sha256(getattr(cfg,name).get_secret_value().encode()).hexdigest() for channel,name in [('fonnte','fonnte_target_phone'),('telegram','telegram_chat_id')] if getattr(cfg,name).get_secret_value()}
        if len(recipients)!=2:raise SafeError('CONFIGURED_RECIPIENTS_REQUIRED')
        write_new_json(cfg.scheduler_consent_path,{'kind':'supervised-development-scheduler-consent','grant_id':secrets.token_hex(16),'actual_store_data':False,'recipient_ownership_confirmed':True,'consent_reference':args.consent_reference,'valid_from':now.isoformat(),'valid_until':end.isoformat(),'schedule':DAILY,'recipients':recipients})
        write_policy(cfg.notification_policy_path,now,end,args.consent_reference);print('Private development consent recorded for the configured recipients; no worker or delivery activated.');return
    if args.command=='serve':
        import uvicorn
        from .api import create_app
        from .agent import execute
        # Read-only dashboard and manual research never acquire live delivery flags.
        runner=run_development if args.profile=='controlled-demo' else run_research if args.profile=='scheduled-research' else execute
        uvicorn.run(create_app(cfg,runner=runner),host='127.0.0.1',port=8104,access_log=False,log_level='warning');return
    if journal.state()['enabled']:raise SafeError('SCHEDULER_WORKER_ALREADY_RUNNING')
    validate_start_inputs(cfg)
    if args.command=='start':
        for port in (5000,5199,8104):
            with socket.socket() as probe:
                try:probe.bind(('127.0.0.1',port))
                except OSError:raise SafeError('UNIFIED_APPLICATION_PORT_ALREADY_IN_USE') from None
    worker_blocked=None
    if args.profile=='scheduled-research':
        result=asyncio.run(provider_preflight(cfg,notifications=False));(runtime/'private-provider-preflight.json').write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result),flush=True)
        if not result['passed']:
            if args.command!='start':raise SafeError('LIVE_PREFLIGHT_FAILED_NO_SCHEDULER_STARTED')
            worker_blocked='LIVE_PREFLIGHT_FAILED_NO_SCHEDULER_STARTED'
    if args.profile=='scheduled-live':
        authorize_live(cfg,check_flags=False)
        from .notifications import NotificationDispatcher
        recipient_check=NotificationDispatcher(live_settings(cfg),Storage(cfg.market_db_path))
        try:
            recipient_check.recipient('fonnte');recipient_check.recipient('telegram')
        finally:asyncio.run(recipient_check.close())
        result=asyncio.run(provider_preflight(cfg));(runtime/'private-provider-preflight.json').write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result),flush=True)
        if not result['passed']:
            if args.command!='start':raise SafeError('LIVE_PREFLIGHT_FAILED_NO_SCHEDULER_STARTED')
            worker_blocked='LIVE_PREFLIGHT_FAILED_NO_SCHEDULER_STARTED'
        if not worker_blocked:cfg=live_settings(cfg)
    else:cfg=cfg.model_copy(update={'scheduler_enabled':True})
    if args.command=='preflight':print(json.dumps({'valid':True,'profile':args.profile,'scheduler_started':False}));return
    if args.profile=='scheduled-live' and args.demonstrate_now and not worker_blocked:
        with (runtime/'supervised-live-demo-attempted.json').open('x',encoding='utf-8') as f:json.dump({'started':time.time(),'one_scheduled_digest_per_channel':True},f)
    if worker_blocked:
        cfg=cfg.model_copy(update={'scheduler_enabled':False,'notification_enabled':False,'notification_consent_confirmed':False,'dry_run':True})
    asyncio.run(start_stack(cfg,args,worker_blocked=worker_blocked) if args.command=='start' else run_worker(cfg,args.duration,args.demonstrate_now))

if __name__=='__main__':
    try:main()
    except SafeError as e:print(json.dumps({'blocked':e.code,'scheduler_started':False}),flush=True);raise SystemExit(2)
