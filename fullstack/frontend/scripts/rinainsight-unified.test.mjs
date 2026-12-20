import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import postcss from 'postcss';
import {routeGroups,authorizedRoutes} from '../src/ui/routePolicy.js';
import {applicationRole,canOpenMarket,registerMarketRoute,marketTaskURL} from '../src/rinainsight/unifiedPolicy.js';
test('additive market route preserves all original operational destinations and is idempotent',()=>{
 const groups=structuredClone(routeGroups),before=structuredClone(groups);registerMarketRoute(groups);registerMarketRoute(groups);
 assert.equal(Object.keys(groups).length,7);
 for(const key of Object.keys(before))assert.deepEqual(key==='dashboard'?groups[key].views.filter(v=>v[0]!=='rina'):groups[key],key==='dashboard'?before[key].views:before[key]);
 assert.equal(groups.dashboard.views.filter(v=>v[0]==='rina').length,1);
 assert.equal(authorizedRoutes('kasir',()=>false).length,0);
});
test('display policy requires active authenticated financial principal, without granting cashier or recorder',()=>{
 for(const role of ['admin','owner','kasir','pencatat'])assert.equal(canOpenMarket({authenticated:true,status:'active',role,permissions:['market:read']}),['admin','owner'].includes(role));
 for(const p of [null,{role:'admin'}, {authenticated:true,status:'blocked',role:'admin',permissions:['market:read']},{authenticated:true,status:'active',role:'admin',permissions:[]}])assert.equal(canOpenMarket(p),false);
 assert.equal(applicationRole({role:'owner'}),'admin');assert.equal(applicationRole({role:'kasir'}),'kasir');
});
test('internal task navigation preserves the existing application route and origin',()=>{
 const url=marketTaskURL('http://127.0.0.1:5173/?tab=dashboard&sub=rina','recommendations');
 assert.equal(url.origin,'http://127.0.0.1:5173');assert.equal(url.searchParams.get('tab'),'dashboard');assert.equal(url.searchParams.get('sub'),'rina');assert.equal(url.searchParams.get('rina'),'recommendations');
 assert.throws(()=>marketTaskURL(url,'bad'),/INVALID_MARKET_VIEW/);
});
test('the real application bootstraps all original views and gates the development adapter',()=>{
 const entry=fs.readFileSync(new URL('../src/app.js',import.meta.url),'utf8');
 for(const name of ['renderMasterTab','renderPembelianTab','renderPenjualanTab','renderPersediaanTab','renderDashboardTab','renderLaporanTab','renderPengaturanTab','renderKasirStandalone','renderLoginModal'])assert.ok(entry.includes(name+'()'));
 assert.match(entry,/import\.meta\.env\.DEV && import\.meta\.env\.VITE_RINA_UNIFIED_DEVELOPMENT/);
 const adapter=fs.readFileSync(new URL('../src/rinainsight/integration.js',import.meta.url),'utf8');
 assert.ok(!adapter.includes('5194')&&!adapter.includes('iframe')&&!adapter.includes('/rina-dev/login'));
 assert.ok(adapter.includes('window.rinaSession.login')&&adapter.includes('window.rinaSession.logout'));
});
test('portable dev startup constrains the serving root and uses the frontend build context',()=>{
 const config=fs.readFileSync(new URL('../vite.unified.config.js',import.meta.url),'utf8');
 assert.match(config,/fileURLToPath\(new URL\('\.',import.meta.url\)\)/);assert.ok(config.includes('allow:[root]'));
 const launcher=fs.readFileSync(new URL('../../../ai-engineering/scripts/rinainsight-development.ps1',import.meta.url),'utf8');
 assert.match(launcher,/'unified-frontend' \{ Push-Location \(Join-Path \$rinaRepo 'fullstack\/frontend'\)/);
});

// Execute the actual adapter with a controlled server and the shell's asynchronous
// role/class lifecycle. No credentials, browser storage identity or market DTOs.
async function loginHarness(){
 const nodes=new Map(),requests=[],published=[],shown=[];let observer=()=>{},authenticated=false,release;
 const sync=new Promise(resolve=>{release=resolve;});
 function element(){let classes='';const node={hidden:false,append(){},after(){},addEventListener(){},setAttribute(){}};
  Object.defineProperty(node,'id',{set(id){nodes.set(id,node);}});
  Object.defineProperty(node,'className',{get(){return classes;},set(v){classes=v;}});
  node.classList={contains(name){return classes.split(' ').includes(name);},toggle(name,on){const values=new Set(classes.split(' '));on?values.add(name):values.delete(name);classes=[...values].join(' ');},remove(){}};return node;}
 for(const id of ['content-tab-dashboard','rtab-dashboard','app-content','auth-login-username','auth-login-password']){const node=element();node.id=id;}
 nodes.get('auth-login-username').value='development-account';nodes.get('auth-login-password').value='not-a-real-credential';
 const state={role:'login'},principal={identity:'verified-account',authenticated:true,status:'active',role:'admin',permissions:['market:read']};
 const window={appState:state,initLocalSocketSync(){},switchDashboardSubView(){},authSubmitLogin(){},logoutUser(){window.setMainRole('login');},setMainRole(role){state.role=role;if(role==='admin')window.switchDashboardSubView('rina');queueMicrotask(()=>observer());},syncUsersFromBackend(){queueMicrotask(()=>observer());return sync;},toCurrentUser:user=>({...user}),async startUserSession(user){window.appState.currentUser=user;await window.syncUsersFromBackend();if(!window.rinaSession.active)return false;window.setMainRole(user.role);return true;},rinaSession:{active:false,async login(){requests.push('login');authenticated=true;this.active=true;return{user:{id:'verified-account',name:'Development account'}};},logout(){if(!this.active)return;this.active=false;authenticated=false;requests.push('logout');}},addEventListener(){},alert(message){throw Error(message);},AppRouter:{navigate(){}}};
 const fetch=async(url)=>{requests.push(url);return{ok:authenticated,status:authenticated?200:401,json:async()=>authenticated?principal:{code:'UNAUTHENTICATED'}};};
 const context={window,document:{createElement:element,getElementById:id=>nodes.get(id),body:{dataset:{},classList:{remove(){}}}},localStorage:{setItem(){}},innerWidth:1440,queueMicrotask,setInterval(){},fetch,MutationObserver:class{constructor(fn){observer=fn;}observe(){}},mountWorkspace:()=>({clear(){queueMicrotask(()=>observer());},setSession(value){published.push({value,role:state.role});queueMicrotask(()=>observer());},show(){shown.push({sessionPublished:published.length>0});},hide(){}}),routeGroups:structuredClone(routeGroups),registerMarketRoute,applicationRole,canOpenMarket,uiIcon:()=>''};
 const source=fs.readFileSync(new URL('../src/rinainsight/integration.js',import.meta.url),'utf8').replace(/^import .*;\r?\n/gm,'').replace('export function installUnifiedIntegration','function installUnifiedIntegration');
 const adapter=vm.runInNewContext(source+'\ninstallUnifiedIntegration()',context);
 await new Promise(resolve=>setImmediate(resolve));return{window,adapter,release,requests,published,shown,nodes,state};
}

test('original login completes its asynchronous shell transition before publishing a financial workspace session',async()=>{
 const h=await loginHarness(),pending=h.window.authSubmitLogin();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.state.role,'login');assert.equal(h.published.length,0);
 await h.adapter.checkSession();assert.equal(h.requests.filter(p=>p==='logout').length,0);
 h.release();await pending;await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.state.role,'admin');assert.equal(h.nodes.get('tr-rina-nav').hidden,false);
 assert.equal(h.published.length,1);assert.equal(h.published[0].role,'admin');
 assert.ok(h.shown.some(call=>call.sessionPublished),'restored AI destination loads after the verified session is published');
 assert.equal(h.requests.filter(p=>p==='logout').length,0);
});

test('logout during an unfinished original login cannot restore its stale financial principal',async()=>{
 const h=await loginHarness(),pending=h.window.authSubmitLogin();await new Promise(resolve=>setImmediate(resolve));
 h.window.setMainRole('login');h.release();await pending;await new Promise(resolve=>setImmediate(resolve));
 assert.equal(h.state.role,'login');assert.equal(h.published.length,0);assert.equal(h.nodes.get('tr-rina-nav').hidden,true);
 assert.equal(h.requests.filter(p=>p==='logout').length,1);
});

test('workspace CSS contains no unscoped element resets that change original operational forms',()=>{
 const css=postcss.parse(fs.readFileSync(new URL('../src/rinainsight/workspace.css',import.meta.url),'utf8'));
 css.walkRules(rule=>{if(rule.parent.type==='atrule'&&rule.parent.name.endsWith('keyframes'))return;
  for(const selector of rule.selectors)assert.ok(selector.includes('.ri-')||selector.includes('#rinainsight-workspace')||selector.includes('#tr-rina-nav')||selector.includes('data-tr-rina-active'),selector);
 });
});
