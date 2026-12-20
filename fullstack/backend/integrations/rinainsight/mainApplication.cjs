'use strict';
const {createSecurity}=require('../../security/security');
const {install,developmentRuntime}=require('./unifiedDevelopment.cjs');
const safe=(value)=>Array.isArray(value)?value.map(safe):value&&typeof value==='object'?Object.fromEntries(Object.entries(value).filter(([k])=>!/^(pin|password|password_hash|salt|apiKeyMasked|botToken|token)$/i.test(k)).map(([k,v])=>[k,safe(v)])):value;
function mount(app,db){
 const runtime=developmentRuntime();
 const security=createSecurity({db,origins:['http://127.0.0.1:5000']});app.locals.security=security;
 app.use(async(req,res,next)=>{try{await db.ready;next();}catch{res.status(503).json({code:'DEVELOPMENT_DATABASE_NOT_READY'});}});
 app.use(security.headers);
 app.use((req,res,next)=>{if(req.url.startsWith('/api/v1/'))req.url='/api/'+req.url.slice(8);next();});
 app.use('/ai',(req,res)=>res.status(409).json({code:'FS_REVIEW_REQUIRED'}));
 app.post('/api/users/login',security.login);
 app.get('/api/session',security.session);app.post('/api/session/logout',security.logout);
 app.use('/api',(req,res,next)=>{
  // No commerce, account, DB restore, bot delivery or mode mutation in this AE profile.
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.path!=='/market-intelligence/analyses')
   return res.status(409).json({success:false,code:'FS_REVIEW_REQUIRED',message:'Operasi Fullstack ini diblokir pada profil handoff AE. Lihat FS_HANDOFF.md.'});
  if(/^\/(database|market-radar|telegram-orders|mode)(\/|$)/.test(req.path))
   return res.status(409).json({success:false,code:'FS_REVIEW_REQUIRED',message:'Integrasi ini menunggu review FS; tidak dijalankan melalui profil AE.'});
  const json=res.json.bind(res);res.json=value=>json(safe(value));next();
 });
 app.use('/api',security.gate);
 install(app,{db,runtime,security});
 app.get('/download-apk',(req,res)=>res.status(409).json({code:'ANDROID_FS_REVIEW_REQUIRED'}));
}
module.exports={mount};
