import argparse
import asyncio
import json
import logging
import sys

from openai import AsyncOpenAI, APIStatusError
from pydantic import ValidationError

from .agent import execute
from .clients import NvidiaClient, TavilyClient
from .config import SafeError, Settings, require_secret
from .notifications import FonnteProvider, TelegramProvider, notification_text


from .diagnostics import probe_nvidia, probe_tavily


async def command(args, cfg):
    if args.command in ('seed-fs-development','export-fs-development'):
        from .fs_development import seed_development,export_development,write_new_json
        if not getattr(args,'development_data',False) or not getattr(args,'development_dir',None):
            raise SafeError('EXPLICIT_DEVELOPMENT_DATA_REQUIRED')
        if args.command=='seed-fs-development':
            if not args.fs_root:raise SafeError('FS_REPOSITORY_ROOT_REQUIRED')
            return seed_development(args.fs_root,args.development_dir)
        if not args.output:raise SafeError('PRIVATE_OUTPUT_PATH_REQUIRED')
        snapshot,provenance=export_development(args.development_dir,authorized=True)
        write_new_json(args.output,snapshot.model_dump(mode='json'))
        return {'valid':True,'snapshot_id':snapshot.snapshot_id,'snapshot_version':snapshot.snapshot_version,
            'data_mode':snapshot.data_mode,'products':len(snapshot.catalogue),'provenance':provenance}
    if args.command in ('runs','status','resume'):
        from .storage import Storage
        from .recovery import RunSession
        store=Storage(cfg.market_db_path)
        if args.command=='runs':
            return {'incomplete_runs':[r for r in store.runs(100) if r['status'] in ('failed','interrupted','running')]}
        run_id=getattr(args,'run_id',None)
        if not run_id:
            raise SafeError('RUN_ID_REQUIRED')
        if args.command=='status':
            state=store.checkpoint(run_id,inspect=True)
            status=RunSession.__new__(RunSession)
            status.run_id,status.state=run_id,state
            return status.sanitized()
        if not args.dry_run or args.notify or args.live:
            raise SafeError('RESUME_REQUIRES_DRY_RUN_WITHOUT_NOTIFICATION')
        analysis,delivery=await execute(cfg.model_copy(update={'dry_run':True}),fixture=args.fixture,
            storage=store,resume_id=run_id)
        preview=notification_text(analysis)
        return {'analysis':analysis.model_dump(mode='json'),'notification_previews':{'fonnte':preview,'telegram':preview},'notifications':delivery}
    if args.command=='snapshot-check':
        from .catalog import Catalog
        catalog=Catalog(cfg,args.fixture)
        return {'valid':True,'mode':catalog.data_mode,'snapshot_id':catalog.snapshot_id,
            'snapshot_version':catalog.snapshot_version,'product_count':len(catalog.products),
            'actual_store_access_verified':False}
    if args.command=='provider-check':
        bounded=cfg.model_copy(update={'provider_retry_attempts':1,'agent_max_model_calls':1,'agent_max_output_tokens':4096})
        client=NvidiaClient(bounded)
        try:
            await client.step([{'role':'system','content':'Connectivity check only.'},{'role':'user','content':'Reply READY.'}],[])
            return {'provider':'NVIDIA','model':cfg.nvidia_model,'status':'observed','usage':client.usage,'notifications_sent':0}
        finally:
            await client.close()
    if args.command=='demo-quantitative':
        from .controlled import run_controlled
        return await run_controlled(cfg)
    if args.command=='evaluate':
        from .evaluation import evaluate_development
        return await evaluate_development(cfg)
    if args.command == "test-nvidia":
        return await probe_nvidia(cfg)
    if args.command == "test-tavily":
        return await probe_tavily(cfg)
    if args.command in ("test-fonnte", "test-telegram", "telegram-chat-ids"):
        provider = FonnteProvider(cfg) if args.command == "test-fonnte" else TelegramProvider(cfg)
        try:
            if args.command == "telegram-chat-ids":
                if not args.show_private_chat_ids:
                    raise SafeError("LOCAL_CHAT_ID_DISPLAY_REQUIRES_EXPLICIT_FLAG")
                return {"local_only_private_chat_ids": await provider.private_chat_ids()}
            return await provider.connectivity()
        finally:
            await provider.close()
    if args.command == "notify-stored":
        from .stored_notifications import load_completed_analysis, validate_preview
        from .storage import Storage
        from .notifications import NotificationDispatcher
        if not args.analysis_id:
            raise SafeError("ANALYSIS_ID_REQUIRED")
        if args.live and (not args.notify or args.dry_run or getattr(args,'offline',False)):
            raise SafeError("STORED_LIVE_REQUIRES_PROVIDER_AND_NO_DRY_RUN")
        if cfg.scheduler_enabled:
            raise SafeError("DEVELOPMENT_NOTIFICATION_REQUIRES_SCHEDULER_DISABLED")
        store=Storage(cfg.market_db_path)
        analysis=load_completed_analysis(store,args.analysis_id,cfg,fixture=args.fixture)
        preview=notification_text(analysis)
        gate=validate_preview(preview,analysis,cfg)
        if args.dry_run or not args.live:
            cfg=cfg.model_copy(update={"dry_run":True})
        dispatcher=NotificationDispatcher(cfg,store)
        try:
            delivery=await dispatcher.dispatch(analysis,args.notify,args.live)
            return {"analysis_id":analysis.analysis_id,"reused_stored_analysis":True,"preview_gate":gate,
                "notification_previews":{"fonnte":preview,"telegram":preview},"notifications":delivery}
        finally:
            await dispatcher.close()
    if args.command == "run":
        if args.notify and not args.live:
            raise SafeError("NOTIFY_REQUIRES_EXPLICIT_LIVE_FLAG_AND_CONSENT_CONFIG")
        if args.offline and not args.fixture:
            raise SafeError("OFFLINE_REQUIRES_SYNTHETIC_FIXTURE")
        if args.dry_run or args.offline:
            cfg = cfg.model_copy(update={"dry_run": True})
        deps = {}
        if args.offline:
            from .fixtures import offline_dependencies
            deps = offline_dependencies(cfg)
        analysis, delivery = await execute(cfg, fixture=args.fixture, notify=args.notify,
            live_authorized=args.live, **deps)
        return {"analysis": analysis.model_dump(mode="json"), "notification_preview": notification_text(analysis), "notifications": delivery, "notification_previews": {"fonnte": notification_text(analysis), "telegram": notification_text(analysis)}}
    if args.command == "worker":
        from .scheduler import worker
        await worker(cfg, fixture=args.fixture)
        return {"worker": "stopped"}
    raise SafeError("UNKNOWN_COMMAND")


