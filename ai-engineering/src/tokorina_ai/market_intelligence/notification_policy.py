"""Reviewed deterministic notification decisions; Phase 5 only produces dry-run previews."""
import hashlib
import json
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path
from typing import Literal
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, Field, model_validator

from .config import SafeError
from .dashboard import completed, preview
from .notifications import NotificationDispatcher, fingerprint
from .schemas import Analysis


class DeliveryWindow(BaseModel):
    model_config = ConfigDict(extra='forbid', hide_input_in_errors=True)
    start: str = Field(pattern=r'^([01]\d|2[0-3]):[0-5]\d$')
    end: str = Field(pattern=r'^([01]\d|2[0-3]):[0-5]\d$')


class NotificationPolicy(BaseModel):
    model_config = ConfigDict(extra='forbid', hide_input_in_errors=True)
    contract_version: Literal['rina-notification-policy-1.0']
    version: str = Field(pattern=r'^[A-Za-z0-9_.-]{1,80}$')
    data_mode: Literal['authorized_development_export', 'actual_authorized', 'synthetic_fixture']
    enabled: bool = False
    approval_reference: str = Field(min_length=1, max_length=200)
    reviewed_at: datetime
    valid_from: datetime
    valid_until: datetime
    timezone: Literal['Asia/Jakarta'] = 'Asia/Jakarta'
    channels: list[Literal['fonnte', 'telegram']] = Field(default_factory=list, max_length=2)
    modes: list[Literal['material_change', 'daily_digest', 'scheduled_digest']] = Field(default_factory=list, max_length=3)
    minimum_change_rupiah: Decimal | None = Field(None, gt=0, le=Decimal('1e12'))
    minimum_change_percent: Decimal | None = Field(None, gt=0, le=100)
    allow_qualitative_events: bool = False
    delivery_windows: list[DeliveryWindow] = Field(default_factory=list, max_length=6)

    @model_validator(mode='after')
    def reviewed(self):
        if any(v.tzinfo is None for v in [self.reviewed_at, self.valid_from, self.valid_until]):
            raise ValueError('Aware policy dates required')
        if self.valid_from >= self.valid_until or len(set(self.channels)) != len(self.channels) or len(set(self.modes)) != len(self.modes):
            raise ValueError('Invalid policy configuration')
        if self.enabled and (not self.channels or not self.modes or not self.delivery_windows):
            raise ValueError('Explicit channels, modes and delivery windows required')
        if self.enabled and 'material_change' in self.modes and self.minimum_change_rupiah is None and self.minimum_change_percent is None:
            raise ValueError('Reviewed materiality threshold required')
        return self


def load_policy(cfg, data_mode, now):
    if not cfg.notification_policy_path:
        return None
    try:
        path = Path(cfg.notification_policy_path)
        if path.stat().st_size > 100000:
            raise ValueError
        policy = NotificationPolicy.model_validate_json(path.read_text(encoding='utf-8'))
        if policy.data_mode != data_mode or not policy.reviewed_at <= now or not policy.valid_from <= now <= policy.valid_until:
            raise ValueError
        return policy
    except Exception:
        raise SafeError('NOTIFICATION_POLICY_INVALID_OR_UNREVIEWED') from None


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(',', ':')).encode()).hexdigest()


def public_facts(analysis):
    """Ignore generated IDs, retrieval/publication refresh timestamps and model prose.
    A changed source body is new evidence; a fresh fetch of the same body is not.
    Only selling-price facts enter this ledger, never confidential cost/policy data.
    """
    facts = {}
    sources = {s.id: (s.url, s.content_digest) for s in analysis.sources}
    for r in analysis.product_recommendations:
        events = [e for e in analysis.relevant_events if r.product_id in e.product_ids]
        links = sorted({sources[l.source_id] for e in events for l in e.evidence if l.source_id in sources})
        key = json.dumps([r.product_id, r.tariff, r.unit, r.currency])
        facts[key] = {'price': str(r.recommended_selling_price) if r.recommended_selling_price is not None else None,
            'current_price': str(r.current_selling_price), 'direction': r.impact_direction,
            'evidence': r.evidence_class, 'source_identity': digest(links), 'linked': bool(links),
            'numeric': r.recommended_selling_price is not None and r.evidence_class in {
                'VERIFIED_SUPPLIER_COST_CHANGE', 'HISTORICAL_MODEL_ESTIMATE', 'APPROVED_MARKET_SCENARIO'}}
    return facts


