import {$,node,esc,icon,setText,empty} from './workspaceUtils.js';
let selected='',signature='';
export function mountIncomingOrders(){
 const root=$('subview-pj-antrean'),list=$('antrean-sales-list');if(!root||!list)return;
 root.classList.add('tr-incoming-workspace');root.querySelector('h3').textContent='Pesanan masuk';root.querySelector('p').textContent='Periksa pesanan pencatat sebelum melanjutkan ke kasir.';
 const layout=node('tr-incoming-layout'),left=node('tr-incoming-list','section','<label class="tr-search-field">'+icon('search')+'<input id="tr-incoming-search" type="search" aria-label="Cari pesanan masuk" placeholder="Cari nomor, pelanggan, atau pencatat"></label>'),detail=node('tr-incoming-detail','aside');detail.setAttribute('aria-label','Detail pesanan masuk');root.append(layout);layout.append(left,detail);left.append(list);
 $('tr-incoming-search').addEventListener('input',refreshIncomingOrders);
 list.addEventListener('click',e=>{const card=e.target.closest('[id^="order-card-"]');if(card&&!e.target.closest('button')){selected=card.id.slice(11);signature='';refreshIncomingOrders();}});
 list.addEventListener('keydown',e=>{const card=e.target.closest('[id^="order-card-"]');if(card&&e.target===card&&['Enter',' '].includes(e.key)){e.preventDefault();card.click();}});
 detail.addEventListener('click',e=>{if(e.target.closest('[data-tr-pull-order]'))$('order-card-'+selected)?.querySelector('button')?.click();});
}
export function refreshIncomingOrders(){
 if(!$('tr-incoming-layout'))return;
 const list=$('antrean-sales-list'),cards=[...list.querySelectorAll(':scope>[id^="order-card-"]')],query=$('tr-incoming-search').value.toLocaleLowerCase('id-ID');
 for(const card of cards){card.tabIndex=0;card.setAttribute('aria-selected',String(card.id==='order-card-'+selected));card.hidden=!!query&&!card.textContent.toLocaleLowerCase('id-ID').includes(query);}
 const pending=cards.filter(c=>!c.querySelector('button')?.disabled).length;setText($('antrean-badge-count'),pending+' menunggu');if($('antrean-empty-state'))$('antrean-empty-state').hidden=cards.length>0;
 const order=window.recentSalesOrders?.[selected],key=JSON.stringify([selected,order]);if(key===signature)return;signature=key;
 const detail=$('tr-incoming-detail');if(!order){detail.innerHTML=empty('Periksa pesanan','Pilih pesanan di sebelah kiri. Penarikan ke kasir memakai alur asli.','file');return;}
 detail.innerHTML='<p class="tr-eyebrow">'+esc(order.invoice)+'</p><h2>'+esc(order.customer||'Pelanggan belum ditetapkan')+'</h2><p class="tr-help">'+esc(order.salesman||order.salesman_name||'Pencatat')+' · '+esc(order.timestamp||'')+'</p><div class="tr-table-scroll"><table><thead><tr><th>Barang</th><th>Jumlah</th><th>Harga</th></tr></thead><tbody>'+(order.items||[]).map(i=>'<tr><td>'+esc(i.name)+'</td><td>'+esc(i.qty)+' '+esc(i.satuan||'')+'</td><td>'+esc(i.harga??'—')+'</td></tr>').join('')+'</tbody></table></div><div class="tr-incoming-total"><span>Total pesanan</span><strong>'+esc(order.totalAmount||'Lihat rincian pesanan')+'</strong></div><p class="tr-help">Periksa satuan, tarif, diskon, dan pelanggan di kasir sebelum pembayaran.</p><button type="button" data-tr-pull-order>'+icon('cart')+'Lanjutkan di kasir</button>';
}
