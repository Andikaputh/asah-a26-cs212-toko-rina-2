import {mergeConfig} from 'vite';
import base from './vite.config.js';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('.',import.meta.url));
const privateBoundary={name:'rina-private-runtime-boundary',configureServer(server){server.middlewares.use((req,res,next)=>{if(req.url?.startsWith('/@fs/')){res.statusCode=403;res.end('Direct filesystem access is disabled in this development instance.');return;}next();});}};
export default mergeConfig(base,{root,plugins:[privateBoundary],define:{'import.meta.env.VITE_RINA_UNIFIED_DEVELOPMENT':JSON.stringify('true')},server:{host:'127.0.0.1',port:5000,strictPort:true,fs:{strict:true,allow:[root]},proxy:{'/api':{target:'http://127.0.0.1:5199',changeOrigin:true}}}});
