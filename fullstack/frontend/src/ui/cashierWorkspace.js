/** UI compatibility adapter: existing controllers remain the sole business implementation. */
import {uiIcon} from '../components/ui/icons.js';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'Rp '+Number(n||0).toLocaleString('id-ID');
const visible=e=>!!e&&!e.closest('.hidden')&&e.getClientRects().length>0;
function write(el,value){if(el&&el.textContent!==String(value))el.textContent=String(value);}
function make(id,tag='div'){const el=document.createElement(tag);el.id=id;el.dataset.trUi='';return el;}
let category='',limit=30,key='',categoryKey='',previousFocus=null,submitting=false,active=false,lastPulledInvoice='',pane='catalogue';
export function mountCashier(){
 const root=$('subview-pj-kasir');if(!root)return;
 const children=[...root.children],meta=$('pj-f-no').parentElement.parentElement,scanner=$('pj-barcode-container').parentElement.parentElement,rows=$('pj-grid-tbody').closest('table').parentElement.parentElement,payment=$('pj-f-grand-total').parentElement.parentElement.parentElement;
 const banner=$('banner-nota-masuk-pencatat'),heading=children.find(el=>![banner,meta,scanner,rows,payment].includes(el));
 heading.classList.add('tr-pos-legacy-actions');heading.querySelector('h3').textContent='Kasir';heading.querySelector('p').textContent='Pilih barang, periksa pesanan, lalu selesaikan pembayaran.';
 const actions=heading.lastElementChild;const history=actions.querySelector('[onclick*="switchPenjualanSubView"]');history.textContent='Riwayat';history.classList.add('tr-history-action');
 const cancel=actions.querySelector('[onclick="batalTransaksiKasir()"]');cancel.textContent='Batalkan pesanan';cancel.addEventListener('click',()=>setPayment(false));
 history.addEventListener('click',e=>{e.preventDefault();e.stopImmediatePropagation();openSales('sbtn-p-daftar');},true);
 const incoming=make('tr-pos-incoming','button');incoming.type='button';incoming.innerHTML=uiIcon('file')+'<span>Pesanan masuk</span><b id="tr-pos-queue-count"></b>';incoming.addEventListener('click',()=>openSales('sbtn-p-antrean'));actions.prepend(incoming);
 const layout=make('tr-pos-layout');root.append(layout);const catalogue=make('tr-pos-catalog','section');layout.append(catalogue);catalogue.innerHTML='<header class="tr-catalog-heading"><div><p>PILIH BARANG</p><h2>Katalog barang</h2></div><span id="tr-catalog-count"></span></header><div id="tr-catalog-categories" role="group" aria-label="Kategori barang"></div><div id="tr-catalog-list"></div><footer id="tr-catalog-pagination"></footer>';
 scanner.classList.add('tr-unified-search');const input=$('pj-barcode-input');input.placeholder='Cari nama barang atau pindai barcode';input.setAttribute('aria-label','Cari barang atau pindai barcode');input.setAttribute('aria-keyshortcuts','Control+k');scanner.firstElementChild.prepend(document.createRange().createContextualFragment(uiIcon('search')));
 catalogue.insertBefore(scanner,$('tr-catalog-categories'));
 const scannerButton=scanner.querySelector('button[onclick="tambahItemKeKasirManual()"]');scannerButton.innerHTML=uiIcon('scan');scannerButton.title='Tambahkan kode atau nama yang diketik (Enter)';scannerButton.setAttribute('aria-label',scannerButton.title);
 const tariffNote=document.createElement('p');tariffNote.className='tr-price-note';tariffNote.textContent='Harga katalog: eceran. Harga pesanan mengikuti pelanggan, tarif, dan satuan terpilih.';catalogue.insertBefore(tariffNote,$('tr-catalog-list'));
 const ticket=make('tr-pos-ticket','section');layout.append(ticket);ticket.setAttribute('aria-label','Pesanan aktif');ticket.innerHTML='<header class="tr-ticket-title"><div><h2>Pesanan aktif</h2><span id="tr-pos-item-count"></span></div><details id="tr-pos-document"><summary>Detail nota '+uiIcon('down')+'</summary><div class="tr-document-fields"></div></details></header>';
 const documentFields=$('tr-pos-document').lastElementChild;documentFields.append($('pj-f-no').parentElement,$('pj-f-tanggal').closest('.pos-date-wrap')?.parentElement||$('pj-f-tanggal').parentElement);meta.classList.add('tr-order-context');ticket.append(meta);
 rows.classList.add('tr-order-lines');const description=rows.firstElementChild;description.textContent='Barang dalam pesanan. Ubah jumlah dan satuan; buka Harga & diskon untuk opsi lanjutan.';description.classList.add('tr-sr-only');rows.querySelector('table').setAttribute('aria-label','Barang dalam pesanan');ticket.append(rows);
 const empty=make('tr-cart-empty');empty.innerHTML=uiIcon('cart')+'<h3>Pesanan masih kosong</h3><p>Pilih barang di katalog atau pindai barcode untuk mulai.</p>';rows.append(empty);
 const footer=make('tr-order-checkout','footer');footer.innerHTML='<div class="tr-order-total"><span>Total pesanan</span><strong id="tr-pos-total" aria-live="polite">Rp 0</strong></div><button type="button" id="tr-pos-checkout">Lanjut pembayaran '+uiIcon('arrow')+'</button><p>Ctrl K: cari barang · Alt P: pembayaran</p>';ticket.append(footer);
 const overlay=make('modal-tr-payment');overlay.className='hidden fixed';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','tr-payment-title');overlay.dataset.trInitialFocus='#pj-f-bayar';overlay.innerHTML='<section class="tr-payment-sheet"><header><div><p>SELESAIKAN PESANAN</p><h2 id="tr-payment-title">Pembayaran</h2></div><button type="button" id="tr-payment-close" aria-label="Kembali ke pesanan">'+uiIcon('close')+'</button></header><div id="tr-payment-content"></div><p class="tr-payment-policy">Pembayaran di bawah total mengikuti aturan piutang aplikasi. Periksa metode dan jumlah sebelum menyimpan.</p></section>';
 payment.classList.add('tr-payment-form');overlay.querySelector('#tr-payment-content').append(payment);root.append(overlay);
 const note=$('pj-f-catatan').parentElement;const noteDetails=make('tr-pos-note','details');noteDetails.innerHTML='<summary>Tambahkan catatan struk</summary>';note.before(noteDetails);noteDetails.append(note);
 $('pj-f-bayar').setAttribute('aria-label','Jumlah pembayaran (rupiah)');
 $('pj-f-grand-total').previousElementSibling.textContent='Total tagihan';$('pj-f-bayar').previousElementSibling.textContent='Pembayaran diterima (Rp)';
 const exact=make('tr-payment-exact','button');exact.type='button';exact.textContent='Uang pas';$('pj-f-bayar').parentElement.after(exact);exact.addEventListener('click',()=>{$('pj-f-bayar').value=$('pj-f-grand-total').textContent.replace(/[^0-9]/g,'');window.hitungKembalianJual();});
 const save=payment.querySelector('[onclick="simpanFakturJualAction(false)"]'),print=payment.querySelector('[onclick="simpanFakturJualAction(true)"]');save.textContent='Simpan tanpa cetak';print.innerHTML=uiIcon('check')+'Bayar & cetak struk';
 // Preserve inline attributes as baseline evidence; the capture binding awaits the same public handler once.
 for(const button of [save,print])button.addEventListener('click',async e=>{e.preventDefault();e.stopImmediatePropagation();if(submitting)return;submitting=true;for(const b of [save,print]){b.disabled=true;b.setAttribute('aria-busy','true');}try{await window.simpanFakturJualAction(button===print);}finally{submitting=false;for(const b of [save,print]){b.disabled=false;b.removeAttribute('aria-busy');}refreshCashier();}},true);
 $('tr-pos-checkout').addEventListener('click',()=>setPayment(true));$('tr-payment-close').addEventListener('click',()=>setPayment(false));
 input.addEventListener('input',()=>{limit=30;renderCatalogue();});input.addEventListener('keydown',e=>{if(e.key==='Escape'){input.value='';category='';renderCatalogue();}});
 catalogue.addEventListener('click',e=>{const group=e.target.closest('[data-tr-category]');if(group){category=group.dataset.trCategory;limit=30;renderCatalogue();return;}if(e.target.closest('[data-tr-more]')){limit+=30;renderCatalogue();return;}const choice=e.target.closest('[data-tr-item]');if(!choice)return;const item=(window.cachedMasterItems||[])[Number(choice.dataset.trItem)];if(!item)return;input.value=item.barcode||item.id;window.tambahItemKeKasirManual();renderCatalogue();});
 rows.addEventListener('click',e=>{const options=e.target.closest('[data-tr-row-options]');if(options){const row=options.closest('tr'),open=row.dataset.trAdvanced!=='true';row.dataset.trAdvanced=String(open);options.setAttribute('aria-expanded',String(open));if(open)row.querySelector('.pj-row-harga')?.focus();}});
 layout.append(catalogue,ticket);root.append(layout);
 const tabs=make('tr-pos-compact-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Ruang kerja kasir');tabs.innerHTML='<button type="button" data-tr-pane="catalogue">Katalog barang</button><button type="button" data-tr-pane="order">Pesanan aktif</button>';layout.before(tabs);tabs.addEventListener('click',e=>{const button=e.target.closest('[data-tr-pane]');if(button)setPane(button.dataset.trPane);});
 const review=make('tr-pos-compact-review','button');review.type='button';review.addEventListener('click',()=>setPane('order'));root.append(review);
}
function setPane(value){pane=value;document.body.dataset.trPosPane=value;refreshCashier();if(innerWidth<=850){const target=value==='order'?$('tr-pos-ticket'):$('tr-pos-catalog');target.tabIndex=-1;target.scrollIntoView({block:'start'});target.focus({preventScroll:true});}}
function openSales(id){const button=$(id);if(visible(button)||button&&!button.classList.contains('hidden')&&button.style.display!=='none'){setPayment(false);button.click();$('tr-workspace-menu').open=false;}}
function setPayment(open){
 const overlay=$('modal-tr-payment');if(!overlay)return;if(open){if(!$('pj-grid-tbody').rows.length){$('pj-barcode-input').focus();return;}previousFocus=document.activeElement;overlay.__trReturnFocus=previousFocus;overlay.classList.remove('hidden');queueMicrotask(()=>$('pj-f-bayar').focus());}else{overlay.classList.add('hidden');if(previousFocus?.isConnected&&!previousFocus.disabled)previousFocus.focus();else $('pj-barcode-input').focus();}
}
function renderCatalogue(){
 const list=$('tr-catalog-list');if(!list)return;const items=Array.isArray(window.cachedMasterItems)?window.cachedMasterItems:[],query=($('pj-barcode-input')?.value||'').toLocaleLowerCase('id-ID');
 const fingerprint=JSON.stringify([items.map(i=>[i.id,i.name,i.category,i.base_uom,i.stock,i.sell_price]),query,category,limit]);if(key===fingerprint)return;key=fingerprint;
 const categories=[...new Set(items.map(i=>i.category||'Lainnya'))].sort(),nextCategories=JSON.stringify(categories);if(categoryKey!==nextCategories){categoryKey=nextCategories;$('tr-catalog-categories').innerHTML=['',...categories].map(c=>'<button type="button" data-tr-category="'+esc(c)+'">'+esc(c||'Semua')+'</button>').join('');}for(const button of $('tr-catalog-categories').children)button.setAttribute('aria-pressed',String(button.dataset.trCategory===category));
 const found=items.map((item,index)=>({item,index})).filter(({item:i})=>(!category||(i.category||'Lainnya')===category)&&`${i.name} ${i.barcode} ${i.id} ${i.category}`.toLocaleLowerCase('id-ID').includes(query));write($('tr-catalog-count'),found.length+' barang');
 list.innerHTML=found.slice(0,limit).map(({item:i,index})=>`<button type="button" class="tr-product" data-tr-item="${index}" aria-label="Tambahkan ${esc(i.name)}"><span class="tr-product-symbol">${uiIcon('box')}</span><span class="tr-product-copy"><strong>${esc(i.name)}</strong><small>${esc(i.barcode||i.id)} · ${esc(i.base_uom||'PCS')}</small><span>${esc(i.stock??0)} ${esc(i.base_uom||'PCS')} tersedia</span></span><span class="tr-product-value"><strong>${money(i.sell_price)}</strong><small>Eceran / ${esc(i.base_uom||'PCS')}</small></span><span class="tr-add-symbol">${uiIcon('plus')}</span></button>`).join('')||'<div class="tr-empty">'+uiIcon('search')+'<h3>'+(items.length?'Barang tidak ditemukan':'Katalog belum tersedia')+'</h3><p>'+(items.length?'Coba nama atau kode barang lain.':'Periksa koneksi server dan data barang.')+'</p></div>';
 $('tr-catalog-pagination').innerHTML='<span>'+Math.min(found.length,limit)+' dari '+found.length+' barang</span>'+(found.length>limit?'<button type="button" data-tr-more>Tampilkan berikutnya</button>':'');
}
export function refreshCashier(){
 if(!$('tr-pos-layout'))return;active=window.appState?.activeRibbon==='penjualan'&&!$('subview-pj-kasir').classList.contains('hidden')&&['admin','kasir'].includes(window.appState?.role);
 // A pulled order's real submitted customer is already set by the legacy controller.
 // Mirror that value once into its stale display field; never change the hidden value or reprice the order.
 const pulled=window.activePulledOrderMeta?.invoice||'';if(pulled&&pulled!==lastPulledInvoice){const value=$('pj-f-pelanggan').value,customer=(window.cachedCustomers||[]).find(c=>c.id===value);$('pj-f-pelanggan-inp').value=customer?.name||value;}lastPulledInvoice=pulled;
 const overlay=$('modal-tr-payment'),rows=[...$('pj-grid-tbody').rows];if((!active||!rows.length)&&!overlay.classList.contains('hidden'))setPayment(false);
 write($('tr-pos-total'),$('pj-f-grand-total').textContent);write($('tr-pos-item-count'),rows.length+' jenis barang');$('tr-pos-checkout').disabled=rows.length===0;$('tr-cart-empty').hidden=rows.length>0;
 document.body.dataset.trPosPane=pane;for(const button of document.querySelectorAll('[data-tr-pane]'))button.setAttribute('aria-pressed',String(button.dataset.trPane===pane));write($('tr-pos-compact-review'),'Periksa pesanan ('+rows.length+') · '+$('pj-f-grand-total').textContent);$('tr-pos-compact-review').disabled=!rows.length;
 for(const row of rows){if(!row.querySelector('.pj-row-qty'))continue;const action=row.cells[8];if(!action.querySelector('[data-tr-row-options]')){const button=document.createElement('button');button.type='button';button.dataset.trRowOptions='';button.className='tr-row-options';button.setAttribute('aria-label','Harga & diskon '+row.dataset.nama);button.setAttribute('aria-expanded','false');button.innerHTML=uiIcon('settings');action.prepend(button);const remove=action.querySelector('[onclick="hapusBarisGridJual(this)"]');remove?.setAttribute('aria-label','Hapus '+row.dataset.nama);if(remove)remove.innerHTML=uiIcon('close');}
  let price=row.cells[2].querySelector('.tr-line-price');if(!price){price=document.createElement('small');price.className='tr-line-price';row.cells[2].append(price);}write(price,money(row.querySelector('.pj-row-harga').value)+' / '+row.querySelector('.pj-row-satuan').value);
 }
 const q=window.recentSalesOrders&&typeof window.recentSalesOrders==='object'?Object.keys(window.recentSalesOrders).length:0;write($('tr-pos-queue-count'),q?String(q):'');
 const incoming=$('sbtn-p-antrean');$('tr-pos-incoming').hidden=!incoming||incoming.classList.contains('hidden')||incoming.style.display==='none';
 renderCatalogue();
}
export function handleCashierKey(e){
 if(!active)return false;if(e.key==='Escape'&&!$('modal-tr-payment').classList.contains('hidden')){e.preventDefault();setPayment(false);return true;}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();for(const menu of document.querySelectorAll('.tr-header-menu[open],#tr-header-tools[open]'))menu.open=false;setPayment(false);setPane('catalogue');$('pj-barcode-input').focus();$('pj-barcode-input').select();return true;}
 if(e.altKey&&e.key.toLowerCase()==='p'){e.preventDefault();setPayment(true);return true;}return false;
}
