import {$,node,esc,empty} from './workspaceUtils.js';
const selections=new Map(),keys=new Map();
/** Detail reads the existing authorized table; action adapters invoke the original row buttons. */
export function mountContactWorkspaces(){
 for(const type of ['pelanggan','supplier']){
  const tbody=$('master-'+type+'-tbody');if(!tbody)continue;const table=tbody.closest('table'),wrap=table.parentElement,layout=node('tr-contact-layout-'+type),detail=node('tr-contact-detail-'+type,'aside');layout.className='tr-contact-layout';detail.className='tr-contact-detail';detail.setAttribute('aria-label','Detail '+type);wrap.before(layout);layout.append(wrap,detail);
  tbody.addEventListener('click',e=>{const row=e.target.closest('tr');if(row&&row.cells.length>1&&!e.target.closest('button,input,select')){selections.set(type,row);keys.delete(type);refreshContactWorkspaces();}});
  tbody.addEventListener('keydown',e=>{const row=e.target.closest('tr');if(row&&e.target===row&&['Enter',' '].includes(e.key)){e.preventDefault();row.click();}});
  detail.addEventListener('click',e=>{const b=e.target.closest('[data-contact-action]'),row=selections.get(type);if(b&&row?.isConnected)row.querySelectorAll('button')[Number(b.dataset.contactAction)]?.click();});
 }
}
export function refreshContactWorkspaces(){
 for(const type of ['pelanggan','supplier']){
  const tbody=$('master-'+type+'-tbody'),detail=$('tr-contact-detail-'+type);if(!detail)continue;const row=selections.get(type);
  for(const r of tbody.querySelectorAll('tr'))if(r.cells.length>1){r.tabIndex=0;r.setAttribute('aria-selected',String(r===row));}
  const key=row?.isConnected?row.textContent:'empty';if(keys.get(type)===key)continue;keys.set(type,key);
  if(!row?.isConnected){detail.innerHTML=empty('Pilih '+type,'Informasi kontak dan tindakan tersedia setelah memilih satu baris.','users');continue;}
  const headers=[...tbody.closest('table').querySelectorAll('thead th')].map(h=>h.textContent.trim()),nameIndex=headers.findIndex(h=>/nama/i.test(h));detail.innerHTML='<p class="tr-eyebrow">'+type+'</p><h2>'+esc(row.cells[nameIndex>=0?nameIndex:1]?.textContent)+'</h2><dl class="tr-detail-fields">'+[...row.cells].slice(0,-1).map((c,i)=>'<div><dt>'+esc(headers[i])+'</dt><dd>'+esc(c.textContent.trim())+'</dd></div>').join('')+'</dl><div class="tr-contact-actions">'+[...row.querySelectorAll('button')].map((b,i)=>'<button type="button" data-contact-action="'+i+'"'+(b.disabled?' disabled':'')+'>'+esc(b.textContent.trim()||b.title||'Tindakan kontak')+'</button>').join('')+'</div>';
 }
}
