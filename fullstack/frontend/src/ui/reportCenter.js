import {$,esc,icon,node,setText,permit,empty} from './workspaceUtils.js';
const categories={penjualan:'Penjualan',pembelian:'Pembelian',persediaan:'Persediaan',master:'Master data',kas:'Kas & bank'};
const clean=s=>s.replace(/[\p{Extended_Pictographic}\uFE0F•]/gu,'').replace(/\s+/g,' ').replace(/\s+(HARIAN|BULANAN|TAHUNAN|UTAMA|ADMIN|SETUP AWAL|VALUASI)\s*$/,'').trim();
let registry=[],query='',category='all',view='data',lastReport=null,lastKey='',visibilityKey='';
function permission(report){if(report.key==='stok-keluar-masuk')return permit('mat-l-keluar-masuk');if(/piutang/.test(report.key))return permit('mat-l-piutang');return permit({penjualan:'mat-l-jual',pembelian:'mat-l-beli',persediaan:'mat-l-stok',master:'mat-l-master',kas:'mat-l-kas'}[report.category]);}
export function mountReportCenter(){
 const root=$('content-tab-laporan'),old=root?.firstElementChild;if(!old)return;
 const left=$('panel-kiri-laporan'),right=$('panel-kanan-laporan'),filters=$('lap-filter-preset').parentElement.parentElement;
 for(const [cat]of Object.entries(categories)){for(const button of $('acc-body-'+cat)?.querySelectorAll('button[id^="rlink-"]')||[]){registry.push({key:button.id.slice(6),category:cat,label:clean(button.textContent),button});}}
 const exports=[...old.firstElementChild.querySelectorAll('button')].filter(b=>/cetakLaporan|ekspor.*Laporan/.test(b.getAttribute('onclick')||''));
 const compat=node('tr-report-compat');compat.hidden=true;for(const child of [...old.children])if(!child.contains(right)&&child!==right)compat.append(child);root.append(compat);
 // Keep all original selector targets and dropdown events in a hidden compatibility bank.
 compat.append(left);const header=right.firstElementChild;const duplicateActions=header.lastElementChild;if(duplicateActions)compat.append(duplicateActions);
 const layout=node('tr-report-layout'),explorer=node('tr-report-explorer','aside',`<label class="tr-search-field">${icon('search')}<input id="tr-report-search" type="search" placeholder="Cari laporan…" aria-label="Cari laporan yang diizinkan"></label><div id="tr-report-categories" role="group" aria-label="Kategori laporan"></div><p id="tr-report-count" class="tr-help"></p><div id="tr-report-list"></div>`),workspace=node('tr-report-workspace','section');old.append(layout);layout.append(explorer,workspace);workspace.append(right);
 const exportBar=node('tr-report-exports');exportBar.append(...exports);header.append(exportBar);header.classList.add('tr-report-heading');
 filters.classList.add('tr-report-filters');right.classList.add('tr-report-result');const mode=node('tr-report-view-switch','div','<button type="button" data-report-view="data" aria-pressed="true">Tampilan data</button><button type="button" data-report-view="print" aria-pressed="false">Pratinjau cetak</button><span id="tr-report-data-status" role="status" aria-live="polite"></span>');filters.after(mode);
 const data=node('tr-report-data');$('report-sheet-content').before(data);$('report-sheet-content').classList.add('tr-report-print-preview');
 for(const r of registry){r.button.textContent=r.label;r.button.dataset.trReport=r.key;$('tr-report-list').append(r.button);}
 $('tr-report-search').addEventListener('input',e=>{query=e.target.value.toLocaleLowerCase('id-ID');renderExplorer();});
 $('tr-report-categories').addEventListener('click',e=>{const b=e.target.closest('[data-report-category]');if(b){category=b.dataset.reportCategory;renderExplorer();}});
 mode.addEventListener('click',e=>{const b=e.target.closest('[data-report-view]');if(b){view=b.dataset.reportView;refreshReportCenter();}});
 root.classList.add('tr-report-center');old.classList.add('tr-report-frame');
}
function renderExplorer(){
 const visible=registry.filter(permission),cats=['all',...Object.keys(categories).filter(c=>visible.some(r=>r.category===c))];if(!cats.includes(category))category='all';const signature=JSON.stringify(cats);
 if(signature!==visibilityKey){visibilityKey=signature;$('tr-report-categories').innerHTML=cats.map(c=>'<button type="button" data-report-category="'+c+'">'+(categories[c]||'Semua')+'</button>').join('');}
 for(const b of $('tr-report-categories').children)b.setAttribute('aria-pressed',String(b.dataset.reportCategory===category));
 let count=0;for(const r of registry){const show=permission(r)&&(category==='all'||r.category===category)&&r.label.toLocaleLowerCase('id-ID').includes(query);r.button.hidden=!show;r.button.setAttribute('aria-current',r.key===window.appState?.currentReportType?'page':'false');if(show)count++;}
 setText($('tr-report-count'),count+' laporan · '+visible.length+' diizinkan');let blank=$('tr-report-search-empty');if(!blank){blank=node('tr-report-search-empty');$('tr-report-list').append(blank);}blank.hidden=count>0;if(!count&&blank.innerHTML==='')blank.innerHTML=empty('Laporan tidak ditemukan','Coba kata kunci atau kategori lain.','search');
}
export function refreshReportCenter(){
 if(!$('tr-report-layout'))return;renderExplorer();const report=window.currentActiveReportData,key=window.appState?.currentReportType||'';const selected=registry.find(r=>r.key===key),authorized=selected&&permission(selected);
 $('tr-report-workspace').dataset.trReportView=view;for(const b of document.querySelectorAll('[data-report-view]'))b.setAttribute('aria-pressed',String(b.dataset.reportView===view));$('tr-report-exports').hidden=!permit('mat-l-ekspor')||!authorized;
 $('tr-report-data').hidden=view!=='data';$('report-sheet-content').hidden=view!=='print'||!authorized;
 if(!authorized){const first=registry.find(permission);if(first&&['admin','kasir','pencatat'].includes(window.appState?.role)){first.button.click();return;}if(lastKey!=='denied'){$('tr-report-data').innerHTML=empty('Pilih laporan yang diizinkan','Gunakan pencarian atau daftar di sebelah kiri.','lock');lastKey='denied';}return;}
 if(report===lastReport&&key===lastKey)return;lastReport=report;lastKey=key;
 const source=$('report-sheet-content').querySelector('table');if(!source){$('tr-report-data').innerHTML=empty('Data laporan belum tersedia','Muat ulang laporan atau periksa koneksi ke server.','file');return;}
 const table=source.cloneNode(true);for(const element of [table,...table.querySelectorAll('*')]){const cls=element.className||'';if(cls.includes('text-right'))element.dataset.align='right';if(cls.includes('text-center'))element.dataset.align='center';element.removeAttribute('class');element.removeAttribute('style');element.removeAttribute('id');}table.className='tr-report-data-table';
 const surface=document.createElement('div');surface.className='tr-report-table-scroll';surface.append(table);$('tr-report-data').replaceChildren(surface);
 if(report?.summaryBox?.length){const summary=node('tr-report-summary');summary.innerHTML=report.summaryBox.map(s=>'<div><span>'+esc(s.label)+'</span><strong>'+esc(s.value)+'</strong></div>').join('');$('tr-report-data').append(summary);}
 setText($('tr-report-data-status'),(report?.rows?.length||0)+' baris · data & cetak memakai hasil laporan yang sama');
}
