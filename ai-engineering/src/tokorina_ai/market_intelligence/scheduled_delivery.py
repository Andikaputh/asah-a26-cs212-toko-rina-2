"""Reviewed slot digests, distinct from unchanged material-change deduplication."""
import json
from datetime import datetime,timezone
from zoneinfo import ZoneInfo

from .config import SafeError
from .notification_policy import DecisionStore,load_policy,digest
from .notifications import NotificationDispatcher
from .stored_notifications import load_completed_analysis,validate_preview

TITLES={'06:00':'Morning Market Insight','12:00':'Midday Market Update','18:00':'Evening Market Insight'}

def digest_prefix(slot):
    try:
        ident,stamp=slot.split('@',1);due=datetime.fromisoformat(stamp)
        if due.tzinfo is None:raise ValueError
        title=TITLES.get(ident.removeprefix('rinainsight-'),'Supervised Scheduled Demonstration')
    except Exception:raise SafeError('INVALID_SCHEDULED_SLOT') from None
    return 'DEVELOPMENT TEST — SYNTHETIC CATALOGUE\n'+title+'\nSlot: '+due.astimezone(ZoneInfo('Asia/Jakarta')).strftime('%d-%m-%Y %H:%M WIB')+'\n\n'

async def scheduled_digest(storage,cfg,analysis_id,slot,now,*,providers=None,clock_mode='system'):
    DecisionStore(storage)  # Reuse its durable, public decision projection.
    policy=load_policy(cfg,cfg.market_snapshot_mode,now)
    if not policy or not policy.enabled or 'scheduled_digest' not in policy.modes:
        raise SafeError('SCHEDULED_DIGEST_POLICY_REQUIRED')
    if cfg.scheduler_profile=='scheduled-live':
        from .scheduled_profiles import authorize_live
        authorize_live(cfg,now)
    elif cfg.notification_enabled or cfg.notification_consent_confirmed or not cfg.dry_run:
        raise SafeError('CONTROLLED_PROFILE_REQUIRES_DRY_RUN')
    analysis=load_completed_analysis(storage,analysis_id,cfg,now=now,allow_empty_events=True)
    local=now.astimezone(ZoneInfo(policy.timezone)).strftime('%H:%M')
    if not any(w.start<=local<=w.end for w in policy.delivery_windows):
        raise SafeError('OUTSIDE_APPROVED_DELIVERY_WINDOW')
    # The dispatcher validates the full final preview and atomically reserves the
    # recipient/channel/slot before each real provider call. Never a fake receipt.
    dispatcher=NotificationDispatcher(cfg,storage,providers)
    try:
        results={}
        for channel in policy.channels:
            results.update(await dispatcher.dispatch(analysis,channel,live_authorized=cfg.scheduler_profile=='scheduled-live',scheduled_slot=slot))
    finally:await dispatcher.close()
    decisions=[]
    for channel,outcome in results.items():
        status=outcome['status'];submitted=1 if status in ('queued','accepted') else 0
        decision={'analysis_id':analysis_id,'channel':channel,'delivery_mode':'scheduled_live' if cfg.scheduler_profile=='scheduled-live' else 'dry_run',
            'evaluated_at':now.isoformat(),'clock_mode':clock_mode,'policy_version':policy.version,
            'eligible':status!='skipped','reasons':['SCHEDULED_DIGEST'] if status!='skipped' else ['PREVIOUSLY_DISPATCHED_OR_PREVIEWED'],
            'eligible_product_count':len({r.product_id for r in analysis.product_recommendations}),
            'status':status,'code':outcome['code'],'messages_sent':submitted,'slot':slot}
        with storage.connection() as db:
            db.execute('INSERT INTO notification_decisions VALUES(?,?,?,?,?) ON CONFLICT(analysis_id,channel,scope) DO UPDATE SET data=excluded.data,updated=excluded.updated',
                (analysis_id,channel,digest(['scheduled_digest',slot]),json.dumps(decision),now.timestamp()))
        decisions.append(decision)
    return {'analysis_id':analysis_id,'decisions':decisions,'notifications':results,'messages_sent':sum(d['messages_sent'] for d in decisions)}
