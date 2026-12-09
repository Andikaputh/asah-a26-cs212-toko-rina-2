import {$,esc,setText} from './workspaceUtils.js';
let controls=null,warehouseKey='';
export function mountStockHistoryFilters(){
 const root=$('so-container-riwayat'),dates=[...root.querySelectorAll('input[type=date]')],warehouse=root.querySelector('select');if(dates.length!==2||!warehouse)return;
 // These template-only controls had no IDs, handlers or controller readers. Their
 // November demo dates were never an applied reporting period. Apply real read-only
 // filters to the existing history rows, leaving operational document dates untouched.
 dates.forEach((e,i)=>{e.value='';e.setAttribute('aria-label',i?'Riwayat opname sampai tanggal':'Riwayat opname dari tanggal');});
 warehouse.setAttribute('aria-label','Gudang riwayat opname');controls={dates,warehouse};
 for(const e of [...dates,warehouse])e.addEventListener('change',refreshStockHistoryFilters);
 const toolbar=dates[0].closest('.bg-slate-950');toolbar?.classList.add('tr-history-filters');
}
function dateKey(text){const iso=text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);if(iso)return iso[0];const id=text.match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);return id?`${id[3]}-${id[2]}-${id[1]}`:'';}
export function refreshStockHistoryFilters(){
 if(!controls)return;const warehouses=window.cachedWarehouses||[],key=JSON.stringify(warehouses.map(w=>[w.id,w.name]));
 if(key!==warehouseKey){warehouseKey=key;const selected=controls.warehouse.value;controls.warehouse.innerHTML='<option value="">Semua gudang</option>'+warehouses.map(w=>'<option value="'+esc(w.id)+'">'+esc(w.name)+'</option>').join('');if(warehouses.some(w=>w.id===selected))controls.warehouse.value=selected;}
 const tbody=$('so-riwayat-tbody'),headers=[...tbody.closest('table').querySelectorAll('thead th')],dateIndex=headers.findIndex(h=>/tanggal/i.test(h.textContent)),warehouseIndex=headers.findIndex(h=>/gudang/i.test(h.textContent));
 const [from,to]=controls.dates.map(e=>e.value),warehouse=controls.warehouse.value,query=($('so-riwayat-search-inp').value||'').trim().toLocaleLowerCase('id-ID');
 const rows=[...tbody.rows].filter(r=>r.cells.length===headers.length&&!r.dataset.trFilterEmpty);let visible=0;
 for(const row of rows){const date=dateKey(row.cells[dateIndex]?.textContent||''),wh=row.cells[warehouseIndex]?.textContent.trim()||'',actual=warehouses.find(w=>w.id===warehouse);const show=(!from||date>=from)&&(!to||date<=to)&&(!warehouse||wh===warehouse||wh===actual?.name)&&(!query||row.textContent.toLocaleLowerCase('id-ID').includes(query));row.hidden=!show;if(show)visible++;}
 setText($('so-riwayat-count'),rows.length?`${visible} dari ${rows.length} berita acara`:'0 berita acara');
 let empty=tbody.querySelector('[data-tr-filter-empty]');if(rows.length&&!empty){empty=document.createElement('tr');empty.dataset.trFilterEmpty='true';empty.innerHTML='<td colspan="'+headers.length+'" class="tr-empty">Tidak ada riwayat yang sesuai dengan filter.</td>';tbody.append(empty);}if(empty)empty.hidden=!rows.length||visible>0;
}
