import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('dist'), prefix='/spoonhop/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');
 if(!u.pathname.startsWith(prefix))throw Error();
 const p=resolve(root,u.pathname.slice(prefix.length)||'index.html');
 if(!p.startsWith(root+'/')||!(await stat(p)).isFile())throw Error();
 res.writeHead(200,{'content-type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p));
}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(4188,'127.0.0.1',r));
const browser=await chromium.launch();
try{
 const context=await browser.newContext({viewport:{width:390,height:844},locale:'en-AU'});
 const page=await context.newPage(), failures=[], external=[];
 page.on('pageerror',e=>failures.push(e.message));
 page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:4188/spoonhop/'))external.push(r.url())});
 const base='http://127.0.0.1:4188/spoonhop/';
 await page.goto(base);
 await page.getByText('Public demo · browser only',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Fridge',exact:true}).last().click();
 await page.getByText('My fridge',{exact:true}).first().waitFor();
 const images=await page.locator('img').evaluateAll(async es=>Promise.all(es.map(async e=>{try{await e.decode();return e.naturalWidth>0}catch{return false}})));
 assert(images.length>0&&images.every(Boolean),'Fridge images must load from project base');
 const sw=await page.evaluate(async()=>{const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW did not activate')),15000))]);return reg.scope});
 assert.equal(sw,base);
 assert.equal((await context.request.get(base+'api/kitchen')).status(),404);
 assert.deepEqual(failures,[]);assert.deepEqual(external,[]);
 console.log('Public Pages mobile smoke: sample fridge, local images, scoped PWA, cloud endpoint absent');
}finally{await browser.close();server.close()}
