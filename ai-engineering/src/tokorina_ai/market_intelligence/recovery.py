"""Private validated checkpoints. Resume starts a fresh model conversation.

Model reasoning and opaque native continuation messages never enter persistence.
Each resumed attempt has a new run ID; the failed parent's record stays failed.
"""
import hashlib
import json
import time
import math
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

from .config import SafeError
from .evidence import INJECTION, canonical_url
from .schemas import Source, InsightDraft
from .models_v2 import NumericObservation
from .quantitative import validate_observation

VERSION = 'rina-recovery-1.1'
TRANSIENT = {'NVIDIA_UNAVAILABLE', 'NVIDIA_RATE_LIMIT', 'NVIDIA_TIMEOUT_OR_CONNECTION',
             'TAVILY_UNAVAILABLE', 'TAVILY_RATE_LIMIT', 'TAVILY_TIMEOUT_OR_CONNECTION',
             'RUN_INTERRUPTED', 'CIRCUIT_OPEN'}
STAGES = ('CREATED', 'CATALOGUE_VALIDATED', 'SEARCH_PLANNED', 'SEARCH_RESULTS_STORED',
          'EVIDENCE_EXTRACTED', 'EVIDENCE_VALIDATED', 'MARKET_IMPACT_ANALYZED',
          'PRICING_COMPLETED', 'ANALYSIS_COMPLETED')


def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, ensure_ascii=False, default=str,
                                     separators=(',', ':')).encode()).hexdigest()


def identity(catalog, cfg, policy):
    prices = {k: getattr(cfg, k) for k in type(cfg).model_fields
              if k.startswith(('pricing_', 'agent_max_', 'market_catalog_max_', 'provider_', 'recovery_'))
              and k != 'provider_connect_timeout_seconds'}
    config = dict(model=cfg.nvidia_model, endpoint=cfg.nvidia_base_url, mode=cfg.nvidia_mode,
                  reasoning=cfg.nvidia_reasoning_effort, lookback=cfg.news_lookback_days,
                  article_chars=cfg.article_max_chars, engine=cfg.market_engine_version,
                  policy=policy.model_dump(mode='json') if policy else None, limits=prices)
    from .model_profiles import KIMI,request_parameters
    if cfg.nvidia_model != KIMI: config['model_parameters'] = request_parameters(cfg)
    products = [p.model_dump(mode='json') for p in catalog.products.values()]
    return {'schema': VERSION, 'catalogue_digest': digest(products), 'catalogue_mode': catalog.mode,
            'catalogue_snapshot_id':getattr(catalog,'snapshot_id',None),
            'catalogue_snapshot_version':getattr(catalog,'snapshot_version',None),
            'snapshot_versions': sorted({p.snapshot_version or 'legacy-fixture-v1' for p in catalog.products.values()}),
            'configuration_digest': digest(config), 'pricing_policy_version': cfg.pricing_policy_version}


def failure_class(code):
    if code in TRANSIENT:
        return 'RETRYABLE_FAILURE'
    return 'PERMANENT_FAILURE'


