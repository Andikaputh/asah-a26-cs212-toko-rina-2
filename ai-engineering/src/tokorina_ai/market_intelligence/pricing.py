from datetime import date
from decimal import Decimal, ROUND_HALF_UP, ROUND_CEILING

from .config import Settings
from .schemas import Event, Product, Recommendation


def calculate(product: Product, events: list[Event], cfg: Settings, tariff="retail", today=None):
    today = today or date.today()
    sell = product.retail_price if tariff == "retail" else product.wholesale_price
    if sell is None:
        return None
    cost = product.current_acquisition_cost
    directions = {e.impact_direction for e in events}
    direction = next(iter(directions)) if len(directions) == 1 else "uncertain"
    uncertain = [u for e in events for u in e.uncertainties]
    status = "uncertain" if direction == "uncertain" else "no_significant_impact" if direction == "stable" else "directional"
    percent, new_cost, effective = None, None, None
    history = sorted((h for h in product.supplier_history if h.verified and h.effective_date <= today), key=lambda h: h.effective_date)
    # Only trusted local supplier costs can substantiate a quantified change.
    # A commodity/news percentage is never passed into this calculation.
    if cost is not None and len(history) >= 2 and history[-2].effective_date < history[-1].effective_date and history[-2].cost == cost and (today - history[-1].effective_date).days <= cfg.news_lookback_days:
        new_cost = history[-1].cost
        percent = (new_cost / cost - 1) * 100
        status, effective = "confirmed_cost_change", history[-1].effective_date
        direction = "increase" if percent > 0 else "decrease" if percent < 0 else "stable"
    elif cost is not None and cfg.pricing_scenario_percent is not None:
        percent = cfg.pricing_scenario_percent
        new_cost = cost * (1 + percent / 100)
        status = "scenario"
        direction = "increase" if percent > 0 else "decrease" if percent < 0 else "stable"
        uncertain.append("Skenario berizin, bukan prediksi: " + cfg.pricing_scenario_reason)
    else:
        uncertain.append("Belum ada perubahan biaya supplier yang terverifikasi; periksa penawaran supplier.")
    proposed, change, method = None, None, "not_quantifiable"
    if new_cost is not None:
        current_margin = (sell - cost) / sell
        margin = max(cfg.pricing_min_margin, cfg.pricing_target_margin if cfg.pricing_target_margin is not None else current_margin)
        unrounded = new_cost / (1 - margin)
        proposed = (unrounded / cfg.pricing_rounding).quantize(Decimal("1"), rounding=ROUND_HALF_UP) * cfg.pricing_rounding
        floor = new_cost / (1 - cfg.pricing_min_margin)
        if proposed < floor:
            proposed = (floor / cfg.pricing_rounding).quantize(Decimal("1"), rounding=ROUND_CEILING) * cfg.pricing_rounding
        change = ((proposed / sell - 1) * 100).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
        method = "target_gross_margin" if cfg.pricing_target_margin is not None else "preserve_gross_margin_with_minimum"
    return Recommendation(product_id=product.id, product_name=product.name, unit=product.unit, tariff=tariff,
        current_selling_price=sell, current_acquisition_cost=cost,
        estimated_cost_change_percent=percent, estimated_new_acquisition_cost=new_cost,
        recommended_selling_price=proposed, recommended_price_change_percent=change,
        impact_direction=direction, evidence_status=status, calculation_method=method,
        reason="; ".join(e.summary for e in events), source_event_ids=[e.event_id for e in events],
        uncertainties=uncertain, effective_date=effective)
