'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),express=require('express'),sqlite=require('sqlite3');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {install,developmentRuntime}=require('./unifiedDevelopment.cjs');
async function harness(){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'rina-unified-')),db=new sqlite.Database(':memory:');
 const run=(sql,args=[])=>new Promise((resolve,reject)=>db.run(sql,args,e=>e?reject(e):resolve()));
 await run('CREATE TABLE users(id TEXT,name TEXT,username TEXT,pin TEXT,role TEXT,status TEXT)');
 for(const [name,role]of [['admin','admin'],['owner','admin'],['kasir','kasir'],['pencatat','pencatat'],['blocked','admin'],['pending','admin']])await run('INSERT INTO users VALUES(?,?,?,?,?,?)',[name,'DEVELOPMENT '+name,name,'test-only-pin',role,['blocked','pending'].includes(name)?name:'active']);
 fs.writeFileSync(path.join(root,'snapshot.json'),JSON.stringify({contract_version:'rina-market-input-2.0',snapshot_id:'unified-test',snapshot_version:'1',snapshot_timestamp:new Date().toISOString(),data_mode:'authorized_development_export'}));
 let now=Date.now(),outage=false,calls=0;
 const aiClient={health:async()=>({live_notifications_enabled:false}),latest:async()=>{if(outage)throw Error('PRIVATE_FAILURE_SENTINEL');return {contract_version:'rina-dashboard-1.0',analysis:null};},monitoring:async()=>({enabled:false}),run:async()=>{calls++;return {contract_version:'rina-dashboard-1.0',analysis_id:'controlled-test'};}};
 const app=express();app.use(express.json());install(app,{db,runtime:{root,meta:{actual_store_data:false}},now:()=>now,ttlMs:1000,aiClient});app.get('/api/items',(req,res)=>res.json([{id:'existing-product'}]));
 const server=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s));});const url='http://127.0.0.1:'+server.address().port;
 const request=(route,opts={})=>fetch(url+route,{...opts,headers:{Origin:'http://127.0.0.1:5000','Content-Type':'application/json',...opts.headers}});
 const login=async(name='admin',extra={})=>{const response=await request('/api/users/login',{method:'POST',body:JSON.stringify({username:name,pin:'test-only-pin'}),...extra});return {response,cookie:response.headers.get('set-cookie')?.split(';')[0]};};
 return {request,login,run,expire:()=>now+=1001,outage:()=>outage=true,calls:()=>calls,close:async()=>{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await new Promise(resolve=>db.close(resolve));/* Remove only known test-created files, never a store/runtime tree. */fs.unlinkSync(path.join(root,'snapshot.json'));fs.rmdirSync(root);}};
}
test('production default and actual-store metadata cannot activate development DB',()=>{
 assert.throws(()=>developmentRuntime({}),/NOT_ENABLED/);
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'rina-guard-'));
 for(const name of ['unified-development.json','runtime.json'])fs.writeFileSync(path.join(root,name),JSON.stringify({kind:'actual-store',actual_store_data:true}));
 try{assert.throws(()=>developmentRuntime({RINA_UNIFIED_DEVELOPMENT:'true',RINA_UNIFIED_RUNTIME:root}),/DISPOSABLE_RUNTIME_REQUIRED/);}finally{for(const name of ['unified-development.json','runtime.json'])fs.unlinkSync(path.join(root,name));fs.rmdirSync(root);}
});
test('normal application login grants one server cookie and role-authorized bridge access',async()=>{
 const h=await harness();try{for(const name of ['admin','owner','kasir','pencatat']){const {response,cookie}=await h.login(name);assert.equal(response.status,200);const body=await response.json();assert.ok(!JSON.stringify(body).includes('test-only-pin'));assert.match(response.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
 const r=await h.request('/api/market-intelligence/analyses/latest',{headers:{Cookie:cookie,'X-Role':'admin'}});assert.equal(r.status,['admin','owner'].includes(name)?200:403);
 assert.equal((await h.request('/api/market-intelligence/snapshots/latest',{headers:{Cookie:cookie}})).status,403);}
 }finally{await h.close();}
});
test('frontend identity and arbitrary role/user headers cannot create financial access',async()=>{const h=await harness();try{assert.equal((await h.request('/api/market-intelligence/analyses/latest',{headers:{'X-Role':'admin','X-User-ID':'admin'}})).status,401);assert.equal((await h.request('/api/rinainsight/session')).status,401);}finally{await h.close();}});
test('pending/blocked login and later account revocation fail closed',async()=>{const h=await harness();try{
 for(const name of ['blocked','pending'])assert.equal((await h.login(name)).response.status,403);
 const {cookie}=await h.login();await h.run("UPDATE users SET status='blocked' WHERE id='admin'");assert.equal((await h.request('/api/market-intelligence/analyses/latest',{headers:{Cookie:cookie}})).status,401);
 }finally{await h.close();}});
test('current database role is checked on each bridge request',async()=>{const h=await harness();try{const {cookie}=await h.login();await h.run("UPDATE users SET role='kasir' WHERE id='admin'");assert.equal((await h.request('/api/market-intelligence/analyses/latest',{headers:{Cookie:cookie}})).status,403);}finally{await h.close();}});
test('session expiry denies replay and logout revokes the same application cookie',async()=>{const h=await harness();try{
 let {cookie}=await h.login();h.expire();assert.equal((await h.request('/api/rinainsight/session',{headers:{Cookie:cookie}})).status,401);
 ({cookie}=await h.login());assert.equal((await h.request('/api/rinainsight/logout',{method:'POST',headers:{Cookie:cookie},body:'{}'})).status,200);assert.equal((await h.request('/api/market-intelligence/analyses/latest',{headers:{Cookie:cookie}})).status,401);
 }finally{await h.close();}});
test('new login rotates a prior cookie without accepting client role claims',async()=>{const h=await harness();try{const a=await h.login();const b=await h.login('admin',{headers:{Cookie:a.cookie}});assert.notEqual(a.cookie,b.cookie);assert.equal((await h.request('/api/rinainsight/session',{headers:{Cookie:a.cookie}})).status,401);
 const bad=await h.request('/api/users/login',{method:'POST',body:JSON.stringify({username:'kasir',pin:'test-only-pin',role:'admin'})});assert.equal(bad.status,400);
 }finally{await h.close();}});
test('CSRF origin gate protects login, logout and analysis execution',async()=>{const h=await harness();try{assert.equal((await h.login('admin',{headers:{Origin:'https://untrusted.example'}})).response.status,403);const {cookie}=await h.login();for(const route of ['/api/rinainsight/logout','/api/market-intelligence/analyses'])assert.equal((await h.request(route,{method:'POST',headers:{Cookie:cookie,Origin:'https://untrusted.example'},body:'{}'})).status,403);assert.equal(h.calls(),0);}finally{await h.close();}});
test('AI outage is sanitized while existing operational API remains available',async()=>{const h=await harness();try{const {cookie}=await h.login();h.outage();const response=await h.request('/api/market-intelligence/analyses/latest',{headers:{Cookie:cookie}});assert.equal(response.status,503);assert.ok(!(await response.text()).includes('PRIVATE_FAILURE_SENTINEL'));assert.equal((await h.request('/api/items')).status,401);assert.deepEqual(await(await h.request('/api/items',{headers:{Cookie:cookie}})).json(),[{id:'existing-product'}]);}finally{await h.close();}});
test('account, security and restore routes cannot manufacture a privileged session',async()=>{const h=await harness();try{
 for(const [route,method]of [['/api/users/admin/status','PUT'],['/api/settings/admin-security','POST'],['/api/database/restore','POST']])assert.equal((await h.request(route,{method,body:'{}'})).status,401);
 assert.equal((await h.request('/api/users/register',{method:'POST',body:JSON.stringify({role:'admin'})})).status,403);
 const {cookie}=await h.login('kasir');for(const [route,method]of [['/api/users/admin/status','PUT'],['/api/settings/admin-security','POST'],['/api/database/restore','POST']])assert.equal((await h.request(route,{method,headers:{Cookie:cookie,'X-Role':'admin'},body:'{}'})).status,403);
 }finally{await h.close();}});
