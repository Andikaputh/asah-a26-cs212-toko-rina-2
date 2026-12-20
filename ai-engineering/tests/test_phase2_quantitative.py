from datetime import datetime,timezone,timedelta
from decimal import Decimal
import hashlib
import pytest
from tokorina_ai.market_intelligence.quantitative import parse_number,extract_observations,validate_observation
from tokorina_ai.market_intelligence.config import SafeError
from tokorina_ai.market_intelligence.schemas import Source
from tokorina_ai.market_intelligence.contracts_v2 import normalize_unit
from tokorina_ai.market_intelligence.research import rank_source,focused_query,research_plan

NOW=datetime(2026,12,18,8,tzinfo=timezone.utc)


def source(text,url='https://example.com/fixture',date=NOW):
    from urllib.parse import urlsplit
    return Source(id=hashlib.sha256(url.encode()).hexdigest()[:20],title='SYNTHETIC evidence',url=url,domain=urlsplit(url).hostname,
        published_at=date,retrieved_at=NOW,supporting_evidence=text,content_digest=hashlib.sha256(' '.join(text.casefold().split()).encode()).hexdigest(),extraction_status='extracted')


@pytest.mark.parametrize('value,locale,expected',[('65.000','id','65000'),('65,50','id','65.50'),('1.234,56','id','1234.56'),('1,234.56','en','1234.56'),('65.50','en','65.50'),('0','id','0')])
def test_number_parsing(value,locale,expected):assert parse_number(value,locale)==Decimal(expected)


@pytest.mark.parametrize('value',['NaN','Infinity','1.23.456','1,2,3','-5','Rp65.000','1.234,5.6'])
def test_invalid_numbers(value):
    with pytest.raises(SafeError):parse_number(value)


@pytest.mark.parametrize('raw,expected',[('sak','SAK'),('sack','SAK'),('metric ton','TON'),('kg','KG'),('kWh','KWH'),('batang','BATANG')])
def test_unit_normalization(raw,expected):assert normalize_unit(raw)==expected


def test_traceable_product_price_is_not_cost_change():
    text='Pada 2026-12-18 harga semen pasar: Indonesia; grade: CEMENT-TEST; dari Rp65.000 per sak menjadi Rp68.250 per sak.'
    observations=extract_observations(source(text),'semen',{'semen','cement'},'product_price',NOW)
    assert len(observations)==1
    o=observations[0]
    assert o.change_percent==5 and o.previous_value==65000 and o.current_value==68250
    assert o.unit=='SAK' and o.currency=='IDR' and o.observation_date==NOW.date()
    assert o.evidence_class=='VERIFIED_PRODUCT_PRICE_OBSERVATION' and o.quotation in text
    assert o.evidence_class!='VERIFIED_SUPPLIER_COST_CHANGE'


def test_single_public_price_has_no_invented_change():
    obs=extract_observations(source('Pada 18 Desember 2026 harga semen Rp65.000 per sak.'),'semen',{'semen'},'product_price',NOW)
    assert obs[0].current_value==65000 and obs[0].change_percent is None and obs[0].previous_value is None


@pytest.mark.parametrize('text',[ 'Harga semen dari Rp65.000 per sak menjadi USD70 per sak.',
    'Harga semen dari Rp65.000 per sak menjadi Rp70.000 per unit.'])
def test_incompatible_pair_not_combined(text):assert not extract_observations(source(text),'semen',{'semen'},now=NOW)


@pytest.mark.parametrize('text,kind,period',[('Harga semen naik 5 persen bulanan.','price_percent','monthly'),
    ('Harga semen turun 0,5 poin persentase tahunan.','percentage_points','annual'),
    ('Indeks harga semen naik 5% tahunan.','index_change','annual')])
def test_percentage_vs_points_vs_index(text,kind,period):
    obs=extract_observations(source(text),'semen',{'semen'},now=NOW)[0]
    assert obs.kind==kind and obs.comparison_period==period
    if kind!='price_percent':assert obs.change_percent is None


def test_production_volume_is_not_price_change():
    assert not extract_observations(source('Produksi baja turun 12% tahunan.'),'baja',{'baja','steel'},now=NOW)


