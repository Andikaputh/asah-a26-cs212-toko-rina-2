import {esc} from './workspaceUtils.js';
import {uiIcon} from '../components/ui/icons.js';
export const protectedAdministrator=u=>u.role==='admin'||u.id==='usr_admin_01'||u.username==='admin';
const clean=s=>String(s??'').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').trim();
const call=(name,args)=>esc(name+'('+args.map(a=>JSON.stringify(String(a??''))).join(',')+')');
function action(label,icon,handler,danger=false){return `<button type="button" data-tr-ui onclick="${handler}" title="${esc(label)}" aria-label="${esc(label)}"${danger?' class="tr-action-danger"':''}>${uiIcon(icon)}<span>${esc(label)}</span></button>`;}
// Deliberately project only public display fields. Never interpolate a PIN/password,
// including into a hidden cell, event expression, data attribute or tooltip.
export function renderSafeUserRows(users){
 return users.filter(u=>['active','aktif'].includes(u.status)).map((u,i)=>{
  const admin=protectedAdministrator(u),name=u.nama||u.name||u.username||'',code=u.kode||u.id||'',role=clean(u.roleDisplay)||(u.role==='admin'?'Administrator':u.role==='kasir'?'Kasir POS':'Pencatat');
  const actions=admin?action('Informasi akun Admin','shield','alertEditAdmin()'):
   action('Edit pengguna','edit',call('editUserModal',[code,name,u.roleDisplay,'',u.diskonLimit]))+
   action('Informasi reset PIN','info',call('alertResetPinKasir',[name]))+
   action('Hapus pengguna','trash',call('hapusUserAction',[u.id||u.username,name]),true);
  return `<tr><td>${i+1}</td><td>${esc(code)}</td><td><strong class="tr-user-name">${esc(name)}</strong><span class="tr-user-meta">@${esc(u.username)} · ${esc(code)}</span><small class="tr-user-contact">${esc(u.noHp||'—')}</small></td><td><span class="tr-user-role">${esc(role)}</span></td><td>••••</td><td>${esc(u.diskonLimit||'—')}</td><td>${u.voidIzin?'Diizinkan':'Perlu PIN'}</td><td><span class="tr-user-status">${esc(clean(u.statusDisplay)||'Aktif')}</span></td><td><button type="button" data-tr-user-menu aria-label="Tindakan ${esc(name)}" title="Tindakan ${esc(name)}" aria-haspopup="menu" aria-expanded="false">${uiIcon('more')}</button><div data-tr-user-actions hidden>${actions}</div></td></tr>`;
 }).join('')||'<tr><td colspan="9" class="tr-empty">Belum ada pengguna aktif.</td></tr>';
}
export function installUserDataProjection(){
 const body=document.getElementById('table-user-tbody');if(!body)return;
 const native=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
 Object.defineProperty(body,'innerHTML',{configurable:true,get(){return native.get.call(this);},set(_legacyMarkup){native.set.call(this,renderSafeUserRows(window.appState?.userList||[]));}});
 body.innerHTML='';
}
