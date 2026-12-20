"""Versioned read-only FS/AE contract proposal. No production DB access."""
from datetime import datetime, date
from decimal import Decimal
from typing import Literal
from pydantic import Field, model_validator
from .validation import Strict
from .models_v2 import MaterialMapping
from .config import SafeError

ALIASES={'sak':'SAK','sack':'SAK','kg':'KG','kilogram':'KG','ton':'TON','tonne':'TON','metric ton':'TON',
    'metrik ton':'TON','batang':'BATANG','pcs':'PCS','piece':'PCS','unit':'UNIT','liter':'LITER','litre':'LITER','m3':'M3','kwh':'KWH','mwh':'MWH'}


def normalize_unit(value):
    return ALIASES.get(' '.join(value.casefold().strip().split()),value.upper().strip())


def normalize_currency(value):
    key=value.strip().upper()
    return {'RP':'IDR','RUPIAH':'IDR','US$':'USD'}.get(key,key)


def cost_in_pricing_unit(value,source_unit,product):
    source,target=normalize_unit(source_unit),normalize_unit(product.unit)
    if source==target:return value
    base=normalize_unit(product.base_uom or product.unit)
    if not product.uom_provenance:raise SafeError('UNVERIFIED_UOM_CONVERSION')
    if source==base:return value*product.base_units_per_pricing_unit
    # Physical mass conversion is allowed only when the product declares KG base.
    if source=='TON' and base=='KG':return value*product.base_units_per_pricing_unit/Decimal('1000')
    raise SafeError('INCOMPATIBLE_PRICING_UNIT')


class CatalogueRow(Strict):
    product_id:str
    name:str
    category:str
    specification:str
    pricing_uom:str
    base_uom:str
    base_units_per_pricing_unit:Decimal=Field(gt=0)
    uom_provenance:str=Field(min_length=1)
    supplier_reference:str|None=None
    sourcing:Literal['domestic','imported','unknown']='unknown'
    supplier_geography:str|None=None
    materials:list[MaterialMapping]=Field(min_length=1)


class PricingRow(Strict):
    product_id:str
    tariff:Literal['retail','wholesale']
    unit:str
    currency:Literal['IDR']
    selling_price:Decimal=Field(gt=0)
    acquisition_cost:Decimal|None=Field(None,gt=0)
    effective_at:datetime


class SupplierRow(Strict):
    product_id:str
    supplier_reference:str
    acquisition_cost:Decimal=Field(gt=0)
    currency:Literal['IDR','USD']
    unit:str
    specification:str
    observed_at:datetime
    effective_date:date
    provenance:str=Field(min_length=1)
    verification:Literal['reviewed','unverified','synthetic_fixture']


class CatalogueSnapshot(Strict):
    contract_version:Literal['rina-market-input-2.0']='rina-market-input-2.0'
    snapshot_version:str
    snapshot_id:str|None=None
    data_mode:Literal['actual_authorized','synthetic_fixture','authorized_development_export']='actual_authorized'
    snapshot_timestamp:datetime
    catalogue:list[CatalogueRow]=Field(min_length=1,max_length=500)
    pricing:list[PricingRow]=Field(min_length=1,max_length=1000)
    supplier_history:list[SupplierRow]=Field(default_factory=list,max_length=25000)
    @model_validator(mode='after')
    def consistent(self):
        if self.snapshot_timestamp.tzinfo is None:raise ValueError('Snapshot timezone required')
        ids={p.product_id for p in self.catalogue}
        if len(ids)!=len(self.catalogue):raise ValueError('Duplicate catalogue IDs')
        keys=set()
        for price in self.pricing:
            key=(price.product_id,price.tariff)
            if key in keys or price.product_id not in ids:raise ValueError('Invalid price context')
            if price.effective_at.tzinfo is None or price.effective_at>self.snapshot_timestamp:raise ValueError('Price information unavailable at snapshot time')
            keys.add(key)
        for item in self.catalogue:
            if self.data_mode!='synthetic_fixture' and any(m.verification=='synthetic_fixture' for m in item.materials):raise ValueError('Synthetic mapping in actual data')
            prices=[p for p in self.pricing if p.product_id==item.product_id]
            if not any(p.tariff=='retail' for p in prices):raise ValueError('Retail context required')
            if any(normalize_unit(p.unit)!=normalize_unit(item.pricing_uom) for p in prices):raise ValueError('Pricing unit mismatch')
            if len({p.acquisition_cost for p in prices})!=1:raise ValueError('Inconsistent acquisition cost between tariffs')
        for history in self.supplier_history:
            if self.data_mode!='synthetic_fixture' and history.verification=='synthetic_fixture':raise ValueError('Synthetic supplier data in actual input')
            if history.product_id not in ids or history.observed_at.tzinfo is None or history.observed_at>self.snapshot_timestamp:
                raise ValueError('Supplier information unavailable at snapshot time')
        return self

    def products(self):
        from .schemas import Product,SupplierCost
        result=[]
        for row in self.catalogue:
            prices={p.tariff:p for p in self.pricing if p.product_id==row.product_id}
            result.append(Product(id=row.product_id,name=row.name,category=row.category,unit=normalize_unit(row.pricing_uom),
                materials=[m.material_id for m in row.materials],current_acquisition_cost=prices['retail'].acquisition_cost,
                acquisition_cost_status='unknown' if prices['retail'].acquisition_cost is None else 'known',
                retail_price=prices['retail'].selling_price,wholesale_price=prices['wholesale'].selling_price if 'wholesale' in prices else None,
                contract_version=self.contract_version,data_origin=self.data_mode,specification=row.specification,currency='IDR',base_uom=normalize_unit(row.base_uom),
                base_units_per_pricing_unit=row.base_units_per_pricing_unit,uom_provenance=row.uom_provenance,
                supplier_reference=row.supplier_reference,sourcing=row.sourcing,supplier_geography=row.supplier_geography,
                material_mappings=row.materials,snapshot_timestamp=self.snapshot_timestamp,snapshot_version=self.snapshot_version,
                supplier_history=[SupplierCost(effective_date=h.effective_date,cost=h.acquisition_cost,reference=h.provenance,
                    verified=h.verification in ('reviewed','synthetic_fixture'),supplier_reference=h.supplier_reference,
                    currency=h.currency,unit=h.unit,specification=h.specification,observed_at=h.observed_at)
                    for h in self.supplier_history if h.product_id==row.product_id]))
        return result