def test_arithmetic_contradiction_retained_as_conflict():
    text='Pada 2026-12-18 harga semen dari Rp65.000 per sak menjadi Rp68.250 per sak, naik 20%.'
    obs=extract_observations(source(text),'semen',{'semen'},now=NOW)
    assert any(not o.arithmetic_consistent and o.evidence_class=='CONFLICTING_EVIDENCE' for o in obs)


@pytest.mark.parametrize('status,warnings,url,code',[('search_snippet',[],'https://example.com/a','REQUIRES_EXTRACTED'),
    ('extracted',['outside_lookback'],'https://example.com/a','DATE_UNVERIFIED'),
    ('extracted',[],'https://www.instagram.com/a','AUTHENTICITY_UNVERIFIED')])
def test_weak_sources_cannot_supply_quantification(status,warnings,url,code):
    s=source('Harga semen Rp65.000 per sak.',url)
    s.extraction_status,s.warnings=status,warnings
    with pytest.raises(SafeError,match=code):extract_observations(s,'semen',{'semen'},now=NOW)


def test_forged_numeric_observation_rejected(catalog):
    s=source('Pada 2026-12-18 harga semen dari Rp65.000 per sak menjadi Rp68.250 per sak.')
    o=extract_observations(s,'semen',{'semen'},now=NOW)[0]
    o.current_value=Decimal('999999')
    with pytest.raises(SafeError,match='MISMATCH'):validate_observation(o,{s.id:s},catalog,NOW,7)


def test_ranking_and_query_focus(catalog):
    news=rank_source(source('Harga semen Indonesia Rp65.000 per sak.','https://industri.kontan.co.id/news/a'),catalog)
    social=rank_source(source('Harga semen Indonesia Rp65.000 per sak.','https://www.instagram.com/tag/a'),catalog)
    assert news.rank_score>social.rank_score and 'social_not_quantitative_authority' in social.ranking_reasons
    assert focused_query('harga semen produsen Indonesia',catalog)
    assert not focused_query('harga semen baja PVC Indonesia',catalog)
    assert {row['material_id'] for row in research_plan(catalog)}=={'semen','baja','pvc'}


@pytest.mark.parametrize('published',[None,NOW+timedelta(days=1),NOW-timedelta(days=20)])
def test_publication_dates_checked_independently_of_stored_warnings(published):
    s=source('Harga semen Rp65.000 per sak.',date=published)
    with pytest.raises(SafeError,match='DATE_UNVERIFIED'):extract_observations(s,'semen',{'semen'},now=NOW)


def test_observation_and_effective_dates_are_distinct():
    s=source('Pada 18 Desember 2026 harga semen dari Rp65.000 per sak menjadi Rp68.250 per sak, berlaku 2026-12-25.')
    result=extract_observations(s,'semen',{'semen'},now=NOW)[0]
    assert result.observation_date==NOW.date() and result.effective_date==(NOW+timedelta(days=7)).date()


def test_public_price_table_preserves_column_units_and_missing_change():
    text='Daftar harga besi siku perbulan Desember 2026.\n| SIKU | Berat/kg | Harga/kg | Harga/batang (6m) |\n| 50x50x5mm | 22,62 | Rp11.502 | Rp260.171 |'
    obs=extract_observations(source(text),'baja',{'baja','besi'},now=NOW)
    assert {(o.current_value,o.unit) for o in obs}=={(Decimal('11502'),'KG'),(Decimal('260171'),'BATANG')}
    assert len({o.observation_id for o in obs})==2
    assert all(o.change_percent is None and o.observation_date is None for o in obs)
    assert all(o.specification=='50x50x5mm' and o.evidence_class=='VERIFIED_PRODUCT_PRICE_OBSERVATION' for o in obs)
    assert all(o.quotation in text for o in obs)


def test_unlabelled_table_columns_are_not_prices():
    text='Harga besi siku.\n| ukuran | A | B |\n| 50x50x5mm | 11.502 | 260.171 |'
    assert not extract_observations(source(text),'baja',{'besi'},now=NOW)
