import {mountWorkspace} from './workspace.js';
import {routeGroups} from '../ui/routePolicy.js';
import {uiIcon} from '../components/ui/icons.js';
import {applicationRole,canOpenMarket,registerMarketRoute} from './unifiedPolicy.js';
export function installUnifiedIntegration(){
 // Only transport pairing for this explicitly isolated dev origin; never an identity source.
 localStorage.setItem('tokorina_server_ip','127.0.0.1');localStorage.setItem('tokorina_server_port','5199');
 const panel=document.createElement('section');panel.id='subview-dash-rina';panel.className='hidden';
 const root=document.createElement('div');root.id='rinainsight-workspace';panel.append(root);document.getElementById('content-tab-dashboard').append(panel);
 registerMarketRoute(routeGroups);
 const switchView=window.switchDashboardSubView;
 let principal=null,sessionGeneration=0,loggingIn=false;
 const workspace=mountWorkspace(root,{onUnauthorized:expire});
 window.switchDashboardSubView=function(view){switchView(view);panel.classList.toggle('hidden',view!=='rina');if(view==='rina')workspace.show();else workspace.hide();};
 const login=window.authSubmitLogin,setRole=window.setMainRole;
 window.setMainRole=function(role,...args){if(role==='login'){clear();window.rinaSession.logout();}return setRole(role,...args);};
 async function api(url,options={}){const response=await fetch(url,{credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},...options});const value=await response.json();if(!response.ok)throw Object.assign(Error(value.code||'SESSION_UNAVAILABLE'),{status:response.status});return value;}
 function clear(){sessionGeneration++;loggingIn=false;principal=null;workspace.clear();const nav=document.getElementById('tr-rina-nav');if(nav)nav.hidden=true;}
 function expire(){clear();if(window.appState){window.appState.currentUser=null;window.setMainRole('login');}}
 function accept(value){const changed=principal?.identity!==value.identity;principal=value;workspace.setSession(value);const nav=document.getElementById('tr-rina-nav');if(nav)nav.hidden=!canOpenMarket(value);if(changed&&canOpenMarket(value)&&window.appState?.role!=='login'&&!panel.classList.contains('hidden'))workspace.show();}
 window.authSubmitLogin=async()=>{
  const username=document.getElementById('auth-login-username').value.trim(),pin=document.getElementById('auth-login-password').value;
  if(loggingIn)return;if(!username||!pin){window.alert('Isi username dan password / PIN.');return;}
  clear();const generation=sessionGeneration;loggingIn=true;
  // The application's own session layer performs the login; this adapter only adds the
  // owner/administrator market workspace on top of that same server session.
  try{const value=await window.rinaSession.login(username,pin);document.getElementById('auth-login-password').value='';
   const verified=await api('/api/rinainsight/session');if(generation!==sessionGeneration)return;
   const started=await window.startUserSession({...window.toCurrentUser(value.user),role:applicationRole(verified)});
   // Publish the verified workspace session only after the original shell leaves login.
   // Workspace rendering mutates classes observed by the existing role reconciler.
   if(generation!==sessionGeneration||!started)return;accept(verified);
  }catch(error){if(generation!==sessionGeneration)return;clear();window.rinaSession.logout();window.alert(error.isHttpError?error.message:'Sesi server belum tersedia. Login offline tidak didukung.');}
  finally{if(generation===sessionGeneration)loggingIn=false;}
 };
 // Use the existing sidebar and its existing mobile-menu close behavior.
 queueMicrotask(()=>{
  const nav=document.createElement('button');nav.type='button';nav.id='tr-rina-nav';nav.hidden=true;nav.setAttribute('aria-label','Analisis Pasar AI');nav.innerHTML=uiIcon('chart')+'<span class="tr-module-label">Analisis Pasar AI</span>';
  nav.className='px-4 py-2.5 flex items-center gap-1.5 whitespace-nowrap';document.getElementById('rtab-dashboard').after(nav);
  nav.addEventListener('click',()=>{if(!canOpenMarket(principal))return;window.AppRouter.navigate('dashboard','rina');document.body.classList.remove('tr-menu-open');document.getElementById('tr-menu-toggle')?.setAttribute('aria-expanded','false');document.getElementById('app-ribbon-nav').inert=innerWidth<700;workspace.show();});
  const reconcile=()=>{const loggedIn=window.appState?.role!=='login';nav.hidden=!loggedIn||!canOpenMarket(principal);const active=loggedIn&&window.appState?.activeRibbon==='dashboard'&&!panel.classList.contains('hidden');nav.setAttribute('aria-current',active?'page':'false');document.body.dataset.trRinaActive=String(active);if(!active)workspace.hide();if(!loggedIn&&principal)clear();};
  new MutationObserver(reconcile).observe(document.getElementById('app-content'),{attributes:true,subtree:true,attributeFilter:['class']});reconcile();
 });
 async function checkSession(){if(loggingIn||!window.rinaSession.active)return;const generation=sessionGeneration;try{const value=await api('/api/rinainsight/session');if(generation!==sessionGeneration||loggingIn)return;if(principal&&principal.identity!==value.identity){expire();return;}accept(value);}catch(error){if(generation===sessionGeneration&&!loggingIn&&principal&&[401,403].includes(error.status))expire();}}
 window.addEventListener('rina-session-ended',clear);
 // Existing application login remains the entry; browser state never restores a financial principal.
 checkSession();setInterval(checkSession,60000);
 window.addEventListener('pagehide',()=>workspace.hide());
 return {clear,checkSession,originalLogin:login};
}
