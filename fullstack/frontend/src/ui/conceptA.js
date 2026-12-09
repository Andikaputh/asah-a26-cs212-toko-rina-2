/** Presentation only. Legacy services own authorization, prices, quantities, payments and sync. */
import {uiIcon,actionIconName} from '../components/ui/icons.js';
import {mountCashier,refreshCashier,handleCashierKey} from './cashierWorkspace.js';
import {mountNavigation,refreshNavigation} from './navigation.js';
import {mountMasterDetail,refreshMasterDetail} from './masterDetail.js';
import {mountReportCenter,refreshReportCenter} from './reportCenter.js';
import {mountRecorderComposer,refreshRecorderComposer} from './recorderComposer.js';
import {mountOperationalWorkspaces,refreshOperationalWorkspaces} from './operationalWorkspaces.js';
import {mountIncomingOrders,refreshIncomingOrders} from './incomingOrders.js';
import {mountContactWorkspaces,refreshContactWorkspaces} from './contactWorkspaces.js';
import {permit} from './workspaceUtils.js';
import {installRoleNavigation,syncRoleNavigation} from './roleNavigation.js';
import {refreshDialogPresentation} from './dialogs.js';
import {mountUserWorkspace,refreshUserWorkspace} from './userWorkspace.js';
const $=id=>document.getElementById(id);
const modules={master:'Master Data',pembelian:'Pembelian',penjualan:'Penjualan & Kasir',persediaan:'Persediaan',dashboard:'Ringkasan toko',laporan:'Laporan', 'admin-sys':'Pengaturan'};
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'Rp '+Number(n||0).toLocaleString('id-ID');
function text(el,value){if(el&&el.textContent!==String(value))el.textContent=String(value);}
function visible(el){if(!el||el.closest('.hidden')||!el.getClientRects().length)return false;for(let parent=el.parentElement;parent;parent=parent.parentElement)if(parent.matches('details:not([open])')&&!parent.querySelector(':scope > summary')?.contains(el))return false;return true;}
function owned(id,tag='div'){let el=$(id);if(!el){el=document.createElement(tag);el.id=id;el.dataset.trUi='';}return el;}
let dashboardKey='',frame=0;
const labeled=new WeakSet(),seenText=new WeakSet();
let lastRole='',modalStack=[],menuFocus=null;
const modalInert=new Map();

