'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const http = require('node:http');
const fs = require('node:fs');
const {createDevelopmentBridge, createAIClient} = require('./developmentBridge.cjs');
const TOKEN = 'DEVELOPMENT_PRIVATE_SERVICE_SENTINEL';
const permissions = ['market:read','market:cost:read','market:policy:read','market:analyze'];
const principals = new Map(['admin','owner','kasir','pencatat','blocked'].map(role => [role, {
  authenticated: true, role: role === 'blocked' ? 'admin' : role, status: role === 'blocked' ? 'blocked' : 'active', permissions,
}]));
const authenticate = req => principals.get((req.headers.authorization || '').replace('Bearer ',''));
async function listen(app) {
  const server = http.createServer(app); await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  return {url:`http://127.0.0.1:${server.address().port}`, close: async () => {server.closeAllConnections(); await new Promise(resolve=>server.close(resolve));}};
}
function sample() {return {contract_version:'rina-market-input-2.0',data_mode:'authorized_development_export',
  snapshot_id:'FSDEV-test',snapshot_version:'FSDEV-1',snapshot_timestamp:new Date().toISOString(),supplier_history:[]};}
function fakeAI() {return {health:async()=>({live_notifications_enabled:false}),run:async()=>({analysis_id:'safe'}),
  latest:async()=>({analysis:null}),history:async(limit,offset)=>({items:[],pagination:{limit,offset,total:0,has_more:false}}),
  notifications:async()=>({items:[]}),analysis:async id=>({analysis_id:id}),status:async id=>({analysis_id:id,run_status:'failed'})};}
async function harness(overrides={}) {
  let accesses=0;const app=express();
  app.use('/api/market-intelligence',createDevelopmentBridge({developmentMode:true,authenticate,
    snapshotProvider:async()=>{accesses++;return sample();},policyProvider:async()=>null,aiClient:fakeAI(),...overrides}));
  const server=await listen(app);return {...server,accesses:()=>accesses};
}
const headers=role=>({Authorization:'Bearer '+role});

