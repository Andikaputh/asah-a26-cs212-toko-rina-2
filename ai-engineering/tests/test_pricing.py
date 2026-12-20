from datetime import date
from decimal import Decimal

import pytest
from pydantic import ValidationError

from tokorina_ai.market_intelligence.config import Settings
from tokorina_ai.market_intelligence.pricing import calculate
from tokorina_ai.market_intelligence.schemas import SupplierCost


def test_required_decimal_scenario(cfg, catalog, event):
    cfg = Settings(_env_file=None, pricing_scenario_percent="5", pricing_scenario_reason="Explicit synthetic test")
    p = catalog.get("SYN-CEMENT-01")
    result = calculate(p, [event], cfg)
    assert result.estimated_new_acquisition_cost == Decimal("68250")
    assert result.recommended_selling_price == Decimal("82000")
    assert result.recommended_price_change_percent == Decimal("5.13")
    assert result.evidence_status == "scenario"
    assert p.retail_price == Decimal("78000") and p.current_acquisition_cost == Decimal("65000")


def test_unquantified_has_no_nominal(cfg, catalog, event):
    r = calculate(catalog.get("SYN-CEMENT-01"), [event], cfg)
    assert r.evidence_status == "directional"
    assert r.estimated_cost_change_percent is None and r.recommended_selling_price is None


@pytest.mark.parametrize("tariff,sell", [("retail", "78000"), ("wholesale", "75000")])
def test_supplier_change(cfg, catalog, event, tariff, sell):
    p = catalog.get("SYN-CEMENT-01")
    p.supplier_history = [SupplierCost(effective_date="2026-12-10", cost="65000", reference="internal-A", verified=True),
        SupplierCost(effective_date="2026-12-18", cost="68250", reference="internal-B", verified=True)]
    r = calculate(p, [event], cfg, tariff, date(2026, 12, 18))
    assert r.evidence_status == "confirmed_cost_change" and r.estimated_cost_change_percent == 5
    assert r.current_selling_price == Decimal(sell)
    assert r.effective_date == date(2026, 12, 18)


@pytest.mark.parametrize("verified,day,baseline", [(False, "2026-12-18", "65000"), (True, "2026-11-01", "65000"), (True, "2026-12-18", "64000"), (True, "2026-12-25", "65000")])
def test_unverified_stale_future_or_incompatible_cost_rejected(cfg, catalog, event, verified, day, baseline):
    p = catalog.get("SYN-CEMENT-01")
    p.supplier_history = [SupplierCost(effective_date="2026-10-01", cost=baseline, reference="a", verified=True),
        SupplierCost(effective_date=day, cost="68250", reference="b", verified=verified)]
    assert calculate(p, [event], cfg, today=date(2026, 12, 18)).recommended_selling_price is None


@pytest.mark.parametrize("percent", ["-20", "0", "5", "25"])
def test_minimum_margin_rounding_and_target(cfg, catalog, event, percent):
    cfg = Settings(_env_file=None, pricing_scenario_percent=percent, pricing_scenario_reason="test", pricing_target_margin="0.2")
    r = calculate(catalog.get("SYN-CEMENT-01"), [event], cfg)
    assert r.recommended_selling_price % cfg.pricing_rounding == 0
    assert (r.recommended_selling_price - r.estimated_new_acquisition_cost) / r.recommended_selling_price >= cfg.pricing_min_margin


def test_conflicting_directions_uncertain(cfg, catalog, event):
    other = event.model_copy(update={"event_id": "opposite", "impact_direction": "decrease"})
    r = calculate(catalog.get("SYN-CEMENT-01"), [event, other], cfg)
    assert r.impact_direction == "uncertain" and r.recommended_selling_price is None


@pytest.mark.parametrize("kwargs", [{"pricing_rounding": 0}, {"pricing_min_margin": 1}, {"pricing_scenario_percent": -100, "pricing_scenario_reason": "test"}, {"pricing_scenario_percent": 5}, {"pricing_target_margin": ".01"}])
def test_invalid_policy(kwargs):
    with pytest.raises(ValidationError):
        Settings(_env_file=None, **kwargs)
