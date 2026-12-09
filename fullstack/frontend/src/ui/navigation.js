import {uiIcon} from '../components/ui/icons.js';
import {currentAuthorizedRoute,openAdditionalWorkspace} from './roleNavigation.js';
import {routeGroups} from './routePolicy.js';
const $=id=>document.getElementById(id);
const names={master:'Master data',pembelian:'Pembelian',penjualan:'Penjualan',persediaan:'Persediaan',dashboard:'Ringkasan',laporan:'Laporan', 'admin-sys':'Pengaturan'};
const labels={'sbtn-p-kasir':'Kasir','sbtn-p-daftar':'Riwayat penjualan','sbtn-p-antrean':'Pesanan masuk','sbtn-p-bayar':'Terima pembayaran piutang','sbtn-p-piutang':'Piutang pelanggan','sbtn-p-retur':'Retur penjualan'};
let lastRoute='';
const keyed=new WeakSet();
export function mountNavigation(){
 const controls=$('app-header-bar')?.lastElementChild;if(!controls)return;
 const menu=document.createElement('details');menu.id='tr-workspace-menu';menu.className='tr-header-menu';menu.innerHTML='<summary>'+uiIcon('menu')+'<span id="tr-workspace-menu-label">Menu ruang kerja</span>'+uiIcon('down')+'</summary>';menu.append($('subtoolbar-container'));controls.prepend(menu);
 const drafts=document.createElement('details');drafts.id='tr-workspace-drafts';drafts.className='tr-header-menu';drafts.innerHTML='<summary>'+uiIcon('file')+'<span id="tr-workspace-drafts-label">Ruang kerja</span>'+uiIcon('down')+'</summary>';controls.append(drafts);
 const additional=document.createElement('button');additional.type='button';additional.id='tr-additional-workspace';additional.textContent='Buka pesanan di ruang kerja baru';const list=document.createElement('div');list.id='tr-drafts-popover';drafts.append(list);list.append(additional);
 additional.addEventListener('click',()=>{openAdditionalWorkspace();drafts.open=false;});
 menu.addEventListener('click',e=>{if(e.target.closest('#subtoolbar-container button'))menu.open=false;});
 document.addEventListener('click',e=>{for(const el of document.querySelectorAll('.tr-header-menu[open]'))if(!el.contains(e.target))el.open=false;});
 document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const open=[...document.querySelectorAll('.tr-header-menu[open],#tr-header-tools[open]')].at(-1);if(open){open.open=false;open.querySelector('summary')?.focus();e.preventDefault();}});
 const context=document.createElement('div');context.id='tr-module-navigation';$('tr-page-heading').after(context);

}
export function refreshNavigation(){
 const module=window.appState?.activeRibbon||'master',label=$('tr-workspace-menu-label'),value=names[module]||'Menu ruang kerja';if(label&&label.textContent!==value)label.textContent=value;
 const route=module+':'+($('subtoolbar-container')?.querySelector('.sub-btn-active')?.id||'');if(route!==lastRoute){lastRoute=route;$('tr-workspace-menu').open=false;}
 const bar=$('app-open-tabs-bar'),drafts=$('tr-workspace-drafts');if(bar&&drafts&&bar.parentElement!==$('tr-drafts-popover'))$('tr-drafts-popover').append(bar);
 if(bar){const tabs=window._openTabs||[],signature=JSON.stringify(tabs.map(t=>[t.id,t.routeKey,t.seq,t.id===window._activeOpenTabId]));if(bar.dataset.trTabs!==signature||bar.querySelectorAll('[data-tr-tab]').length!==tabs.length){bar.dataset.trTabs=signature;bar.replaceChildren();for(const tab of tabs){const [module,sub]=tab.routeKey.split(':'),label=routeGroups[module]?.views.find(v=>v[0]===sub)?.[1]||tab.label;const item=document.createElement('div');item.dataset.trTab=tab.id;item.className=tab.id===window._activeOpenTabId?'open-tab-active':'open-tab-inactive';item.setAttribute('onclick',`selectOpenWorkspaceTab('${tab.id}')`);item.setAttribute('aria-current',tab.id===window._activeOpenTabId?'page':'false');const text=document.createElement('span');text.textContent=label+(tab.seq>1?' #'+tab.seq:'');const close=document.createElement('button');close.type='button';close.title='Tutup ruang kerja '+label;close.setAttribute('aria-label','Tutup ruang kerja '+label);close.setAttribute('onclick',`event.stopPropagation(); closeOpenWorkspaceTab('${tab.id}')`);close.innerHTML=uiIcon('close');item.append(text,close);bar.append(item);}}if(bar.classList.contains('hidden')===(tabs.length>0))bar.classList.toggle('hidden',!tabs.length);}
 if(drafts){drafts.hidden=!['admin','kasir'].includes(window.appState?.role);const count=window._openTabs?.length||0;const text='Ruang kerja ('+count+')';if($('tr-workspace-drafts-label').textContent!==text)$('tr-workspace-drafts-label').textContent=text;const add=$('tr-additional-workspace'),route=currentAuthorizedRoute();add.hidden=!route||!$(route.button);const label='Buka '+(route?.label||'tujuan ini')+' di ruang kerja terpisah';if(add.textContent!==label)add.textContent=label;}
 for(const button of document.querySelectorAll('#subtoolbar-container > button')){const text=labels[button.id];if(text&&!button.dataset.trNamed){button.dataset.trNamed='true';button.textContent=text;}}
 for(const item of bar?.querySelectorAll('[onclick^="selectOpenWorkspaceTab"]')||[]){item.setAttribute('role','button');item.tabIndex=0;item.setAttribute('aria-label',item.querySelector('span')?.textContent.trim()||'Ruang kerja');if(!keyed.has(item)){keyed.add(item);item.addEventListener('keydown',e=>{if(e.target===item&&['Enter',' '].includes(e.key)){e.preventDefault();item.click();}});}}
 if(!$('tr-pos-more')&&$('tr-pos-incoming')){const more=document.createElement('details');more.id='tr-pos-more';more.className='tr-header-menu';more.innerHTML='<summary>Tindakan lain '+uiIcon('down')+'</summary>';$('tr-pos-incoming').parentElement.append(more);}
 const toolbar=$('subtoolbar-container'),pos=document.body.dataset.trView==='pos',rail=$('tr-task-rail-'+module),destination=pos?$('tr-pos-more'):(rail||$('tr-module-navigation'));if(destination&&toolbar.parentElement!==destination)destination.append(toolbar);
 $('tr-workspace-menu').hidden=true;$('tr-module-navigation').hidden=pos||module==='laporan'||!!rail;
}
