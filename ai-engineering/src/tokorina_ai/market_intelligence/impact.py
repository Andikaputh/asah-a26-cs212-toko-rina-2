"""Trusted acquisition-cost estimation. Web observations never become supplier costs."""
import json
from datetime import timedelta
from decimal import Decimal
from .config import SafeError
from .contracts_v2 import cost_in_pricing_unit,normalize_unit
from .models_v2 import ImpactEstimate,ScenarioPolicy,ScenarioRange


def load_policy(cfg,fixture_mode=False):
    if not cfg.market_scenario_policy_authorized or not cfg.market_scenario_policy_path:return None
    try:
        path=cfg.market_scenario_policy_path
        if path.stat().st_size>200000:raise ValueError
        policy=ScenarioPolicy.model_validate(json.loads(path.read_text(encoding='utf-8')))
        if policy.approval_basis=='synthetic_fixture' and not fixture_mode:raise ValueError
        return policy
    except Exception:raise SafeError('SCENARIO_POLICY_INVALID_OR_UNAUTHORIZED') from None


def _fresh_context(product,as_of,hours):
    return bool(product.snapshot_timestamp and product.snapshot_timestamp.tzinfo is not None
        and as_of-timedelta(hours=hours)<=product.snapshot_timestamp<=as_of)


def _direct_supplier(product,as_of,lookback_days,max_age_hours):
    if not _fresh_context(product,as_of,max_age_hours):return None
    if not product.specification or not product.supplier_reference:return None
    rows=[]
    for row in product.supplier_history:
        if not (row.verified and row.supplier_reference==product.supplier_reference and row.currency==product.currency and row.unit
            and row.specification and row.specification.casefold().strip()==product.specification.casefold().strip()
            and row.observed_at and row.observed_at.tzinfo is not None and row.observed_at<=as_of):continue
        try:cost=cost_in_pricing_unit(row.cost,row.unit,product)
        except SafeError:continue
        rows.append((row,cost))
    rows.sort(key=lambda pair:(pair[0].effective_date,pair[0].observed_at))
    if len(rows)<2:return None
    latest=rows[-1][0].effective_date
    if len({cost for row,cost in rows if row.effective_date==latest})>1:
        return ImpactEstimate(product_id=product.id,evidence_class='CONFLICTING_EVIDENCE',method='abstain',
            uncertainties=['Biaya supplier saling bertentangan pada tanggal efektif yang sama.'])
    newer,newcost=rows[-1]
    earlier=[(r,c) for r,c in rows if r.effective_date<newer.effective_date and r.effective_date<=as_of.date()]
    if not earlier:return None
    previous,oldcost=earlier[-1]
    if oldcost!=product.current_acquisition_cost or newer.observed_at<as_of-timedelta(days=lookback_days):return None
    if newer.effective_date<as_of.date()-timedelta(days=lookback_days):return None
    change=(newcost/oldcost-1)*100
    return ImpactEstimate(product_id=product.id,evidence_class='VERIFIED_SUPPLIER_COST_CHANGE',method='direct_supplier',
        new_acquisition_cost=newcost,change_percent=change,input_references=[previous.reference,newer.reference],
        effective_date=newer.effective_date,horizon='next_procurement_from_supplier_effective_date',
        review_date=max(as_of.date(),newer.effective_date),
        assumptions=['Identitas supplier, spesifikasi, mata uang dan satuan cocok dengan kontrak lokal berizin.'],
        uncertainties=['Perubahan biaya perolehan bukan perubahan HPP historis persediaan.'])


def conflicting(observations):
    if any(not o.arithmetic_consistent for o in observations):return True
    groups={}
    for observation in observations:
        if observation.change_percent is None:continue
        key=(observation.material_id,observation.currency,observation.unit,observation.specification,
            observation.market,observation.observation_date,observation.comparison_period)
        groups.setdefault(key,set()).add(observation.change_percent)
    return any(len(values)>1 for values in groups.values())


