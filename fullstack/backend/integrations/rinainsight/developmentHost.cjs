'use strict';
// Explicit loopback development entry. Never imported by the production server.
const express=require('express');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const {createDevelopmentBridge,createAIClient}=require('./developmentBridge.cjs');

function createDevelopmentHost({runtime,frontendOrigin='http://127.0.0.1:5194',aiBaseUrl='http://127.0.0.1:8104',aiClient,now=()=>Date.now()}) {
  runtime=path.resolve(runtime);
  const meta=JSON.parse(fs.readFileSync(path.join(runtime,'runtime.json'),'utf8'));
  if(meta.kind!=='rinainsight-phase4-disposable-development'||meta.actual_store_data!==false||!Array.isArray(meta.accounts))throw Error('DEVELOPMENT_RUNTIME_REQUIRED');
  const origin=new URL(frontendOrigin);
  if(origin.protocol!=='http:'||origin.hostname!=='127.0.0.1'||origin.pathname!=='/')throw Error('DEVELOPMENT_ORIGIN_REQUIRED');
  const app=express(),sessions=new Map(),attempts=new Map();
  const secureEqual=(a,b)=>a.length===b.length&&crypto.timingSafeEqual(a,b);
  const cookieId=req=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('rina_dev_session='))?.slice(17);
  const principal=req=>{const key=cookieId(req),session=sessions.get(key);if(!session||session.expires<now()){sessions.delete(key);return null;}return session.principal;};
  const publicPrincipal=p=>({authenticated:true,role:p.role,display_name:p.display_name,permissions:p.permissions,development_only:true});
  app.use((req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');
    if(req.method==='POST'&&req.headers.origin!==origin.origin)return res.status(403).json({code:'ORIGIN_REJECTED'});next();});
  app.use(express.json({limit:'2kb'}));
  app.get('/rina-dev/session',(req,res)=>{const p=principal(req);return p?res.json(publicPrincipal(p)):res.status(401).json({code:'UNAUTHENTICATED'});});
  app.post('/rina-dev/login',(req,res)=>{
    const body=req.body||{};
    if(Object.keys(body).some(k=>!['username','password'].includes(k))||typeof body.username!=='string'||typeof body.password!=='string'||body.password.length>100)return res.status(400).json({code:'INVALID_LOGIN'});
    const key=req.socket.remoteAddress,record=attempts.get(key)||{count:0,until:now()+60000};
    if(record.until<now()){record.count=0;record.until=now()+60000;}
    if(record.count>=10)return res.status(429).json({code:'LOGIN_RATE_LIMIT'});
    record.count++;attempts.set(key,record);
    const account=meta.accounts.find(a=>a.username===body.username);
    const salt=account?Buffer.from(account.salt,'hex'):Buffer.alloc(16);
    const result=crypto.scryptSync(body.password,salt,32,{N:16384,r:8,p:1});
    if(!account||!secureEqual(result,Buffer.from(account.password_hash,'hex'))||account.status!=='active')return res.status(401).json({code:'UNAUTHENTICATED'});
    const id=crypto.randomBytes(32).toString('hex');sessions.set(id,{principal:account,expires:now()+3600000});attempts.delete(key);
    res.setHeader('Set-Cookie',`rina_dev_session=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600`);
    return res.json(publicPrincipal(account));
  });
  app.post('/rina-dev/logout',(req,res)=>{sessions.delete(cookieId(req));res.setHeader('Set-Cookie','rina_dev_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0');res.json({logged_out:true});});
  app.use('/api/market-intelligence',createDevelopmentBridge({developmentMode:true,authenticate:principal,
    snapshotProvider:async()=>JSON.parse(fs.readFileSync(path.join(runtime,'snapshot.json'),'utf8')),
    policyProvider:async()=>JSON.parse(fs.readFileSync(path.join(runtime,'fs-data/pricing-policy.json'),'utf8')),
    aiClient:aiClient||createAIClient({baseUrl:aiBaseUrl,serviceToken:meta.ai_service_token})}));
  app.use((error,req,res,next)=>res.status(error.type==='entity.too.large'?413:503).json({code:'DEVELOPMENT_REQUEST_FAILED'}));
  return app;
}

if(require.main===module){
  const args=process.argv.slice(2),read=name=>args[args.indexOf(name)+1];
  if(!args.includes('--development-data')||!args.includes('--runtime'))throw Error('EXPLICIT_DEVELOPMENT_DATA_REQUIRED');
  const port=Number(args.includes('--port')?read('--port'):5104);
  if(!Number.isInteger(port)||port<1024||port>65535)throw Error('INVALID_PORT');
  createDevelopmentHost({runtime:read('--runtime'),frontendOrigin:args.includes('--frontend-origin')?read('--frontend-origin'):undefined,
    aiBaseUrl:args.includes('--ai-base-url')?read('--ai-base-url'):undefined})
    .listen(port,'127.0.0.1',()=>console.log(`Isolated RinaInsight bridge: http://127.0.0.1:${port}; production mount disabled.`));
}
module.exports={createDevelopmentHost};
