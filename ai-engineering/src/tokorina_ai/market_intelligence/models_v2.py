from datetime import date, datetime
from decimal import Decimal
from typing import Literal
from pydantic import Field, model_validator
from .validation import Strict

EvidenceClass = Literal['VERIFIED_SUPPLIER_COST_CHANGE','VERIFIED_PRODUCT_PRICE_OBSERVATION',
    'VERIFIED_COMMODITY_CHANGE','HISTORICAL_MODEL_ESTIMATE','APPROVED_MARKET_SCENARIO',
    'DIRECTIONAL_EVIDENCE','CONFLICTING_EVIDENCE','INSUFFICIENT_EVIDENCE']


class MaterialMapping(Strict):
    material_id: str = Field(min_length=1,max_length=80)
    aliases: list[str] = Field(default_factory=list,max_length=12)
    verification: Literal['unknown','reviewed','synthetic_fixture'] = 'unknown'
    provenance: str = Field('',max_length=300)
    primary: bool = False
    exposure: Decimal | None = Field(None,ge=0,le=1)
    exposure_provenance: str | None = Field(None,max_length=300)
    @model_validator(mode='after')
    def traceable(self):
        if self.verification!='unknown' and not self.provenance:raise ValueError('Reviewed mapping requires provenance')
        if self.exposure is not None and (self.verification=='unknown' or not self.exposure_provenance):
            raise ValueError('Exposure requires reviewed provenance')
        return self


class NumericObservation(Strict):
    observation_id: str
    source_id: str
    source_domain: str
    material_id: str
    kind: Literal['product_price','commodity_price','price_percent','percentage_points','index_change']
    previous_value: Decimal | None = None
    current_value: Decimal | None = None
    change_percent: Decimal | None = None
    currency: Literal['IDR','USD'] | None = None
    unit: str | None = None
    specification: str | None = None
    market: str | None = None
    observation_date: date | None = None
    effective_date: date | None = None
    publication_date: date | None = None
    comparison_period: Literal['point_in_time','monthly','annual','unknown'] = 'unknown'
    reported_change: Decimal | None = None
    measurement_unit: str | None = None
    arithmetic_consistent: bool = True
    quotation: str = Field(min_length=1,max_length=1200)
    evidence_class: EvidenceClass
    verification: Literal['traceable_observation_not_causal'] = 'traceable_observation_not_causal'
    limitations: list[str] = Field(default_factory=list)


class ScenarioRange(Strict):
    low: Decimal
    base: Decimal
    high: Decimal
    @model_validator(mode='after')
    def ordered(self):
        if not self.low <= self.base <= self.high: raise ValueError('Unordered scenario range')
        return self


class ScenarioFactor(Strict):
    material_id: str
    indicator_currency: Literal['IDR','USD']
    indicator_unit: str
    indicator_specification: str
    market: str
    comparison_period: Literal['point_in_time','monthly','annual']
    exposure: Decimal = Field(gt=0,le=1)
    exposure_provenance: str = Field(min_length=1,max_length=300)
    transmission: ScenarioRange
    transmission_provenance: str = Field(min_length=1,max_length=300)
    overlap_group: str = Field(min_length=1,max_length=80)
    approved_source_domains: list[str] = Field(min_length=1,max_length=12)
    @model_validator(mode='after')
    def valid_coefficients(self):
        if self.transmission.low < 0 or self.transmission.high > 1: raise ValueError('Transmission outside reviewed 0..1 range')
        if any('.' not in d or '/' in d or d.startswith('.') for d in self.approved_source_domains):raise ValueError('Explicit publisher domains required')
        return self


class ProductScenario(Strict):
    product_id: str
    factors: list[ScenarioFactor] = Field(min_length=1,max_length=8)
    @model_validator(mode='after')
    def no_double_counting(self):
        if sum(f.exposure for f in self.factors)>1:raise ValueError('Exposure allocation exceeds total cost')
        if len({f.overlap_group for f in self.factors})!=len(self.factors):raise ValueError('Overlapping cost groups')
        if len({f.material_id for f in self.factors})!=len(self.factors):raise ValueError('Duplicate indicator exposure')
        return self


class ScenarioPolicy(Strict):
    version: str = Field(min_length=1,max_length=80)
    approval_basis: Literal['authorized_business','empirical_reviewed','synthetic_fixture']
    approved_by_reference: str = Field(min_length=1,max_length=120)
    approved_at: datetime
    provenance: str = Field(min_length=1,max_length=300)
    valid_from: date
    valid_until: date
    products: list[ProductScenario] = Field(min_length=1,max_length=100)
    @model_validator(mode='after')
    def period_unique(self):
        if self.approved_at.tzinfo is None:raise ValueError('Approval timezone required')
        if self.valid_until < self.valid_from: raise ValueError('Policy period invalid')
        if len({p.product_id for p in self.products})!=len(self.products):raise ValueError('Duplicate policy product')
        return self


class ImpactEstimate(Strict):
    product_id: str
    evidence_class: EvidenceClass
    method: Literal['direct_supplier','approved_sensitivity','directional','abstain','historical_model_blocked']
    new_acquisition_cost: Decimal | None = None
    change_percent: Decimal | None = None
    change_range: ScenarioRange | None = None
    observation_ids: list[str] = Field(default_factory=list)
    input_references: list[str] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)
    uncertainties: list[str] = Field(default_factory=list)
    policy_version: str = 'advisory-v2'
    effective_date: date | None = None
    horizon: str = 'unknown'
    review_date: date | None = None


class HistoricalForecastContract(Strict):
    """Integration contract only; no trained model or confidence claim."""
    contract_version: Literal['historical-cost-1.0'] = 'historical-cost-1.0'
    product_id: str
    currency: str
    unit: str
    issued_at: datetime
    training_cutoff: datetime
    target_effective_date: date
    predicted_acquisition_cost: Decimal = Field(gt=0)
    model_version: str
    evaluation_reference: str
    @model_validator(mode='after')
    def temporal_validity(self):
        if self.issued_at.tzinfo is None or self.training_cutoff.tzinfo is None or self.training_cutoff>self.issued_at:
            raise ValueError('Future information leakage')
        if self.target_effective_date<self.issued_at.date(): raise ValueError('Forecast target in past')
        return self
