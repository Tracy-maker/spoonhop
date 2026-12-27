// Local-only acceptance harness. Synthetic accounts and an in-memory SQLite
// adapter exercise the same built Worker without reaching production D1.
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import worker from '../dist/server/index.js';
const project=path.dirname(fileURLToPath(new URL('../package.json',import.meta.url)));
const defaultRoot=path.join(project,'dist/client');
const staticRoot=()=>process.env.SPOON_QA_STATIC_ROOT_FILE?fs.readFileSync(process.env.SPOON_QA_STATIC_ROOT_FILE,'utf8').trim():defaultRoot;
const db=new DatabaseSync(':memory:');db.exec(fs.readFileSync(path.join(project,'drizzle/0000_kitchen.sql'),'utf8'));
const DB={prepare(sql){const stmt=db.prepare(sql);let args=[];const p={bind(...a){args=a;return p},async first(){return stmt.get(...args)||null},async run(){return {meta:{changes:Number(stmt.run(...args).changes)}}}};return p}};
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.gz':'application/gzip'};
const ASSETS={fetch:async req=>{const root=staticRoot(),u=new URL(req.url),p=path.resolve(root,'.'+(u.pathname==='/'?'/index.html':u.pathname));if(!p.startsWith(root+path.sep)||!fs.existsSync(p)||!fs.statSync(p).isFile())return new Response('Not found',{status:404});return new Response(fs.readFileSync(p),{headers:{'Content-Type':MIME[path.extname(p)]||'application/octet-stream'}})}};
const server=http.createServer(async(req,res)=>{try{const body=[];for await(const chunk of req)body.push(chunk);const headers=new Headers(req.headers);headers.delete('oai-authenticated-user-id');
 const user=/qa-user=([a-z]+)/.exec(req.headers.cookie||'')?.[1];if(user)headers.set('oai-authenticated-user-id',user);
 const r=await worker.fetch(new Request('http://127.0.0.1:4184'+req.url,{method:req.method,headers,...(body.length?{body:Buffer.concat(body)}:{})}),{DB,ASSETS});res.writeHead(r.status,Object.fromEntries(r.headers.entries()));res.end(Buffer.from(await r.arrayBuffer()))
 }catch{res.writeHead(500);res.end('Synthetic acceptance adapter error')}});server.listen(4184,'127.0.0.1',()=>console.log('Local synthetic acceptance: http://127.0.0.1:4184'));
