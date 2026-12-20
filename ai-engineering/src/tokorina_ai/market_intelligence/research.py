import re
from urllib.parse import urlsplit

# Lexical aliases aid retrieval/matching only; they do not verify exposure or causality.
LEXICON={'semen':['cement'],'baja':['steel','besi'],'bijih besi':['iron ore'],'energi':['energy'],
    'pvc':['polyvinyl chloride'],'resin':['resin'],'tembaga':['copper'],'kayu':['timber','wood']}
SOCIAL={'instagram.com','facebook.com','tiktok.com','x.com','youtube.com','threads.com','threads.net'}
MARKETPLACE={'shopee.co.id','tokopedia.com','bukalapak.com','lazada.co.id','blibli.com','olx.co.id'}
INDUSTRY={'antaranews.com','kontan.co.id','bisnis.com','cnbcindonesia.com','icis.com'}


def on_host(host,domains):
    return any(host==d or host.endswith('.'+d) for d in domains)


def material_aliases(product):
    result={m:{m,*LEXICON.get(m,[])} for m in product.materials}
    for mapping in product.material_mappings:
        result.setdefault(mapping.material_id,{mapping.material_id}).update(a.casefold() for a in mapping.aliases)
    return result


def terms(catalog):
    result={}
    for p in catalog.products.values():
        for material,aliases in material_aliases(p).items():result.setdefault(material,set()).update(aliases)
    return result


def contains(text,term):
    return bool(re.search(r'(?<!\w)'+re.escape(term)+r'(?!\w)',text,re.I))


def research_plan(catalog):
    groups=[]
    for p in catalog.products.values():
        aliases=material_aliases(p)
        primary=next((m.material_id for m in p.material_mappings if m.primary),None)
        if not primary:primary=next((m for m,aa in aliases.items() if any(contains(p.name,a) for a in aa)),p.materials[0])
        existing=next((g for g in groups if g['material_id']==primary),None)
        if existing:existing['product_ids'].append(p.id);continue
        groups.append({'material_id':primary,'aliases':sorted(aliases.get(primary,{primary})),
            'product_ids':[p.id],'specification':p.specification,'geography':'Indonesia',
            'priority_evidence':['supplier_or_manufacturer_price_announcement','Indonesian_regulation','domestic_industry','commodity_indicator'],
            'missing_cost_evidence':not bool(p.supplier_history)})
    return sorted(groups,key=lambda g:(-len(g['product_ids']),g['material_id']))


def focused_query(query,catalog):
    groups=research_plan(catalog)
    return sum(any(contains(query,a) for a in g['aliases']) for g in groups)<=1


def rank_source(source,catalog,kind='news'):
    text=source.title+' '+source.supporting_evidence
    host=urlsplit(source.url).hostname or ''
    path=urlsplit(source.url).path.lower()
    score,reasons=0,[]
    matches=sum(any(contains(text,a) for a in aliases) for aliases in terms(catalog).values())
    if matches:score+=min(matches,3)*3;reasons.append('catalogue_material_match')
    if contains(text,'Indonesia'):score+=3;reasons.append('domestic_context')
    if source.primary_government:score+=5;reasons.append('primary_government')
    if on_host(host,INDUSTRY):score+=3;reasons.append('industry_publisher')
    if source.warnings:score-=6;reasons.append('date_unverified_or_stale')
    else:score+=3;reasons.append('dated_within_window')
    if on_host(host,SOCIAL):score-=12;reasons.append('social_not_quantitative_authority')
    if on_host(host,MARKETPLACE):score-=12;reasons.append('marketplace_listing')
    if path in ('','/'):score-=8;reasons.append('static_home_page')
    if re.search(r'/(tag|category|search|kategori)/',path):score-=8;reasons.append('index_page')
    if re.search(r'\b(Rp|IDR|USD)\s*\d',text,re.I):score+=3;reasons.append('price_observation_candidate')
    if re.search(r'daftar harga|price list|harga pabrik|manufacturer|produsen',text,re.I):score+=2;reasons.append('issuer_or_price_list_candidate')
    if re.search(r'reuters|mengutip|dikutip|dilansir',text,re.I):score-=2;reasons.append('possible_syndicated_reporting')
    if kind!='commodity' and not contains(text,'Indonesia') and re.search(r'China|Tiongkok|Amerika|United States',text,re.I):score-=3;reasons.append('foreign_context_without_local_link')
    if source.extraction_status=='extracted':score+=2;reasons.append('extractable')
    source.rank_score,source.ranking_reasons=score,reasons
    return source
