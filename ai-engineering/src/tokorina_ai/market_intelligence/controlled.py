"""Workflow A: explicit synthetic arithmetic/orchestration, no external APIs."""
import hashlib
from decimal import Decimal
from datetime import datetime,timedelta,timezone
from uuid import uuid4
from .agent import Agent
from .contracts_v2 import CatalogueSnapshot
from .models_v2 import ScenarioPolicy
from .evidence import EvidenceStore,canonical_url
from .notifications import notification_text
from .stored_notifications import validate_preview
from .storage import Storage


def demo_snapshot(now,new_cost=None):
    raw={'snapshot_version':'SYNTHETIC-v2','data_mode':'synthetic_fixture','snapshot_timestamp':now,
        'catalogue':[{'product_id':'SYN-CEMENT-01','name':'Semen Contoh 40 kg — SINTETIS','category':'Bahan bangunan','specification':'CEMENT-TEST',
            'pricing_uom':'SAK','base_uom':'KG','base_units_per_pricing_unit':'40','uom_provenance':'SYNTHETIC-package-40kg',
            'supplier_reference':'SYN-SUPPLIER','sourcing':'domestic','supplier_geography':'Indonesia',
            'materials':[{'material_id':'semen','aliases':['cement'],'primary':True,'verification':'synthetic_fixture','provenance':'SYNTHETIC-mapping'},
                {'material_id':'energi','aliases':['energy'],'verification':'synthetic_fixture','provenance':'SYNTHETIC-mapping',
                    'exposure':'0.4','exposure_provenance':'SYNTHETIC-energy-exposure'}]}],
        'pricing':[{'product_id':'SYN-CEMENT-01','tariff':tariff,'unit':'SAK','currency':'IDR','selling_price':price,
            'acquisition_cost':'65000','effective_at':now-timedelta(days=3)} for tariff,price in [('retail','78000'),('wholesale','75000')]],
        'supplier_history':[]}
    if new_cost is not None:
        raw['supplier_history']=[{'product_id':'SYN-CEMENT-01','supplier_reference':'SYN-SUPPLIER','acquisition_cost':cost,
            'currency':'IDR','unit':'SAK','specification':'CEMENT-TEST','observed_at':now-timedelta(days=offset,hours=1),
            'effective_date':(now-timedelta(days=offset)).date(),'provenance':reference,'verification':'synthetic_fixture'}
            for cost,offset,reference in [('65000',2,'SYNTHETIC-supplier-before'),(str(new_cost),0,'SYNTHETIC-supplier-after')]]
    return CatalogueSnapshot.model_validate(raw)


def demo_policy(now):
    return ScenarioPolicy.model_validate({'version':'SYNTHETIC-policy-v2','approval_basis':'synthetic_fixture',
        'approved_by_reference':'SYNTHETIC-review','approved_at':now-timedelta(days=1),'provenance':'SYNTHETIC-sensitivity-only',
        'valid_from':(now-timedelta(days=1)).date(),'valid_until':(now+timedelta(days=1)).date(),
        'products':[{'product_id':'SYN-CEMENT-01','factors':[{'material_id':'energi','indicator_currency':'IDR','indicator_unit':'KWH',
            'indicator_specification':'ENERGY-TEST','market':'Indonesia','comparison_period':'point_in_time','exposure':'0.4',
            'exposure_provenance':'SYNTHETIC-energy-exposure','transmission':{'low':'0.25','base':'0.5','high':'0.75'},
            'transmission_provenance':'SYNTHETIC-transmission-assumption','overlap_group':'energy_component','approved_source_domains':['example.com']}]}]})


class DemoCatalog:
    mode='synthetic_fixture'
    def __init__(self,snapshot):self.products={p.id:p for p in snapshot.products()}
    def get(self,key):
        from .config import SafeError
        if key not in self.products:raise SafeError('UNKNOWN_PRODUCT')
        return self.products[key]
    def public(self):return [p.public() for p in self.products.values()]


class DemoWeb:
    calls=0
    def __init__(self,row):self.row=row
    async def search(self,*args):self.calls+=1;return [self.row]
    async def extract(self,source,evidence):self.calls+=1;return await evidence.replace_extract(source.id,self.row['content'])


