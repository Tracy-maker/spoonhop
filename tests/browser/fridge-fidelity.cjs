// Real authenticated local Worker + isolated synthetic kitchen; no production requests.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const root=process.env.SPOON_QA_ROOT||'http://127.0.0.1:4184';
const out=process.env.SPOON_FRIDGE_SCREEN_DIR||'test-reports/screens/fridge-unified';
fs.mkdirSync(out,{recursive:true});
const fixture=JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/reference-kitchen.mts'],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
(async()=>{
 const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),headless:true,args:['--no-sandbox']});
 try {
  const ctx=await b.newContext({viewport:{width:390,height:844},locale:'en-AU',timezoneId:'Australia/Melbourne',reducedMotion:'reduce',serviceWorkers:'allow'});
  await ctx.addCookies([{name:'qa-user',value:'fridgefidelity',domain:'127.0.0.1',path:'/'}]);
  const old=await (await ctx.request.get(root+'/api/kitchen')).json(),put=await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:fixture}});
  assert.equal(put.status(),200);
  const p=await ctx.newPage();await p.goto(root);
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await p.getByText('Sample kitchen · demonstration data, not current store prices.').waitFor();
  await p.locator('.workspace-navigation').getByRole('button',{name:'Fridge',exact:true}).click();
  const area=name=>p.locator('.fridge-storage-switch button').filter({hasText:name}).click();
  const shot=async(name)=>{
   await p.evaluate(async()=>{window.scrollTo(0,0);if(document.querySelector('dialog[open]'))document.querySelector('dialog[open]').scrollTop=0;await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.getBoundingClientRect().top<innerHeight&&x.getBoundingClientRect().height>0).map(x=>x.decode().catch(()=>{})))});
   await p.waitForTimeout(120);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' document overflow');
   await p.screenshot({path:out+'/'+name+'.png'});
  };
  assert.equal(await p.locator('.living-shelf-item').count(),8);
  assert.match(await p.locator('.fridge-mobile-dock').innerText(),/tomato/i);
  await shot('Fridge');
  await p.locator('.living-shelf-item').filter({hasText:'milk'}).click();
  assert(await p.locator('dialog[open] .quick-food-title').isVisible());
  await shot('Food-details');
  assert.match(await p.locator('dialog[open]').innerText(),/Use amount/);
  assert.equal(await p.locator('dialog[open]').getByLabel('Quick quantity').inputValue(),'1');
  await p.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
  await area('Freezer');assert.equal(await p.locator('.living-shelf-item').count(),1);
  assert.match(await p.locator('.living-storage-background').getAttribute('src'),/freezer-interior\.webp/);
  assert.match(await p.locator('.living-shelf-item').innerText(),/Frozen dumplings/i);
  await shot('Freezer');
  await p.getByRole('button',{name:'Close door',exact:true}).click();assert(!await p.locator('.living-storage-items').isVisible());await shot('Freezer-closed');
  await p.getByRole('button',{name:'Open door',exact:true}).click();assert(await p.locator('.living-storage-items').isVisible());
  await area('Pantry');assert.equal(await p.locator('.living-shelf-item').count(),1);assert.match(await p.locator('.living-storage-background').getAttribute('src'),/pantry-cabinet\.webp/);await shot('Pantry');
  // Actual batch movement through the same details control and account write.
  await p.locator('.living-shelf-item').click();const m=p.locator('dialog[open]');await m.getByLabel('Quick storage').selectOption('Freezer');const saved=p.waitForResponse(r=>r.url()===root+'/api/kitchen'&&r.request().method()==='PUT'&&r.ok(),{timeout:10000});await m.getByRole('button',{name:'Done',exact:true}).click();await saved;await m.waitFor({state:'hidden'});assert(await p.locator('.living-empty-storage').isVisible());await shot('Pantry-empty');
  await area('Freezer');assert.equal(await p.locator('.living-shelf-item').count(),2);
  for(const w of [320,360,430,768,1440]){
   await p.setViewportSize({width:w,height:844});
   for(const s of ['Fridge','Freezer','Pantry']){await area(s);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),w+' '+s)}
  }
  await p.setViewportSize({width:390,height:844});await area('Fridge');
  const before=await (await ctx.request.get(root+'/api/kitchen')).json();
  assert.equal(before.state.batches.find(x=>x.name==='rice').storage,'Freezer');
  assert.equal(before.state.batches.find(x=>x.name==='rice').qty,600);
  assert.deepEqual(before.state.logs,fixture.logs,'moving a batch must not rewrite purchase history');
  console.log('PASS: authenticated fixture, isolated actual Worker moves preserved quantity/purchase history; Fridge+Freezer+Pantry, closed door & empty area screenshots; 15 additional storage viewport checks.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