def material_change(old, new, policy):
    difference = abs(Decimal(new) - Decimal(old))
    percent = difference / abs(Decimal(old)) * 100 if Decimal(old) else None
    return difference > 0 and ((policy.minimum_change_rupiah is not None and difference >= policy.minimum_change_rupiah)
        or (policy.minimum_change_percent is not None and percent is not None and percent >= policy.minimum_change_percent))


class NoLiveProvider:
    async def send(self, *args):
        raise SafeError('PHASE5_LIVE_DELIVERY_PROHIBITED')


class DecisionStore:
    def __init__(self, storage):
        self.storage = storage
        with storage.connection() as db:
            db.executescript('''
                CREATE TABLE IF NOT EXISTS notification_decisions(
                    analysis_id TEXT, channel TEXT, scope TEXT, data TEXT, updated REAL,
                    PRIMARY KEY(analysis_id,channel,scope));
                CREATE TABLE IF NOT EXISTS notification_policy_baselines(
                    scope TEXT, channel TEXT, fact_key TEXT, data TEXT,
                    PRIMARY KEY(scope,channel,fact_key));
                CREATE TABLE IF NOT EXISTS notification_policy_ledger(
                    scope TEXT, channel TEXT, kind TEXT, fingerprint TEXT, analysis_id TEXT, created REAL,
                    PRIMARY KEY(scope,channel,kind,fingerprint));
            ''')

    def latest(self):
        with self.storage.connection() as db:
            # Durable insertion order remains meaningful when a test clock is ahead of wall time.
            rows = db.execute('SELECT data FROM notification_decisions ORDER BY rowid DESC LIMIT 2').fetchall()
        return [json.loads(row['data']) for row in rows]

    async def process(self, cfg, analysis_id, now=None, *, clock_mode='system'):
        now = now or datetime.now(timezone.utc)
        # This phase deliberately cannot enroll recipients or send messages, even if an operator misconfigures flags.
        if cfg.notification_enabled or cfg.notification_consent_confirmed or not cfg.dry_run:
            raise SafeError('PHASE5_REQUIRES_DRY_RUN_DELIVERY')
        safe = completed(self.storage, analysis_id)
        analysis = Analysis.model_validate(self.storage.result(analysis_id)['result'])
        if analysis.analysis_timestamp.tzinfo is None or any(not r.current_selling_price.is_finite() or r.current_selling_price <= 0 or
            r.recommended_selling_price is not None and (not r.recommended_selling_price.is_finite() or r.recommended_selling_price <= 0)
            for r in analysis.product_recommendations):
            raise SafeError('NOTIFICATION_ANALYSIS_INVALID')
        policy = load_policy(cfg, analysis.catalogue_data_mode or analysis.catalog_mode, now)
        channels = policy.channels if policy and policy.channels else ['fonnte', 'telegram']
        facts = public_facts(analysis)
        decisions = []
        for channel in channels:
            # Preview state is a separate lane; it can never count as real dispatch or suppress a later approved live lane.
            scope = digest(['dry_run', policy.version if policy else 'unconfigured', analysis.catalog_mode])
            decision = {'analysis_id': analysis_id, 'channel': channel, 'delivery_mode': 'dry_run',
                'evaluated_at': now.isoformat(), 'clock_mode': clock_mode,
                'policy_version': policy.version if policy else None, 'eligible': False, 'reasons': [],
                'eligible_product_count': 0, 'status': 'skipped', 'messages_sent': 0}
            now_local = now.astimezone(ZoneInfo('Asia/Jakarta'))
            clock = now_local.strftime('%H:%M')
            within = policy and any(w.start <= clock <= w.end if w.start <= w.end else clock >= w.start or clock <= w.end for w in policy.delivery_windows)
            with self.storage.connection() as db:
                db.execute('BEGIN IMMEDIATE')
                previous = {row['fact_key']: json.loads(row['data']) for row in db.execute(
                    'SELECT fact_key,data FROM notification_policy_baselines WHERE scope=? AND channel=?', (scope, channel))}
                reasons, changed = set(), []
                if not policy:
                    reasons.add('POLICY_NOT_CONFIGURED')
                elif not policy.enabled:
                    reasons.add('NOTIFICATIONS_DISABLED_BY_POLICY')
                elif not within:
                    reasons.add('OUTSIDE_APPROVED_WINDOW')
                elif not 0 <= (now - analysis.analysis_timestamp).total_seconds() <= cfg.notification_max_analysis_age_hours * 3600:
                    reasons.add('ANALYSIS_STALE_OR_FUTURE')
                else:
                    if 'material_change' in policy.modes:
                        for key, value in facts.items():
                            old = previous.get(key)
                            if value['numeric'] and value['linked']:
                                reference = old['price'] if old and old['price'] is not None else value['current_price']
                                if material_change(reference, value['price'], policy):
                                    reasons.add('MATERIAL_CHANGE'); changed.append(key)
                                elif old and value['evidence'] != old['evidence']:
                                    reasons.add('NEW_VALIDATED_EVIDENCE'); changed.append(key)
                                elif old and value['source_identity'] != old['source_identity'] and value['direction'] != 'stable':
                                    reasons.add('NEW_RELEVANT_EVENT'); changed.append(key)
                            elif policy.allow_qualitative_events and value['linked'] and value['direction'] in ('increase', 'decrease') and (not old or old['source_identity'] != value['source_identity']):
                                reasons.add('QUALITATIVE_ADVISORY'); changed.append(key)
                    material_key = digest(facts)
                    already = db.execute('SELECT 1 FROM notification_policy_ledger WHERE scope=? AND channel=? AND kind=? AND fingerprint=?', (scope, channel, 'material', material_key)).fetchone()
                    # Reuse the existing dispatcher ledger for the configured audience when one is explicitly present.
                    recipient = cfg.fonnte_target_phone.get_secret_value() if channel == 'fonnte' else cfg.telegram_chat_id.get_secret_value()
                    prior_send = recipient and db.execute('SELECT 1 FROM notifications WHERE channel=? AND recipient_hash=? AND digest=?',
                        (channel, hashlib.sha256(recipient.encode()).hexdigest(), fingerprint(analysis))).fetchone()
                    if already or prior_send:
                        changed = []; reasons = {'PREVIOUSLY_DISPATCHED_OR_PREVIEWED'}
                    day_key = now_local.date().isoformat()
                    digest_due = 'daily_digest' in policy.modes and not db.execute('SELECT 1 FROM notification_policy_ledger WHERE scope=? AND channel=? AND kind=? AND fingerprint=?', (scope, channel, 'digest', day_key)).fetchone()
                    if prior_send:
                        digest_due = False
                    if digest_due:
                        reasons.add('DAILY_DIGEST'); changed = list(facts)
                    if changed or digest_due:
                        decision.update(eligible=True, status='dry_run', eligible_product_count=len({json.loads(key)[0] for key in changed}))
                        if 'material_change' in policy.modes:
                            db.execute('INSERT OR IGNORE INTO notification_policy_ledger VALUES(?,?,?,?,?,?)', (scope, channel, 'material', material_key, analysis_id, now.timestamp()))
                        if digest_due:
                            db.execute('INSERT INTO notification_policy_ledger VALUES(?,?,?,?,?,?)', (scope, channel, 'digest', day_key, analysis_id, now.timestamp()))
                        for key, value in facts.items():
                            db.execute('INSERT OR REPLACE INTO notification_policy_baselines VALUES(?,?,?,?)', (scope, channel, key, json.dumps(value)))
                    elif not reasons:
                        reasons.add('UNCHANGED_RECOMMENDATION' if any(v['numeric'] for v in facts.values()) else 'INSUFFICIENT_EVIDENCE')
                decision['reasons'] = sorted(reasons)
                db.execute('INSERT INTO notification_decisions VALUES(?,?,?,?,?) ON CONFLICT(analysis_id,channel,scope) DO UPDATE SET data=excluded.data,updated=excluded.updated',
                    (analysis_id, channel, scope, json.dumps(decision), now.timestamp()))
            if decision['eligible']:
                dispatcher = NotificationDispatcher(cfg, self.storage, providers={channel: NoLiveProvider()})
                delivery = await dispatcher.dispatch(analysis, channel, live_authorized=False)
                assert delivery[channel]['status'] == 'dry_run'
            decisions.append(decision)
        eligible_channels = {d['channel'] for d in decisions if d['eligible']}
        previews = preview(self.storage, analysis_id)['notification_previews'] if eligible_channels else {}
        return {'analysis_id': analysis_id, 'decisions': decisions,
            'notification_previews': {channel: text for channel, text in previews.items() if channel in eligible_channels}, 'messages_sent': 0}
