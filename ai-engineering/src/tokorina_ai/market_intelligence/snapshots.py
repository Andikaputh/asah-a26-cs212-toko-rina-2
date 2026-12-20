"""Private read-only JSON adapter. No database connector or remote fetch exists here."""
import json
from datetime import datetime, timedelta, timezone, date
from decimal import Decimal
from pathlib import Path
from typing import Literal

from pydantic import Field
from .validation import Strict
from .config import SafeError, Settings
from .contracts_v2 import CatalogueSnapshot, CatalogueRow, PricingRow, SupplierRow, normalize_unit
from .models_v2 import MaterialMapping

Mode = Literal['synthetic_fixture','authorized_development_export','actual_authorized']
UNITS = {'KG','TON','SAK','BATANG','PCS','UNIT','LITER','M3','KWH','MWH',
         'DUS','BOTOL','ROLL','METER','KARTON','PAK','SET','LEMBAR'}


class FSUnit(Strict):
    code: str
    conversion: Decimal = Field(gt=0)
    price: Decimal = Field(gt=0)


class FSItem(Strict):
    id: str = Field(min_length=1,max_length=80)
    barcode: str | None = None
    name: str = Field(min_length=1,max_length=120)
    category: str = Field(min_length=1,max_length=80)
    base_uom: str
    sell_price: Decimal = Field(gt=0)
    buy_price: Decimal | None = Field(None,ge=0)
    uomList: list[FSUnit] = Field(default_factory=list,max_length=20)


class ReviewedProduct(Strict):
    product_id: str
    specification: str | None = None
    pricing_uom: str
    uom_provenance: str = Field(min_length=1,max_length=300)
    materials: list[MaterialMapping] = Field(default_factory=list,max_length=12)
    supplier_reference: str | None = None
    supplier_geography: str | None = None
    sourcing: Literal['domestic','imported','unknown'] = 'unknown'
    wholesale_price: Decimal | None = Field(None,gt=0)
    wholesale_provenance: str | None = None


class AuthorizedCost(Strict):
    product_id: str
    cost: Decimal = Field(gt=0)
    unit: str
    currency: Literal['IDR']
    kind: Literal['latest_acquisition','inventory_hpp','weighted_average','future_quote']
    observed_at: datetime
    effective_at: datetime
    reviewed: bool
    provenance: str = Field(min_length=1,max_length=200)


class PurchaseObservation(Strict):
    # FS resolves items_json.id to the stable item ID before exporting. No name match.
    id: str
    price: Decimal = Field(gt=0)
    uom: str
    purchase_reference: str = Field(min_length=1,max_length=100)
    invoice_reference: str = Field(min_length=1,max_length=100)
    supplier_reference: str = Field(min_length=1,max_length=100)
    currency: Literal['IDR']
    observed_at: datetime
    effective_date: date
    verification: Literal['reviewed','unverified','synthetic_fixture']
    provenance: str = Field(min_length=1,max_length=200)
    cost_kind: Literal['latest_acquisition','future_quote','inventory_hpp','weighted_average']


class FSExport(Strict):
    export_version: Literal['fs-rina-private-export-1.0']
    snapshot_id: str = Field(min_length=1,max_length=100)
    snapshot_version: str = Field(min_length=1,max_length=100)
    snapshot_timestamp: datetime
    data_mode: Mode
    authorization_reference: str = Field(min_length=1,max_length=200)
    pricing_effective_at: datetime
    items: list[FSItem] = Field(min_length=1,max_length=500)
    reviewed_products: list[ReviewedProduct] = Field(default_factory=list,max_length=500)
    current_costs: list[AuthorizedCost] = Field(default_factory=list,max_length=500)
    purchase_observations: list[PurchaseObservation] = Field(default_factory=list,max_length=25000)


def _aware(value, cutoff):
    if value.tzinfo is None or value > cutoff:
        raise SafeError('SNAPSHOT_INFORMATION_UNAVAILABLE')


def _unit(value):
    normalized = normalize_unit(value)
    if normalized not in UNITS:
        raise SafeError('SNAPSHOT_UNIT_UNSUPPORTED')
    return normalized


