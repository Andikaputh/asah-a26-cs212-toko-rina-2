'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');const express=require('express');
const {createDevelopmentBridge,createAIClient}=require('./developmentBridge.cjs');
const sample={contract_version:'rina-monitoring-1.0',enabled:false,worker_state:'disabled',next_scheduled_analysis:null,production_activation_allowed:false};
async function harness(role){
 const app=express();app.use('/api/market-intelligence',createDevelopmentBridge({developmentMode:true,
  authenticate:()=>role?{authenticated:true,status:'active',role,permissions:['market:read']}:null,
  snapshotProvider:async()=>null,policyProvider:async()=>null,aiClient:{monitoring:async()=>sample}}));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 return {url:'http://127.0.0.1:'+server.address().port,close:async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}};
}
test('monitoring read is authorized server-side and role headers cannot grant access',async()=>{
 for(const role of [null,'kasir','pencatat','admin','owner']){const h=await harness(role);try{
  const response=await fetch(h.url+'/api/market-intelligence/monitoring',{headers:{'X-Role':'admin'}});
  assert.equal(response.status,role===null?401:['admin','owner'].includes(role)?200:403);
  if(response.ok)assert.deepEqual(await response.json(),sample);
 }finally{await h.close();}}
});
test('no scheduler activation route is exposed',async()=>{
 const h=await harness('admin');try{
  assert.equal((await fetch(h.url+'/api/market-intelligence/monitoring',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"enabled":true}'})).status,404);
  assert.equal((await fetch(h.url+'/api/market-intelligence/scheduler/enable',{method:'POST'})).status,404);
 }finally{await h.close();}
});
test('monitoring projection rejects upstream confidential fields',async()=>{
 const client=createAIClient({baseUrl:'http://127.0.0.1:8104',serviceToken:'development-private-not-real',fetchImpl:async()=>new Response(JSON.stringify({...sample,current_acquisition_cost:'PRIVATE'}))});
 await assert.rejects(client.monitoring(),/PRIVATE_UPSTREAM_PAYLOAD_REJECTED/);
});
