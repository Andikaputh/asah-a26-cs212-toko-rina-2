'use strict';
// Additive mount in the EXISTING FS server, explicitly disposable development only.
const fs=require('node:fs'),path=require('node:path');
const {createSecurity}=require('../../security/security');
const {createDevelopmentBridge,createAIClient}=require('./developmentBridge.cjs');
function developmentRuntime(env=process.env){
 if(env.RINA_UNIFIED_DEVELOPMENT!=='true'||!env.RINA_UNIFIED_RUNTIME)throw Error('UNIFIED_DEVELOPMENT_NOT_ENABLED');
 const root=fs.realpathSync(env.RINA_UNIFIED_RUNTIME);
 const marker=JSON.parse(fs.readFileSync(path.join(root,'unified-development.json'),'utf8'));
 const meta=JSON.parse(fs.readFileSync(path.join(root,'runtime.json'),'utf8'));
 if(marker.kind!=='rinainsight-unified-disposable'||marker.actual_store_data!==false||meta.actual_store_data!==false||meta.kind!=='rinainsight-phase4-disposable-development')throw Error('DISPOSABLE_RUNTIME_REQUIRED');
 const database=path.join(root,'operational.sqlite3');
 if(!fs.existsSync(database)||fs.lstatSync(database).isSymbolicLink())throw Error('DISPOSABLE_DATABASE_REQUIRED');
 return {root,database,meta};
}
// `security` is the application's own session layer. A standalone caller (contract tests)
// gets an equivalent one mounted here, so there is never a second login implementation.
function install(app,{db,runtime=developmentRuntime(),now=()=>Date.now(),ttlMs=3600000,aiClient,origin='http://127.0.0.1:5000',security}={}){
 if(!db||!runtime?.root||runtime.meta?.actual_store_data!==false)throw Error('DISPOSABLE_RUNTIME_REQUIRED');
 if(!security){
  security=createSecurity({db,now,ttlMs,origins:[origin]});app.locals.security=security;
  app.post('/api/users/login',security.login);app.use('/api',security.gate);
 }
 const {authenticate}=security;
 app.use(['/api/market-intelligence','/api/rinainsight'],(req,res,next)=>{
  res.set('Cache-Control','no-store');
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.headers.origin!==origin)return res.status(403).json({code:'ORIGIN_REJECTED'});
  next();
 });
 app.get('/api/rinainsight/session',security.session);
 app.post('/api/rinainsight/logout',security.logout);
 app.use('/api/market-intelligence',createDevelopmentBridge({developmentMode:true,authenticate,analysisMode:process.env.RINA_RESEARCH_MODE==='live_development'?'live_development':'controlled_development',
  snapshotProvider:async()=>JSON.parse(fs.readFileSync(path.join(runtime.root,fs.existsSync(path.join(runtime.root,'current-snapshot.json'))?'current-snapshot.json':'snapshot.json'),'utf8')),
  policyProvider:async()=>JSON.parse(fs.readFileSync(path.join(runtime.root,'fs-data/pricing-policy.json'),'utf8')),
  aiClient:aiClient||createAIClient({baseUrl:'http://127.0.0.1:8104',serviceToken:runtime.meta.ai_service_token})}));
 return {authenticate};
}
module.exports={developmentRuntime,install};
