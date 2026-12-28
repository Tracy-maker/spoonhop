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
 const base='http://127.0.0.1:4188/spoonhop/';
 for(const [width,height] of [[320,700],[390,844],[430,932],[768,1024],[1024,768],[1280,800],[1440,900],[1920,1080]]){
  const ctx=await browser.newContext({viewport:{width,height},locale:'en-AU',timezoneId:'Australia/Melbourne'});
  const page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))external.push(r.url())});
  await page.addInitScript(()=>Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:undefined}));
  await page.goto(base);await page.locator('.today-stage').waitFor();
  const nav=name=>page.locator('.workspace-navigation').getByRole('button',{name,exact:true}).click();
  for(const tab of ['Today','Fridge','Cook','Plan','Kitchen']){
   await nav(tab);
   assert.equal(await page.locator('.kitchen-workspace[data-surface="'+tab+'"]').count(),1);
   assert.equal(await page.locator('.demo-disclosure').count(),0);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tab+' horizontal overflow at '+width);
   const images=await page.locator('img').evaluateAll(async es=>Promise.all(es.map(async e=>{try{await e.decode();return e.naturalWidth>0}catch{return false}})));
   assert(images.every(Boolean),tab+' image load at '+width);
  }
  const reg=await page.evaluate(async()=>{const r=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW did not activate')),15000))]);return r.scope});
  assert.equal(reg,base);assert.equal((await ctx.request.get(base+'api/kitchen')).status(),404);
  if(width===390||width===1440){
   await nav('Today');await page.locator('.today-pantry').click();
   await page.locator('.fridge-unified[data-storage=pantry]').waitFor();
   await page.locator('.fridge-room-header').getByRole('button',{name:'Add groceries',exact:true}).click();
   const dialog=page.locator('dialog[open]');
   await dialog.getByLabel('Ingredient',{exact:true}).fill('apple');await dialog.getByLabel('Quantity',{exact:true}).fill('3');
   await dialog.getByLabel('Paid price (original purchase total)').fill('4.50');
   await dialog.getByRole('button',{name:'Save to fridge'}).click();
   await page.locator('.fridge-storage-switch').getByRole('button',{name:/^Fridge/}).click();
   await page.locator('.living-shelf-item').filter({hasText:'apple'}).waitFor();
   await page.reload();await page.locator('.today-stage').waitFor();await nav('Fridge');
   await page.locator('.living-shelf-item').filter({hasText:'apple'}).waitFor();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('Public Pages layout and local-only checks passed:',width);await ctx.close();
 }
}finally{await browser.close();server.close()}
