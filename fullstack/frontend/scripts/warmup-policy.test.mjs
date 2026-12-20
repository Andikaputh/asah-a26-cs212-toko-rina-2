import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readRules,canWarmupRead} from '../src/services/warmupPolicy.js';
import {createSession} from '../src/services/session.js';
const require=createRequire(import.meta.url);
const {findRoute,permissionsFor}=require('../../backend/security/policy.js');
test('warm-up GET decisions match the actual backend for default and delegated roles',()=>{
 for(const role of ['admin','owner','kasir','pencatat'])for(const matrix of [{},{kasir:['mat-b-input'],sales:['mat-s-mutasi']}]){
  const granted=[...(permissionsFor(role,matrix)||[])];
  for(const [endpoint,rule]of Object.entries(readRules)){
   const actual=findRoute('GET',endpoint.slice(4)).access;assert.deepEqual(rule,actual);
   const expected=['admin','owner'].includes(role)||actual==='user'||actual==='public'||Array.isArray(actual)&&actual.some(p=>granted.includes(p));
   assert.equal(canWarmupRead({role},granted,endpoint),expected,role+endpoint);
  }
 }
});
test('anonymous and unlisted warm-up requests fail closed',()=>{
 assert.equal(canWarmupRead(null,[],'/api/items'),false);
 assert.equal(canWarmupRead({role:'kasir'},[],'/api/unlisted'),false);
});
test('session uses server grants and clears them on logout',async()=>{
 const session=createSession({getBase:()=>'',storage:{getItem:()=>null,setItem(){}},fetchImpl:async()=>({ok:true,status:200,json:async()=>({success:true,user:{id:'QA',role:'kasir'},granted:['mat-p-kasir']})})});
 await session.login('QA','TEST-ONLY');assert.equal(session.canWarmupRead('/api/transactions'),true);assert.equal(session.canWarmupRead('/api/operations/purchases'),false);
 await session.logout();assert.equal(session.canWarmupRead('/api/items'),false);
});