function mountShell(){
 const header=$('app-header-bar'),content=$('app-content');if(!header||!content)return;
 const controls=header.lastElementChild,technical=header.firstElementChild;
 const bar=owned('tr-header-context');bar.innerHTML=`<button type="button" id="tr-menu-toggle" aria-controls="app-ribbon-nav" aria-expanded="false" aria-label="Buka navigasi">${uiIcon('menu')}</button><span data-tr-store></span><span class="tr-breadcrumb-separator">/</span><span id="tr-breadcrumb"></span>`;
 header.prepend(bar);
 const tools=owned('tr-header-tools','details');tools.innerHTML=`<summary>${uiIcon('settings')}<span>Koneksi & alat</span></summary><div id="tr-tools-content"></div>`;
 controls.append(tools);$('tr-tools-content').append(technical);
 const zoom=$('header-zoom-pct')?.parentElement;if(zoom)$('tr-tools-content').append(zoom);
 if($('btn-theme-toggle'))$('tr-tools-content').append($('btn-theme-toggle'));
 const connection=owned('tr-connection','button');connection.type='button';connection.setAttribute('aria-label','Lihat koneksi dan sinkronisasi');connection.innerHTML=uiIcon('wifi')+'<span></span>';controls.prepend(connection);
 const page=owned('tr-page-heading','header');page.innerHTML='<div><p id="tr-page-context"></p><h1 id="tr-page-title"></h1></div><p id="tr-page-description"></p>';content.prepend(page);
 const skip=document.createElement('a');skip.href='#app-content';skip.className='tr-skip';skip.textContent='Lewati navigasi';document.body.prepend(skip);content.tabIndex=-1;
 const shade=owned('tr-menu-shade','button');shade.type='button';shade.setAttribute('aria-label','Tutup navigasi');document.body.append(shade);
 $('tr-menu-toggle').addEventListener('click',()=>toggleMenu(!document.body.classList.contains('tr-menu-open')));
 shade.addEventListener('click',()=>toggleMenu(false));
 connection.addEventListener('click',()=>{tools.open=!tools.open;if(tools.open)tools.querySelector('button')?.focus();});
 $('app-ribbon-nav').addEventListener('click',e=>{if(e.target.closest('button[id^="rtab-"]'))toggleMenu(false);});
}
function toggleMenu(open){
 menuFocus=open?document.activeElement:menuFocus;document.body.classList.toggle('tr-menu-open',open);$('tr-menu-toggle')?.setAttribute('aria-expanded',String(open));
 const nav=$('app-ribbon-nav');if(nav)nav.inert=innerWidth<700&&!open;
 if(open)nav?.querySelector('button:not(.hidden):not([style*="display: none"])')?.focus();else if(menuFocus?.isConnected)menuFocus.focus();
}
function mountRecorder(){
 const role=$('role-view-pencatat'),draft=$('pencatat-content-nota');if(!role||!draft)return;
 role.classList.add('tr-recorder');const finance=$('p-nota-total-txt')?.parentElement?.parentElement;const footer=finance?.parentElement;
 const action=$('role-view-pencatat')?.querySelector('button[onclick="kirimNotaSales()"]')?.parentElement;
 if(finance&&footer&&action){
  const totalRow=$('p-nota-total-txt').parentElement;const cashDetails=owned('tr-recorder-payment','details');cashDetails.innerHTML='<summary>Pembayaran & jatuh tempo '+uiIcon('down')+'</summary>';
  const controls=document.createElement('div');controls.className='tr-recorder-payment-fields';for(const el of [...finance.children])if(el!==totalRow)controls.append(el);
  cashDetails.append(controls);finance.append(cashDetails);
  const bar=owned('tr-recorder-actions','footer');bar.append(totalRow,action);footer.append(bar);
 }
 const catalog=$('pencatat-content-stok');const review=owned('tr-recorder-review','button');review.type='button';review.innerHTML=uiIcon('file')+'<span>Periksa draf</span><strong id="tr-recorder-review-total"></strong>'+uiIcon('arrow');review.addEventListener('click',()=>window.switchPencatatSubTab('nota'));catalog?.append(review);
 const outbox=owned('tr-recorder-outbox','div');outbox.setAttribute('role','status');outbox.setAttribute('aria-live','polite');role.children[0]?.append(outbox);
}
function mountDashboard(){
 const panel=$('subview-dash-overview');if(!panel)return;panel.classList.add('tr-dashboard');
 $('dash-omzet-val')?.parentElement?.parentElement?.classList.add('tr-dashboard-metrics');
 const originalChart=$('dash-chart-container')?.parentElement;originalChart?.classList.add('tr-dashboard-graph');
 const split=owned('tr-dashboard-split');if(originalChart){originalChart.before(split);split.append(originalChart);}
 const attention=owned('tr-dashboard-attention','aside');attention.innerHTML=`<h2>Perlu ditindaklanjuti</h2><p>Prioritas operasional toko</p><button type="button" data-tr-low-stock>${uiIcon('alert')}<span><strong id="tr-low-stock-count"></strong><small>Periksa batas minimum persediaan</small></span>${uiIcon('arrow')}</button><button type="button" data-tr-queue>${uiIcon('file')}<span><strong id="tr-queue-count"></strong><small>Pesanan pencatat yang belum ditarik</small></span>${uiIcon('arrow')}</button><div class="tr-attention-note">Angka berasal dari keadaan aplikasi saat ini.</div>`;split.append(attention);
 attention.querySelector('[data-tr-low-stock]').addEventListener('click',()=>window.bukaModalPeringatanStokMin());
 attention.querySelector('[data-tr-queue]').addEventListener('click',()=>{const nav=$('rtab-penjualan');if(!visible(nav))return;nav.click();const sub=$('sbtn-p-antrean');if(visible(sub))sub.click();});
 const chart=owned('tr-live-chart');originalChart?.insertBefore(chart,$('dash-chart-container'));
 const recent=owned('tr-recent-transactions','section');recent.innerHTML='<header><h2>Transaksi terbaru</h2><button type="button" id="tr-view-sales">Buka daftar penjualan '+uiIcon('arrow')+'</button></header><div id="tr-recent-table" class="tr-table-scroll"></div>';panel.append(recent);
 $('tr-view-sales').addEventListener('click',()=>{const nav=$('rtab-penjualan');if(visible(nav)){nav.click();const sub=$('sbtn-p-daftar');if(visible(sub))sub.click();}});
}
function renderDashboard(){
 const canRevenue=permit('mat-d-omzet'),canProfit=permit('mat-d-laba');
 for(const id of ['dash-hpp-val','dash-beban-val','dash-laba-val']){const tile=$(id)?.parentElement;if(tile)tile.hidden=!canProfit;}
 for(const id of ['tr-live-chart','tr-recent-transactions'])if($(id))$(id).hidden=!canRevenue;
 const low=Array.isArray(window.lowStockItems)?window.lowStockItems:[];
 const queue=window.recentSalesOrders&&typeof window.recentSalesOrders==='object'?Object.keys(window.recentSalesOrders).length:0;
 text($('tr-low-stock-count'),`${low.length} barang mencapai stok minimum`);text($('tr-queue-count'),`${queue} pesanan menunggu`);
 const canSales=visible($('rtab-penjualan'));for(const el of document.querySelectorAll('[data-tr-queue],#tr-view-sales'))el.hidden=!canSales;
 const all=Array.isArray(window.cachedTransactions)?window.cachedTransactions:[];
 const tx=all.filter(t=>!['RETURNED','RETUR','VOID','CANCELLED'].includes(String(t.status||'').toUpperCase()));
 const key=JSON.stringify(tx);if(key===dashboardKey)return;dashboardKey=key;
 const sorted=[...tx].sort((a,b)=>String(b.created_at||b.date||'').localeCompare(String(a.created_at||a.date||'')));
 const table=$('tr-recent-table');if(table)table.innerHTML=sorted.length?'<table><caption class="tr-sr-only">Transaksi terbaru dari data aplikasi</caption><thead><tr><th>Nota / waktu</th><th>Pelanggan</th><th>Metode</th><th class="text-right">Total</th><th>Status</th></tr></thead><tbody>'+sorted.slice(0,6).map(t=>`<tr><td><strong>${escape(t.invoice_no||t.id)}</strong><small>${escape(t.created_at||t.date||'')}</small></td><td>${escape(t.customer_name||t.customer_id||'—')}</td><td>${escape(t.payment_method||'—')}</td><td class="text-right">${money(t.grand_total)}</td><td>${escape(t.status||'—')}</td></tr>`).join('')+'</tbody></table>':'<div class="tr-empty">'+uiIcon('file')+'<h3>Belum ada transaksi</h3><p>Nota yang tersimpan akan muncul di sini.</p></div>';
 // Supplemental display groups actual stored notes by date; the existing HPP/profit renderer is untouched.
 const groups=new Map();for(const t of tx){const d=String(t.created_at||t.date||'').slice(0,10)||'Tanpa tanggal';groups.set(d,(groups.get(d)||0)+Number(t.grand_total||0));}
 const values=[...groups.entries()].sort(([a],[b])=>a.localeCompare(b)).slice(-7),max=Math.max(1,...values.map(([,n])=>n));
 const chart=$('tr-live-chart');if(chart)chart.innerHTML=values.length?'<div class="tr-chart-bars" role="img" aria-label="Penjualan per tanggal dari nota tersimpan">'+values.map(([d,n])=>`<div><span>${money(n)}</span><i style="height:${Math.max(2,n/max*130)}px"></i><small>${escape(d)}</small></div>`).join('')+'</div>':'';
}
function normalizeIcons(root){
 for(const heading of root.querySelectorAll?.('#app-content h3')||[]){const parent=heading.parentElement;for(const icon of parent.children){if(icon===heading||icon.tagName!=='SPAN'||icon.querySelector('button,input,select,svg')||!/^\s*[\p{Extended_Pictographic}\uFE0F\u200D]+\s*$/u.test(icon.textContent))continue;const name=actionIconName(heading.textContent)||(/stok|persediaan|barang/i.test(heading.textContent)?'box':'file');icon.innerHTML=uiIcon(name);}}
 const targets=root.matches?.('button,h1,h2,h3,h4,label,p')?[root]:[...root.querySelectorAll?.('button,h1,h2,h3,h4,label,p')||[]];
 for(const el of targets){
  if(el.dataset.trUi!==undefined||el.closest('.tr-product,svg,option,select'))continue;
  const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){if(seenText.has(node)||node.parentElement?.closest('svg,select,option'))continue;seenText.add(node);
   const original=node.nodeValue;const value=original.replace(/\s*\([^)]*F-POS26[^)]*\)/gi,'').replace(/\bF-POS26\b/gi,'').replace(/\bSQLite\b/g,'sistem');if(value!==original)node.nodeValue=value;if(!/[\p{Extended_Pictographic}✕❌✅➕✏]/u.test(value))continue;
   const clean=value.replace(/[\p{Extended_Pictographic}\uFE0F\u200D✕➕✏]/gu,'').trim();
   const name=actionIconName(clean,el.getAttribute('onclick')||'')||(/stok|persediaan|barang/i.test(clean)?'box':/tanggal|riwayat|waktu/i.test(clean)?'clock':/peringatan/i.test(clean)?'alert':null);
   const span=document.createElement('span');span.className='tr-inline-icon';span.innerHTML=name?uiIcon(name):'';const rest=document.createTextNode(clean?' '+clean+' ':' ');node.replaceWith(span,rest);seenText.add(rest);
   if(!el.textContent.trim()&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',el.title||(/togglePassword/.test(el.getAttribute('onclick')||'')?'Tampilkan atau sembunyikan password':/tutup|close|hapus/i.test(el.getAttribute('onclick')||'')?'Tutup':'Kontrol tambahan'));
  }
  if(el.matches('button')&&!el.closest('[data-tr-category],#tr-report-categories,.tr-composer-tabs')){
   const name=actionIconName(el.textContent||el.title,el.getAttribute('onclick')||''),svg=el.querySelector('svg.tr-icon');
   if(name&&svg&&svg.dataset.trIcon!==name)svg.outerHTML=uiIcon(name);
  }
 }
}
function labelControls(root){
 for(const input of root.querySelectorAll?.('input:not([type="hidden"]),select,textarea')||[]){
  if(labeled.has(input))continue;labeled.add(input);if(input.getAttribute('aria-label')||input.labels?.length)continue;
  const parent=input.parentElement;let label=parent?.querySelector(':scope > label');
  if(!label&&parent?.parentElement?.querySelectorAll('input,select,textarea').length===1)label=parent.parentElement.querySelector(':scope > label');
  if(label&&input.id){label.htmlFor=input.id;continue;}
  const cell=input.closest('td'),row=input.closest('tr');let name;
  if(cell&&row){const index=[...row.cells].indexOf(cell);name=input.closest('table')?.querySelector('thead tr')?.children[index]?.textContent?.trim();if(name)name+=' — '+(row.dataset.nama||row.cells[2]?.textContent||'baris transaksi').trim();}
  name=name||input.title||input.placeholder||input.id?.replace(/[-_]/g,' ')||'Nilai';input.setAttribute('aria-label',name);
 }
 for(const button of root.querySelectorAll?.('button')||[]){if(!button.getAttribute('aria-label')&&!button.textContent.trim())button.setAttribute('aria-label',button.title||'Tutup');}
}
function refresh(){
 frame=0;syncRoleNavigation();const state=window.appState||{},role=state.role||'login',module=state.activeRibbon||'master';
 document.body.dataset.trRole=role;document.body.dataset.trModule=module;
 const inPos=module==='penjualan'&&!$('subview-pj-kasir')?.classList.contains('hidden');document.body.dataset.trView=inPos?'pos':'standard';
 const user=state.currentUser||{},name=user.nama||user.name||user.username||$('header-user-name')?.textContent||'';
 const initials=name.split(/\s+/).slice(0,2).map(n=>n[0]||'').join('').toUpperCase();
 for(const el of document.querySelectorAll('[data-tr-user]'))text(el,name);
 for(const el of document.querySelectorAll('[data-tr-initials]'))text(el,initials);text($('header-user-avatar'),initials);
 for(const el of document.querySelectorAll('[data-tr-role-label]'))text(el,role==='admin'?'Administrator':role==='kasir'?'Kasir':'Pencatat');
 const store=$('cfg-toko-nama')?.value||'Toko Rina 2';for(const el of document.querySelectorAll('[data-tr-store]'))text(el,store);
 text($('tr-page-context'),new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date()));
 text($('tr-page-description'),module==='dashboard'?'Ringkasan transaksi dan prioritas operasional.':module==='admin-sys'&&!$('subview-sys-user').classList.contains('hidden')?'Kelola akun staf, persetujuan, dan izin per kelompok.':'');
 const live=window.localSocket?.readyState===1;const connection=$('tr-connection');if(connection){text(connection.querySelector('span'),live?'Sinkronisasi tersambung':'Sinkronisasi belum aktif');connection.dataset.connected=String(live);}
 let count=0;try{const outbox=JSON.parse(localStorage.getItem('pos_pencatat_outbox')||'[]');count=Array.isArray(outbox)?outbox.length:0;}catch{/* Native outbox controller remains authoritative. */}
 text($('tr-recorder-outbox'),count?`${count} pesanan menunggu sinkronisasi`:'Tidak ada pesanan dalam outbox');text($('tr-recorder-review-total'),$('p-nota-total-txt')?.textContent||'');
 const scale=Math.max(.8,Math.min(1.6,Number(localStorage.getItem('pos_ui_zoom_pct')||100)/100));if(document.documentElement.style.getPropertyValue('--tr-ui-scale')!==String(scale))document.documentElement.style.setProperty('--tr-ui-scale',String(scale));
 for(const [key] of Object.entries(modules)){const nav=$('rtab-'+key);if(!nav)continue;if(key===module){if(nav.getAttribute('aria-current')!=='page')nav.setAttribute('aria-current','page');}else if(nav.hasAttribute('aria-current'))nav.removeAttribute('aria-current');}
 const nav=$('app-ribbon-nav');if(nav)nav.inert=innerWidth<700&&!document.body.classList.contains('tr-menu-open');
 const pos=$('tr-pos-layout');if(pos&&visible(pos)){const top=Math.max(160,pos.getBoundingClientRect().top+scrollY);const value=top+'px';if(document.documentElement.style.getPropertyValue('--tr-pos-top')!==value)document.documentElement.style.setProperty('--tr-pos-top',value);}
 if(role!==lastRole){lastRole=role;toggleMenu(false);}
 refreshNavigation();refreshOperationalWorkspaces();refreshUserWorkspace();refreshCashier();refreshMasterDetail();refreshReportCenter();refreshRecorderComposer();refreshIncomingOrders();refreshContactWorkspaces();renderDashboard();normalizeIcons(document.body);labelControls(document.body);reconcileDialogs();
}
function schedule(){if(!frame){frame=1;queueMicrotask(refresh);}}
function reconcileDialogs(){
 refreshDialogPresentation();
 const panels=[...document.querySelectorAll('[id^="modal-"],#offline-internet-lock-overlay,#tr-master-detail[aria-modal="true"]')].filter(el=>visible(el)&&getComputedStyle(el).position==='fixed').sort((a,b)=>Number(getComputedStyle(a).zIndex||0)-Number(getComputedStyle(b).zIndex||0));
 if(document.body.classList.contains('tr-dialog-open')!==(panels.length>0))document.body.classList.toggle('tr-dialog-open',panels.length>0);
 for(const [el,value] of modalInert)el.inert=value;modalInert.clear();
 const nav=$('app-ribbon-nav');if(nav)nav.inert=innerWidth<700&&!document.body.classList.contains('tr-menu-open');
 let branch=panels.at(-1);while(branch&&branch!==document.body){for(const sibling of branch.parentElement?.children||[]){if(sibling!==branch&&!['SCRIPT','STYLE','LINK'].includes(sibling.tagName)){modalInert.set(sibling,sibling.inert);sibling.inert=true;}}branch=branch.parentElement;}
 for(const el of panels){if(!modalStack.some(x=>x.el===el)){const title=el.querySelector('h1,h2,h3,h4');if(!el.hasAttribute('role'))el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');if(title&&!el.hasAttribute('aria-label')&&!el.hasAttribute('aria-labelledby'))el.setAttribute('aria-label',title.textContent.trim());modalStack.push({el,previous:el.__trReturnFocus||document.activeElement});const first=el.querySelector(el.dataset.trInitialFocus||'button,input,select,textarea,[tabindex]');first?.focus();}}
 for(const old of modalStack.filter(x=>!panels.includes(x.el))){if(old.previous?.isConnected&&visible(old.previous)&&!old.previous.disabled)old.previous.focus();else if(!panels.length&&document.body.dataset.trView==='pos')$('pj-barcode-input')?.focus();}modalStack=modalStack.filter(x=>panels.includes(x.el));
}
function keydown(event){
 const modal=modalStack.at(-1)?.el;
 if((!modal||modal.id==='modal-tr-payment')&&handleCashierKey(event))return;
 if(event.key==='Escape'&&document.body.classList.contains('tr-menu-open')){event.preventDefault();toggleMenu(false);return;}
 if(!modal)return;
 if(event.key==='Escape'&&modal.id==='modal-duplicate-tab-prompt'){event.preventDefault();$('dup-tab-btn-cancel')?.click();return;}
 const controls=[...modal.querySelectorAll('button,input,select,textarea,a[href],[tabindex]')].filter(e=>visible(e)&&!e.disabled&&e.tabIndex>=0);
 if(event.key==='Tab'&&controls.length){const first=controls[0],last=controls.at(-1);if(event.shiftKey&&(document.activeElement===first||!modal.contains(document.activeElement))){event.preventDefault();last.focus();}else if(!event.shiftKey&&(document.activeElement===last||!modal.contains(document.activeElement))){event.preventDefault();first.focus();}}
 // Existing close handlers own cleanup. Do not force-hide business dialogs or replace native confirmations.
 if(event.key==='Escape'&&!event.defaultPrevented){const close=[...modal.querySelectorAll('button[onclick]')].find(b=>/tutupModal|close.*Modal|tutup.*Modal/i.test(b.getAttribute('onclick'))&&/^(tutup|close|✕|×|x|kembali)/i.test((b.getAttribute('aria-label')||b.textContent).trim()));if(close){event.preventDefault();close.click();}}
}
export function initConceptA(){
 mountShell();installRoleNavigation();mountNavigation();mountCashier();mountRecorder();mountRecorderComposer();mountDashboard();mountMasterDetail();mountReportCenter();mountOperationalWorkspaces();mountUserWorkspace();mountIncomingOrders();mountContactWorkspaces();
 const observer=new MutationObserver(schedule);observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style']});
 window.addEventListener('resize',schedule);window.addEventListener('storage',schedule);document.addEventListener('keydown',keydown);document.addEventListener('click',schedule);document.addEventListener('change',schedule);document.addEventListener('input',schedule);refresh();
}
