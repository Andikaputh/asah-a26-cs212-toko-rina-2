import {test} from 'node:test';
import assert from 'node:assert/strict';
import {money,date,escape,validateAnalysis,validatePage,validateContext,summary,filtered,execution,notificationLabel,workspaceData} from '../src/rinainsight/model.js';
const row=(id,direction,tariff='retail',price='82000')=>({product_id:id,product_name:'Semen '+id,product_specification:'40 kg',unit:'SAK',tariff,current_selling_price:'78000',recommended_selling_price:price,impact_direction:direction});
const analysis=()=>({contract_version:'rina-dashboard-1.0',analysis_id:'dev-1',run_status:'completed',sources:[],events:[],recommendations:[row('INC','increase'),row('MISSING','uncertain','retail',null)]});

test('null nominal is not converted into zero; real zero difference remains Rupiah',()=>{
 assert.equal(money(null),'Belum dapat dihitung');assert.equal(money(undefined),'Belum dapat dihitung');assert.match(money('0'),/Rp.*0/);assert.match(money('82000'),/82\.000/);
});
test('summary counts unique products with retail primary and separate wholesale filtering',()=>{
 const rows=[row('INC','decrease','wholesale'),row('INC','increase'),row('DEC','decrease'),row('STABLE','stable'),row('MISSING','increase','retail',null)];
 assert.deepEqual(summary(rows),{increase:1,decrease:1,stable:1,insufficient:1});
 assert.equal(filtered(rows,'40 KG','all','wholesale').length,1);
 assert.equal(filtered(rows,'missing','insufficient','retail')[0].recommended_selling_price,null);
});
test('invalid contract, unsafe source URL, malformed event and private fields fail closed',()=>{
 assert.equal(validateAnalysis(analysis()).recommendations[1].recommended_selling_price,null);
 for(const mutate of [a=>a.contract_version='v0',a=>a.recommendations[0].recommended_selling_price=0,a=>a.sources=[{url:'javascript:alert(1)'}],a=>a.sources=[{url:'https://example.com/?token=secret'}],a=>a.events=[{headline:'bad'}],a=>a.recommendations[0].hpp='PRIVATE',a=>a.recommendations[0].public_assumptions='bad']){
  const a=analysis();mutate(a);assert.throws(()=>validateAnalysis(a),/INVALID_RESPONSE_SCHEMA|PRIVATE_RESPONSE_REJECTED/);
 }
});
test('history, notification pagination and snapshot metadata require actual schema fields',()=>{
 const page={items:[],pagination:{limit:10,offset:0,total:0,has_more:false}};assert.equal(validatePage(page),page);
 assert.throws(()=>validatePage({items:[],pagination:{}}),/SCHEMA/);
 assert.throws(()=>validatePage({...page,items:[{id:'bad'}]}),/SCHEMA/);
 assert.throws(()=>validateContext({snapshot_fresh:true}),/SCHEMA/);
});
test('execution uses persisted states and never invents queued percentages',()=>{
 assert.equal(execution(null).label,'Belum ada analisis');
 assert.equal(execution({run_status:'running',execution_stage:'SEARCH_RESULTS_STORED'}).label,'Menelusuri sumber');
 assert.equal(execution({run_status:'running',execution_stage:'EVIDENCE_EXTRACTED'}).label,'Memvalidasi bukti');
 assert.equal(execution({run_status:'failed',failure_category:'NVIDIA_UNAVAILABLE'}).label,'Provider tidak tersedia');
 assert.equal(execution({run_status:'failed',retryable:true}).label,'Gagal · dapat dicoba kembali');
 assert.equal(execution({run_status:'failed',retryable:false}).label,'Gagal · perlu pemeriksaan');
});
test('provider acceptance is not recipient receipt and failure remains visible',()=>{
 assert.equal(notificationLabel({status:'accepted'}),'Diterima API provider · belum bukti dibaca');
 assert.match(notificationLabel({status:'queued'}),/antrean provider/);
 assert.equal(notificationLabel({status:'skipped'}),'Tidak dikirim');
 assert.equal(notificationLabel({status:'unknown'}),'Status belum pasti');
 assert.equal(notificationLabel({code:'NOTIFICATION_DUPLICATE_SKIPPED'}),'Duplikat dilewati');
 assert.equal(notificationLabel({code:'RECIPIENT_CONFIRMED_RECEIPT'}),'Penerimaan dikonfirmasi pengguna');
 assert.match(notificationLabel({status:'failed'}),/Gagal/);
});
test('untrusted content is escaped and history timestamps support epoch milliseconds',()=>{
 assert.equal(escape('<img src=x onerror="bad">'), '&lt;img src=x onerror=&quot;bad&quot;&gt;');
 assert.match(date(1700000000000),/2023.*WIB/);assert.equal(date('not-a-date'),'Belum tersedia');
});

test('workspace account transition clears financial data, selected history and old actions',()=>{
 const previous=workspaceData();previous.analysis=analysis();previous.history.items.push({id:'private'});previous.selectedHistory=true;previous.actionError='old failure';previous.query='previous product';
 const next=workspaceData();assert.equal(next.analysis,null);assert.deepEqual(next.history.items,[]);assert.equal(next.selectedHistory,false);assert.equal(next.query,'');assert.equal(next.actionError,'');assert.notEqual(next.history,previous.history);
});
