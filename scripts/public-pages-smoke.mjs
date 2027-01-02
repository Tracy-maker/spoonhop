import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('dist'), prefix='/spoonhop/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(!u.pathname.startsWith(prefix))throw Error();const p=resolve(root,u.pathname.slice(prefix.length)||'index.html');if(!p.startsWith(root+'/')||!(await stat(p)).isFile())throw Error();res.writeHead(200,{'content-type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p));}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(4188,'127.0.0.1',r));
const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const base='http://127.0.0.1:4188/spoonhop/';
 for(const [width,height] of [[320,700],[390,844],[768,1024],[1440,900],[1920,1080]]){
 const context=await browser.newContext({viewport:{width,height},screen:{width,height},hasTouch:width<=768,isMobile:width<=768,locale:'en-AU',timezoneId:'Australia/Melbourne'});
 // This is an isolated UI smoke: real gallery and anonymous Firebase rules are independently checked prior to deployment. No account writes.
 await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const page=await context.newPage(),errors=[],immersiveRequests=[],privateRequests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{const path=new URL(r.url()).pathname;if(/\/immersive\/v[567]\//.test(path)||/\/assets\/kitchenScene-/.test(path))immersiveRequests.push(path);if(path.endsWith('/api/kitchen'))privateRequests.push(r.url())});
 const eligible=width>=768;
 const enterClassic=async()=>{if(eligible){await page.locator('.immersive-kitchen[data-render-mode="original-illustration"]').waitFor();await page.getByRole('heading',{name:'Illustrated kitchen',exact:true}).waitFor();await page.getByRole('button',{name:'Retry 3D',exact:true}).waitFor();await page.locator('.immersive-canvas canvas').waitFor({state:'detached'});assert.equal(await page.locator('.immersive-canvas canvas').count(),0,'blocked gallery must dispose failed WebGL');assert(immersiveRequests.some(p=>/\/assets\/kitchenScene-/.test(p)),'eligible desktop/tablet attempts actual renderer');await page.getByRole('button',{name:'Fridge',exact:true}).click();await page.getByRole('complementary',{name:'Fridge'}).waitFor();await page.getByRole('button',{name:'Close kitchen detail'}).click();await page.getByRole('button',{name:'Open Classic View',exact:true}).click();}else assert.equal(await page.locator('.immersive-kitchen').count(),0);await page.locator('.today-meal-workspace .today-meal-slot').first().waitFor();if(!eligible)assert(immersiveRequests.every(p=>p.includes('/mobile-home/')),'phone requests no 3D assets');};
 await page.goto(base);await enterClassic();
 assert.equal(await page.locator('.today-meal-workspace .today-meal-slot').count(),3);
 const favicon=await page.locator('link[rel=icon]').getAttribute('href');assert(favicon?.includes('/spoonhop/spoon.svg'));assert.equal((await context.request.get(new URL(favicon,base).href)).status(),200);
 const nav=name=>page.locator('.workspace-navigation').getByRole('button',{name,exact:true}).click();
 for(const tab of ['Today','Fridge','Cook','Plan','Kitchen']){await nav(tab);assert.equal(await page.locator('.kitchen-workspace[data-surface="'+tab+'"]').count(),1);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tab+' overflow '+width);}
 const reg=await page.evaluate(async()=>{const r=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW did not activate')),15000))]);return r.scope});assert.equal(reg,base);assert.equal((await context.request.get(base+'api/kitchen')).status(),404);
 if(width===390||width===1440){if(width===390)await page.getByRole('button',{name:'Settings',exact:true}).click();await page.getByRole('button',{name:'Backup & sync',exact:true}).click();const account=page.locator('dialog[open]');await account.getByRole('heading',{name:'SpoonHop account'}).waitFor();await account.getByRole('button',{name:'Create an account',exact:true}).waitFor();await account.getByRole('button',{name:'Close',exact:true}).click();await account.waitFor({state:'hidden'});await nav('Fridge');await page.getByRole('button',{name:'Add groceries',exact:true}).first().click();const dialog=page.locator('dialog[open]');await dialog.getByLabel('Ingredient',{exact:true}).fill('apple');await dialog.getByLabel('Quantity',{exact:true}).fill('3');await dialog.getByLabel('Paid price (original purchase total)').fill('4.50');await dialog.getByRole('button',{name:/^Save to (fridge|freezer|pantry)$/i}).click();await dialog.waitFor({state:'hidden'});await page.reload();await enterClassic();await nav('Fridge');await page.getByText('apple',{exact:true}).first().waitFor();}
 assert.deepEqual(errors,[]);assert.deepEqual(privateRequests,[],'official Pages app never requests the private Worker');await context.close();console.log('PASS isolated public layout, guest data and Favicon',width);
 }
}finally{await browser.close();server.close()}
