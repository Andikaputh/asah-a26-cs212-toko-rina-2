'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const crypto=require('node:crypto');
const {createDevelopmentHost}=require('./developmentHost.cjs');
const {createAIClient}=require('./developmentBridge.cjs');
const http=require('node:http');
const origin='http://127.0.0.1:5194';

async function harness(overrides={}) {
 const runtime=fs.mkdtempSync(path.join(os.tmpdir(),'rina-phase4-auth-'));
 const password=crypto.randomBytes(18).toString('hex'),token=crypto.randomBytes(32).toString('hex');
 const accounts=['admin','owner','kasir','pencatat'].map(role=>{const salt=crypto.randomBytes(16);return {username:role,role,status:'active',authenticated:true,display_name:role+' development',permissions:['admin','owner'].includes(role)?['market:read','market:analyze']:[],salt:salt.toString('hex'),password_hash:crypto.scryptSync(password,salt,32).toString('hex')};});
 fs.writeFileSync(path.join(runtime,'runtime.json'),JSON.stringify({kind:'rinainsight-phase4-disposable-development',actual_store_data:false,accounts,ai_service_token:token}));
 fs.writeFileSync(path.join(runtime,'snapshot.json'),JSON.stringify({contract_version:'rina-market-input-2.0',data_mode:'authorized_development_export',snapshot_id:'DEV-test',snapshot_version:'FSDEV-1',snapshot_timestamp:new Date().toISOString()}));
 const aiClient={latest:async()=>({analysis:null}),history:async()=>({items:[],pagination:{limit:10,offset:0,total:0,has_more:false}}),notifications:async()=>({items:[],pagination:{limit:10,offset:0,total:0,has_more:false}}),health:async()=>({live_notifications_enabled:false}),run:async()=>({analysis_id:'safe'}),preview:async()=>({messages_sent:0,notification_previews:{telegram:'Safe preview',fonnte:'Safe preview'}})};
 const app=createDevelopmentHost({runtime,aiClient,...overrides});
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});
 const base='http://127.0.0.1:'+server.address().port;
 const request=(url,options={})=>fetch(base+url,options);
 const post=(url,body,headers={})=>request(url,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
 const login=async role=>{const response=await post('/rina-dev/login',{username:role,password});assert.equal(response.status,200);return {cookie:response.headers.get('set-cookie').split(';')[0],response};};
 return {runtime,accounts,password,token,request,post,login,close:async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));fs.rmSync(runtime,{recursive:true});}};
}

test('genuine owner/admin sessions read safe data and cannot read confidential routes',async()=>{
 const h=await harness();try{for(const role of ['admin','owner']){
  const {cookie,response}=await h.login(role);
  assert.match(response.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
  const principal=await response.json();assert.equal(principal.role,role);
  const context=await h.request('/api/market-intelligence/workspace-context',{headers:{Cookie:cookie}});
  assert.equal(context.status,200);assert.equal((await context.json()).production_integration,false);
  for(const url of ['snapshots/latest','supplier-history','pricing-policy'])assert.equal((await h.request('/api/market-intelligence/'+url,{headers:{Cookie:cookie}})).status,403);
  const session=await h.request('/rina-dev/session',{headers:{Cookie:cookie}});
  const text=await session.text();for(const secret of [h.token,h.password,h.accounts[0].password_hash,'ai_service_token','salt'])assert.ok(!text.includes(secret));
 }}finally{await h.close();}
});

test('cashier/recorder and forged role inputs cannot access read, preview or analysis routes',async()=>{
 const h=await harness();try{
  for(const role of ['kasir','pencatat']){
   const {cookie}=await h.login(role);
   for(const url of ['analyses/latest','workspace-context','analyses','notifications','analyses/test/preview'])assert.equal((await h.request('/api/market-intelligence/'+url,{headers:{Cookie:cookie,'X-Role':'admin',Authorization:'Bearer owner'}})).status,403);
   assert.equal((await h.post('/api/market-intelligence/analyses',{}, {Cookie:cookie})).status,403);
  }
  assert.equal((await h.request('/api/market-intelligence/analyses/latest',{headers:{'X-Role':'admin',Cookie:'rina_dev_session=owner'}})).status,401);
  assert.equal((await h.post('/rina-dev/login',{username:'admin',password:h.password,role:'owner'})).status,400);
 }finally{await h.close();}
});

test('cross-origin analysis and login fail; logout invalidates the opaque session',async()=>{
 const h=await harness();try{
  assert.equal((await h.post('/rina-dev/login',{username:'admin',password:h.password},{Origin:'https://example.com'})).status,403);
  const {cookie}=await h.login('admin');
  assert.equal((await h.post('/api/market-intelligence/analyses',{}, {Cookie:cookie,Origin:'https://example.com'})).status,403);
  assert.equal((await h.post('/rina-dev/logout',{}, {Cookie:cookie})).status,200);
  assert.equal((await h.request('/rina-dev/session',{headers:{Cookie:cookie}})).status,401);
 }finally{await h.close();}
});

test('expired sessions cannot read history and failed password attempts are limited',async()=>{
 let now=Date.now();const h=await harness({now:()=>now});try{
  const {cookie}=await h.login('admin');now+=3600001;
  assert.equal((await h.request('/api/market-intelligence/analyses',{headers:{Cookie:cookie}})).status,401);
  for(let n=0;n<10;n++)assert.equal((await h.post('/rina-dev/login',{username:'admin',password:'wrong'})).status,401);
  assert.equal((await h.post('/rina-dev/login',{username:'admin',password:h.password})).status,429);
 }finally{await h.close();}
});

test('missing and stale snapshots disable new analysis while stored results remain readable',async()=>{
 const h=await harness();try{
  const {cookie}=await h.login('admin'),headers={Cookie:cookie};
  const file=path.join(h.runtime,'snapshot.json'),value=JSON.parse(fs.readFileSync(file));
  value.snapshot_timestamp='2020-01-01T00:00:00Z';fs.writeFileSync(file,JSON.stringify(value));
  assert.equal((await h.request('/api/market-intelligence/workspace-context',{headers})).status,409);
  assert.equal((await h.post('/api/market-intelligence/analyses',{},headers)).status,409);
  fs.renameSync(file,file+'.missing');
  assert.equal((await h.request('/api/market-intelligence/workspace-context',{headers})).status,503);
  assert.equal((await h.request('/api/market-intelligence/analyses/latest',{headers})).status,200);
 }finally{await h.close();}
});

test('actual HTTP 503 and delayed HTTP response are bounded and sanitized',async()=>{
 for(const delayed of [false,true]){
  const server=http.createServer((req,res)=>{const respond=()=>{res.writeHead(503);res.end('PRIVATE_UPSTREAM_ERROR');};if(delayed)setTimeout(respond,100);else respond();});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
   const client=createAIClient({baseUrl:'http://127.0.0.1:'+server.address().port,serviceToken:'DEVELOPMENT_SERVICE_TOKEN_ONLY',timeoutMs:20});
   await assert.rejects(client.latest(),error=>error.status===(delayed?502:503)&&error.message===(delayed?'AI_CONNECTION_FAILED':'AI_UPSTREAM_REJECTED'));
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
 }
});
