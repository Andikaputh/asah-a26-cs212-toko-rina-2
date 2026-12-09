import {$,esc,money,icon,node,setText,permit,empty} from './workspaceUtils.js';
let chosen='',fingerprint='';
export function mountMasterDetail(){
 const root=$('subview-master-item');if(!root)return;
 const heading=root.firstElementChild,actions=heading.lastElementChild,search=$('cari-master-item').closest('.bg-slate-950'),table=$('table-master-item').parentElement,pagination=$('master-item-pagination');
 root.classList.add('tr-master-workspace');heading.classList.add('tr-master-heading');heading.querySelector('h3').textContent='Produk';heading.querySelector('p').textContent='Kelola barang, harga, satuan, dan batas persediaan.';
 const add=actions.querySelector('[onclick="bukaFormInputItemBaru()"]');add.innerHTML=icon('plus')+'Tambah barang';
 const pageActions=node('tr-master-page-actions');$('tr-page-heading').append(pageActions);pageActions.append(add);heading.hidden=true;
 const layout=node('tr-master-layout'),list=node('tr-master-list','section'),detail=node('tr-master-detail','aside');detail.setAttribute('aria-label','Detail barang terpilih');detail.innerHTML='<div id="tr-master-detail-body"></div><div id="tr-master-detail-actions"></div>';root.append(layout);layout.append(list,detail);list.append(search,table);if(pagination)list.append(pagination);
 search.classList.add('tr-master-search');$('cari-master-item').placeholder='Cari nama atau barcode';$('cari-master-item').setAttribute('aria-label','Cari barang berdasarkan nama atau barcode');
 const detailActions=$('tr-master-detail-actions');detailActions.append($('btn-master-item-edit'));
 const more=node('tr-master-more','details','<summary>'+icon('settings')+'Tindakan lainnya</summary><div></div>');more.lastElementChild.append($('btn-master-item-dup'),$('btn-master-item-del'));detailActions.append(more);
 const close=node('tr-master-close','button',icon('back')+'Kembali ke daftar');close.type='button';detail.prepend(close);close.addEventListener('click',()=>{root.classList.remove('tr-detail-open');$('cari-master-item').focus();});
 detail.addEventListener('keydown',e=>{if(e.key==='Escape'&&innerWidth<=850){e.preventDefault();close.click();}});
 table.addEventListener('click',e=>{const row=e.target.closest('tr[data-code]');if(!row)return;chosen=row.dataset.code;fingerprint='';root.classList.add('tr-detail-open');refreshMasterDetail();});
 table.addEventListener('keydown',e=>{const row=e.target.closest('tr[data-code]');if(row&&['Enter',' '].includes(e.key)&&e.target===row){e.preventDefault();row.click();}});
}
export function refreshMasterDetail(){
 if(!$('tr-master-layout'))return;
 const drawer=$('tr-master-detail'),isDrawer=innerWidth<=850&&$('subview-master-item').classList.contains('tr-detail-open');drawer.setAttribute('role',isDrawer?'dialog':'complementary');if(isDrawer)drawer.setAttribute('aria-modal','true');else drawer.removeAttribute('aria-modal');
 const canHpp=permit('mat-m-hpp');$('subview-master-item').dataset.trHpp=String(canHpp);
 for(const row of $('tbody-master-item').querySelectorAll('tr[data-code]')){row.tabIndex=0;row.setAttribute('aria-selected',String(row.dataset.code===chosen));}
 const items=window.cachedMasterItems||[],item=items.find(i=>(i.barcode||i.id)===chosen);const key=JSON.stringify([item,canHpp,window.appState?.role]);if(key===fingerprint)return;fingerprint=key;
 $('tr-master-detail-actions').hidden=!item;for(const [id,p]of [['btn-master-item-edit','mat-m-edit'],['btn-master-item-dup','mat-m-tambah'],['btn-master-item-del','mat-m-hapus']]){$(id).hidden=!permit(p);}
 $('tr-master-more').hidden=$('btn-master-item-dup').hidden&&$('btn-master-item-del').hidden;
 if(!item){$('tr-master-detail-body').innerHTML=empty('Pilih barang','Pilih satu baris untuk melihat informasi dan tindakan barang.');return;}
 const wh=(window.cachedWarehouses||[]).find(w=>w.id===item.warehouse_id),units=item.uomList||item.uoms||[],code=item.barcode||item.id;
 // Values are read from the actual item and existing unit records. No inferred wholesale price.
 $('tr-master-detail-body').innerHTML=`<div class="tr-item-visual">${icon('box')}<span>Foto barang belum tersedia</span></div><p class="tr-eyebrow">${esc(item.category||'Barang')}</p><h2>${esc(item.name)}</h2><p class="tr-item-code">${esc(code)}</p><div class="tr-detail-stock"><span>Stok tersedia</span><strong>${esc(item.stock??0)} <small>${esc(item.base_uom||'PCS')}</small></strong></div><dl class="tr-detail-fields"><div><dt>Harga jual dasar</dt><dd>${money(item.sell_price)}</dd></div>${canHpp?'<div><dt>Harga pokok</dt><dd>'+money(item.buy_price)+'</dd></div>':''}<div><dt>Satuan dasar</dt><dd>${esc(item.base_uom||'PCS')}</dd></div><div><dt>Gudang</dt><dd>${esc(wh?.name||item.warehouse_id||'Belum ditetapkan')}</dd></div><div><dt>Batas minimum / maksimum</dt><dd>${esc(item.min_stock??'—')} / ${esc(item.max_stock??'—')}</dd></div></dl><h3>Satuan & harga tersimpan</h3>${units.length?'<div class="tr-unit-list">'+units.map(u=>'<div><strong>'+esc(u.code||u.uom_code||u.unit||u.satuan||'Satuan')+'</strong><span>Isi '+esc(u.conversion_rate??u.conversion??'—')+' '+esc(item.base_uom||'')+'</span><b>'+money(u.price)+'</b></div>').join('')+'</div>':'<p class="tr-help">Detail harga eceran/grosir dan konversi tersedia di Edit barang.</p>'}`;
}