def main():
    parser = argparse.ArgumentParser(prog="rinainsight")
    parser.add_argument("command", choices=["test-nvidia", "test-tavily", "test-fonnte", "test-telegram", "telegram-chat-ids", "run", "worker", "serve", "notify-stored",'demo-quantitative','evaluate','runs','status','resume','provider-check','snapshot-check','seed-fs-development','export-fs-development'])
    parser.add_argument('--development-data',action='store_true',help='Explicit disposable FS-schema development data only')
    parser.add_argument('--development-dir',help='Private disposable seed/export directory; never a store DB')
    parser.add_argument('--fs-root',help='Existing repository root containing the actual FS schema source')
    parser.add_argument('--output',help='New private development snapshot JSON path; existing files are never overwritten')
    parser.add_argument('--run-id',help='Private incomplete run identifier; no model-controlled value')
    parser.add_argument("--analysis-id", help="Completed analysis ID in the private configured DB; no JSON import")
    parser.add_argument("--fixture", action="store_true", help="Use clearly labeled synthetic catalogue")
    parser.add_argument("--offline", action="store_true", help="Scripted offline demo, run + --fixture only")
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--notify", choices=["fonnte", "telegram", "both"])
    parser.add_argument("--live", action="store_true", help="Explicit live notification intent; config/consent/allowlist still required")
    parser.add_argument("--show-private-chat-ids", action="store_true")
    parser.add_argument("--request-timeout", type=float, help="Per-request timeout override; no .env write")
    parser.add_argument("--deadline", type=int, help="Agent deadline override; maximum 600 seconds")
    args = parser.parse_args()
    for name in ("httpx", "httpcore", "openai", "apscheduler"):
        logging.getLogger(name).setLevel(logging.CRITICAL)
    try:
        cfg = Settings()
        overrides = {}
        if args.request_timeout is not None:
            overrides["request_timeout_seconds"] = args.request_timeout
        if args.deadline is not None:
            overrides["agent_timeout_seconds"] = args.deadline
        if overrides:
            cfg = Settings.model_validate(cfg.model_dump() | overrides)
        if args.command == "serve":
            import uvicorn
            from .api import create_app
            uvicorn.run(create_app(cfg, fixture=args.fixture), host="127.0.0.1", port=8101, access_log=False)
            return
        print(json.dumps(asyncio.run(command(args, cfg)), ensure_ascii=True, indent=2))
    except SafeError as exc:
        print(json.dumps({"status": "blocked", "code": exc.code, "diagnostics": exc.diagnostics}), file=sys.stderr)
        raise SystemExit(2)
    except (ValidationError, ValueError):
        print('{"status":"blocked","code":"INVALID_CONFIGURATION"}', file=sys.stderr)
        raise SystemExit(2)
    except KeyboardInterrupt:
        pass
    except Exception:
        print('{"status":"blocked","code":"OPERATION_FAILED_SANITIZED"}', file=sys.stderr)
        raise SystemExit(2)


if __name__ == "__main__":
    main()
