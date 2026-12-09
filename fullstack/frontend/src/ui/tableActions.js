let portal,opened=null;
function close(restoreFocus=true){
 if(!opened)return;const {trigger,holder,buttons}=opened;opened=null;
 holder.append(...buttons);trigger.setAttribute('aria-expanded','false');portal.hidden=true;
 if(restoreFocus&&trigger.isConnected)trigger.focus();
}
export function mountTableActions(){
 portal=document.createElement('div');portal.id='tr-table-actions-menu';portal.className='tr-table-actions-menu';portal.hidden=true;portal.setAttribute('role','menu');portal.setAttribute('aria-label','Tindakan pengguna');document.body.append(portal);
 document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-tr-user-menu]');
  if(trigger){if(opened?.trigger===trigger){close();return;}close(false);const holder=trigger.parentElement.querySelector('[data-tr-user-actions]'),buttons=[...holder.querySelectorAll('button')];if(!buttons.length)return;
   opened={trigger,holder,buttons};portal.replaceChildren(...buttons);buttons.forEach((b,i)=>{b.setAttribute('role','menuitem');b.tabIndex=i? -1:0;});portal.hidden=false;trigger.setAttribute('aria-expanded','true');trigger.setAttribute('aria-controls',portal.id);
   const rect=trigger.getBoundingClientRect(),size=portal.getBoundingClientRect();portal.style.left=Math.max(12,Math.min(rect.right-size.width,innerWidth-size.width-12))+'px';portal.style.top=Math.max(12,Math.min(rect.bottom+6,innerHeight-size.height-12))+'px';buttons[0].focus();return;
  }
  if(portal.contains(e.target)){queueMicrotask(()=>close(false));return;}
  if(opened)close(false);
 });
 document.addEventListener('keydown',e=>{
  if(!opened)return;
  if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();return;}
  if(e.key==='Tab'){close(false);return;}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  e.preventDefault();const bs=opened.buttons,index=bs.indexOf(document.activeElement),next=e.key==='Home'?0:e.key==='End'?bs.length-1:(index+(e.key==='ArrowUp'?-1:1)+bs.length)%bs.length;bs.forEach((b,i)=>b.tabIndex=i===next?0:-1);bs[next].focus();
 },true);
 window.addEventListener('resize',()=>close(false));document.addEventListener('scroll',e=>{if(opened&&!portal.contains(e.target))close(false);},true);
}
export function refreshTableActions(){
 if(opened&&(!opened.trigger.isConnected||opened.trigger.closest('[inert],.hidden')))close(false);
 for(const table of document.querySelectorAll('#app-content table')){
  const heading=table.tHead?.rows[0]?.cells[table.tHead.rows[0].cells.length-1];if(!heading||!/aksi|tindakan/i.test(heading.textContent))continue;
  for(const row of table.tBodies[0]?.rows||[]){const cell=row.cells[row.cells.length-1];if(!cell||cell.querySelector('input,select,textarea'))continue;if(!cell.classList.contains('tr-table-action-cell'))cell.classList.add('tr-table-action-cell');
   for(const group of cell.children)if(group.tagName==='DIV'&&!group.hidden&&group.querySelector('button')&&!group.classList.contains('tr-table-action-group'))group.classList.add('tr-table-action-group');
   for(const button of cell.querySelectorAll('button')){if(/hapus|delete/i.test(button.textContent+' '+button.title+' '+button.getAttribute('onclick'))&&!button.classList.contains('tr-action-danger'))button.classList.add('tr-action-danger');}
  }
 }
}