class RunSession:
    def __init__(self, store, run_id, cfg, expected, state=None):
        self.store, self.run_id, self.cfg = store, run_id, cfg
        self.clock = time.monotonic()
        self.state = state or dict(schema=VERSION, identity=expected,
            analysis_time=datetime.now(timezone.utc).isoformat(), completed_stages=['CREATED'],
            status='running', resume_count=0, iteration=0, model_calls=0, web_calls=0,
            web_requests=0, tokens_reported=0, reserved_unknown_tokens=0, unknown_requests=0,
            pending_request=False, active_seconds=0.0, failure_streak=0, open_until=0,
            sources=[], observations=[], draft=None, searched=False, activity=[], memo={}, usage={})
        self.persist()

    def tick(self):
        now = time.monotonic()
        self.state['active_seconds'] += now - self.clock
        self.clock = now

    def remaining(self):
        self.tick()
        return max(0, self.cfg.agent_timeout_seconds - self.state['active_seconds'])

    def persist(self):
        self.tick()
        self.store.save_checkpoint(self.run_id, self.state)

    def stage(self, name):
        if name not in STAGES:
            raise SafeError('INVALID_CHECKPOINT_STAGE')
        if name not in self.state['completed_stages']:
            self.state['completed_stages'].append(name)
        self.persist()

    def capture(self, agent, stage=None):
        self.state.update(sources=[s.model_dump(mode='json') for s in agent.evidence.sources.values()],
            observations=[o.model_dump(mode='json') for o in agent.observations.values()],
            draft=agent.draft.model_dump(mode='json') if agent.draft else None,
            searched=agent.searched, activity=agent.activity,
            usage=getattr(agent.llm, 'usage', {}))
        if stage:
            self.stage(stage)
        else:
            self.persist()

    def before_model_request(self, messages, output):
        if self.remaining() <= 0:
            raise SafeError('RUN_TIMEOUT')
        if self.state['open_until'] > time.time():
            raise SafeError('CIRCUIT_OPEN')
        if self.state['model_calls'] >= self.cfg.agent_max_model_calls:
            raise SafeError('MODEL_CALL_BUDGET_EXHAUSTED')
        # Reservation is a conservative operational allowance, not billed usage.
        prompt_allowance = max(1, len(json.dumps(messages, ensure_ascii=False)) // 3)
        remaining = self.cfg.agent_max_tokens - self.state['tokens_reported'] - self.state['reserved_unknown_tokens']
        output = min(output, remaining - prompt_allowance)
        if output < 100:
            raise SafeError('TOKEN_BUDGET_EXHAUSTED')
        self.state['model_calls'] += 1
        self.state['pending_reservation'] = prompt_allowance + output
        self.state['reserved_unknown_tokens'] += prompt_allowance + output
        self.state['pending_request'] = True
        self.state['pending_io_since'] = time.time()
        self.persist()  # Reserve before network I/O, including process interruption.
        return output

    def model_succeeded(self, tokens):
        if tokens is not None:
            self.state['reserved_unknown_tokens'] -= self.state.get('pending_reservation', 0)
            self.state['tokens_reported'] += tokens
        else:
            self.state['unknown_requests'] += 1
        self.state['pending_request'] = False
        self.state.pop('pending_io_since',None)
        self.state['failure_streak'] = 0
        self.state['open_until'] = 0
        self.persist()
        if self.state['tokens_reported'] + self.state['reserved_unknown_tokens'] > self.cfg.agent_max_tokens:
            raise SafeError('TOKEN_BUDGET_EXHAUSTED')

    def model_failed(self, transient):
        self.state['pending_request'] = False
        self.state.pop('pending_io_since',None)
        self.state['unknown_requests'] += 1
        if transient:
            self.state['failure_streak'] += 1
            if self.state['failure_streak'] >= self.cfg.provider_circuit_threshold:
                self.state['open_until'] = time.time() + self.cfg.provider_circuit_cooldown_seconds
        self.persist()

    def before_web_operation(self):
        if self.state['web_calls'] >= self.cfg.agent_max_search_calls:
            raise SafeError('SEARCH_BUDGET_EXHAUSTED')
        self.state['web_calls'] += 1
        self.persist()

    def before_web_request(self):
        if self.remaining() <= 0:
            raise SafeError('RUN_TIMEOUT')
        if self.state['web_requests'] >= self.cfg.agent_max_web_requests:
            raise SafeError('WEB_REQUEST_BUDGET_EXHAUSTED')
        self.state['web_requests'] += 1
        self.state['pending_io_since'] = time.time()
        self.persist()

    def web_request_finished(self):
        self.state.pop('pending_io_since',None)
        self.persist()

    def fail(self, code, diagnostics):
        if self.state['pending_request']:
            self.state['unknown_requests'] += 1
            self.state['pending_request'] = False
        self.state.pop('pending_io_since',None)
        self.state['status'] = failure_class(code)
        self.state['failure'] = {'code': code, 'diagnostics': diagnostics,
            'at_stage': self.state['completed_stages'][-1],
            'resume_eligible': code in TRANSIENT and self.remaining() > 0
                and self.state['resume_count'] < self.cfg.agent_max_resume_attempts
                and (self.state['draft'] is not None or (self.state['model_calls']<self.cfg.agent_max_model_calls
                    and self.state['tokens_reported']+self.state['reserved_unknown_tokens']+100<=self.cfg.agent_max_tokens))}
        self.persist()

    def sanitized(self):
        s = self.state
        return {'run_id': self.run_id, 'schema': VERSION, 'status': s['status'],
            'completed_stages': s['completed_stages'], 'catalogue_mode': s['identity']['catalogue_mode'],
            'catalogue_snapshot_id':s['identity']['catalogue_snapshot_id'],
            'catalogue_snapshot_version':s['identity']['catalogue_snapshot_version'],
            'snapshot_versions': s['identity']['snapshot_versions'], 'analysis_time': s['analysis_time'],
            'counts': {'sources': len(s['sources']), 'observations': len(s['observations']),
                       'memoized_operations': len(s['memo'])},
            'usage': {k: s[k] for k in ('model_calls','web_calls','web_requests','tokens_reported',
                         'reserved_unknown_tokens','unknown_requests','active_seconds','iteration','resume_count')},
            'failure': s.get('failure'), 'resumed_from': s.get('resumed_from'),'resumed_by':s.get('resumed_by')}


async def validate_resume(state, catalog, cfg, policy, evidence):
    counters=('resume_count','iteration','model_calls','web_calls','web_requests','tokens_reported',
              'reserved_unknown_tokens','unknown_requests','failure_streak')
    if any(type(state.get(k)) is not int or state[k]<0 for k in counters):
        raise SafeError('CHECKPOINT_INVALID_BUDGET')
    if not isinstance(state.get('active_seconds'),(int,float)) or not math.isfinite(state['active_seconds']) or state['active_seconds']<0:
        raise SafeError('CHECKPOINT_INVALID_BUDGET')
    if (not isinstance(state.get('completed_stages'),list) or any(s not in STAGES for s in state['completed_stages'])
        or 'ANALYSIS_COMPLETED' in state['completed_stages'] or not isinstance(state.get('memo'),dict)):
        raise SafeError('CHECKPOINT_INVALID_STAGE')
    if state.get('schema') != VERSION or state.get('identity') != identity(catalog, cfg, policy):
        raise SafeError('CHECKPOINT_INCOMPATIBLE')
    if 'pending_io_since' in state:
        # A killed process cannot record elapsed I/O in its finally handler.
        # Charge up to the configured request timeout; paused wall time does not
        # grant a fresh active-time budget or pretend the request was free.
        elapsed=max(0,time.time()-state['pending_io_since'])
        state['active_seconds']+=min(elapsed,max(cfg.request_timeout_seconds,cfg.nvidia_read_timeout_seconds or 0))
        state.pop('pending_io_since',None)
    now = datetime.now(timezone.utc)
    at = datetime.fromisoformat(state['analysis_time'])
    if at.tzinfo is None or not now - timedelta(seconds=cfg.recovery_max_age_seconds) <= at <= now:
        raise SafeError('CHECKPOINT_STALE')
    if state['active_seconds'] >= cfg.agent_timeout_seconds or state['resume_count'] >= cfg.agent_max_resume_attempts:
        raise SafeError('RESUME_BUDGET_EXHAUSTED')
    if state.get('failure') and not state['failure'].get('resume_eligible') and state['status']=='RETRYABLE_FAILURE':
        raise SafeError('RESUME_BUDGET_EXHAUSTED')
    if state['status'] == 'PERMANENT_FAILURE' or state['status'] == 'completed':
        raise SafeError('CHECKPOINT_NOT_RESUMABLE')
    if state['open_until'] > time.time():
        raise SafeError('CIRCUIT_OPEN')
    if state['pending_request']:
        state['unknown_requests'] += 1
        state['pending_request'] = False
    for raw in state['sources']:
        source = Source.model_validate(raw)
        text_digest = hashlib.sha256(' '.join(source.supporting_evidence.casefold().split()).encode()).hexdigest()
        url = await evidence.url_validator(source.url)  # Recheck public DNS, including cache reuse.
        if (source.content_digest != text_digest or canonical_url(url) != source.url
            or source.id != hashlib.sha256(source.url.encode()).hexdigest()[:20]
            or source.domain != urlsplit(source.url).hostname
            or INJECTION.search(source.title+' '+source.supporting_evidence)):
            raise SafeError('CHECKPOINT_EVIDENCE_INVALID')
        if (source.retrieved_at > now or source.retrieved_at < now - timedelta(seconds=cfg.recovery_max_age_seconds)
            or source.published_at and (source.published_at < now-timedelta(days=cfg.news_lookback_days)
                                       or source.published_at > now+timedelta(hours=1))):
            raise SafeError('CHECKPOINT_EVIDENCE_STALE')
        evidence.sources[source.id] = source
        from .evidence import GOVERNMENT_DOMAINS
        source.primary_government=any(source.domain==d or source.domain.endswith('.'+d) for d in GOVERNMENT_DOMAINS)
        source.warnings=[] if source.published_at else ['publication_date_unavailable']
        evidence.digests.add(source.content_digest)
    for raw in state['observations']:
        observation = NumericObservation.model_validate(raw)
        source = evidence.sources.get(observation.source_id)
        if source is None:
            raise SafeError('CHECKPOINT_EVIDENCE_INVALID')
        validate_observation(observation, evidence.sources, catalog, now, cfg.news_lookback_days)
    if state['draft']:
        evidence.validate_draft(InsightDraft.model_validate(state['draft']), catalog)
    return state