def adapt_export(export):
    cutoff = export.snapshot_timestamp
    _aware(cutoff,cutoff)
    _aware(export.pricing_effective_at,cutoff)
    ids = {item.id for item in export.items}
    if len(ids) != len(export.items):
        raise SafeError('SNAPSHOT_DUPLICATE_PRODUCT')
    reviews = {row.product_id:row for row in export.reviewed_products}
    if len(reviews)!=len(export.reviewed_products) or not set(reviews)<=ids:
        raise SafeError('SNAPSHOT_REVIEW_ID_MISMATCH')
    costs = {}
    for row in export.current_costs:
        if row.product_id not in ids or row.product_id in costs:
            raise SafeError('SNAPSHOT_COST_ID_MISMATCH')
        _aware(row.observed_at,cutoff)
        _aware(row.effective_at,cutoff)
        costs[row.product_id] = row
    catalogue,prices,history = [],[],[]
    for item in export.items:
        review = reviews.get(item.id)
        base = _unit(item.base_uom)
        chosen = _unit(review.pricing_uom) if review else base
        alternatives = {_unit(u.code):u for u in item.uomList}
        if len(alternatives)!=len(item.uomList):
            raise SafeError('SNAPSHOT_DUPLICATE_UOM')
        if chosen==base:
            ratio,sell = Decimal('1'),item.sell_price
            if chosen in alternatives and (alternatives[chosen].conversion!=1 or alternatives[chosen].price!=sell):
                raise SafeError('SNAPSHOT_INCONSISTENT_BASE_UNIT')
        elif review and chosen in alternatives:
            ratio,sell=alternatives[chosen].conversion,alternatives[chosen].price
        else:
            raise SafeError('SNAPSHOT_PRICING_UOM_MISSING')
        mappings = review.materials if review and review.materials else [MaterialMapping(
            material_id='unknown',provenance='Missing reviewed material mapping; no exposure inferred.')]
        catalogue.append(CatalogueRow(product_id=item.id,name=item.name,category=item.category,
            specification=review.specification or '' if review else '',pricing_uom=chosen,base_uom=base,
            base_units_per_pricing_unit=ratio,uom_provenance=review.uom_provenance if review else 'FS base_uom identity only',
            supplier_reference=review.supplier_reference if review else None,materials=mappings,
            sourcing=review.sourcing if review else 'unknown',supplier_geography=review.supplier_geography if review else None))
        cost = costs.get(item.id)
        acquisition = None
        if cost and cost.reviewed and cost.kind=='latest_acquisition':
            source = _unit(cost.unit)
            if source==chosen:
                acquisition=cost.cost
            elif source==base:
                acquisition=cost.cost*ratio
            else:
                raise SafeError('SNAPSHOT_COST_UNIT_MISMATCH')
        # items.buy_price is retained only as source metadata; never silently
        # promoted from inventory HPP into verified current acquisition cost.
        for tariff,selling in [('retail',sell),('wholesale',review.wholesale_price if review else None)]:
            if selling is None:
                continue
            if tariff=='wholesale' and not review.wholesale_provenance:
                raise SafeError('SNAPSHOT_WHOLESALE_PROVENANCE_REQUIRED')
            prices.append(PricingRow(product_id=item.id,tariff=tariff,unit=chosen,currency='IDR',
                selling_price=selling,acquisition_cost=acquisition,effective_at=export.pricing_effective_at))
    for row in export.purchase_observations:
        if row.id not in ids:
            raise SafeError('SNAPSHOT_HISTORY_ID_MISMATCH')
        _aware(row.observed_at,cutoff)
        if row.cost_kind in ('inventory_hpp','weighted_average'):
            continue
        review=reviews.get(row.id)
        if row.verification in ('reviewed','synthetic_fixture') and (not review or not review.specification
            or not review.supplier_reference or row.supplier_reference!=review.supplier_reference):
            raise SafeError('SNAPSHOT_SUPPLIER_CONTEXT_MISSING')
        history.append(SupplierRow(product_id=row.id,supplier_reference=row.supplier_reference,
            acquisition_cost=row.price,currency=row.currency,unit=_unit(row.uom),
            specification=review.specification or '' if review else '',observed_at=row.observed_at,
            effective_date=row.effective_date,verification=row.verification,
            provenance=row.purchase_reference+' / '+row.invoice_reference+' / '+row.provenance))
    return CatalogueSnapshot(snapshot_id=export.snapshot_id,snapshot_version=export.snapshot_version,
        snapshot_timestamp=cutoff,data_mode=export.data_mode,catalogue=catalogue,pricing=prices,supplier_history=history)


