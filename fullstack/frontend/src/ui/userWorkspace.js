import {$,permit,icon} from './workspaceUtils.js';
import {mountTableActions,refreshTableActions} from './tableActions.js';
import {protectedAdministrator} from './userPresentation.js';
const originals={};let mode=null,target=null,busy=false;
function message(value){const el=$('tr-user-feedback');el.hidden=false;el.textContent=value;}
function user(code){return window.appState.userList.find(u=>[u.kode,u.username,u.id].includes(code));}
function close(){if(busy)return;$('modal-tr-user-editor').classList.add('hidden');$('tr-user-editor-form').reset();target=null;mode=null;}
function open(kind,code){
 if(!permit('mat-a-user'))return;const found=code?user(code):null;
 if(found&&protectedAdministrator(found)&&kind!=='admin'){originals.alertEditAdmin();return;}
 mode=kind;target=found;const form=$('tr-user-editor-form');form.reset();
 for(const el of form.querySelectorAll('[data-user-mode]'))el.hidden=!el.dataset.userMode.split(' ').includes(kind);
 $('tr-user-editor-title').textContent=kind==='create'?'Tambah pengguna':kind==='admin'?'Keamanan Admin':kind==='reset'?'Reset PIN pengguna':'Edit pengguna';
 $('tr-user-editor-context').textContent=found?`${found.nama} · @${found.username} · ${found.kode}`:kind==='admin'?'Verifikasi akses Admin sebelum mengganti password atau PIN.':'Buat akun Kasir POS atau Pencatat pesanan.';
 $('tr-user-name').required=kind==='create';$('tr-user-username').required=kind==='create';$('tr-user-new-pin').required=['create','reset'].includes(kind);$('tr-user-current-secret').required=kind==='admin';
 $('tr-user-discount').value=found?.diskonLimit||'';$('tr-user-pin-help').textContent=kind==='edit'?'Kosongkan untuk mempertahankan PIN saat ini.':'PIN hanya digunakan untuk proses penyimpanan akun.';
 $('tr-user-editor-error').hidden=true;$('modal-tr-user-editor').classList.remove('hidden');
}
// Translate only this controller's native questions into an already completed,
// masked form. Other prompts remain untouched; all original API/storage code runs.
export async function invokeWithAnswers(fn,answers){
 const previous=window.prompt;const adapter=(question,defaultValue)=>{const answer=answers.find(([pattern])=>pattern.test(question));return answer?answer[1]:previous(question,defaultValue);};window.prompt=adapter;
 try{return await fn();}finally{if(window.prompt===adapter)window.prompt=previous;}
}
async function submit(e){
 e.preventDefault();if(busy)return;const form=e.currentTarget;if(!form.reportValidity())return;busy=true;$('tr-user-editor-save').disabled=true;
 const pin=$('tr-user-new-pin').value,name=$('tr-user-name').value,username=$('tr-user-username').value,role=$('tr-user-role').value,discount=$('tr-user-discount').value;
 try{
  if(mode==='create')await invokeWithAnswers(()=>originals.bukaModalTambahUser(),[[/Nama Lengkap/,name],[/Username untuk Login/,username],[/Password \/ PIN/,pin],[/Pilih Peran/,role]]);
  else if(mode==='edit')await invokeWithAnswers(()=>originals.editUserModal(target.kode,target.nama,target.roleDisplay,'',target.diskonLimit),[[/Edit PIN \/ Password/,pin||target.pin],[/Edit Batas Diskon/,discount]]);
  else if(mode==='reset')await invokeWithAnswers(()=>originals.resetPinUserAction(target.kode),[[/Reset Password \/ PIN/,pin]]);
  else if(mode==='admin')await invokeWithAnswers(()=>originals.gantiPasswordAdminAction(),[[/SAAT INI/,$('tr-user-current-secret').value],[/Password Login BARU/,$('tr-user-new-password').value],[/PIN Otorisasi BARU/,pin]]);
  if(mode==='create'&&!window.appState.userList.some(u=>u.username===username.toLowerCase().trim())){const error=$('tr-user-editor-error');error.hidden=false;error.textContent='Akun belum ditambahkan. Periksa informasi akun dan koneksi, lalu coba kembali.';return;}
  busy=false;close();
 }catch{const error=$('tr-user-editor-error');error.hidden=false;error.textContent='Tindakan belum selesai. Periksa koneksi dan coba kembali.';}
 finally{busy=false;$('tr-user-editor-save').disabled=false;}
}
export function mountUserWorkspace(){
 const root=$('subview-sys-user'),card=root.firstElementChild,oldHeader=card.firstElementChild;
 root.classList.add('tr-user-workspace');card.classList.add('tr-user-card');oldHeader.classList.add('tr-user-local-header');
 const actions=oldHeader.lastElementChild;actions.id='tr-user-page-actions';$('tr-page-heading').append(actions);
 const create=actions.querySelector('[onclick="bukaModalTambahUser()"]');create.innerHTML=icon('plus')+'<span>Tambah pengguna</span>';create.classList.add('tr-user-primary');actions.querySelector('[onclick="gantiPasswordAdminAction()"]').innerHTML=icon('lock')+'<span>Keamanan Admin</span>';
 $('uinner-tab-list').querySelector('table').classList.add('tr-user-table');
 const search=$('filter-user-inp'),toolbar=search.parentElement.parentElement;toolbar.classList.add('tr-user-searchbar');search.parentElement.classList.add('tr-user-search');search.setAttribute('aria-label','Cari pengguna');search.placeholder='Cari nama, username, kode, atau peran';
 const decorative=search.previousElementSibling;if(decorative)decorative.remove();
 const count=toolbar.lastElementChild;count.id='tr-user-count';count.setAttribute('aria-live','polite');
 const feedback=document.createElement('p');feedback.id='tr-user-feedback';feedback.hidden=true;feedback.setAttribute('role','status');root.prepend(feedback);
 const list=$('utab-btn-list'),tabs=list.parentElement;tabs.classList.add('tr-user-tabs');tabs.addEventListener('click',e=>{if(e.target.closest('button')){feedback.hidden=true;feedback.textContent='';}});
 if(!$('utab-btn-approval')){const button=document.createElement('button');button.id='utab-btn-approval';button.type='button';button.setAttribute('onclick',"switchUserInnerTab('approval')");button.textContent='Persetujuan';tabs.insertBefore(button,$('utab-btn-matrix'));}
 const matrix=$('uinner-tab-matrix');matrix.classList.add('tr-permission-workspace');matrix.children[0].classList.add('tr-permission-toolbar');matrix.children[1].classList.add('tr-permission-grid');
 $('sel-role-matrix').setAttribute('aria-label','Kelompok izin');matrix.children[0].firstElementChild.querySelector('span').textContent='Kelompok pengguna';
 for(const option of $('sel-role-matrix').options)option.textContent={kasir:'Kasir POS',sales:'Pencatat pesanan',admin:'Administrator'}[option.value]||option.textContent;
 for(const group of matrix.children[1].children){group.classList.add('tr-permission-group');const heading=group.querySelector('p');if(heading){const span=heading.firstElementChild;if(span)span.textContent=span.textContent.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,'').replace(/^\s*\d+\.\s*(?:Modul\s*)?/,'').trim();}}
 matrix.children[0].lastElementChild.hidden=true;matrix.lastElementChild.classList.add('tr-permission-footer');
 const explanation=matrix.lastElementChild.querySelector('span');explanation.textContent='Perubahan berlaku setelah disimpan. Izin Administrator dan izin khusus yang terkunci mengikuti aturan sistem.';
 const save=matrix.querySelector('[onclick="simpanPerubahanMatrixAction()"]');save.textContent='Simpan izin';
 const modal=document.createElement('div');modal.id='modal-tr-user-editor';modal.className='hidden fixed';modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-labelledby','tr-user-editor-title');modal.dataset.trInitialFocus='#tr-user-editor-cancel';
 modal.innerHTML=`<section class="tr-dialog-panel" data-tr-dialog-size="small"><header><div><h2 id="tr-user-editor-title"></h2><p id="tr-user-editor-context"></p></div><button type="button" id="tr-user-editor-close" aria-label="Tutup formulir pengguna">×</button></header><form id="tr-user-editor-form"><div class="tr-user-editor-fields"><label data-user-mode="create">Nama lengkap<input id="tr-user-name" autocomplete="name"></label><label data-user-mode="create">Username<input id="tr-user-username" autocomplete="off"></label><label data-user-mode="create">Peran<select id="tr-user-role"><option value="kasir">Kasir POS</option><option value="pencatat">Pencatat pesanan</option></select></label><label data-user-mode="admin">Password / PIN Admin saat ini<input id="tr-user-current-secret" type="password" autocomplete="current-password"></label><label data-user-mode="admin">Password Admin baru<input id="tr-user-new-password" type="password" autocomplete="new-password"></label><label data-user-mode="create edit reset admin">PIN / password baru<input id="tr-user-new-pin" type="password" autocomplete="new-password"><small id="tr-user-pin-help"></small></label><label data-user-mode="edit">Batas diskon<input id="tr-user-discount" inputmode="decimal"><small>Gunakan format batas diskon yang berlaku, misalnya 10%.</small></label></div><p id="tr-user-editor-error" role="alert" hidden></p><footer><button type="button" id="tr-user-editor-cancel">Batal</button><button type="submit" id="tr-user-editor-save" class="tr-user-primary">Simpan</button></footer></form></section>`;document.body.append(modal);
 for(const name of ['bukaModalTambahUser','editUserModal','resetPinUserAction','gantiPasswordAdminAction','alertEditAdmin','alertResetPinKasir'])originals[name]=window[name];
 window.bukaModalTambahUser=()=>open('create');window.editUserModal=code=>open('edit',code);window.resetPinUserAction=code=>open('reset',code);window.gantiPasswordAdminAction=()=>open('admin');
 window.alertResetPinKasir=()=>message('Tindakan lama ini hanya menampilkan informasi dan belum melakukan reset PIN. Gunakan Edit pengguna untuk mengubah PIN.');
 const alert=window.alert;window.alert=function(value){const safe=/Password \/ PIN .*direset ke:/i.test(String(value))?'Password / PIN pengguna berhasil diperbarui.':value;return alert.call(window,safe);};
 $('tr-user-editor-close').addEventListener('click',close);$('tr-user-editor-cancel').addEventListener('click',close);$('tr-user-editor-form').addEventListener('submit',submit);modal.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close();}});
 mountTableActions();
}
export function refreshUserWorkspace(){
 if(mode&&!busy&&(window.appState?.role==='login'||!permit('mat-a-user')))close();
 const visible=window.appState?.activeRibbon==='admin-sys'&&!$('subview-sys-user').classList.contains('hidden')&&permit('mat-a-user');$('tr-user-page-actions').hidden=!visible;
 if(visible){const title=$('tr-page-title');if(title.textContent!=='Pengguna & izin')title.textContent='Pengguna & izin';const description=$('tr-page-description'),value='Kelola akun staf, persetujuan, dan izin per kelompok.';if(description.textContent!==value)description.textContent=value;}
 const count=$('tr-user-count'),rows=[...$('table-user-tbody').rows].filter(r=>r.cells.length===9),shown=rows.filter(r=>r.style.display!=='none').length,value=`${shown} dari ${rows.length} pengguna`;if(count.textContent!==value)count.textContent=value;
 const pending=window.appState?.userList?.filter(u=>u.status==='pending').length||0,approval=$('utab-btn-approval'),label='Persetujuan'+(pending?' ('+pending+')':'');if(approval.textContent!==label)approval.textContent=label;
 for(const key of ['list','approval','matrix']){const button=$('utab-btn-'+key),active=!$('uinner-tab-'+key).classList.contains('hidden');button.setAttribute('aria-pressed',String(active));}
 refreshTableActions();
}
