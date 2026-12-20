"""Private owner-facing projections, never raw HPP or supplier document payloads."""
from .config import SafeError
from .evidence import canonical_url
from .schemas import Analysis

PREFIX='/api/v1/market-intelligence'


def execution_status(storage,run_id):
    record=storage.result(run_id)
    result=record['result'] if isinstance(record['result'],dict) else {}
    import re
    code=result.get('code')
    code=code if isinstance(code,str) and re.fullmatch('[A-Z_]{1,100}',code) else None
    value={'analysis_id':run_id,'run_status':record['status'],'completed':record['status'] in ('completed','no_significant_findings'),
           'execution_stage':None,'failure_category':code,'retryable':False,'resume_eligible':False}
    try:
        state=storage.checkpoint(run_id,inspect=True)
        stages=state.get('completed_stages',[])
        value['execution_stage']=stages[-1] if stages else None
        value['retryable']=state.get('status')=='RETRYABLE_FAILURE'
        value['resume_eligible']=bool(state.get('failure',{}).get('resume_eligible')) and not state.get('resumed_by')
    except SafeError:
        pass  # Legacy results remain readable; absent journal is not fabricated progress.
    return value


def history(storage,limit=25,offset=0,notifications=False):
    if not 1<=limit<=100 or offset<0:raise SafeError('INVALID_PAGINATION')
    table='notifications' if notifications else 'runs'
    columns='id,analysis_id,channel,status,code,created' if notifications else 'id,started,status'
    order='id DESC' if notifications else 'started DESC,id DESC'
    with storage.connection() as db:
        total=db.execute('SELECT COUNT(*) FROM '+table).fetchone()[0]
        rows=[dict(r) for r in db.execute('SELECT '+columns+' FROM '+table+' ORDER BY '+order+' LIMIT ? OFFSET ?',(limit,offset))]
    if not notifications:
        for row in rows:
            row.update(execution_status(storage,row['id']))
            record=storage.result(row['id'])['result'] or {}
            row.update(catalogue_mode=record.get('catalog_mode'),snapshot_version=record.get('catalogue_snapshot_version'),
                       recommendation_count=len(record.get('product_recommendations',[])) if row['completed'] else None)
    return {'items':rows,'pagination':{'limit':limit,'offset':offset,'total':total,'has_more':offset+len(rows)<total}}


def completed(storage,run_id):
    record=storage.result(run_id)
    if record['status'] not in ('completed','no_significant_findings'):
        raise SafeError('ANALYSIS_INCOMPLETE')
    try:
        a=Analysis.model_validate(record['result'])
        if a.analysis_id!=run_id or a.run_status!=record['status']:raise ValueError
        source_fields={'id','title','url','domain','published_at','retrieved_at','extraction_status','warnings'}
        sources=[]
        for source in a.sources:
            if canonical_url(source.url)!=source.url:raise ValueError
            sources.append(source.model_dump(mode='json',include=source_fields))
        fields={'product_id','product_name','product_specification','unit','tariff','current_selling_price','recommended_selling_price',
            'recommended_price_change_percent','impact_direction','evidence_status','evidence_class',
            'recommendation_method','calculation_method','source_event_ids','approval_status',
            'effective_date','recommended_review_date','recommendation_valid_until','currency','policy_version'}
        recommendations=[]
        for r in a.product_recommendations:
            rec=r.model_dump(mode='json',include=fields)
            events=[e for e in a.relevant_events if r.product_id in e.product_ids]
            rec['selling_price_difference']=str(r.recommended_selling_price-r.current_selling_price) if r.recommended_selling_price is not None else None
            rec['public_explanation']='; '.join(e.summary for e in events)
            rec['public_assumptions']=(['Kecocokan supplier, spesifikasi, mata uang, satuan dan tanggal diperiksa di layanan tepercaya.']
                if r.evidence_class=='VERIFIED_SUPPLIER_COST_CHANGE' else
                ['Skenario bersyarat bergantung pada asumsi yang ditinjau; rincian kebijakan internal tidak ditampilkan.']
                if r.evidence_class=='APPROVED_MARKET_SCENARIO' else ['Kaitan material hanya mendukung pemantauan; belum memastikan perubahan biaya toko.'])
            rec['public_uncertainties']=list(dict.fromkeys([u for e in events for u in e.uncertainties]+[
                'Rekomendasi menunggu peninjauan manusia; tidak mengubah harga toko.']+
                (['Bukti kuantitatif atau kebijakan yang diperlukan belum lengkap; nominal tetap kosong.'] if r.recommended_selling_price is None else [])))
            rec['expected_impact_period']=r.expected_impact_horizon
            rec['source_ids']=list(dict.fromkeys(link.source_id for e in events for link in e.evidence))
            rec['observation_ids']=list(dict.fromkeys(ref for e in events for ref in e.numerical_evidence_ids))
            recommendations.append(rec)
        return {'contract_version':'rina-dashboard-1.0','analysis_id':a.analysis_id,
            'analysis_timestamp':a.analysis_timestamp.isoformat(),'run_status':a.run_status,
            'catalogue_mode':a.catalog_mode,'snapshot_id':a.catalogue_snapshot_id,'snapshot_version':a.catalogue_snapshot_version,
            'market_summary':a.market_summary,'sources':sources,
            'research_verification':a.research_verification,
            'model_id':a.usage.get('model'),'provider_mode':a.usage.get('provider_mode','unknown_legacy'),
            'events':[dict(e.model_dump(mode='json',include={'event_id','headline','summary','product_ids','impact_direction','expected_impact_period','uncertainties'}),
                source_ids=list(dict.fromkeys(link.source_id for link in e.evidence))) for e in a.relevant_events],
            'recommendations':recommendations,
            'market_observations':[o.model_dump(mode='json',exclude={'quotation'}) for o in a.quantitative_evidence],
            'limitations':a.limitations,'review_status':'pending','automatic_price_application':False}
    except SafeError:raise
    except Exception:raise SafeError('STORED_ANALYSIS_INVALID') from None


