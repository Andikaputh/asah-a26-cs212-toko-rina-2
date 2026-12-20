"""Conservative deterministic numerical extraction. Observed facts are not cost forecasts."""
import hashlib
import re
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation
from .config import SafeError
from .contracts_v2 import normalize_unit,normalize_currency
from .models_v2 import NumericObservation
from .research import contains,SOCIAL

NUMBER=r'\d+(?:[.,]\d+)*'
CURRENCY=r'(?:Rp\.?|IDR|USD|US\$)'
UNIT=r'(?:metric\s+ton|metrik\s+ton|sak|sack|kilogram|kg|tonne|ton|batang|pcs|piece|unit|liter|litre|m3|kwh|mwh)'
PRICE=rf'(?P<currency>{CURRENCY})\s*(?P<number>{NUMBER})\s*(?:per|/)\s*(?P<unit>{UNIT})\b'
PAIR=re.compile(r'(?P<before>'+PRICE.replace('?P<','?P<old_')+r')\s*(?:menjadi|ke|to|→)\s*(?P<after>'+PRICE.replace('?P<','?P<new_')+r')',re.I)


def parse_number(value,locale='id'):
    text=value.strip()
    if not re.fullmatch(NUMBER,text):raise SafeError('INVALID_MARKET_NUMBER')
    decimal,group=(',', '.') if locale=='id' else ('.',',')
    if decimal in text:
        integer,fraction=text.rsplit(decimal,1)
        if not fraction or decimal in integer:raise SafeError('INVALID_MARKET_NUMBER')
    else:integer,fraction=text,None
    if group in integer:
        if not re.fullmatch(r'\d{1,3}(?:'+re.escape(group)+r'\d{3})+',integer):raise SafeError('INVALID_MARKET_NUMBER')
    elif not integer.isdigit():raise SafeError('INVALID_MARKET_NUMBER')
    try:return Decimal(integer.replace(group,'')+('.'+fraction if fraction is not None else ''))
    except InvalidOperation:raise SafeError('INVALID_MARKET_NUMBER') from None


def observation_date(text):
    iso=re.search(r'\b(20\d\d-\d\d-\d\d)\b',text)
    if iso:
        try:return date.fromisoformat(iso.group(1))
        except ValueError:return None
    months={'januari':1,'februari':2,'maret':3,'april':4,'mei':5,'juni':6,'juli':7,'agustus':8,'september':9,'oktober':10,'november':11,'desember':12}
    match=re.search(r'\b(\d{1,2})\s+('+'|'.join(months)+r')\s+(20\d\d)\b',text,re.I)
    if match:
        try:return date(int(match[3]),months[match[2].casefold()],int(match[1]))
        except ValueError:return None
    return None


def _metadata(text):
    spec=re.search(r'(?:spesifikasi|grade)\s*[:=]\s*([^;\n.]{1,100})',text,re.I)
    market=re.search(r'(?:pasar|market)\s*[:=]\s*([^;\n.]{1,80})',text,re.I)
    return (spec[1].strip() if spec else None,market[1].strip() if market else 'Indonesia' if contains(text,'Indonesia') else None)


