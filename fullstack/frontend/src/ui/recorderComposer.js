import {$,node,icon,setText} from './workspaceUtils.js';

/** Move original controls, never copy customer/payment state or replace the order controller. */
export function mountRecorderComposer(){
 const root=$('role-view-pencatat'),draft=$('pencatat-content-nota'),catalog=$('pencatat-content-stok');if(!root||!draft||!catalog)return;
 const top=root.firstElementChild,identity=top.firstElementChild,connection=$('pencatat-wifi-status')?.parentElement?.parentElement;
 identity.classList.add('tr-recorder-identity');identity.firstElementChild.firstElementChild.innerHTML=icon('store');
 const tools=node('tr-recorder-connection','details','<summary>'+icon('wifi')+'Koneksi & perangkat'+icon('down')+'</summary>');if(connection)tools.append(connection);top.append(tools);
 const heading=node('tr-composer-heading','header','<p id="tr-composer-date"></p><h1>Pesanan baru</h1><span>Tambahkan barang, periksa draf, lalu kirim ke kasir.</span>');top.after(heading);
 const meta=$('p-no-bon').parentElement.parentElement,context=meta.parentElement;meta.classList.add('tr-composer-draft-meta');
 // Invoice number is assigned by the existing send controller; decorative template number is not an invoice.
 setText(meta.firstElementChild.firstElementChild,'Status pesanan');setText(meta.lastElementChild.firstElementChild,'Dicatat oleh');
 meta.lastElementChild.lastElementChild.id='tr-composer-staff';
 const contextPanel=node('tr-composer-context','section');contextPanel.setAttribute('aria-label','Pelanggan dan tarif pesanan');heading.after(contextPanel);contextPanel.append(context);
 context.querySelector('label').textContent='Pelanggan';
 const location=$('mode-p-eceran').parentElement.parentElement.parentElement.firstElementChild;location.classList.add('tr-composer-location');
 const tabs=$('ptab-stok').parentElement;tabs.classList.add('tr-composer-tabs');setText($('ptab-stok'),'Pilih barang');setText($('ptab-nota'),'Draf pesanan');
 const scanner=$('p-barcode-container').parentElement.parentElement;scanner.classList.add('tr-composer-search');
 const quick=scanner.lastElementChild,quickDetails=node('tr-composer-quick','details','<summary>Barang cepat'+icon('down')+'</summary>');quickDetails.append(quick);scanner.append(quickDetails);
 const oldSearch=$('p-search-stok'),compat=node('tr-recorder-compat');compat.hidden=true;root.append(compat);compat.append(oldSearch);
 const first=catalog.firstElementChild;first.prepend(scanner);first.children[1]?.classList.add('tr-composer-privacy');
 scanner.firstElementChild.classList.add('tr-composer-search-label');scanner.firstElementChild.firstElementChild.textContent='Cari barang atau scan barcode';
 scanner.firstElementChild.lastElementChild.hidden=true;
 $('p-barcode-input').placeholder='Cari nama atau scan barcode';$('p-barcode-input').setAttribute('aria-label','Cari barang atau scan barcode');
 $('p-barcode-input').addEventListener('input',e=>{oldSearch.value=e.target.value;window.filterKatalogPencatat(e.target.value);});
 const list=$('p-katalog-list');list.addEventListener('click',e=>{if(e.target.closest('button[onclick^="pencatatPilihItem"]')){setText($('tr-composer-feedback'),'Barang ditambahkan ke draf');}});
 const feedback=node('tr-composer-feedback','div');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');tabs.after(feedback);
 const cartHeading=$('p-cart-count-txt').parentElement;cartHeading.firstElementChild.textContent='Barang dalam pesanan';cartHeading.classList.add('tr-composer-cart-heading');
 const finance=$('tr-recorder-payment');finance?.parentElement.classList.add('tr-composer-finance');
 const note=node('tr-composer-handoff','p','Kasir memeriksa pesanan dan menyelesaikan transaksi.');draft.lastElementChild.prepend(note);
}
export function refreshRecorderComposer(){
 if(!$('tr-composer-context'))return;
 const user=window.appState?.currentUser||{};const name=user.nama||user.name||user.username||'Pencatat';
 setText($('pencatat-header-title'),'Toko Rina 2');setText($('tr-composer-staff'),name);
 setText($('tr-composer-date'),new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date()));
 setText($('p-no-bon'),'Draf • belum dikirim');
 const location=$('tr-composer-context').querySelector('.tr-composer-location');if(location){const wh=(window.cachedWarehouses||[]).find(w=>w.id===(window.appState?.pencatatWarehouseId));location.hidden=!wh;if(wh)setText(location.lastElementChild,wh.name);}
 const count=$('p-cart-count-txt')?.textContent||'';setText($('ptab-nota'),'Draf pesanan'+(window.appState?.pencatatCart?.length?' ('+window.appState.pencatatCart.length+')':''));
 $('tr-recorder-review')?.setAttribute('aria-label','Periksa draf pesanan, '+count+', '+($('p-nota-total-txt')?.textContent||''));
}
