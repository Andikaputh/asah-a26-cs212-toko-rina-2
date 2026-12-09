import {uiIcon} from '../components/ui/icons.js';
export const $=id=>document.getElementById(id);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const money=n=>'Rp '+Number(n||0).toLocaleString('id-ID');
export const icon=uiIcon;
export function node(id,tag='div',html=''){const e=document.createElement(tag);e.id=id;e.dataset.trUi='';e.innerHTML=html;return e;}
export function setText(e,value){if(e&&e.textContent!==String(value))e.textContent=String(value);}
export function permit(key){return window.appState?.role==='admin'||(typeof window.hasMatrixPerm==='function'&&window.hasMatrixPerm(key));}
export function allowed(e){return !!e&&!e.classList.contains('hidden')&&e.style.display!=='none';}
export function empty(title,body,symbol='box'){return '<div class="tr-empty">'+icon(symbol)+'<h3>'+esc(title)+'</h3><p>'+esc(body)+'</p></div>';}