def latest(storage):
    with storage.connection() as db:
        row=db.execute("SELECT id FROM runs WHERE status IN ('completed','no_significant_findings') ORDER BY started DESC,id DESC LIMIT 1").fetchone()
    attempts=history(storage,1,0)['items']
    return {'latest_attempt':attempts[0] if attempts else None,'analysis':completed(storage,row['id']) if row else None}


def preview(storage,run_id):
    a=completed(storage,run_id)
    lines=['RinaInsight AI — UJI DEVELOPMENT','Pratinjau dari analisis tersimpan: '+a['analysis_timestamp'],
           'Bukan pengiriman pesan. Semua saran menunggu peninjauan.']
    footer='Saran saja; harga toko tidak diubah otomatis. Periksa bukti dan penawaran supplier sebelum mengambil keputusan.'
    for r in a['recommendations']:
        def money(value):
            from decimal import Decimal
            return 'Rp'+format(Decimal(value),',.0f').replace(',','.')
        block=r['product_name']+' / '+r['unit']+' ('+r['tariff']+')\nHarga sekarang: '+money(r['current_selling_price'])
        block+='\nSaran: '+(money(r['recommended_selling_price']) if r['recommended_selling_price'] is not None else 'belum dapat dihitung; bukti belum cukup')
        if len(('\n\n'.join(lines+[block,footer])).encode('utf-16-le'))//2>3600:break
        lines.append(block)
    for source in a['sources'][:2]:
        if len(('\n\n'.join(lines+[source['url'],footer])).encode('utf-16-le'))//2<3900:lines.append(source['url'])
    text='\n\n'.join(lines+[footer])
    return {'analysis_id':run_id,'notification_previews':{'fonnte':text,'telegram':text},'messages_sent':0}


def install_dashboard(router,storage,cfg=None):
    from fastapi import Query
    @router.get('/dashboard/latest')
    def get_latest():return latest(storage)
    @router.get('/dashboard/monitoring')
    def get_monitoring():
        from .scheduler import ScheduleStore
        return ScheduleStore(storage).state()
    @router.get('/dashboard/history')
    def get_history(limit:int=Query(25,ge=1,le=100),offset:int=Query(0,ge=0,le=100000)):
        return history(storage,limit,offset)
    @router.get('/dashboard/notifications')
    def get_notifications(limit:int=Query(25,ge=1,le=100),offset:int=Query(0,ge=0,le=100000)):
        return history(storage,limit,offset,True)
    @router.get('/dashboard/status/{run_id}')
    def get_status(run_id:str):
        return execution_status(storage,run_id)
    @router.get('/dashboard/preview/{run_id}')
    def get_preview(run_id:str):return preview(storage,run_id)
    @router.get('/dashboard/analyses/{run_id}')
    def get_completed(run_id:str):return completed(storage,run_id)