class DemoLLM:
    usage={'provider':'controlled_scripted_fixture','live_inference':False,'total_tokens':0}
    def __init__(self,url,quote,material,scenario):self.turn=0;self.url=url;self.quote=quote;self.material=material;self.scenario=scenario
    async def step(self,messages,tools):
        self.turn+=1
        source_id=hashlib.sha256(self.url.encode()).hexdigest()[:20]
        if self.turn==1: name,args='search_commodity_observations',{'query':self.material+' Indonesia harga SINTETIS'}
        elif self.turn==2:name,args='read_article',{'source_id':source_id}
        else:
            name,args='save_market_insight',{'market_summary':'SIMULASI SINTETIS '+self.scenario+'; bukan analisis pasar nyata.',
                'relevant_events':[{'event_id':'SYNTHETIC-'+self.scenario,'headline':'SINTETIS — uji bukti dan harga',
                    'summary':'Simulasi '+self.material+' untuk memeriksa perhitungan dan abstensi.','affected_materials':[self.material],
                    'product_ids':['SYN-CEMENT-01'],'impact_direction':'uncertain' if self.scenario=='E-conflict' else 'increase',
                    'geographic_relevance':'Indonesia — fixture','evidence':[{'source_id':source_id,'excerpt':self.quote[:300]}],
                    'uncertainties':['SINTETIS: tidak ada klaim akurasi ramalan nyata.']}],
                'limitations':['Controlled scripted fixture; no NVIDIA/Tavily or message APIs.']}
        return {'calls':[{'id':'fixture-'+str(self.turn),'name':name,'arguments':args}],'wire':None}


async def run_controlled(cfg,storage=None,now=None):
    now=now or datetime.now(timezone.utc)
    safe=cfg.model_copy(update={'notification_enabled':False,'notification_consent_confirmed':False,'scheduler_enabled':False,
        'dry_run':True,'market_scenario_policy_authorized':False,'market_scenario_policy_path':None,'market_engine_version':'2.0'})
    safe=safe.model_copy(update={'pricing_rounding':Decimal('500'),'pricing_min_margin':Decimal('0.05'),
        'pricing_target_margin':None,'pricing_max_change_percent':None,'pricing_scenario_percent':None,'pricing_scenario_reason':'',
        'pricing_policy_version':'SYNTHETIC-round-500-preserve-margin'})
    store=storage or Storage(safe.market_db_path)
    results={}
    for scenario,new_cost in [('A-increase','68250'),('B-decrease','62500'),('stable','65000'),('C-scenario',None),('D-missing',None),('E-conflict',None)]:
        catalog=DemoCatalog(demo_snapshot(now,new_cost))
        material='energi' if scenario in ('C-scenario','E-conflict') else 'semen'
        if material=='energi':
            quote=f'Pada {now.date()}, harga energi pasar: Indonesia; grade: ENERGY-TEST; dari Rp1.000 per kWh menjadi Rp1.100 per kWh.'
            if scenario=='E-conflict':quote+='\n'+f'Pada {now.date()}, harga energi pasar: Indonesia; grade: ENERGY-TEST; dari Rp1.000 per kWh menjadi Rp900 per kWh.'
        else:quote='SIMULASI SINTETIS: semen dan dokumen supplier fixture; bukan berita atau penawaran nyata.'
        url='https://example.com/fixture/'+scenario
        row={'url':url,'title':'SINTETIS '+scenario,'content':quote,'published_date':now.isoformat()}
        async def fixture_url(value,approved=url):
            if value!=approved:
                from .config import SafeError
                raise SafeError('NON_FIXTURE_URL')
            return canonical_url(value)
        agent=Agent(safe,catalog,DemoLLM(url,quote,material,scenario),DemoWeb(row),EvidenceStore(safe,url_validator=fixture_url,now=now))
        agent.policy=demo_policy(now) if scenario in ('C-scenario','E-conflict') else None
        run_id=str(uuid4())
        store.start(run_id)
        analysis=await agent.run(run_id)
        store.save(analysis)
        preview=notification_text(analysis)
        validate_preview(preview,analysis,safe)
        results[scenario]={'synthetic_fixture':True,'analysis':analysis.model_dump(mode='json'),
            'notification_previews':{'fonnte':preview,'telegram':preview},'external_api_calls':0,'messages_sent':0}
    return {'workflow':'A-controlled-synthetic','results':results,'real_forecast_accuracy_claimed':False}
