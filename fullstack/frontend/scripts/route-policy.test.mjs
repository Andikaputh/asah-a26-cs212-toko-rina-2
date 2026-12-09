import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {authorizedRoutes,resolveRoute,routeGroups} from '../src/ui/routePolicy.js';
import {saveWorkspaceSession,loadWorkspaceSession} from '../src/ui/workspaceCache.js';
const cashierFlags=['mat-m-lihat','mat-m-pelanggan','mat-p-kasir','mat-p-diskon','mat-p-drawer','mat-p-daftar','mat-p-reprint','mat-p-antrean','mat-p-piutang','mat-p-bayar','mat-p-retur','mat-s-opname','mat-l-jual','mat-l-ekspor'];
const cashier=authorizedRoutes('kasir',flag=>cashierFlags.includes(flag));
test('cashier inventory opens authorized opname instead of legacy opening balance',()=>{
 assert.equal(resolveRoute(cashier,'persediaan',undefined,'kasir').key,'persediaan:opname');
 assert.equal(resolveRoute(cashier,'persediaan','saldo-awal','kasir').key,'persediaan:opname');
 assert.equal(resolveRoute(cashier,'persediaan','transfer','kasir').key,'persediaan:opname');
});
test('direct unauthorized module and stale role route resolve to an authorized destination',()=>{
 assert.equal(resolveRoute(cashier,'admin-sys','backup','kasir').key,'penjualan:kasir');
 assert.equal(resolveRoute(cashier,'pembelian','form','kasir').key,'penjualan:kasir');
 assert.ok(!cashier.some(r=>r.key==='persediaan:saldo-awal'));
});
test('login and unknown roles never inherit a default permission set',()=>{
 assert.deepEqual(authorizedRoutes('login',()=>true),[]);assert.deepEqual(authorizedRoutes('unknown',()=>true),[]);assert.equal(resolveRoute([],'persediaan','saldo-awal','login'),null);
});
test('every single matrix flag resolves only to routes enabled by that flag',()=>{
 const flags=[...new Set(Object.values(routeGroups).flatMap(g=>g.views.flatMap(v=>[v[2]].flat())))];
 for(const flag of flags){const list=authorizedRoutes('kasir',p=>p===flag);for(const module of Object.keys(routeGroups)){const r=resolveRoute(list,module,'invalid','kasir');if(r)assert.ok([r.permission].flat().includes(flag),flag+': '+r.key);}}
});
test('admin retains every original operational destination and cashier retains all its allowed routes',()=>{
 const admin=authorizedRoutes('admin',()=>false);assert.equal(admin.length,33);assert.ok(admin.some(r=>r.key==='persediaan:saldo-awal'));assert.ok(admin.some(r=>r.key==='admin-sys:backup'));assert.ok(cashier.some(r=>r.key==='penjualan:retur'));
});
test('route registry uses the original submenu permission mapping',()=>{
 const source=fs.readFileSync(new URL('../src/services/legacyLogic.js',import.meta.url),'utf8');
 const mapping=source.slice(source.indexOf('const subMap = {'),source.indexOf('Object.keys(subMap)'));
 for(const r of authorizedRoutes('admin',()=>true).filter(r=>r.module!=='laporan'))assert.ok(mapping.includes("'"+r.button+"': '"+r.permission+"'"),r.key);
});
test('session cache never restores a different account or an unauthorized route',()=>{
 const storage=new Map();globalThis.sessionStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)};
 saveWorkspaceSession('qa-cashier:kasir',{tabs:[{id:'tab_qa_1',routeKey:'penjualan:kasir',label:'stale label',seq:1},{id:'tab_qa_2',routeKey:'admin-sys:user',label:'Admin',seq:1}],active:'tab_qa_1',route:{module:'penjualan',sub:'kasir'}});
 const allowed=new Set(cashier.map(r=>r.key));assert.equal(loadWorkspaceSession('qa-other:kasir',allowed),null);const restored=loadWorkspaceSession('qa-cashier:kasir',allowed);assert.equal(restored.tabs.length,1);assert.equal(restored.tabs[0].label,'Kasir');
});
test('cached labels and identifiers cannot inject markup into the native tab bar',()=>{
 const storage=new Map();globalThis.sessionStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)};
 storage.set('tr-workspaces:qa',JSON.stringify({version:1,tabs:[{id:"tab_bad');alert(1)",routeKey:'penjualan:kasir',label:'<img src=x onerror=alert(1)>',seq:1},{id:'tab_safe',routeKey:'penjualan:kasir',label:'<script>bad</script>',seq:'<img>'}]}));
 const restored=loadWorkspaceSession('qa',new Set(cashier.map(r=>r.key)));assert.equal(restored.tabs.length,1);assert.equal(restored.tabs[0].label,'Kasir');assert.equal(restored.tabs[0].seq,1);assert.equal(restored.tabs[0].draft,null);
});

test('navigation beyond eight workspaces preserves every authorized tab and later operational draft on reload',()=>{
 const storage=new Map();globalThis.sessionStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)};
 const routes=authorizedRoutes('admin',()=>true),allowed=new Set(routes.map(r=>r.key));
 const tabs=routes.filter(r=>r.key!=='penjualan:kasir').map((r,i)=>({id:'tab_nav_'+i,routeKey:r.key,label:r.label,seq:1}));
 const draft={fields:[{id:'pj-f-bayar',value:'234000'}],rows:[{id:'pj-grid-tbody',html:'<tr><td>QA</td></tr>',values:[{value:'3'}]}],modes:[]};
 tabs.push({id:'tab_last_cashier',routeKey:'penjualan:kasir',label:'Kasir',seq:1,trPresentationDraft:draft});
 saveWorkspaceSession('qa-full:admin',{tabs,active:'tab_last_cashier',route:{module:'penjualan',sub:'kasir'}});
 const restored=loadWorkspaceSession('qa-full:admin',allowed);
 assert.equal(restored.tabs.length,33);assert.equal(restored.active,'tab_last_cashier');
 assert.deepEqual(restored.tabs.map(t=>t.id),tabs.map(t=>t.id));assert.deepEqual(restored.tabs.at(-1).trPresentationDraft,draft);
});
