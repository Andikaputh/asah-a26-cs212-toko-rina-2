// Development/evidence only. The production bundle never imports this file.
// Starts the existing frontend on its recognized Vite port and a disposable backend copy.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createServer} from 'vite';
const frontend=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const repo=path.resolve(frontend,'../..');
const runtime=path.join(repo,'docs/ui-redesign-v2/implementation/.runtime');
const backend=path.join(runtime,'backend');
fs.mkdirSync(runtime,{recursive:true});
if(!fs.existsSync(path.join(backend,'server.js'))){
 fs.cpSync(path.join(repo,'fullstack/backend'),backend,{recursive:true,filter:p=>!/(?:^|[\\/])(?:node_modules|backups|\.env)(?:[\\/]|$)|\.sqlite(?:-|$)/i.test(p)});
 // Bind only loopback in this disposable copy, leaving the real backend source unchanged.
 const p=path.join(backend,'server.js');fs.writeFileSync(p,fs.readFileSync(p,'utf8').replace("server.listen(PORT, '0.0.0.0'","server.listen(PORT, '127.0.0.1'"));
}
const dependencyPaths=[path.join(repo,'fullstack/backend/node_modules'),process.env.NODE_PATH,path.resolve(repo,'../Capstone-Project-ASAH-Toko-Rina/fullstack/backend/node_modules')].filter(Boolean).join(path.delimiter);
const child=spawn(process.execPath,['server.js'],{cwd:backend,env:{...process.env,PORT:'5199',NODE_PATH:dependencyPaths},stdio:['ignore','pipe','pipe'],windowsHide:true});
const log=fs.createWriteStream(path.join(runtime,'backend.log'),{flags:'a'});child.stdout.pipe(log);child.stderr.pipe(log);
const server=await createServer({root:frontend,configFile:path.join(frontend,'vite.config.js'),cacheDir:path.join(runtime,'vite-cache'),server:{host:'127.0.0.1',port:5173,strictPort:true,proxy:{'/api':{target:'http://127.0.0.1:5199',changeOrigin:true}}}});
await server.listen();console.log('Production UI review: http://127.0.0.1:5173/');console.log('Disposable backend: http://127.0.0.1:5199/');console.log('No existing store database is used.');
async function stop(){child.kill();await server.close();log.end();process.exit(0);}process.on('SIGINT',stop);process.on('SIGTERM',stop);
