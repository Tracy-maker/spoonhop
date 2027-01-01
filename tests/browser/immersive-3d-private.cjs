const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.IMMERSIVE_TEST_URL||'http://127.0.0.1:8808',out=process.env.IMMERSIVE_PROOF||'../spoon-immersive-proof';
assert.ok(/^http:\/\/127\.0\.0\.1:\d+$/.test(base),'private local test only');
fs.mkdirSync(out,{recursive:true});
const shot=(p,name)=>p.screenshot({path:path.join(out,name+'.png'),animations:'disabled',timeout:90000});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const log=(...args)=>console.log(...args);
const launch=()=>chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']});
async function setup(browser,options,when='2027-01-01T02:00:00Z'){
 const ctx=await browser.newContext({...options,serviceWorkers:'allow',locale:'en-AU',timezoneId:'Australia/Melbourne'});
 const page=await ctx.newPage();page.setDefaultTimeout(45000);page.setDefaultNavigationTimeout(90000);await page.clock.setFixedTime(new Date(when));
 const errors=[],requests=[],writes=[];page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>{requests.push(r.url());if(r.method()!=='GET'&&r.method()!=='HEAD')writes.push([r.method(),r.url()]);});
 await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===base?r.continue():r.abort()});
 return {ctx,page,errors,requests,writes};
}
async function open(page){
 await page.goto(base+'/?editorial-sample=1',{waitUntil:'domcontentloaded'});
 const canvas=page.locator('canvas[data-model-ready=true]');await canvas.waitFor({timeout:90000});
 await page.waitForFunction(()=>document.querySelector('canvas')?.getAttribute('data-animals')?.split(',').length===5,{timeout:90000});
 assert.equal(await canvas.getAttribute('data-roots'),'9');assert.equal(await canvas.getAttribute('data-door-clips'),'5');assert.equal(await canvas.getAttribute('data-lightmaps'),'7');assert.equal(await canvas.getAttribute('data-grove'),'4');
 return canvas;
}
async function angle(page,name,target,tolerance=.04){
 await page.waitForFunction(({name,target,tolerance})=>Math.abs(Number(document.querySelector('canvas')?.getAttribute('data-door-'+name+'-angle'))-target)<tolerance,{name,target,tolerance},{timeout:60000});
 return Number(await page.locator('canvas').getAttribute('data-door-'+name+'-angle'));
}
const rad=d=>d*Math.PI/180;
async function select(page,place){await page.getByRole('button',{name:place,exact:true}).click();await page.locator('aside[aria-label="'+place+'"]').waitFor();}
async function close(page){await page.getByRole('button',{name:'Close kitchen detail',exact:true}).click();await page.locator('.immersive-panel').waitFor({state:'detached'});}
async function record(page,label){
 const cdp=await page.context().newCDPSession(page);const dir=path.join(out,label+'-frames');fs.mkdirSync(dir,{recursive:true});let i=0,last=0,frames=[];
 cdp.on('Page.screencastFrame',async frame=>{try{const stamp=frame.metadata.timestamp||Date.now()/1000;if(i<150&&stamp-last>=.075){const file=String(i++).padStart(4,'0')+'.jpg';fs.writeFileSync(path.join(dir,file),Buffer.from(frame.data,'base64'));frames.push({file,timestamp:stamp});last=stamp;}await cdp.send('Page.screencastFrameAck',{sessionId:frame.sessionId});}catch{}});
 await cdp.send('Page.startScreencast',{format:'jpeg',quality:80,maxWidth:1280,maxHeight:960,everyNthFrame:1});
 return async()=>{await cdp.send('Page.stopScreencast').catch(()=>{});await delay(100);fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify(frames));await cdp.detach().catch(()=>{});log('ACTUAL_SCREENCAST',label,frames.length);return frames.length};
}
(async()=>{
 const browser=await launch();try{
  // Desktop actual GPU path, normal-motion source clips, clear UI and same data.
  const d=await setup(browser,{viewport:{width:1440,height:900},deviceScaleFactor:1,reducedMotion:'no-preference'});
  const cp=await open(d.page);assert.equal(await cp.getAttribute('data-quality'),'desktop');log('DESKTOP',await cp.evaluate(e=>({...e.dataset,w:e.width,h:e.height})));
  // Pause only independent wildlife movement for precise screenshots;
  // door and camera animation still execute normally.
  await d.page.getByRole('button',{name:'Pause animal motion',exact:true}).click();
  await shot(d.page,'desktop-day');
  const stopRecording=await record(d.page,'desktop-actual');
  // Raycast the real fridge door: its calibrated visible position is at x~1140.
  await d.page.mouse.click(1145,300);await d.page.locator('aside[aria-label="Fridge"]').waitFor();
  await angle(d.page,'fridge-door',rad(73));assert.match(await d.page.locator('.immersive-panel').innerText(),/11 recorded ingredient batches/);
  await shot(d.page,'desktop-fridge');
  // Keep original fixtures and exact physical motion independent.
  await select(d.page,'Freezer');await angle(d.page,'freezer-door',rad(68));await angle(d.page,'fridge-door',0);assert.match(await d.page.locator('.immersive-panel').innerText(),/4 recorded ingredient batches/);await shot(d.page,'desktop-freezer');
  await select(d.page,'Pantry');await angle(d.page,'pantry-left-door',rad(61));await angle(d.page,'pantry-right-door',rad(61));await angle(d.page,'freezer-door',0);assert.match(await d.page.locator('.immersive-panel').innerText(),/6 recorded ingredient batches/);await shot(d.page,'desktop-pantry');
  await close(d.page);await angle(d.page,'pantry-left-door',0);await angle(d.page,'pantry-right-door',0);
  await d.page.getByRole('button',{name:'Open kitchen window',exact:true}).click();await angle(d.page,'window-sash',rad(38));await shot(d.page,'desktop-window');
  await d.page.getByRole('button',{name:'Close kitchen window',exact:true}).click();await angle(d.page,'window-sash',0);
  const cameraBefore=await cp.getAttribute('data-camera');await d.page.mouse.move(690,390);await d.page.mouse.down();await d.page.mouse.move(835,400,{steps:10});await d.page.mouse.up();
  await d.page.waitForFunction(before=>document.querySelector('canvas')?.dataset.camera!==before,cameraBefore);await shot(d.page,'desktop-orbit');
  await d.page.getByRole('button',{name:'Reset kitchen view',exact:true}).click();await d.page.waitForFunction(()=>document.querySelector('canvas')?.dataset.camera?.startsWith('0.000,1.430,0.000'));
  await select(d.page,'Table'.replace('Table','Dining table'));assert.match(await d.page.locator('.immersive-panel').innerText(),/Today’s meal plan/);await shot(d.page,'desktop-table');
  await close(d.page);await select(d.page,'Cooktop');await shot(d.page,'desktop-cooktop');
  await d.page.getByRole('button',{name:'Explore recipes',exact:true}).click();await d.page.locator('.kitchen-workspace[data-surface="Cook"]').waitFor();await stopRecording();
  await d.page.getByRole('button',{name:'Explore 3D kitchen',exact:true}).click();await d.page.locator('canvas[data-model-ready=true]').waitFor({timeout:90000});
  // Change to reduced motion for reentry/transaction checks, avoiding
  // redundant rendering while exercising the existing actual AddForm.
  await d.page.emulateMedia({reducedMotion:'reduce'});await select(d.page,'Freezer');await angle(d.page,'freezer-door',rad(68));await d.page.getByRole('button',{name:'Add groceries',exact:true}).click();
  const m=d.page.locator('dialog[open]');await m.waitFor();assert.equal(await m.getByRole('radio',{name:'Freezer',exact:true}).isChecked(),true);
  await m.getByLabel('Ingredient',{exact:true}).fill('Frozen peas');await m.getByLabel('Quantity',{exact:true}).fill('2');await m.getByLabel('Unit',{exact:true}).selectOption('pack');
  const save=m.getByRole('button',{name:/Save to freezer/i});await save.click();await m.waitFor({state:'hidden'});await d.page.locator('.kitchen-workspace[data-surface="Fridge"]').waitFor();
  await d.page.getByRole('button',{name:'Explore 3D kitchen',exact:true}).click();await d.page.locator('canvas[data-model-ready=true]').waitFor({timeout:90000});
  await select(d.page,'Freezer');assert.match(await d.page.locator('.immersive-panel').innerText(),/5 recorded ingredient batches/);await shot(d.page,'desktop-stock-updated');
  await d.page.getByRole('button',{name:'View inventory',exact:true}).click();await d.page.locator('.kitchen-workspace[data-surface="Fridge"]').waitFor();assert.equal(await d.page.locator('[data-storage="freezer"]').count()>0,true);
  assert.deepEqual(d.errors,[]);assert.deepEqual(d.writes,[]);await d.ctx.close();log('PASS desktop source clips, raycast, orbit/reset, stock update via existing AddForm, Cook/Classic/inventory; zero API writes');
  // iPad portrait/tablet variant, actual reduced-motion and night state, touch.
  const t=await setup(browser,{viewport:{width:768,height:1024},screen:{width:768,height:1024},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'},'2027-01-01T12:00:00Z');
  const tc=await open(t.page);assert.equal(await tc.getAttribute('data-quality'),'tablet');assert.equal(await tc.getAttribute('data-light'),'Night');
  assert.ok(t.requests.some(u=>u.includes('/immersive/kitchen-tablet.glb')));assert.ok(!t.requests.some(u=>/\/immersive\/kitchen\.glb/.test(u)));
  assert.equal(await t.page.getByRole('button',{name:'Replay real animal motion'}).count(),0);await shot(t.page,'ipad-portrait-night');
  await select(t.page,'Pantry');await angle(t.page,'pantry-left-door',rad(61));await shot(t.page,'ipad-pantry-night');
  await t.page.getByRole('button',{name:'Reset kitchen view',exact:true}).click();await t.page.setViewportSize({width:1024,height:768});await shot(t.page,'ipad-landscape-night');
  await select(t.page,'Dining table');await t.page.getByRole('button',{name:'Plan meals',exact:true}).click();await t.page.locator('.kitchen-workspace[data-surface="Plan"]').waitFor();
  assert.deepEqual(t.errors,[]);assert.deepEqual(t.writes,[]);assert.ok(await t.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await t.ctx.close();log('PASS iPad emulated tablet model, night, touch/reduced, pantry and actual Plan');
  // Phone is still the exact editorial design and never requests Three/GLB.
  for(const size of [{width:390,height:844},{width:844,height:390}]){
   const m=await setup(browser,{viewport:size,screen:{width:390,height:844},deviceScaleFactor:1,hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   await m.page.goto(base+'/?editorial-sample=1');await m.page.locator('.kitchen-workspace[data-surface="Today"]').waitFor();
   assert.equal(await m.page.locator('.immersive-kitchen').count(),0);assert.equal(await m.page.getByRole('button',{name:'Explore 3D kitchen'}).count(),0);
   assert.ok(!m.requests.some(url=>/\/immersive\/|ImmersiveKitchen/.test(url)),m.requests.filter(url=>/immersive/i.test(url)).join(','));
   await m.page.evaluate(async()=>await Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
   await shot(m.page,'phone-'+size.width);assert.ok(await m.page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(m.errors,[]);assert.deepEqual(m.writes,[]);await m.ctx.close();
  }
  log('PASS phone portrait/landscape original Today, zero Three/model requests');
  // Failure uses real existing Classic View, not a synthetic block model.
  const f=await setup(browser,{viewport:{width:1280,height:800},reducedMotion:'reduce'});
  await f.page.route('**/immersive/kitchen*.glb*',r=>r.abort());await f.page.goto(base+'/?editorial-sample=1');
  await f.page.getByRole('heading',{name:'The 3D kitchen is unavailable'}).waitFor({timeout:60000});
  await f.page.getByRole('button',{name:'Open Classic View'}).click();await f.page.locator('.kitchen-workspace[data-surface="Today"]').waitFor();assert.equal(await f.page.locator('.immersive-kitchen').count(),0);
  assert.deepEqual(f.writes,[]);await f.ctx.close();log('PASS missing real model fallback to existing Classic View');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
