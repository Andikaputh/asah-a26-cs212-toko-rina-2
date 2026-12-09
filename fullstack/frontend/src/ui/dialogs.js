import {uiIcon} from '../components/ui/icons.js';
const classified=new WeakSet();
const sizes={
 'modal-duplicate-tab-prompt':'confirm','modal-tr-close-workspace':'confirm','modal-tr-user-editor':'small',
 'modal-bayar-cicilan-hutang':'small','modal-terima-cicilan-piutang':'small',
 'modal-pairing-kasir':'small','modal-koneksi-qr-pencatat':'small','modal-tr-payment':'small',
 'modal-pengelola-db':'standard','modal-warning-stok-min':'large'
};
export function refreshDialogPresentation(){
 for(const overlay of document.querySelectorAll('[id^="modal-"]')){
  if(classified.has(overlay))continue;if(!overlay.classList.contains('fixed')&&getComputedStyle(overlay).position!=='fixed')continue;
  const panel=[...overlay.children].find(e=>['DIV','SECTION','FORM'].includes(e.tagName));if(!panel)continue;
  classified.add(overlay);overlay.classList.add('tr-dialog-overlay');panel.classList.add('tr-dialog-panel');
  const original=panel.className;
  panel.dataset.trDialogSize=sizes[overlay.id]||(/max-w-(?:6xl|7xl)|min-w-\[9/.test(original)?'workspace':/max-w-(?:4xl|5xl)/.test(original)?'large':/max-w-(?:xs|sm|md)/.test(original)?'confirm':/max-w-(?:lg|xl)/.test(original)?'small':'standard');
  if(overlay.id==='modal-duplicate-tab-prompt'){
   overlay.dataset.trInitialFocus='#dup-tab-btn-cancel';
   const badge=panel.firstElementChild?.firstElementChild;
   if(badge&&!badge.querySelector('button,input,select')&&/^\s*🗂️?\s*$/u.test(badge.textContent))badge.innerHTML=uiIcon('file');
  }
 }
}
