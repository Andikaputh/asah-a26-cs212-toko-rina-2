import {createSession} from '../services/session.js';
export function prepareMainCompatibility(){
 const original=window.fetch.bind(window);
 window.fetch=(input,options={})=>{
  if(typeof input==='string'){
   const url=new URL(input,location.href);
   if(url.origin==='http://127.0.0.1:5199'&&url.pathname.startsWith('/api/'))return original(url.pathname+url.search,{...options,credentials:'same-origin'});
  }
  return original(input,options);
 };
 window.rinaSession=createSession({getBase:()=>'',onExpired:()=>window.setMainRole?.('login')});
 window.addEventListener('rina-session-ended',()=>window.rinaSession.logout());
}
