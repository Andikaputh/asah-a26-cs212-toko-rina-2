"""Reproducible development checks, not a claim of real forecast accuracy."""
from datetime import datetime,timezone
from collections import defaultdict
from .config import SafeError
from .controlled import run_controlled


def chronological_split(rows,train_end,validation_end,evaluated_at):
    if not train_end<validation_end<=evaluated_at:raise SafeError('INVALID_TEMPORAL_CUTOFFS')
    groups=defaultdict(list)
    for row in rows:
        available,issued,outcome=row['feature_available_at'],row['issued_at'],row['outcome_observed_at']
        if any(t.tzinfo is None for t in (available,issued,outcome)):raise SafeError('TEMPORAL_TIMEZONE_REQUIRED')
        if available>issued or outcome<issued:raise SafeError('FUTURE_INFORMATION_LEAKAGE')
        groups[row['source_event_group']].append(row)
    result={'train':[],'validation':[],'holdout':[],'quarantined':[]}
    for group,items in groups.items():
        buckets={'train' if r['issued_at']<train_end else 'validation' if r['issued_at']<validation_end else 'holdout' for r in items}
        if len(buckets)>1:
            result['quarantined'].append({'group':group,'reason':'source_event_crosses_split'});continue
        bucket=next(iter(buckets))
        cutoff=train_end if bucket=='train' else validation_end if bucket=='validation' else evaluated_at
        if any(r['outcome_observed_at']>cutoff for r in items):
            result['quarantined'].append({'group':group,'reason':'outcome_unavailable_at_cutoff'});continue
        result[bucket].extend(r['id'] for r in items)
    return result


async def evaluate_development(cfg):
    start=datetime.now(timezone.utc)
    demo=await run_controlled(cfg)
    expected={'A-increase':'82000','B-decrease':'75000','stable':'78000','C-scenario':'79500','D-missing':None,'E-conflict':None}
    cases=[]
    for key,value in demo['results'].items():
        recommendation=next(r for r in value['analysis']['product_recommendations'] if r['tariff']=='retail')
        cases.append({'case_id':key,'expected_price':expected[key],'observed_price':recommendation['recommended_selling_price'],
            'passed':recommendation['recommended_selling_price']==expected[key],'evidence_class':recommendation['evidence_class']})
    return {'evaluation_scope':'synthetic_development_only','cases':cases,'passed_cases':sum(c['passed'] for c in cases),
        'case_count':len(cases),'elapsed_seconds':(datetime.now(timezone.utc)-start).total_seconds(),
        'real_historical_forecast_evaluation':'blocked_no_authorized_dataset_or_validated_model',
        'search_quality_real_accuracy':'not_established_by_controlled_fixtures','external_api_calls':0,'messages_sent':0}
