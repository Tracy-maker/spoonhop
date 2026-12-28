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
 await page.locator('.today-stage').waitFor();assert.equal(await page.getByText('Public demo · browser only',{exact:true}).count(),0);
 for(const width of [390,768]){await page.setViewportSize({width,height:844});for(const tab of ['Today','Fridge','Cook','Plan','Kitchen']){await page.locator('.nav').getByRole('button',{name:tab,exact:true}).click();assert.equal(await page.locator('.demo-disclosure').count(),0);assert.equal(await page.getByText('Public demo · browser only',{exact:true}).count(),0)}}await page.setViewportSize({width:390,height:844});await page.getByRole('button',{name:'Fridge',exact:true}).last().click();
 await page.getByRole('button',{name:'My fridge setup'}).click();const setup=page.getByRole('dialog',{name:'My fridge setup'});await setup.getByLabel('Appliance type').selectOption('Compact / single door');await setup.getByLabel('Total declared volume (L)',{exact:true}).fill('180');await setup.getByRole('button',{name:'Save my layout'}).click();await page.locator('.profile-storage-space').waitFor();await page.reload();await page.locator('.today-stage').waitFor();await page.locator('.nav').getByRole('button',{name:'Fridge',exact:true}).click();await page.locator('.profile-storage-space').waitFor();await page.getByRole('button',{name:'My fridge setup'}).click();let again=page.getByRole('dialog',{name:'My fridge setup'});assert.equal(await again.getByLabel('Total declared volume (L)',{exact:true}).inputValue(),'180');await again.getByRole('button',{name:'Restore standard layout'}).click();await page.locator('.profile-storage-space').waitFor({state:'detached'});
 
 await page.getByText('My fridge',{exact:true}).first().waitFor();
 const images=await page.locator('img').evaluateAll(async es=>Promise.all(es.map(async e=>{try{await e.decode();return e.naturalWidth>0}catch{return false}})));
 assert(images.length>0&&images.every(Boolean),'Fridge images must load from project base');
 const sw=await page.evaluate(async()=>{const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW did not activate')),15000))]);return reg.scope});
 assert.equal(sw,base);
 assert.equal((await context.request.get(base+'api/kitchen')).status(),404);
 assert.deepEqual(failures,[]);assert.deepEqual(external,[]);
 console.log('Public Pages mobile smoke: sample fridge, local images, scoped PWA, cloud endpoint absent');
 const wide=await browser.newContext({viewport:{width:1440,height:900},locale:'en-AU'});
 const w=await wide.newPage(),wideExternal=[],wideErrors=[];
 w.on('pageerror',e=>wideErrors.push(e.message));w.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))wideExternal.push(r.url())});
 await w.addInitScript(()=>Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:undefined}));
 await w.goto(base);await w.locator('.today-stage').waitFor();
 const shots=process.env.SPOON_PUBLIC_SHOTS;
 for(const tab of ['Today','Fridge','Cook','Plan','Kitchen']){
  await w.locator('.nav').getByRole('button',{name:tab,exact:true}).click();
  assert.equal(await w.locator('.demo-disclosure').count(),0);
  assert.equal(await w.locator('.studio-header-shell').count(),1);
  if(tab==='Cook'){assert(await w.locator('.cookbook-cuisine-select select').isVisible());await w.locator('.cookbook-cuisine-select select').selectOption('group:Chinese');}
  if(tab==='Kitchen'){const head=await w.locator('.kitchen-journal-head').boundingBox(),overview=await w.locator('.kitchen-overview').boundingBox(),journal=await w.locator('.kitchen-journal').boundingBox();assert(head.y<overview.y&&Math.abs(overview.y-journal.y)<12,'empty Kitchen heading and overview must be above fold and aligned');assert.equal(await w.locator('.passport-entry-art').count(),0);}
  if(shots){await w.evaluate(async()=>{window.scrollTo(0,0);await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight).map(i=>i.decode().catch(()=>{})))});await w.screenshot({path:shots+'/'+tab+'.png'})}
 }
 await w.locator('.nav').getByRole('button',{name:'Today',exact:true}).click();await w.locator('.today-quick').getByRole('button',{name:'Add groceries'}).click();const dialog=w.locator('dialog[open]');
 await dialog.getByRole('button',{name:'Barcode',exact:true}).click();await dialog.getByText('Camera unavailable. Upload an image or enter the details manually.').waitFor();
 await dialog.getByLabel('Barcode digits').fill('4006381333931');await dialog.getByRole('button',{name:'Lookup product'}).click();await dialog.getByLabel('Ingredient',{exact:true}).waitFor();
 await dialog.getByRole('button',{name:'Close',exact:true}).click();await w.locator('.nav').getByRole('button',{name:'Plan',exact:true}).click();
 assert.equal(await w.getByRole('region',{name:'Seven-day meal overview'}).locator('.desktop-week-day').count(),7);
 await w.getByRole('button',{name:'Open shopping list'}).click();await w.getByRole('button',{name:'Upload receipt'}).click();await dialog.getByLabel('Upload existing receipt image').waitFor({state:'attached'});
 await dialog.getByRole('button',{name:'Close',exact:true}).click();await w.getByRole('button',{name:'Close shopping list'}).click();await w.locator('footer').getByRole('button',{name:'Privacy Policy'}).click();await dialog.getByText(/This public demo stores your records only in this browser/).waitFor();
 assert.deepEqual(wideErrors,[]);assert.deepEqual(wideExternal,[]);await wide.close();
 console.log('Public Pages desktop smoke: no-camera fallback, offline barcode entry, full week, upload-first receipt, privacy disclosure; no external/cloud requests.');

}finally{await browser.close();server.close()}