def extract_observations(source,material,aliases,kind='commodity_price',now=None,lookback_days=7):
    if source.extraction_status!='extracted':raise SafeError('QUANTITATIVE_REQUIRES_EXTRACTED_ARTICLE')
    if source.warnings:raise SafeError('QUANTITATIVE_SOURCE_DATE_UNVERIFIED')
    if now and (source.published_at is None or source.published_at.tzinfo is None or source.published_at>now+timedelta(hours=1) or source.published_at<now-timedelta(days=lookback_days)):
        raise SafeError('QUANTITATIVE_SOURCE_DATE_UNVERIFIED')
    if any(source.domain==d or source.domain.endswith('.'+d) for d in SOCIAL):
        raise SafeError('SOCIAL_QUANTITATIVE_AUTHENTICITY_UNVERIFIED')
    text=source.supporting_evidence
    if not any(contains(text,a) for a in aliases):raise SafeError('MATERIAL_NOT_SUPPORTED_BY_SOURCE')
    result=[]
    def add(quote,**values):
        if not any(contains(quote,a) for a in aliases):return
        spec,market=_metadata(quote)
        values.setdefault('specification',spec)
        values.setdefault('market',market)
        effective_match=re.search(r'(?:berlaku|efektif|effective(?:\s+on)?)\s*[:=]?\s*(20\d\d-\d\d-\d\d|\d{1,2}\s+\w+\s+20\d\d)',quote,re.I)
        effective=observation_date(effective_match[1]) if effective_match else None
        observed=observation_date(quote.replace(effective_match[0],'') if effective_match else quote)
        if now and observed and (observed>now.date() or observed<now.date()-timedelta(days=lookback_days)):return
        key=hashlib.sha256((source.id+'|'+material+'|'+quote).encode()).hexdigest()[:24]
        result.append(NumericObservation(observation_id=key,source_id=source.id,source_domain=source.domain,material_id=material,
            quotation=quote,observation_date=observed,effective_date=effective,publication_date=source.published_at.date() if source.published_at else None,
            limitations=['Sumber menyatakan observasi; bukan bukti transmisi ke biaya supplier toko.']+([] if observed else ['Tanggal observasi tidak tersedia.']),**values))
    for match in PAIR.finditer(text):
        # Preserve the full adjacent clause so material, date and grade are traceable.
        start=max(text.rfind('\n',0,match.start())+1,match.start()-300)
        end=min(len(text),match.end()+180)
        quote=text[start:end].strip()[:1200]
        a,b=normalize_currency(match['old_currency'].replace('.','')),normalize_currency(match['new_currency'].replace('.',''))
        unit_a,unit_b=normalize_unit(match['old_unit']),normalize_unit(match['new_unit'])
        if a!=b or unit_a!=unit_b:continue
        locale='id' if a=='IDR' or re.search(r'harga|menjadi',quote,re.I) else 'en'
        try:previous,current=parse_number(match['old_number'],locale),parse_number(match['new_number'],locale)
        except SafeError:continue
        if previous<=0 or current<=0:continue
        computed=(current/previous-1)*100
        reported=re.search(r'(naik|turun|meningkat|menurun)\s*(?:sebesar\s*)?('+NUMBER+r')\s*%',quote,re.I)
        consistent=True
        if reported:
            actual=parse_number(reported[2],'id')*(-1 if reported[1].casefold() in ('turun','menurun') else 1)
            consistent=abs(actual-computed)<=Decimal('0.05')
        period='annual' if re.search(r'yoy|tahunan|year.on.year',quote,re.I) else 'monthly' if re.search(r'mom|bulanan|month.on.month',quote,re.I) else 'point_in_time'
        add(quote,kind=kind,previous_value=previous,current_value=current,
            change_percent=computed,currency=a,unit=unit_a,comparison_period=period,arithmetic_consistent=consistent,
            evidence_class='CONFLICTING_EVIDENCE' if not consistent else 'VERIFIED_PRODUCT_PRICE_OBSERVATION' if kind=='product_price' else 'VERIFIED_COMMODITY_CHANGE')
    single=re.compile(PRICE,re.I)
    for match in single.finditer(text):
        if any(pair.start()<=match.start()<pair.end() for pair in PAIR.finditer(text)):continue
        quote=text[max(text.rfind('\n',0,match.start())+1,match.start()-250):min(len(text),match.end()+150)].strip()[:1200]
        currency=normalize_currency(match['currency'].replace('.',''))
        try:current=parse_number(match['number'],'id' if currency=='IDR' or re.search(r'harga|menjadi',quote,re.I) else 'en')
        except SafeError:continue
        if current<=0:continue
        add(quote,kind=kind,previous_value=None,current_value=current,change_percent=None,
            currency=currency,unit=normalize_unit(match['unit']),comparison_period='point_in_time',
            evidence_class='VERIFIED_PRODUCT_PRICE_OBSERVATION' if kind=='product_price' else 'VERIFIED_COMMODITY_CHANGE')
    # Percentage facts require an explicit price subject; production volume is not price.
    pattern=re.compile(r'(?:harga|price|indeks\s+harga)[^\n.!?]{0,100}?\b(naik|turun|meningkat|menurun|rose|fell)\s*(?:sebesar\s*)?('+NUMBER+r')\s*(%|persen|poin\s+persentase|percentage\s+points)',re.I)
    for match in pattern.finditer(text):
        quote=text[max(0,match.start()-150):min(len(text),match.end()+150)].strip()[:1200]
        try:value=parse_number(match[2],'en' if match[1].casefold() in ('rose','fell') else 'id')
        except SafeError:continue
        sign=-1 if match[1].casefold() in ('turun','menurun','fell') else 1
        marker=match[3].casefold()
        points='poin' in marker or 'points' in marker
        index=bool(re.search('indeks|index',match[0],re.I))
        period='annual' if re.search(r'yoy|tahunan|year.on.year',quote,re.I) else 'monthly' if re.search(r'mom|bulanan|month.on.month',quote,re.I) else 'unknown'
        add(quote,kind='percentage_points' if points else 'index_change' if index else 'price_percent',
            change_percent=None if points or index else sign*value,reported_change=sign*value,
            measurement_unit='percentage_points' if points else 'index_percent' if index else 'percent',comparison_period=period,
            evidence_class='DIRECTIONAL_EVIDENCE' if points or index else 'VERIFIED_COMMODITY_CHANGE')
    # Explicit Markdown table column bindings preserve per-KG vs per-piece prices.
    # No inference is made from an unlabelled numeric column or missing header.
    lines=list(re.finditer(r'^.*$',text,re.M))
    header=None
    for line in lines:
        value=line[0]
        if '|' not in value:continue
        cells=[cell.strip() for cell in value.strip().strip('|').split('|')]
        if any(re.search(r'harga\s*/',cell,re.I) for cell in cells):
            bindings={index:normalize_unit(match[1]) for index,cell in enumerate(cells)
                if (match:=re.search(r'harga\s*/\s*('+UNIT+r')',cell,re.I))}
            header=(line.start(),bindings,len(cells)) if bindings else None
            continue
        if header is None or len(cells)!=header[2] or not re.fullmatch(r'\d+(?:[.,]\d+)?(?:\s*[xX×]\s*\d+(?:[.,]\d+)?){1,3}\s*(?:mm|cm)?',cells[0]):continue
        quote=text[max(0,header[0]-220):line.end()].strip()
        if len(quote)>1200:continue
        for index,unit in header[1].items():
            match=re.fullmatch(r'(Rp\.?|IDR)\s*('+NUMBER+r')',cells[index],re.I)
            if not match:continue
            try:current=parse_number(match[2],'id')
            except SafeError:continue
            if current<=0:continue
            # Include unit/value in ID to distinguish multiple price columns.
            before=len(result)
            add(quote,kind='product_price',current_value=current,currency='IDR',unit=unit,
                specification=cells[0],comparison_period='monthly' if re.search(r'perbulan|bulanan',quote,re.I) else 'unknown',
                evidence_class='VERIFIED_PRODUCT_PRICE_OBSERVATION')
            if len(result)>before:
                result[-1].observation_id=hashlib.sha256((result[-1].observation_id+'|'+unit+'|'+str(current)).encode()).hexdigest()[:24]
    unique={o.observation_id:o for o in result}
    return list(unique.values())[:6]


def validate_observation(observation,sources,catalog,now,lookback_days):
    from .research import terms
    source=sources.get(observation.source_id)
    aliases=terms(catalog).get(observation.material_id)
    if source is None or not aliases or observation.quotation not in source.supporting_evidence:
        raise SafeError('UNTRACEABLE_NUMERICAL_EVIDENCE')
    candidates=extract_observations(source,observation.material_id,aliases,
        kind='product_price' if observation.kind=='product_price' else 'commodity_price',now=now,lookback_days=lookback_days)
    if not any(candidate.model_dump()==observation.model_dump() for candidate in candidates):
        raise SafeError('NUMERICAL_EVIDENCE_MISMATCH')
    return observation
