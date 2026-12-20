from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from .validation import Strict
from .models_v2 import MaterialMapping, NumericObservation


class SupplierCost(Strict):
    effective_date: date
    cost: Decimal = Field(gt=0)
    reference: str = Field(min_length=1, max_length=200)
    verified: bool = False
    supplier_reference: str | None = None
    currency: str | None = None
    unit: str | None = None
    specification: str | None = None
    observed_at: datetime | None = None


class Product(Strict):
    id: str = Field(min_length=1, max_length=80)
    name: str = Field(min_length=1, max_length=120)
    category: str = Field(min_length=1, max_length=80)
    unit: str = Field(min_length=1, max_length=30)
    materials: list[str] = Field(min_length=1, max_length=12)
    current_acquisition_cost: Decimal | None = Field(None,gt=0, le=Decimal("1000000000000"))
    acquisition_cost_status: Literal['known','unknown'] = 'known'
    retail_price: Decimal = Field(gt=0, le=Decimal("1000000000000"))
    wholesale_price: Decimal | None = Field(None, gt=0, le=Decimal("1000000000000"))
    supplier_history: list[SupplierCost] = Field(default_factory=list, max_length=50)
    contract_version: str = 'legacy-1.0'
    specification: str | None = None
    currency: Literal['IDR'] = 'IDR'
    data_origin: Literal['legacy_unknown','actual_authorized','synthetic_fixture','authorized_development_export'] = 'legacy_unknown'
    base_uom: str | None = None
    base_units_per_pricing_unit: Decimal = Field(Decimal('1'),gt=0)
    uom_provenance: str | None = None
    supplier_reference: str | None = None
    sourcing: Literal['domestic','imported','unknown'] = 'unknown'
    supplier_geography: str | None = None
    material_mappings: list[MaterialMapping] = Field(default_factory=list)
    snapshot_timestamp: datetime | None = None
    snapshot_version: str | None = None

    @field_validator("materials")
    @classmethod
    def normalize(cls, value):
        normalized = sorted({v.strip().casefold() for v in value if v.strip()})
        if not normalized:
            raise ValueError("Reviewed material mapping is required")
        return normalized

    def public(self):
        result = self.model_dump(include={"id", "name", "category", "unit", "materials",'specification','sourcing'})
        result['material_aliases'] = {m.material_id:m.aliases for m in self.material_mappings}
        return result

    @model_validator(mode='after')
    def explicit_unknown_cost(self):
        if self.current_acquisition_cost is None and (self.acquisition_cost_status!='unknown' or self.contract_version!='rina-market-input-2.0'):
            raise ValueError('Missing legacy cost; unknown cost requires the explicit V2 contract')
        if self.acquisition_cost_status=='unknown' and self.current_acquisition_cost is not None:
            raise ValueError('Unknown cost status conflicts with a cost value')
        return self


class Source(Strict):
    id: str
    title: str
    url: str
    domain: str
    published_at: datetime | None = None
    retrieved_at: datetime
    supporting_evidence: str
    content_digest: str
    primary_government: bool = False
    warnings: list[str] = Field(default_factory=list)
    extraction_status: Literal["search_snippet", "extracted", "extraction_failed"] = "search_snippet"
    rank_score: int = 0
    ranking_reasons: list[str] = Field(default_factory=list)
    discovery_kind: str = 'news'


class EvidenceLink(Strict):
    source_id: str = Field(min_length=1, max_length=80)
    excerpt: str = Field(min_length=12, max_length=800)


Direction = Literal["increase", "decrease", "stable", "uncertain"]


class Event(Strict):
    event_id: str = Field(min_length=1, max_length=80)
    headline: str = Field(min_length=1, max_length=180)
    summary: str = Field(min_length=1, max_length=1000)
    affected_materials: list[str] = Field(min_length=1, max_length=12)
    product_ids: list[str] = Field(min_length=1, max_length=100)
    impact_direction: Direction
    geographic_relevance: str = Field(min_length=1, max_length=200)
    event_date: date | None = None
    effective_date: date | None = None
    expected_impact_period: str | None = Field(None, max_length=200)
    evidence: list[EvidenceLink] = Field(min_length=1, max_length=8)
    uncertainties: list[str] = Field(default_factory=list, max_length=12)
    numerical_evidence_ids: list[str] = Field(default_factory=list,max_length=20)


class InsightDraft(Strict):
    market_summary: str = Field(min_length=1, max_length=2000)
    relevant_events: list[Event] = Field(max_length=25)
    limitations: list[str] = Field(default_factory=list, max_length=20)


class Recommendation(Strict):
    product_id: str
    product_name: str
    product_specification: str | None = None
    unit: str
    tariff: Literal["retail", "wholesale"]
    current_selling_price: Decimal
    current_acquisition_cost: Decimal | None
    estimated_cost_change_percent: Decimal | None = None
    estimated_new_acquisition_cost: Decimal | None = None
    recommended_selling_price: Decimal | None = None
    recommended_price_change_percent: Decimal | None = None
    impact_direction: Direction
    evidence_status: Literal["confirmed_cost_change", "scenario", "directional", "no_significant_impact", "uncertain"]
    calculation_method: str = "not_quantifiable"
    reason: str
    source_event_ids: list[str]
    uncertainties: list[str]
    effective_date: date | None = None
    approval_status: Literal["pending"] = "pending"
    evidence_class: str | None = None
    recommendation_method: str | None = None
    observed_market_change_percent: Decimal | None = None
    scenario_prices: dict[str,Decimal] = Field(default_factory=dict)
    estimated_cost_change_range: dict[str,Decimal] = Field(default_factory=dict)
    calculation_input_refs: list[str] = Field(default_factory=list)
    policy_version: str | None = None
    assumptions: list[str] = Field(default_factory=list)
    expected_impact_horizon: str | None = None
    recommended_review_date: date | None = None
    currency: str = 'IDR'
    unrounded_price: Decimal | None = None
    price_difference: Decimal | None = None
    recommendation_valid_until: datetime | None = None


class Analysis(Strict):
    analysis_id: str
    analysis_timestamp: datetime
    timezone: str
    run_status: Literal["completed", "no_significant_findings", "failed", "blocked"]
    catalog_mode: Literal["synthetic_fixture", "authorized_snapshot", "authorized_development_export"]
    market_summary: str
    news_analyzed_count: int
    sources: list[Source]
    relevant_events: list[Event]
    product_recommendations: list[Recommendation]
    limitations: list[str]
    tool_activity: list[dict]
    usage: dict
    analysis_contract_version: str = '1.0'
    quantitative_evidence: list[NumericObservation] = Field(default_factory=list)
    research_plan: list[dict] = Field(default_factory=list)
    catalogue_snapshot_id: str | None = None
    catalogue_snapshot_version: str | None = None
    catalogue_data_mode: str | None = None
    research_verification: dict | None = None  # Absent for controlled and older runs.
