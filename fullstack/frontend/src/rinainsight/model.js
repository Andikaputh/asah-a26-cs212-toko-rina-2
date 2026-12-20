export const apiRoot='/api/market-intelligence';
export const views={overview:'Ringkasan',news:'Berita & bukti',recommendations:'Rekomendasi harga',history:'Riwayat analisis',notifications:'Riwayat notifikasi'};
export const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const money=value=>value===null||value===undefined?'Belum dapat dihitung':new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(value));
export const date=value=>!value||!Number.isFinite(new Date(value).getTime())?'Belum tersedia':new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'}).format(new Date(value))+' WIB';
const positive=value=>typeof value==='string'&&/^\d+(?:\.\d+)?$/.test(value)&&Number(value)>0&&Number(value)<=1e12;
export function validateAnalysis(a){
 if(!a||a.contract_version!=='rina-dashboard-1.0'||typeof a.analysis_id!=='string'||!['completed','no_significant_findings'].includes(a.run_status)||!Array.isArray(a.recommendations)||!Array.isArray(a.sources)||!Array.isArray(a.events))throw Error('INVALID_RESPONSE_SCHEMA');
 for(const r of a.recommendations){
  if(!r||typeof r.product_id!=='string'||typeof r.product_name!=='string'||typeof r.unit!=='string'||!['retail','wholesale'].includes(r.tariff)||!['increase','decrease','stable','uncertain','insufficient'].includes(r.impact_direction)||!positive(r.current_selling_price)||(r.recommended_selling_price!==null&&!positive(r.recommended_selling_price)))throw Error('INVALID_RESPONSE_SCHEMA');
  for(const key of ['public_assumptions','public_uncertainties','source_ids','observation_ids'])if(r[key]!==undefined&&(!Array.isArray(r[key])||r[key].some(v=>typeof v!=='string')))throw Error('INVALID_RESPONSE_SCHEMA');
 }
 for(const event of a.events)if(!event||typeof event.headline!=='string'||typeof event.summary!=='string'||!Array.isArray(event.product_ids)||event.product_ids.some(v=>typeof v!=='string')||!Array.isArray(event.source_ids)||event.source_ids.some(v=>typeof v!=='string')||!Array.isArray(event.uncertainties)||event.uncertainties.some(v=>typeof v!=='string'))throw Error('INVALID_RESPONSE_SCHEMA');
 for(const s of a.sources){let u;try{u=new URL(s.url);}catch{throw Error('INVALID_RESPONSE_SCHEMA');}if(u.protocol!=='https:'||u.username||u.password||u.search)throw Error('INVALID_RESPONSE_SCHEMA');}
 const forbidden=new Set(['current_acquisition_cost','estimated_new_acquisition_cost','acquisition_cost','supplier_history','recipient_hash','provider_message_id','reasoning_content','ai_service_token','buy_price','hpp','password','password_hash','api_key','internal_margin_policy']);
 function check(value){if(!value||typeof value!=='object')return;for(const[k,v]of Object.entries(value)){if(forbidden.has(k.toLowerCase()))throw Error('PRIVATE_RESPONSE_REJECTED');check(v);}}check(a);
 return a;
}
export function validateContext(value){
 if(!value||value.contract_version!=='rina-workspace-context-1.0'||value.development_only!==true||value.production_integration!==false||!['controlled_development','live_development'].includes(value.analysis_mode)||value.data_mode!=='authorized_development_export'||value.snapshot_fresh!==true||typeof value.snapshot_id!=='string'||typeof value.snapshot_version!=='string'||!Number.isFinite(Date.parse(value.snapshot_timestamp)))throw Error('INVALID_RESPONSE_SCHEMA');return value;
}
export function validatePage(value,notifications=false){
 const p=value?.pagination;
 if(!Array.isArray(value?.items)||!p||!Number.isInteger(p.total)||p.total<0||!Number.isInteger(p.offset)||p.offset<0||!Number.isInteger(p.limit)||p.limit<1||p.limit>100||typeof p.has_more!=='boolean')throw Error('INVALID_RESPONSE_SCHEMA');
 for(const row of value.items)if(!row||(notifications?typeof row.created!=='number'||typeof row.channel!=='string'||typeof row.status!=='string':typeof row.id!=='string'||typeof row.started!=='number'||typeof row.completed!=='boolean'||typeof row.run_status!=='string'))throw Error('INVALID_RESPONSE_SCHEMA');return value;
}
export const methodLabels={direct_supplier:'Perubahan biaya supplier terverifikasi',historical_model:'Estimasi model historis',conditional_scenario:'Skenario pasar bersyarat',directional_advisory:'Saran arah pasar',insufficient_evidence:'Bukti belum cukup',not_computed:'Belum dapat dihitung',none:'Bukti belum cukup',insufficient:'Bukti belum cukup'};
export const periodLabels={unknown:'Belum dapat dipastikan',next_procurement_from_supplier_effective_date:'Pengadaan berikutnya sejak tanggal efektif supplier',monitor_only:'Pemantauan; belum ada periode biaya terverifikasi'};
export function direction(r){return r.recommended_selling_price===null?'insufficient':r.impact_direction;}
export function summary(recommendations){
 const primary=new Map();for(const r of recommendations)if(!primary.has(r.product_id)||r.tariff==='retail')primary.set(r.product_id,r);
 const result={increase:0,decrease:0,stable:0,insufficient:0};for(const r of primary.values()){const d=direction(r);result[d in result?d:'insufficient']++;}return result;
}
export function filtered(rows,query='',impact='all',tariff='all'){
 const q=query.toLocaleLowerCase('id');return rows.filter(r=>(tariff==='all'||r.tariff===tariff)&&(impact==='all'||direction(r)===impact)&&[r.product_id,r.product_name,r.product_specification,r.unit].join(' ').toLocaleLowerCase('id').includes(q));
}
export const directionLabels={increase:'Naik',decrease:'Turun',stable:'Tetap',uncertain:'Belum pasti',insufficient:'Perlu verifikasi'};
export const evidenceLabels={VERIFIED_SUPPLIER_COST_CHANGE:'Dasar biaya terverifikasi',VERIFIED_PRODUCT_PRICE_OBSERVATION:'Observasi harga publik',VERIFIED_COMMODITY_CHANGE:'Perubahan komoditas publik',APPROVED_MARKET_SCENARIO:'Skenario bersyarat',HISTORICAL_MODEL_ESTIMATE:'Estimasi model historis',DIRECTIONAL_EVIDENCE:'Informasi arah pasar',CONFLICTING_EVIDENCE:'Bukti bertentangan',INSUFFICIENT_EVIDENCE:'Bukti belum cukup'};
export function execution(attempt){
 if(!attempt)return {label:'Belum ada analisis',tone:'muted',active:false};
 const status=attempt.run_status||attempt.status,stage=attempt.execution_stage;
 if(status==='running')return {label:stage==='EVIDENCE_EXTRACTED'||stage==='EVIDENCE_VALIDATED'?'Memvalidasi bukti':stage==='SEARCH_RESULTS_STORED'?'Menelusuri sumber':'Analisis berjalan',tone:'info',active:true};
 if(['completed','no_significant_findings'].includes(status))return {label:status==='completed'?'Selesai · tersimpan':'Selesai · tidak ada temuan',tone:'success',active:false};
 if(attempt.failure_category==='RESEARCH_INCOMPLETE_NO_VERIFIED_ARTICLE')return {label:'Riset belum lengkap · artikel belum terverifikasi',tone:'danger',active:false};
 if(['NVIDIA_UNAVAILABLE','NVIDIA_TIMEOUT_OR_CONNECTION','CIRCUIT_OPEN'].includes(attempt.failure_category))return {label:'Provider tidak tersedia',tone:'danger',active:false};
 return {label:attempt.retryable?'Gagal · dapat dicoba kembali':status==='interrupted'?'Analisis terputus':'Gagal · perlu pemeriksaan',tone:'danger',active:false};
}
export function provenance(a){
 if(!a)return 'Belum ada hasil tersimpan';
 if(a.provider_mode!=='live_nvidia')return 'Hasil tersimpan · bukan riset live';
 const count=a.research_verification?.verified_source_ids?.length||0;
 return 'Hasil tersimpan · riset live NVIDIA · '+(count?count+' artikel terverifikasi':'artikel belum terverifikasi');
}
export function notificationLabel(row){
 if(row.code==='RECIPIENT_CONFIRMED_RECEIPT')return 'Penerimaan dikonfirmasi pengguna';
 const labels={queued:'Masuk antrean provider · penerimaan belum terbukti',accepted:'Diterima API provider · belum bukti dibaca',failed:'Gagal',unknown:'Status belum pasti',duplicate:'Duplikat dilewati',skipped:'Tidak dikirim',dry_run:'Pratinjau · tidak dikirim'};
 if(String(row.code||'').includes('DUPLICATE'))return 'Duplikat dilewati';return labels[row.status]||'Status belum pasti';
}
export async function request(path,options={}){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),options.method==='POST'&&path.endsWith('/analyses')?620000:10000);
 try{
  const response=await fetch(path,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json',...options.headers},signal:controller.signal});
  let value;try{value=await response.json();}catch{throw Error('INVALID_RESPONSE_SCHEMA');}
  if(!response.ok){const e=Error(value.code||'API_UNAVAILABLE');e.status=response.status;throw e;}return value;
 }catch(e){if(e.name==='AbortError')throw Error('REQUEST_TIMEOUT');throw e;}finally{clearTimeout(timer);}
}