test('factory is isolated and has no default authentication or automatic listener',()=>{
  assert.throws(()=>createDevelopmentBridge({developmentMode:false}),/CONFIGURATION/);
  assert.throws(()=>createDevelopmentBridge({developmentMode:true}),/CONFIGURATION/);
});
test('unauthenticated, forged role, cashier, recorder and blocked admin cannot read any owner route',async()=>{
  const h=await harness();try {
    for(const role of [null,'kasir','pencatat','blocked']) for(const path of ['/snapshots/latest','/supplier-history','/pricing-policy','/analyses/latest','/analyses','/notifications']) {
      const response=await fetch(h.url+'/api/market-intelligence'+path,{headers:{...role?headers(role):{},'X-Role':'admin'}});
      assert.equal(response.status,role?403:401);
    }
    assert.equal(h.accesses(),0);
  } finally {await h.close();}
});
test('active owner/admin can read development snapshot while read-only scope cannot read costs or trigger analysis',async()=>{
  const h=await harness();try {
    for(const role of ['admin','owner']) assert.equal((await fetch(h.url+'/api/market-intelligence/snapshots/latest',{headers:headers(role)})).status,200);
  } finally {await h.close();}
  const restricted=await harness({authenticate:()=>({authenticated:true,status:'active',role:'admin',permissions:['market:read']})});
  try {
    assert.equal((await fetch(restricted.url+'/api/market-intelligence/snapshots/latest')).status,403);
    assert.equal((await fetch(restricted.url+'/api/market-intelligence/analyses',{method:'POST'})).status,403);
  } finally {await restricted.close();}
});
test('stale snapshots, arbitrary query/body and price writes fail closed',async()=>{
  const h=await harness({snapshotProvider:async()=>({...sample(),snapshot_timestamp:'2020-01-01T00:00:00Z'})});
  try {assert.equal((await fetch(h.url+'/api/market-intelligence/snapshots/latest',{headers:headers('admin')})).status,409);} finally {await h.close();}
  const live=await harness();try {
    for(const query of ['limit=0','limit=101','offset=-1','url=http://example.com']) assert.equal((await fetch(live.url+'/api/market-intelligence/analyses?'+query,{headers:headers('admin')})).status,400);
    assert.equal((await fetch(live.url+'/api/market-intelligence/analyses',{method:'POST',headers:{...headers('admin'),'Content-Type':'application/json'},body:'{"sql":"SELECT private"}'})).status,400);
    assert.equal((await fetch(live.url+'/api/market-intelligence/prices',{method:'POST',headers:headers('admin')})).status,404);
  } finally {await live.close();}
});
test('service token stays server-side and raw cost-bearing /run response is projected before returning',async()=>{
  const seen=[];const upstream=await listen((req,res)=>{
    seen.push({path:req.url,token:req.headers['x-service-token']});res.setHeader('Content-Type','application/json');
    res.end(JSON.stringify(req.url.endsWith('/run')?{analysis:{analysis_id:'dev-result',current_acquisition_cost:'PRIVATE_COST_SENTINEL'}}:
      req.url.endsWith('/health')?{live_notifications_enabled:false}:{analysis_id:'dev-result',recommendations:[]}));
  });
  const h=await harness({aiClient:createAIClient({baseUrl:upstream.url,serviceToken:TOKEN})});
  try {
    const response=await fetch(h.url+'/api/market-intelligence/analyses',{method:'POST',headers:headers('admin')});
    assert.equal(response.status,200);const text=await response.text();
    assert.ok(!text.includes(TOKEN)&&!text.includes('PRIVATE_COST_SENTINEL'));
    assert.ok(seen.every(v=>v.token===TOKEN));assert.equal(seen.length,3);
  } finally {await h.close();await upstream.close();}
});
test('upstream URLs, redirect and private dashboard fields cannot expose a service token',async()=>{
  assert.throws(()=>createAIClient({baseUrl:'http://127.0.0.1:8101',serviceToken:TOKEN,analysisTimeoutMs:650000}),/CONFIGURATION/);
  for(const baseUrl of ['https://example.com','http://localhost:8101','http://127.0.0.1:8101/private']) assert.throws(()=>createAIClient({baseUrl,serviceToken:TOKEN}),/CONFIGURATION/);
  const client=createAIClient({baseUrl:'http://127.0.0.1:8101',serviceToken:TOKEN,fetchImpl:async(url,options)=>{
    assert.equal(options.redirect,'error');return new Response(JSON.stringify({current_acquisition_cost:65000}));
  }});
  await assert.rejects(client.latest(),/PRIVATE_UPSTREAM/);
});
test('upstream failures are sanitized and live notification state blocks development analysis',async()=>{
  const h=await harness({aiClient:{...fakeAI(),health:async()=>({live_notifications_enabled:true})}});
  try {assert.equal((await fetch(h.url+'/api/market-intelligence/analyses',{method:'POST',headers:headers('admin')})).status,409);} finally {await h.close();}
  const bad=await harness({aiClient:{...fakeAI(),latest:async()=>{throw new Error(TOKEN);}}});
  try {const response=await fetch(bad.url+'/api/market-intelligence/analyses/latest',{headers:headers('admin')});assert.equal(response.status,503);assert.ok(!(await response.text()).includes(TOKEN));} finally {await bad.close();}
});

test('actual local AI HTTP service returns FS-schema-backed completed recommendations through Express',
  {skip:!process.env.RINA_TEST_AI_BASE},async()=>{
  const aiClient=createAIClient({baseUrl:process.env.RINA_TEST_AI_BASE,serviceToken:process.env.RINA_TEST_AI_TOKEN,timeoutMs:30000});
  const h=await harness({aiClient,snapshotProvider:async()=>JSON.parse(fs.readFileSync(process.env.RINA_TEST_SNAPSHOT,'utf8')),
    policyProvider:async()=>JSON.parse(fs.readFileSync(process.env.RINA_TEST_POLICY,'utf8'))});
  try {
    const response=await fetch(h.url+'/api/market-intelligence/analyses',{method:'POST',headers:headers('admin')});
    assert.equal(response.status,200);const result=await response.json();
    assert.equal(result.contract_version,'rina-dashboard-1.0');
    const prices=Object.fromEntries(result.recommendations.filter(r=>r.tariff==='retail').map(r=>[r.product_id,r.recommended_selling_price]));
    assert.deepEqual(prices,{'DEV-DEC':'75000','DEV-INC':'82000','DEV-MISSING':null,'DEV-STABLE':'78000'});
    assert.ok(!JSON.stringify(result).includes('acquisition_cost'));
    const latest=await fetch(h.url+'/api/market-intelligence/analyses/latest',{headers:headers('owner')});assert.equal(latest.status,200);
    const history=await fetch(h.url+'/api/market-intelligence/analyses?limit=1&offset=0',{headers:headers('admin')});
    assert.equal((await history.json()).pagination.total,1);
    const notifications=await fetch(h.url+'/api/market-intelligence/notifications',{headers:headers('admin')});assert.deepEqual((await notifications.json()).items,[]);
  } finally {await h.close();}
});
