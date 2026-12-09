import {$,node,permit,setText} from './workspaceUtils.js';
import {authorizedRoutes} from './routePolicy.js';
import {mountStockHistoryFilters,refreshStockHistoryFilters} from './stockHistoryFilters.js';
const centers={persediaan:['content-tab-persediaan','Persediaan'],pembelian:['content-tab-pembelian','Pembelian'],'admin-sys':['content-tab-admin-sys','Pengaturan']};
const captions={
 'sbtn-b-form':'Pembelian baru','sbtn-b-daftar':'Riwayat pembelian','sbtn-b-bayar':'Bayar utang supplier','sbtn-b-hutang':'Utang supplier','sbtn-b-retur':'Retur pembelian',
 'sbtn-m-item':'Produk','sbtn-m-form':'Tambah barang','sbtn-m-satuan':'Satuan & konversi','sbtn-m-gudang':'Gudang & rak','sbtn-m-pelanggan':'Pelanggan','sbtn-m-supplier':'Supplier',
 'sbtn-s-saldo-awal':'Saldo awal','sbtn-s-lokasi':'Posisi barang','sbtn-s-transfer':'Transfer gudang','sbtn-s-mutasi-nilai':'Nilai persediaan','sbtn-s-pecah':'Konversi satuan','sbtn-s-opname':'Stok opname','sbtn-s-mutasi':'Riwayat mutasi','sbtn-s-keluar-masuk':'Barang masuk / keluar',
 'sbtn-a-user':'Pengguna & izin','sbtn-a-toko':'Profil toko & struk','sbtn-a-pos-opt':'Transaksi & kasir','sbtn-a-log':'Aktivitas staf','sbtn-a-backup':'Backup & pemulihan'
};
export function mountOperationalWorkspaces(){
 mountStockHistoryFilters();
 const picker=$('sa-pilih-item-dropdown')?.parentElement?.parentElement;if(picker)picker.classList.add('tr-stock-picker');
 const instructions=[...$('subview-stok-saldo-awal').querySelectorAll('strong')].find(e=>/Panduan Saldo Awal/.test(e.textContent));if(instructions?.parentElement)instructions.parentElement.textContent='Catat stok awal dan harga pokok barang yang sudah tersedia. Periksa jumlah fisik sebelum menyimpan.';
 $('subview-stok-saldo-awal').querySelector('h3').textContent='Saldo awal persediaan';
 $('subview-sys-user').querySelector('h3').textContent='Pengguna & hak akses';
 const list=$('utab-btn-list');list.textContent='Daftar pengguna';$('utab-btn-matrix').textContent='Izin per kelompok';
 for(const [key,[id,title]]of Object.entries(centers)){const root=$(id);if(!root)continue;const children=[...root.children],rail=node('tr-task-rail-'+key,'nav','<p>'+title+'</p>'),body=node('tr-task-body-'+key);rail.setAttribute('aria-label','Tugas '+title);root.classList.add('tr-task-center');root.append(rail,body);body.append(...children);}
 const root=$('subview-beli-form');if(!root)return;
 const heading=root.firstElementChild,actions=heading.lastElementChild,metadata=$('beli-f-no').parentElement.parentElement,tempo=$('beli-f-tempo-box'),scanner=$('beli-barcode-container').parentElement.parentElement,items=$('beli-f-grid-tbody').closest('table').parentElement.parentElement,totals=$('beli-f-grand-total').parentElement.parentElement.parentElement;
 const layout=node('tr-purchase-layout'),document=node('tr-purchase-document','section'),context=node('tr-purchase-context','aside');root.classList.add('tr-purchase-workspace');root.append(layout);layout.append(document,context);document.append(scanner,items);context.append(metadata,tempo,totals,actions);actions.classList.add('tr-purchase-actions');
 metadata.classList.add('tr-purchase-metadata');totals.classList.add('tr-purchase-totals');scanner.classList.add('tr-purchase-search');
 const duplicate=$('beli-metode-footer-cash').parentElement.parentElement;duplicate.hidden=true;
 const checkout=node('tr-purchase-checkout','footer');root.append(checkout);checkout.append(totals.lastElementChild,actions);
 heading.querySelector('h3').textContent='Pembelian baru';heading.querySelector('p').textContent='Susun barang yang diterima, periksa supplier dan pembayaran, lalu simpan.';
 items.firstElementChild.firstElementChild.textContent='Barang dalam pembelian';
 for(const button of actions.querySelectorAll('button'))button.textContent=button.getAttribute('onclick').includes('false')?'Simpan pembelian':button.getAttribute('onclick').includes('true')?'Simpan & cetak':'Riwayat pembelian';
}
export function refreshOperationalWorkspaces(){
 refreshStockHistoryFilters();
 const module=window.appState?.activeRibbon||'master',bar=$('subtoolbar-container'),rail=$('tr-task-rail-'+module);if(rail&&bar.parentElement!==rail)rail.append(bar);
 for(const [key,[id]]of Object.entries(centers)){const count=authorizedRoutes(window.appState?.role,p=>window.hasMatrixPerm?.(p)===true).filter(r=>r.module===key).length,root=$(id);if(root.classList.contains('tr-single-task')!==(count===1))root.classList.toggle('tr-single-task',count===1);}
 for(const button of bar?.querySelectorAll('button[id]')||[]){if(captions[button.id])setText(button,captions[button.id]);}
 // Original master routes are still authorized by the original matrix. Restore discoverability
 // after legacy navigation styles hide maintenance routes, without granting new permissions.
 if(module==='master')for(const [id,p]of [['sbtn-m-satuan','mat-m-satuan'],['sbtn-m-gudang','mat-m-gudang'],['sbtn-m-supplier','mat-m-supplier']]){const b=$(id);if(b&&permit(p)){if(b.style.display==='none')b.style.display='';if(b.classList.contains('hidden'))b.classList.remove('hidden');}}
 const active=bar?.querySelector('.sub-btn-active');if(active&&rail)active.setAttribute('aria-current','page');for(const b of bar?.querySelectorAll('button:not(.sub-btn-active)[aria-current]')||[])b.removeAttribute('aria-current');
 const heading=$('tr-master-page-actions');if(heading)heading.hidden=module!=='master'||$('subview-master-item').classList.contains('hidden')||!permit('mat-m-tambah');
 // The legacy renderer puts a plaintext hint in this display-only cell. Keep secrets
 // out of the rendered table and accessibility tree; credentials remain controller-owned.
 for(const cell of $('table-user-tbody')?.querySelectorAll('tr>td:nth-child(5)')||[])setText(cell,'••••');
}
