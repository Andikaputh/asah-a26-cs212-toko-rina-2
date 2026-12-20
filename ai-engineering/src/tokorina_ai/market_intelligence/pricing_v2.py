from decimal import Decimal,ROUND_HALF_UP,ROUND_CEILING
from .config import SafeError
from .pricing import calculate as legacy_calculate


def _price(cost,sell,oldcost,cfg):
    if min(cost,sell,oldcost)<=0:raise SafeError('INVALID_PRICING_VALUE')
    margin=max(cfg.pricing_min_margin,cfg.pricing_target_margin if cfg.pricing_target_margin is not None else (sell-oldcost)/sell)
    raw=cost/(1-margin)
    rounded=(raw/cfg.pricing_rounding).quantize(Decimal('1'),rounding=ROUND_HALF_UP)*cfg.pricing_rounding
    floor=cost/(1-cfg.pricing_min_margin)
    if rounded<floor:rounded=(floor/cfg.pricing_rounding).quantize(Decimal('1'),rounding=ROUND_CEILING)*cfg.pricing_rounding
    delta=((rounded/sell-1)*100).quantize(Decimal('0.01'),rounding=ROUND_HALF_UP)
    return raw,rounded,delta


def recommend_price(product,events,estimate,cfg,tariff='retail',today=None):
    from .snapshots import tariff_configuration
    cfg=tariff_configuration(cfg,tariff)
    # Preserve the legacy output shape and directional behavior without allowing
    # legacy context-free cost history/global assumptions into the V2 numeric path.
    clean_product=product.model_copy(update={'supplier_history':[]})
    clean_cfg=cfg.model_copy(update={'pricing_scenario_percent':None,'pricing_scenario_reason':''})
    result=legacy_calculate(clean_product,events,clean_cfg,tariff,today)
    if result is None:return None
    result.evidence_class=estimate.evidence_class
    result.recommendation_method=estimate.method
    result.calculation_input_refs=estimate.input_references+estimate.observation_ids
    result.policy_version=estimate.policy_version if estimate.method=='approved_sensitivity' else cfg.pricing_policy_version
    if cfg.pricing_tariff_policies and product.snapshot_timestamp:
        from datetime import datetime,timedelta
        policy=cfg.pricing_tariff_policies
        result.recommendation_valid_until=min(datetime.fromisoformat(policy['valid_until']),
            product.snapshot_timestamp+timedelta(hours=policy['recommendation_validity_hours']))
    result.assumptions=estimate.assumptions
    result.uncertainties=list(dict.fromkeys(result.uncertainties+estimate.uncertainties))
    result.expected_impact_horizon=estimate.horizon
    result.recommended_review_date=estimate.review_date
    result.currency=product.currency
    result.effective_date=estimate.effective_date
    if not cfg.pricing_numeric_authorized:
        result.uncertainties.append('Kebijakan harga untuk data/tarif ini belum disetujui; saran nominal diblokir.')
        return result
    if result.recommendation_valid_until and estimate.effective_date and estimate.effective_date>result.recommendation_valid_until.date():
        result.uncertainties.append('Tanggal efektif biaya berada di luar masa berlaku kebijakan/saran; perlu review ulang.')
        return result
    if estimate.evidence_class=='CONFLICTING_EVIDENCE':result.impact_direction,result.evidence_status='uncertain','uncertain'
    if estimate.new_acquisition_cost is None:return result
    if product.currency!='IDR':raise SafeError('UNAPPROVED_PRICING_CURRENCY')
    raw,price,delta=_price(estimate.new_acquisition_cost,result.current_selling_price,product.current_acquisition_cost,cfg)
    ranges={}
    if estimate.change_range:
        for key in ('low','base','high'):
            cost=product.current_acquisition_cost*(1+getattr(estimate.change_range,key)/100)
            ranges[key]=_price(cost,result.current_selling_price,product.current_acquisition_cost,cfg)[1]
        result.estimated_cost_change_range=estimate.change_range.model_dump()
    if cfg.pricing_max_change_percent is not None and any(abs((p/result.current_selling_price-1)*100)>cfg.pricing_max_change_percent for p in [price,*ranges.values()]):
        result.evidence_status='uncertain'
        result.uncertainties.append('Saran melampaui batas perubahan harga yang disetujui; perlu review kebijakan, bukan penyesuaian otomatis.')
        return result
    result.estimated_cost_change_percent=estimate.change_percent
    result.estimated_new_acquisition_cost=estimate.new_acquisition_cost
    result.recommended_selling_price=price
    result.recommended_price_change_percent=delta
    result.unrounded_price=raw
    result.price_difference=price-result.current_selling_price
    result.scenario_prices=ranges
    result.impact_direction='increase' if delta>0 else 'decrease' if delta<0 else 'stable'
    result.evidence_status='confirmed_cost_change' if estimate.method=='direct_supplier' else 'scenario'
    result.calculation_method='target_gross_margin' if cfg.pricing_target_margin is not None else 'preserve_gross_margin_with_minimum'
    return result