class SnapshotLoader:
    def __init__(self):
        self.current = None

    def load(self,path,*,authorized,mode,max_age_hours=24,now=None):
        if not authorized or mode not in ('synthetic_fixture','authorized_development_export','actual_authorized'):
            raise SafeError('SNAPSHOT_NOT_AUTHORIZED')
        try:
            path=Path(path)
            if path.stat().st_size>2_000_000:
                raise SafeError('SNAPSHOT_TOO_LARGE')
            raw=json.loads(path.read_text(encoding='utf-8'))
            candidate=adapt_export(FSExport.model_validate(raw)) if 'export_version' in raw else CatalogueSnapshot.model_validate(raw)
            now=now or datetime.now(timezone.utc)
            if candidate.data_mode!=mode or not candidate.snapshot_id:
                raise SafeError('SNAPSHOT_MODE_OR_ID_MISMATCH')
            if not now-timedelta(hours=max_age_hours)<=candidate.snapshot_timestamp<=now:
                raise SafeError('SNAPSHOT_STALE_OR_FUTURE')
            for item in candidate.catalogue:
                _unit(item.base_uom)
                _unit(item.pricing_uom)
            candidate.products()  # Validate all consumer objects before atomic publication.
        except SafeError:
            raise
        except Exception:
            raise SafeError('SNAPSHOT_INVALID') from None
        self.current=candidate
        return candidate


class TariffPolicy(Strict):
    target_margin: Decimal | None = Field(None,ge=0,lt=1)
    minimum_margin: Decimal = Field(ge=0,lt=1)
    rounding: Decimal = Field(gt=0)
    maximum_change_percent: Decimal | None = Field(None,gt=0,le=100)


class ApprovedPricingPolicy(Strict):
    contract_version: Literal['rina-pricing-policy-1.0']
    policy_version: str = Field(min_length=1)
    data_mode: Mode
    approval_reference: str = Field(min_length=1)
    provenance: str = Field(min_length=1)
    approved_at: datetime
    valid_from: datetime
    valid_until: datetime
    recommendation_validity_hours: int = Field(ge=1,le=168)
    tariffs: dict[Literal['retail','wholesale'],TariffPolicy]


def pricing_configuration(catalog,cfg):
    if catalog.mode=='synthetic_fixture':
        return cfg
    if not cfg.market_pricing_policy_authorized or not cfg.market_pricing_policy_path:
        return cfg.model_copy(update={'pricing_numeric_authorized':False,'pricing_tariff_policies':{},'market_engine_version':'2.0'})
    try:
        path=cfg.market_pricing_policy_path
        if path.stat().st_size>200_000:
            raise ValueError
        policy=ApprovedPricingPolicy.model_validate_json(path.read_text(encoding='utf-8'))
        now=datetime.now(timezone.utc)
        if (policy.data_mode!=getattr(catalog,'data_mode',None) or policy.approved_at.tzinfo is None
            or policy.valid_from.tzinfo is None or policy.valid_until.tzinfo is None
            or not policy.approved_at<=now or not policy.valid_from<=now<=policy.valid_until
            or 'retail' not in policy.tariffs):
            raise ValueError
        for row in policy.tariffs.values():
            if row.target_margin is not None and row.target_margin<row.minimum_margin:
                raise ValueError
        return cfg.model_copy(update={'pricing_numeric_authorized':True,
            'market_engine_version':'2.0','pricing_policy_version':policy.policy_version,'pricing_tariff_policies':policy.model_dump(mode='json')})
    except Exception:
        raise SafeError('PRICING_POLICY_INVALID_OR_UNAUTHORIZED') from None


def tariff_configuration(cfg,tariff):
    if not cfg.pricing_tariff_policies:
        return cfg
    raw=cfg.pricing_tariff_policies['tariffs'].get(tariff)
    if raw is None:
        return cfg.model_copy(update={'pricing_numeric_authorized':False})
    row=TariffPolicy.model_validate(raw)
    return cfg.model_copy(update={'pricing_rounding':row.rounding,'pricing_min_margin':row.minimum_margin,
        'pricing_target_margin':row.target_margin,'pricing_max_change_percent':row.maximum_change_percent})