def estimate_impact(product,events,observations,as_of,cfg,policy=None,fixture_mode=False):
    if product.current_acquisition_cost is None:
        return ImpactEstimate(product_id=product.id,evidence_class='INSUFFICIENT_EVIDENCE',method='abstain',
            uncertainties=['Biaya perolehan terkini belum berizin/terverifikasi; produk tetap tersedia untuk analisis kualitatif.'])
    if product.data_origin=='synthetic_fixture' and not fixture_mode:raise SafeError('SYNTHETIC_PRODUCT_CONTEXT_MISMATCH')
    direct=_direct_supplier(product,as_of,cfg.news_lookback_days,cfg.market_catalog_max_age_hours)
    if direct:return direct
    relevant=[o for o in observations if o.material_id in product.materials and any(o.source_id in {link.source_id for link in e.evidence} for e in events)]
    directions={e.impact_direction for e in events}
    if conflicting(relevant) or len(directions-{'uncertain','stable'})>1:
        return ImpactEstimate(product_id=product.id,evidence_class='CONFLICTING_EVIDENCE',method='abstain',
            observation_ids=[o.observation_id for o in relevant],uncertainties=['Observasi sebanding atau arah bukti saling bertentangan; tidak ada saran nominal.'])
    if policy:
        if policy.approval_basis=='synthetic_fixture' and not fixture_mode:raise SafeError('SYNTHETIC_POLICY_CANNOT_PRICE_REAL_CATALOG')
        if policy.approved_at>as_of or not policy.valid_from<=as_of.date()<=policy.valid_until:
            raise SafeError('SCENARIO_POLICY_NOT_EFFECTIVE_AT_ANALYSIS')
        scenario=next((row for row in policy.products if row.product_id==product.id),None)
        if scenario:
            if not _fresh_context(product,as_of,cfg.market_catalog_max_age_hours):
                return ImpactEstimate(product_id=product.id,evidence_class='INSUFFICIENT_EVIDENCE',method='abstain',uncertainties=['Snapshot harga/katalog tidak memiliki waktu yang valid dan cukup baru.'])
            totals=[Decimal('0'),Decimal('0'),Decimal('0')]
            inputs,assumptions,used=[],[],[]
            for factor in scenario.factors:
                mapping=next((m for m in product.material_mappings if m.material_id==factor.material_id and m.verification in ('reviewed','synthetic_fixture')),None)
                if not mapping or mapping.exposure!=factor.exposure or not mapping.exposure_provenance:
                    return ImpactEstimate(product_id=product.id,evidence_class='INSUFFICIENT_EVIDENCE',method='abstain',uncertainties=['Exposur material belum cocok dengan mapping yang ditinjau.'])
                candidates=[o for o in relevant if o.material_id==factor.material_id and o.kind in ('commodity_price','price_percent')
                    and any(o.source_domain.removeprefix('www.')==d.removeprefix('www.') for d in factor.approved_source_domains)
                    and o.change_percent is not None and o.currency==product.currency==factor.indicator_currency
                    and o.unit and normalize_unit(o.unit)==normalize_unit(factor.indicator_unit)
                    and o.specification==factor.indicator_specification and o.market==factor.market
                    and o.comparison_period==factor.comparison_period and o.observation_date
                    and as_of.date()-timedelta(days=cfg.news_lookback_days)<=o.observation_date<=as_of.date()]
                if not candidates:
                    return ImpactEstimate(product_id=product.id,evidence_class='INSUFFICIENT_EVIDENCE',method='abstain',uncertainties=['Indikator, tanggal, spesifikasi, unit, mata uang atau pasar yang cocok belum tersedia.'])
                obs=sorted(candidates,key=lambda o:o.observation_date)[-1]
                if obs.observation_id in used:raise SafeError('SCENARIO_DOUBLE_COUNTED_OBSERVATION')
                contributions=[obs.change_percent*factor.exposure*v for v in (factor.transmission.low,factor.transmission.base,factor.transmission.high)]
                contributions[0],contributions[2]=min(contributions),max(contributions)
                totals=[a+b for a,b in zip(totals,contributions)]
                inputs.extend([obs.observation_id,factor.exposure_provenance,factor.transmission_provenance])
                assumptions.append(f'{factor.material_id}: perubahan indikator {obs.change_percent}%, eksposur {factor.exposure}, transmisi {factor.transmission.low}/{factor.transmission.base}/{factor.transmission.high}; kelompok {factor.overlap_group}.')
                used.append(obs.observation_id)
            if totals[0]<=-100:raise SafeError('SCENARIO_NONPOSITIVE_COST')
            return ImpactEstimate(product_id=product.id,evidence_class='APPROVED_MARKET_SCENARIO',method='approved_sensitivity',
                new_acquisition_cost=product.current_acquisition_cost*(1+totals[1]/100),change_percent=totals[1],
                change_range=ScenarioRange(low=totals[0],base=totals[1],high=totals[2]),observation_ids=used,input_references=inputs,
                assumptions=assumptions,policy_version=policy.version,horizon='conditional_scenario_next_procurement',review_date=as_of.date(),
                uncertainties=['Rentang sensitivitas berizin, bukan interval kepercayaan atau ramalan terlatih.'])
    evidence_class=next((o.evidence_class for o in relevant if o.evidence_class=='VERIFIED_PRODUCT_PRICE_OBSERVATION'),
        'VERIFIED_COMMODITY_CHANGE' if relevant else 'DIRECTIONAL_EVIDENCE' if events else 'INSUFFICIENT_EVIDENCE')
    return ImpactEstimate(product_id=product.id,evidence_class=evidence_class,method='directional' if events else 'abstain',
        observation_ids=[o.observation_id for o in relevant],review_date=as_of.date(),
        uncertainties=['Harga publik atau berita bukan biaya supplier toko. Diperlukan histori supplier cocok atau kebijakan eksposur/transmisi yang disetujui.'])
