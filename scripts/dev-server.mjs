import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {photoAPI} from '../worker/photos.js';
const dist=resolve(import.meta.dirname,'../dist');
const types={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
createServer(async(req,res)=>{try{const url=new URL(req.url,'http://127.0.0.1:8765');if(url.pathname.startsWith('/api/')){let body='';for await(const chunk of req)body+=chunk;const response=await photoAPI(new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body}:{})}));res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return}const path=resolve(dist,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!path.startsWith(dist+'/'))throw Error('Not found');res.writeHead(200,{'content-type':types[extname(path)]||'text/plain'});res.end(await readFile(path))}catch(e){res.writeHead(404);res.end('Not found')}}).listen(8765,'127.0.0.1',()=>console.log('Preview: http://127.0.0.1:8765'));
