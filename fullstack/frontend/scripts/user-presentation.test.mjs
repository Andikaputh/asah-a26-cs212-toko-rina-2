import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {renderSafeUserRows,protectedAdministrator} from '../src/ui/userPresentation.js';
import {invokeWithAnswers} from '../src/ui/userWorkspace.js';
const fixture={id:'usr_qa',kode:'QA-USER',nama:'QA Person',username:'qa_person',role:'kasir',roleDisplay:'Kasir POS',status:'active',statusDisplay:'Aktif',diskonLimit:'10%',voidIzin:false,noHp:'—',pin:'SENTINEL_SECRET_PIN',password:'SENTINEL_SECRET_PASSWORD'};
test('user projection never serializes credentials into text or action attributes',()=>{
 const html=renderSafeUserRows([fixture]);assert.ok(!html.includes(fixture.pin));assert.ok(!html.includes(fixture.password));assert.ok(html.includes('editUserModal'));assert.ok(html.includes('Informasi reset PIN'));assert.ok(html.includes('hapusUserAction'));assert.equal((html.match(/<td>/g)||[]).length,9);
});
test('account identity is escaped and pending accounts remain in approval workflow',()=>{
 const html=renderSafeUserRows([{...fixture,nama:'<img src=x onerror=bad()>',username:'a" onclick="bad()'}]);assert.ok(!html.includes('<img'));assert.ok(html.includes('&lt;img'));assert.ok(!renderSafeUserRows([{...fixture,status:'pending'}]).includes('editUserModal'));
});
test('Administrator protections do not expose edit/reset/delete actions',()=>{
 for(const admin of [{...fixture,role:'admin'},{...fixture,id:'usr_admin_01'},{...fixture,username:'admin'}]){assert.ok(protectedAdministrator(admin));const html=renderSafeUserRows([admin]);assert.ok(html.includes('alertEditAdmin()'));assert.ok(!html.includes('hapusUserAction'));assert.ok(!html.includes('editUserModal'));assert.ok(!html.includes('alertResetPinKasir'));}
});
// Execute unchanged controller functions with synthetic inputs and mocked services.
// This verifies preserved orchestration without creating credentials in a browser
// or touching any database. No secret is printed or recorded.
const source=fs.readFileSync(new URL('../src/services/legacyLogic.js',import.meta.url),'utf8');
function controller(name,next){return source.slice(source.indexOf('async function '+name+'('),source.indexOf('window.'+next+' =',source.indexOf('async function '+name+'(')));}
test('original create controller keeps both roles, pending registration and activation sequence',async()=>{
 for(const role of ['kasir','pencatat']){
  const requests=[],state={userList:[]},answers=['QA Test','qa_new','ephemeral-test-input',role];let renders=0;
  const context={window:{},appState:state,prompt:()=>answers.shift(),localStorage:{setItem(){}},renderUserTables:()=>renders++,alert(){},apiFetch:async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});return url.endsWith('/register')?{user:{id:'usr_new'}}:{success:true};}};
  vm.createContext(context);vm.runInContext(controller('bukaModalTambahUser','bukaModalTambahUser')+'\nthis.run=bukaModalTambahUser;',context);await context.run();
  assert.equal(state.userList[0].role,role);assert.equal(state.userList[0].status,'active');assert.equal(requests[0].url,'/api/users/register');assert.equal(requests[1].url,'/api/users/usr_new/status');assert.equal(requests[1].body.status,'active');assert.equal(renders,1);
 }
});
test('original edit controller retains existing PIN when adapter supplies it and preserves discount update',async()=>{
 const record={...fixture},requests=[],answers=[fixture.pin,'7%'];let renders=0;
 const context={window:{},appState:{userList:[record]},prompt:()=>answers.shift(),localStorage:{setItem(){}},renderUserTables:()=>renders++,alert(){},apiFetch:async(url,options)=>{requests.push({url,body:JSON.parse(options.body)});}};
 vm.createContext(context);vm.runInContext(controller('editUserModal','editUserModal')+'\nthis.run=editUserModal;',context);await context.run(record.kode,record.nama,record.roleDisplay,'',record.diskonLimit);
 assert.equal(record.pin,fixture.pin);assert.equal(record.diskonLimit,'7%');assert.equal(requests[0].url,'/api/users/qa_person/pin');assert.equal(renders,1);
});

test('masked form prompt adapter handles async questions and restores native prompt after failure',async()=>{
 const native=()=> 'unrelated';globalThis.window={prompt:native};
 const result=await invokeWithAnswers(async()=>{assert.equal(window.prompt('Other operation'),'unrelated');await Promise.resolve();return window.prompt('Known question');},[[/^Known/,'answer']]);
 assert.equal(result,'answer');assert.equal(window.prompt,native);
 await assert.rejects(invokeWithAnswers(async()=>{throw new Error('test failure');},[]));assert.equal(window.prompt,native);
});
test('original delete controller confirms and deletes a disposable mock account, protecting Admin',async()=>{
 for(const admin of [false,true]){
  const target={...fixture,...(admin?{role:'admin'}:{})},requests=[],state={userList:[target]};let confirmations=0;
  const context={window:{},appState:state,confirm:()=>{confirmations++;return true;},renderUserTables(){},alert(){},apiFetch:async(url,opts)=>requests.push({url,method:opts.method})};
  vm.createContext(context);vm.runInContext(controller('hapusUserAction','hapusUserAction')+'\nthis.run=hapusUserAction;',context);await context.run(target.id,target.nama);
  assert.equal(confirmations,admin?0:1);assert.equal(requests.length,admin?0:1);assert.equal(state.userList.length,admin?1:0);
 }
});
test('public table projection does not even read credential fields',()=>{
 const record={...fixture};for(const key of ['pin','password'])Object.defineProperty(record,key,{get(){throw new Error('credential accessed');}});
 assert.ok(renderSafeUserRows([record]).includes('QA Person'));
});
