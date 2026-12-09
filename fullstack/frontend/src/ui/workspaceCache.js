import {authorizedRoutes} from './routePolicy.js';
const version=1;
const editable=/^(penjualan:kasir|pembelian:form|persediaan:(saldo-awal|opname|transfer|pecah|keluar-masuk))$/;
export function saveWorkspaceSession(identity,session){
 const tabs=session.tabs.map(t=>({id:t.id,routeKey:t.routeKey,label:t.label,seq:t.seq,draft:null,...(editable.test(t.routeKey)?{trPresentationDraft:t.trPresentationDraft,trInitialDraft:t.trInitialDraft}:{})}));
 sessionStorage.setItem('tr-workspaces:'+identity,JSON.stringify({version,tabs,active:session.active,route:session.route}));
}
export function loadWorkspaceSession(identity,allowed){
 try{const saved=JSON.parse(sessionStorage.getItem('tr-workspaces:'+identity)||'null');if(saved?.version!==version||!Array.isArray(saved.tabs))return null;
  const canonical=new Map(authorizedRoutes('admin',()=>true).map(r=>[r.key,r.label]));
  return {...saved,tabs:saved.tabs.filter(t=>t&&/^tab_[A-Za-z0-9_-]{1,100}$/.test(t.id)&&allowed.has(t.routeKey)).map(t=>({id:t.id,routeKey:t.routeKey,label:canonical.get(t.routeKey),seq:Number.isInteger(t.seq)&&t.seq>0?t.seq:1,draft:null,...(editable.test(t.routeKey)?{trPresentationDraft:t.trPresentationDraft,trInitialDraft:t.trInitialDraft}:{})}))};
 }catch{return null;}
}
// Cached row markup is untrusted. Keep the original table structure and only the
// known row handlers; never restore script URLs, event injection or foreign elements.
export function safeRowMarkup(html){
 const template=document.createElement('template');template.innerHTML=String(html||'');
 const tags=new Set(['TR','TD','TH','INPUT','SELECT','OPTION','BUTTON','SPAN','STRONG','SMALL','DIV','LABEL','SVG','PATH','RECT','CIRCLE','LINE','POLYLINE','G']);
 const handler=/^(?:hitungTotalGridJual\(\)|hitungTotalGridBeli\(\)|onKasirRowSatuanChange\(this\)|hapusBarisGridJual\(this\)|hapusBarisGridBeli\(this\)|(?:recalcOpnameRow|hapusBarisOpname|hitungRowSaldoAwal)\('[A-Za-z0-9_.:-]+'(?:,\s*[0-9.]+)?\)|this\.closest\('tr'\)\.setAttribute\('data-satuan', this\.value\));?$/;
 for(const el of [...template.content.querySelectorAll('*')]){
  if(!tags.has(el.tagName.toUpperCase())){el.remove();continue;}
  for(const attribute of [...el.attributes]){
   const key=attribute.name.toLowerCase();
   if(key.startsWith('on')){if(!['onclick','oninput','onchange'].includes(key)||!handler.test(attribute.value))el.removeAttribute(attribute.name);}
   else if(['src','href','xlink:href','style','formaction','srcdoc'].includes(key))el.removeAttribute(attribute.name);
  }
 }
 return template.innerHTML;
}
