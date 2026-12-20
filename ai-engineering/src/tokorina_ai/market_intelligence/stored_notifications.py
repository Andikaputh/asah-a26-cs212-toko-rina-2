"""Developer-only reuse of completed private DB analyses. No JSON import path."""
import hashlib
from datetime import datetime, timedelta, timezone
from urllib.parse import urlsplit

from pydantic import ValidationError

from .catalog import Catalog
from .config import SafeError
from .evidence import EvidenceStore, canonical_url, GOVERNMENT_DOMAINS
from .pricing import calculate
from .schemas import Analysis, InsightDraft


def load_completed_analysis(storage, analysis_id, cfg, *, fixture=False, now=None, allow_empty_events=False):
    record = storage.result(analysis_id)
    if record['status'] not in (('completed','no_significant_findings') if allow_empty_events else ('completed',)):
        raise SafeError('STORED_ANALYSIS_NOT_COMPLETED')
    try:
        analysis = Analysis.model_validate(record['result'])
    except (ValidationError, TypeError):
        raise SafeError('STORED_ANALYSIS_INVALID') from None
    if analysis.analysis_id != analysis_id or analysis.run_status not in (('completed','no_significant_findings') if allow_empty_events else ('completed',)):
        raise SafeError('STORED_ANALYSIS_INVALID')
    now = now or datetime.now(timezone.utc)
    stamp = analysis.analysis_timestamp
    if stamp.tzinfo is None or stamp > now + timedelta(minutes=5) or now - stamp > timedelta(hours=cfg.notification_max_analysis_age_hours):
        raise SafeError('STORED_ANALYSIS_STALE_OR_FUTURE')
    catalog = Catalog(cfg, fixture)
    if analysis.catalog_mode != catalog.mode:
        raise SafeError('STORED_CATALOG_MODE_MISMATCH')
    from .snapshots import pricing_configuration
    cfg = pricing_configuration(catalog,cfg)
    if analysis.catalogue_snapshot_id is not None and (analysis.catalogue_snapshot_id!=catalog.snapshot_id
        or analysis.catalogue_snapshot_version!=catalog.snapshot_version):
        raise SafeError('STORED_SNAPSHOT_CHANGED')
    if not analysis.relevant_events and not allow_empty_events:
        raise SafeError('STORED_ANALYSIS_NO_RELEVANT_EVENTS')
    if allow_empty_events and not analysis.sources:
        raise SafeError('SCHEDULED_DIGEST_EVIDENCE_UNAVAILABLE')
    evidence = EvidenceStore(cfg, now=now)
    for source in analysis.sources:
        if source.id in evidence.sources or canonical_url(source.url) != source.url:
            raise SafeError('STORED_SOURCE_INVALID')
        if source.id != hashlib.sha256(source.url.encode()).hexdigest()[:20] or source.domain != urlsplit(source.url).hostname:
            raise SafeError('STORED_SOURCE_INVALID')
        digest = hashlib.sha256(' '.join(source.supporting_evidence.casefold().split()).encode()).hexdigest()
        if source.content_digest != digest:
            raise SafeError('STORED_SOURCE_INVALID')
        fresh = source.model_copy(deep=True)
        fresh.primary_government = any(fresh.domain == d or fresh.domain.endswith('.'+d) for d in GOVERNMENT_DOMAINS)
        fresh.warnings = []
        if not fresh.published_at or fresh.published_at.tzinfo is None:
            fresh.warnings.append('publication_date_unavailable')
        elif fresh.published_at > now + timedelta(hours=1):
            fresh.warnings.append('future_publication_date')
        elif fresh.published_at < now - timedelta(days=cfg.news_lookback_days):
            fresh.warnings.append('outside_lookback')
        evidence.sources[source.id] = fresh
    if allow_empty_events and not any(not source.warnings and source.supporting_evidence for source in evidence.sources.values()):
        raise SafeError('SCHEDULED_DIGEST_EVIDENCE_UNAVAILABLE')
    draft = InsightDraft(market_summary=analysis.market_summary,
        relevant_events=[event.model_copy(deep=True) for event in analysis.relevant_events])
    evidence.validate_draft(draft, catalog)
    if analysis.analysis_contract_version=='2.0':
        from .quantitative import validate_observation
        for observation in analysis.quantitative_evidence:
            validate_observation(observation,evidence.sources,catalog,now,cfg.news_lookback_days)
    if any(a.impact_direction != b.impact_direction for a,b in zip(analysis.relevant_events,draft.relevant_events)):
        raise SafeError('STORED_EVIDENCE_NEEDS_REANALYSIS')
    expected = {}
    for product in catalog.products.values():
        events = [event for event in analysis.relevant_events if product.id in event.product_ids]
        if not events: continue
        for tariff in ('retail','wholesale'):
            if analysis.analysis_contract_version=='2.0':
                from .impact import estimate_impact,load_policy
                from .pricing_v2 import recommend_price
                impact=estimate_impact(product,events,analysis.quantitative_evidence,stamp,cfg,load_policy(cfg,fixture),fixture)
                recommendation=recommend_price(product,events,impact,cfg,tariff,stamp.date())
            else:recommendation = calculate(product,events,cfg,tariff,stamp.date())
            if recommendation: expected[(product.id,tariff)] = recommendation
    actual = {}
    fields = {'product_id','product_name','unit','tariff','current_selling_price','current_acquisition_cost',
        'estimated_cost_change_percent','estimated_new_acquisition_cost','recommended_selling_price',
        'recommended_price_change_percent','impact_direction','evidence_status','calculation_method','source_event_ids','effective_date','approval_status'}
    if analysis.analysis_contract_version=='2.0':fields.update({'evidence_class','recommendation_method','scenario_prices','estimated_cost_change_range','policy_version','assumptions','currency'})
    for recommendation in analysis.product_recommendations:
        key = (recommendation.product_id,recommendation.tariff)
        if key in actual or key not in expected or recommendation.approval_status != 'pending':
            raise SafeError('STORED_RECOMMENDATION_INVALID')
        if recommendation.model_dump(include=fields) != expected[key].model_dump(include=fields):
            raise SafeError('STORED_RECOMMENDATION_INVALID')
        actual[key] = recommendation
    if actual.keys() != expected.keys():
        raise SafeError('STORED_RECOMMENDATION_INVALID')
    # No source, event, recommendation or run record is rewritten by this command.
    return analysis


def validate_preview(text, analysis, cfg):
    if not text or len(text.encode('utf-16-le')) // 2 > 3900:
        raise SafeError('NOTIFICATION_PREVIEW_LENGTH')
    if 'UJI DEVELOPMENT' not in text or analysis.catalog_mode == 'synthetic_fixture' and 'SINTETIS' not in text:
        raise SafeError('NOTIFICATION_PREVIEW_LABEL')
    for name in ('nvidia_api_key','tavily_api_key','fonnte_api_token','telegram_bot_token','ai_service_token','fonnte_target_phone','telegram_chat_id'):
        value = getattr(cfg,name).get_secret_value()
        if value and value in text:
            raise SafeError('NOTIFICATION_PREVIEW_PRIVATE_VALUE')
    return {'valid':True,'utf16_units':len(text.encode('utf-16-le'))//2,'format':'plain_text',
        'analysis_id':analysis.analysis_id,'source_references_validated':True,'synthetic_label':analysis.catalog_mode=='synthetic_fixture'}