export function workspaceData(){return {latest:null,analysis:null,context:null,monitoring:null,monitoringCheckedAt:null,monitoringError:'',error:'',contextError:'',actionError:'',busy:false,menu:false,query:'',impact:'all',tariff:'all',recPage:0,history:{items:[],pagination:{limit:10,offset:0,total:0,has_more:false}},notifications:{items:[],pagination:{limit:10,offset:0,total:0,has_more:false}},historyOffset:0,notificationOffset:0,selectedHistory:false};}

export function validateMonitoring(value){
 if(!value||value.contract_version!=='rina-monitoring-1.0'||typeof value.enabled!=='boolean'||value.production_activation_allowed!==false||!Array.isArray(value.execution_history)||!Array.isArray(value.notification_eligibility)||!Array.isArray(value.jobs)||value.next_scheduled_analysis!==null&&!Number.isFinite(Date.parse(value.next_scheduled_analysis)))throw Error('INVALID_RESPONSE_SCHEMA');
 for(const row of value.notification_eligibility)if(typeof row.eligible!=='boolean'||!Number.isInteger(row.messages_sent)||row.messages_sent<0||row.messages_sent>1||!['dry_run','scheduled_live'].includes(row.delivery_mode)||row.delivery_mode==='dry_run'&&row.messages_sent!==0||!Array.isArray(row.reasons))throw Error('INVALID_RESPONSE_SCHEMA');return value;
}
export function activeChannels(value){return value?.enabled===true&&Array.isArray(value.active_notification_channels)?value.active_notification_channels.filter(c=>['fonnte','telegram'].includes(c)):[];}
export function monitoringLabel(value){return !value?'Belum tersedia':value.enabled?'Aktif · development':'Nonaktif';}
export const eligibilityLabels={POLICY_NOT_CONFIGURED:'Kebijakan belum dikonfigurasi',NOTIFICATIONS_DISABLED_BY_POLICY:'Dinonaktifkan oleh kebijakan',OUTSIDE_APPROVED_WINDOW:'Di luar waktu yang disetujui',ANALYSIS_STALE_OR_FUTURE:'Analisis belum valid untuk notifikasi',MATERIAL_CHANGE:'Perubahan harga material',NEW_VALIDATED_EVIDENCE:'Bukti baru tervalidasi',NEW_RELEVANT_EVENT:'Peristiwa relevan baru',QUALITATIVE_ADVISORY:'Saran kualitatif tanpa nominal',DAILY_DIGEST:'Ringkasan harian',SCHEDULED_DIGEST:'Ringkasan slot terjadwal',PREVIOUSLY_DISPATCHED_OR_PREVIEWED:'Sudah dikirim atau dipratinjau',UNCHANGED_RECOMMENDATION:'Rekomendasi tidak berubah',INSUFFICIENT_EVIDENCE:'Bukti belum cukup'};
export const scheduledLabels={running:'Analisis berjalan',completed:'Selesai',retryable:'Gagal · menunggu recovery terbatas',interrupted:'Terputus · perlu diperiksa',failed:'Gagal · perlu pemeriksaan',blocked:'Diblokir oleh validasi',missed:'Jadwal terlewat · tidak diputar ulang',skipped:'Dilewati'};

export function needsPolling(busy,attempt,monitoring){return Boolean(busy||execution(attempt).active||monitoring?.enabled===true);}
