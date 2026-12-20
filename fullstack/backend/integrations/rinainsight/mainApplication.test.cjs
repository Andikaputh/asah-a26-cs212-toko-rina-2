'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.RINA_MAIN_TEST_BASE;
test('latest-main isolated AE integration: trusted login, roles, analysis, FS writes blocked, logout',{skip:!base},async()=>{
 const runtime=process.env.RINA_MAIN_TEST_RUNTIME;
 const credentials=JSON.parse(fs.readFileSync(path.join(runtime,'application-credentials.json'),'utf8'));
 const request=async(route,{cookie,method='GET',body}={})=>{
  const res=await fetch(base+route,{method,headers:{Origin:'http://127.0.0.1:5000','Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:res.status,body:await res.json(),cookie:res.headers.get('set-cookie')?.split(';')[0]};
 };
 assert.equal((await request('/api/rinainsight/session')).status,401);
 for(const role of ['admin','owner','kasir','pencatat']){
  const login=await request('/api/users/login',{method:'POST',body:{username:role,pin:credentials[role]}});
  assert.equal(login.status,200);assert.ok(!JSON.stringify(login.body).includes(credentials[role]));
  const session=await request('/api/rinainsight/session',{cookie:login.cookie});assert.equal(session.status,200);
  const latest=await request('/api/market-intelligence/analyses/latest',{cookie:login.cookie});
  assert.equal(latest.status,['admin','owner'].includes(role)?200:403);
  if(role==='admin'){
   assert.equal((await request('/api/v1/rinainsight/session',{cookie:login.cookie})).status,200);
   const analytics=await request('/api/v1/analytics/ai-overview',{cookie:login.cookie});
   assert.equal(analytics.status,200);assert.equal(analytics.body.success,true);
   const prices=Object.fromEntries(latest.body.analysis.recommendations.filter(r=>r.tariff==='retail').map(r=>[r.product_id,r.recommended_selling_price]));
   assert.deepEqual(prices,{'DEV-DEC':'75000','DEV-INC':'82000','DEV-MISSING':null,'DEV-STABLE':'78000'});
   const users=await request('/api/users',{cookie:login.cookie});assert.equal(users.status,200);assert.ok(!/scrypt\$|"pin"|"password"/.test(JSON.stringify(users.body)));
  }
  assert.equal((await request('/api/transactions',{cookie:login.cookie,method:'POST',body:{}})).status,409);
  assert.equal((await request('/api/session/logout',{cookie:login.cookie,method:'POST',body:{}})).status,200);
  assert.equal((await request('/api/rinainsight/session',{cookie:login.cookie})).status,401);
 }
});
