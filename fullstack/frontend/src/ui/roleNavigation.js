import {routeGroups,authorizedRoutes,resolveRoute} from './routePolicy.js';
import {saveWorkspaceSession,loadWorkspaceSession,safeRowMarkup} from './workspaceCache.js';
const $=id=>document.getElementById(id);
const originals={},sessions=new Map(),initialPanels=new Map(),quarantined=new Map();
let identity='',lastRoute=null,busy=false,additional=false,pendingRoute=null,pendingClose=null;
let presentationSequence=0;
function role(){return window.appState?.role||'login';}
function routes(){
 const list=authorizedRoutes(role(),p=>window.hasMatrixPerm?.(p)===true);
 // Existing edit-only grants may open an editor without granting create access.
 for(const [key,permission,editing]of [['master:form','mat-m-edit',window.formEditMode],['pembelian:form','mat-b-edit',window._editingPurchaseInvoice],['penjualan:kasir','mat-p-edit',window._editingSaleInvoice]]){
  if(role()!=='login'&&editing&&window.hasMatrixPerm?.(permission)===true&&!list.some(r=>r.key===key)){const route=allRoutes().find(r=>r.key===key);if(route)list.push(route);}
 }
 return list;
}
function allRoutes(){return authorizedRoutes('admin',()=>true);}
function routeNow(){const module=window.appState?.activeRibbon;return allRoutes().find(r=>r.module===module&&r.panel&&$(r.panel)&&!$(r.panel).classList.contains('hidden'))||null;}
function notice(message){const el=$('tr-route-status');if(el){el.hidden=false;if(el.textContent!==message)el.textContent=message;}}
function clearNotice(){const el=$('tr-route-status');if(el&&!el.hidden){el.hidden=true;el.textContent='';}}
function registerPresentationWorkspace(route){
 const snapshot=capture(route),tab={id:'tab_route_'+Date.now()+'_'+(++presentationSequence),routeKey:route.key,label:route.label,seq:1,draft:null,trPresentationDraft:snapshot,trInitialDraft:snapshot};
 window._openTabs.push(tab);window._activeOpenTabId=tab.id;return tab;
}
function capture(route){
 const panel=route&&$(route.panel);if(!panel)return null;
 const fields=[...panel.querySelectorAll('input,select,textarea')].filter(e=>e.id&&e.type!=='password'&&!/pin|password|secret|token/i.test(e.id)).map(e=>({id:e.id,value:e.value,checked:e.checked,type:e.type}));
 const rows=[...panel.querySelectorAll('tbody[id]')].filter(e=>e.querySelector('input,select,textarea')).map(e=>({id:e.id,html:e.innerHTML,values:[...e.querySelectorAll('input,select,textarea')].map(x=>({value:x.value,checked:x.checked}))}));
 const modes=[...panel.querySelectorAll('[id$="container-form"],[id$="container-riwayat"]')].map(e=>({id:e.id,hidden:e.classList.contains('hidden')}));
 const context=route.key==='penjualan:kasir'?{editingInvoice:window._editingSaleInvoice||null,pulledOrder:window.activePulledOrderMeta||null,tariff:window.appState.kasirMode,payment:window.appState.pjMetode||'tunai'}:route.key==='pembelian:form'?{editingInvoice:window._editingPurchaseInvoice||null}:null;
 return {fields,rows,modes,context};
}
function restore(route,snapshot){
 if(!snapshot||!routes().some(r=>r.key===route.key))return;
 const panel=$(route.panel);if(!panel)return;
 if(route.key==='penjualan:kasir'&&snapshot.context){window._editingSaleInvoice=snapshot.context.editingInvoice;window.activePulledOrderMeta=snapshot.context.pulledOrder;if(['eceran','grosir'].includes(snapshot.context.tariff))window.setModeKasir?.(snapshot.context.tariff);}
 if(route.key==='pembelian:form'&&snapshot.context)window._editingPurchaseInvoice=snapshot.context.editingInvoice;
 if(route.key==='penjualan:kasir'&&snapshot.context&&['tunai','bca','qris','tempo'].includes(snapshot.context.payment))window.setMetodeBayarKasir?.(snapshot.context.payment);
 for(const row of snapshot.rows||[]){const target=$(row.id);if(!target||!panel.contains(target))continue;target.innerHTML=safeRowMarkup(row.html);[...target.querySelectorAll('input,select,textarea')].forEach((e,i)=>{if(row.values[i]){e.value=row.values[i].value;e.checked=row.values[i].checked;}});}
 for(const f of snapshot.fields||[]){const e=$(f.id);if(e&&panel.contains(e)){e.value=f.value;e.checked=f.checked;}}
 for(const mode of snapshot.modes||[]){const e=$(mode.id);if(e&&panel.contains(e)&&e.classList.contains('hidden')!==mode.hidden)e.classList.toggle('hidden',mode.hidden);}
 if(route.key==='penjualan:kasir')window.hitungTotalGridJual?.();
 if(route.key==='pembelian:form')window.hitungTotalGridBeli?.();
 if(route.key==='persediaan:opname')window.recalculateAllOpnameTotals?.();
}
function persist(){if(!identity)return;try{saveWorkspaceSession(identity,{tabs:window._openTabs||[],active:window._activeOpenTabId,route:routeNow()||lastRoute});}catch{notice('Penyimpanan draf sesi penuh atau tidak tersedia. Draf tetap tersedia selama halaman ini terbuka.');}}
function checkpoint(){
 const tab=window._openTabs?.find(t=>t.id===window._activeOpenTabId),route=routeNow()||lastRoute;
 if(tab&&route?.key===tab.routeKey)tab.trPresentationDraft=capture(route);
 persist();
}
function replaceURL(route,push=false){
 if(!route)return;const url=new URL(location.href);if(url.searchParams.get('tab')===route.module&&url.searchParams.get('sub')===route.sub)return;
 url.searchParams.set('tab',route.module);url.searchParams.set('sub',route.sub);history[push?'pushState':'replaceState']({tab:route.module,sub:route.sub},'',url);
}
function apply(route){
 if(!route)return;busy=true;
 try{if(window.appState.activeRibbon!==route.module)originals.switchRibbonTab(route.module);const group=routeGroups[route.module];if(group.controller)originals[group.controller]?.(route.sub);lastRoute=route;}
 finally{busy=false;}
}
function permitted(module,sub){return resolveRoute(routes(),module,sub,role());}
function finishClose(id){originals.closeOpenWorkspaceTab(id);syncRoleNavigation();const tab=window._openTabs?.find(t=>t.id===window._activeOpenTabId),route=currentAuthorizedRoute();if(tab&&route?.key===tab.routeKey)restore(route,tab.trPresentationDraft);persist();}
export function currentAuthorizedRoute(){const current=routeNow();return current&&routes().some(r=>r.key===current.key)?current:lastRoute&&routes().find(r=>r.key===lastRoute.key)||null;}
export function openAuthorizedRoute(module,sub,{register=true,push=true}={}){
 syncRoleNavigation();const target=permitted(module,sub);if(!target)return false;
 clearNotice();
 const existing=window._openTabs?.find(t=>t.routeKey===target.key);
 if(existing){window.selectOpenWorkspaceTab(existing.id);replaceURL(target,push);return true;}
 // Normal navigation must remain available at the native eight-tab threshold.
 // Its private create operation evicts an existing tab at that threshold, so use
 // the same supplemental registration used for report routes without invoking it.
 const button=$(target.button),usePresentationRegistration=!button||(window._openTabs?.length||0)>=8;
 checkpoint();apply(target);
 // Register with the original MDI capture listener, using the authorized destination.
 if(register&&!usePresentationRegistration)button.click();
 if(register&&usePresentationRegistration)registerPresentationWorkspace(target);
 const active=window._openTabs?.find(t=>t.id===window._activeOpenTabId);if(active&&!active.trInitialDraft)active.trInitialDraft=capture(target);
 replaceURL(target,push);return true;
}
export function openAdditionalWorkspace(){
 const target=currentAuthorizedRoute();if(!target||!$(target.button))return;
 if((window._openTabs?.length||0)>=8){notice('Untuk membuka salinan tambahan, tutup satu ruang kerja. Menu utama tetap dapat digunakan dan draf yang ada tetap tersimpan.');return;}
 checkpoint();additional=true;try{$(target.button).click();}finally{additional=false;}
}
function suspend(){
 if(!identity)return;checkpoint();sessions.set(identity,{tabs:window._openTabs||[],active:window._activeOpenTabId,route:routeNow()||lastRoute});
 // Quarantine the shared DOM as well as the tab list. Invoke original fresh-document
 // actions; the old account's operational drafts were captured above, never submitted.
 window.bukaFormPenjualanBaru?.();window.setMetodeBayarKasir?.('tunai');window.bukaFormPembelianBaru?.();
 for(const [key,snapshot]of initialPanels){const route=allRoutes().find(r=>r.key===key),panel=$(route?.panel);if(!panel)continue;for(const tbody of panel.querySelectorAll('tbody'))if(tbody.querySelector('input,select,textarea'))tbody.replaceChildren();for(const f of snapshot.fields){const e=$(f.id);if(e){e.value=f.value;e.checked=f.checked;}}}
 window.toggleOpnameSubMode?.('riwayat');
 window._openTabs=[];window._activeOpenTabId=null;identity='';lastRoute=null;
 pendingClose=null;for(const modal of document.querySelectorAll('[id^="modal-"]'))if(!modal.classList.contains('hidden'))modal.classList.add('hidden');
 const status=$('tr-route-status');if(status){status.hidden=true;status.textContent='';}
 const bar=$('app-open-tabs-bar');if(bar){bar.replaceChildren();if(!bar.classList.contains('hidden'))bar.classList.add('hidden');}
}
function bindSession(){
 const user=window.appState?.currentUser||{};const key=String(user.id||user.username||'')+':'+role();if(key===identity)return;
 suspend();identity=key;const allowed=new Set(routes().map(r=>r.key)),saved=sessions.get(key)||loadWorkspaceSession(key,allowed);
 if(saved){window._openTabs=saved.tabs.filter(t=>allowed.has(t.routeKey));window._activeOpenTabId=window._openTabs.find(t=>t.id===saved.active)?.id||null;}
 else {window._openTabs=[];window._activeOpenTabId=null;}
 const status=$('tr-route-status');if(status){status.hidden=true;status.textContent='';}
 const desired=pendingRoute||saved?.route;pendingRoute=null;const target=permitted(desired?.module,desired?.sub);if(target){apply(target);const active=window._openTabs.find(t=>t.id===window._activeOpenTabId);if(active)restore(target,active.trPresentationDraft);replaceURL(target);}
}
export function syncRoleNavigation(){
 if(busy)return;
 if(role()==='login')suspend();else bindSession();
 const permittedRoutes=routes(),allowedKeys=new Set(permittedRoutes.map(r=>r.key));
 if(identity){const invalid=(window._openTabs||[]).filter(t=>!allowedKeys.has(t.routeKey));if(invalid.length){quarantined.set(identity,[...(quarantined.get(identity)||[]),...invalid]);window._openTabs=window._openTabs.filter(t=>allowedKeys.has(t.routeKey));if(invalid.some(t=>t.id===window._activeOpenTabId))window._activeOpenTabId=null;notice('Ruang kerja yang tidak lagi diizinkan telah dipisahkan dari sesi aktif.');}}
 // A hidden menu is not a route guard. Mark every content boundary independently,
 // and reject direct public calls/restored tabs before invoking legacy navigation.
 for(const route of allRoutes()){
  const panel=$(route.panel);if(!panel)continue;const allowed=allowedKeys.has(route.key);panel.dataset.trAuthorized=String(allowed);panel.inert=!allowed;
  if(!allowed&&!panel.classList.contains('hidden'))panel.classList.add('hidden');
 }
 for(const [module,group]of Object.entries(routeGroups)){
  const canEnter=permittedRoutes.some(r=>r.module===module),panel=$('content-tab-'+module),button=$('rtab-'+module);
  if(panel){panel.dataset.trAuthorized=String(canEnter);panel.inert=!canEnter;}
  if(button){button.hidden=!canEnter;button.setAttribute('aria-disabled',String(!canEnter));}
 }
 if(role()!=='login'){
  const current=routeNow(),target=current&&allowedKeys.has(current.key)?current:permitted(window.appState.activeRibbon,current?.sub);
  if(target&&(!current||current.key!==target.key)){apply(target);replaceURL(target);}
  if(target)lastRoute=target;
  if(target&&!(window._openTabs?.length)){const snapshot=capture(target),tab={id:'tab_role_'+Date.now(),routeKey:target.key,label:target.label,seq:1,draft:null,trPresentationDraft:snapshot,trInitialDraft:snapshot};window._openTabs=[tab];window._activeOpenTabId=tab.id;}
  let active=window._openTabs?.find(t=>t.id===window._activeOpenTabId);
  if(target&&active?.routeKey!==target.key){const existing=window._openTabs?.find(t=>t.routeKey===target.key);if(existing){window._activeOpenTabId=existing.id;active=existing;}else{active=registerPresentationWorkspace(target);}}
  if(active&&target?.key===active.routeKey&&!active.trInitialDraft)active.trInitialDraft=capture(target);
  if(active&&!allowedKeys.has(active.routeKey)){window._activeOpenTabId=null;notice('Ruang kerja lama tidak dibuka karena izin pengguna saat ini telah berubah.');}
 }
 const selected=currentAuthorizedRoute();
 if(selected){window.AppRouter.activeTab=selected.module;window.AppRouter.activeSub=selected.sub;
  for(const route of permittedRoutes){const b=$(route.button);if(!b)continue;b.setAttribute('aria-current',route.key===selected.key?'page':'false');const on=route.key===selected.key;if(b.classList.contains('sub-btn-active')!==on)b.classList.toggle('sub-btn-active',on);}
  const title=$('tr-page-title'),crumb=$('tr-breadcrumb');if(title&&title.textContent!==selected.label)title.textContent=selected.label;const label=routeGroups[selected.module].label+' / '+selected.label;if(crumb&&crumb.textContent!==label)crumb.textContent=label;
 }
 const canHpp=role()==='admin'||window.hasMatrixPerm?.('mat-m-hpp')===true;
 for(const table of document.querySelectorAll('#app-content table')){
  const heads=[...table.querySelectorAll('thead tr:first-child>th')];const blocked=heads.map((h,i)=>/HPP|harga pokok|modal beli|total selisih.*Rp|nilai aset/i.test(h.textContent)?i:-1).filter(i=>i>=0);
  for(const index of blocked){heads[index].dataset.trSensitive=canHpp?'allowed':'blocked';for(const row of table.tBodies)for(const tr of row.rows)if(tr.cells.length===heads.length)tr.cells[index].dataset.trSensitive=canHpp?'allowed':'blocked';}
 }
 const financial=$('so-total-nom-txt');if(financial?.parentElement)financial.parentElement.dataset.trSensitive=canHpp?'allowed':'blocked';
 const help=$('so-container-form')?.querySelector('p');if(help){const value=canHpp?'Isi jumlah fisik barang. Sistem menghitung selisih jumlah dan nilai berdasarkan harga pokok.':'Isi jumlah fisik barang yang dihitung. Periksa selisih jumlah sebelum menyimpan.';if(help.textContent!==value)help.textContent=value;}
}
export function installRoleNavigation(){
 for(const name of ['switchRibbonTab',...Object.values(routeGroups).map(g=>g.controller).filter(Boolean),'setMainRole','selectOpenWorkspaceTab','closeOpenWorkspaceTab'])originals[name]=window[name];
 for(const route of allRoutes().filter(r=>r.module==='persediaan'))initialPanels.set(route.key,capture(route));
 const status=document.createElement('div');status.id='tr-route-status';status.className='tr-route-status';status.hidden=true;status.setAttribute('role','status');status.setAttribute('aria-live','polite');$('app-content').prepend(status);
 const params=new URLSearchParams(location.search);if(params.has('tab'))pendingRoute={module:params.get('tab'),sub:params.get('sub')};
 window.switchRibbonTab=module=>{if(busy)return originals.switchRibbonTab(module);if(role()==='login')return;checkpoint();const route=permitted(module);apply(route);replaceURL(route);};
 for(const [module,group]of Object.entries(routeGroups))if(group.controller)window[group.controller]=sub=>{
  if(busy)return originals[group.controller](sub);if(role()==='login')return;const requested=sub==='role'&&module==='admin-sys'?'user':sub,target=permitted(module,requested);if(!target)return;
  if(target.module!==module||target.sub!==requested)notice('Halaman tersebut tidak tersedia untuk izin akun ini. Ruang kerja yang diizinkan dibuka.');
  checkpoint();apply(target);replaceURL(target);
 };
 window.setMainRole=value=>{if(value==='login')suspend();const result=originals.setMainRole(value);syncRoleNavigation();return result;};
 window.selectOpenWorkspaceTab=id=>{
  syncRoleNavigation();const tab=window._openTabs?.find(t=>t.id===id),target=routes().find(r=>r.key===tab?.routeKey);if(!target){notice('Ruang kerja tidak tersedia untuk akun atau izin saat ini.');return;}
  clearNotice();
  checkpoint();if(window._activeOpenTabId!==id)originals.selectOpenWorkspaceTab(id);apply(target);restore(target,tab.trPresentationDraft);replaceURL(target);
 };
 window.closeOpenWorkspaceTab=id=>{
  checkpoint();const tab=window._openTabs?.find(t=>t.id===id);if(!tab)return;
  const editable=/:(kasir|form|saldo-awal|opname|transfer|pecah|keluar-masuk)$/.test(tab.routeKey),snapshot=tab.trPresentationDraft;
  if(editable&&snapshot&&(snapshot.rows.length||JSON.stringify(snapshot)!==JSON.stringify(tab.trInitialDraft))){pendingClose=id;$('modal-tr-close-workspace').classList.remove('hidden');return;}
  finishClose(id);
 };
 const close=document.createElement('div');close.id='modal-tr-close-workspace';close.className='hidden fixed';close.setAttribute('role','dialog');close.setAttribute('aria-modal','true');close.setAttribute('aria-labelledby','tr-close-workspace-title');close.dataset.trInitialFocus='#tr-close-workspace-cancel';close.innerHTML='<section class="tr-dialog-panel" data-tr-dialog-size="confirm"><header><h2 id="tr-close-workspace-title">Tutup ruang kerja ini?</h2></header><p>Draf yang belum disimpan di ruang kerja ini akan ditutup. Ruang kerja lainnya tetap tersedia.</p><footer><button type="button" id="tr-close-workspace-cancel">Kembali ke draf</button><button type="button" id="tr-close-workspace-confirm" class="tr-action-danger">Tutup ruang kerja</button></footer></section>';document.body.append(close);
 $('tr-close-workspace-cancel').addEventListener('click',()=>{close.classList.add('hidden');pendingClose=null;});
 $('tr-close-workspace-confirm').addEventListener('click',()=>{const id=pendingClose;pendingClose=null;close.classList.add('hidden');if(id)finishClose(id);});
 close.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();$('tr-close-workspace-cancel').click();}});
 window.AppRouter.navigate=(module,sub,updateHistory=true)=>{
  if(role()==='login'){if(new URLSearchParams(location.search).has('tab'))pendingRoute={module,sub};return;}
  openAuthorizedRoute(module,sub,{register:true,push:updateHistory});
 };
 window.addEventListener('click',e=>{
  if(role()!=='login')checkpoint();
  const button=e.target.closest('#app-ribbon-nav button[id^="rtab-"],#subtoolbar-container button[id^="sbtn-"]');if(!button||busy||additional)return;
  syncRoleNavigation();if(role()==='login')return;
  if(button.id.startsWith('rtab-')){e.preventDefault();e.stopImmediatePropagation();const module=button.id.slice(5),current=currentAuthorizedRoute();openAuthorizedRoute(module,current?.module===module?current.sub:undefined);return;}
  const requested=allRoutes().find(r=>r.button===button.id);if(!requested)return;
  if(!routes().some(r=>r.key===requested.key)){e.preventDefault();e.stopImmediatePropagation();notice('Akses halaman ini tidak diizinkan.');return;}
  const existing=window._openTabs?.find(t=>t.routeKey===requested.key);
  if(existing){e.preventDefault();e.stopImmediatePropagation();window.selectOpenWorkspaceTab(existing.id);return;}
  if((window._openTabs?.length||0)>=8){e.preventDefault();e.stopImmediatePropagation();openAuthorizedRoute(requested.module,requested.sub);return;}
  checkpoint();lastRoute=requested;
 },true);
 document.addEventListener('input',()=>{checkpoint();});document.addEventListener('change',()=>{checkpoint();});document.addEventListener('click',()=>queueMicrotask(checkpoint));window.addEventListener('pagehide',checkpoint);
 syncRoleNavigation();
}
