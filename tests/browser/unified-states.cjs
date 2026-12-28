// All primary surfaces and all storage zones must remain usable with real
// authenticated empty and sparse kitchens. Fixtures are test-only records.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const root='http://127.0.0.1:4184',out=process.env.SPOON_UNIFIED_STATES_DIR||'test-reports/screens/unified-states';
fs.mkdirSync(out,{recursive:true});
const seed=mode=>JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/today-states.mts',mode],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
(async()=>{
 const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});
 try {
  for(const mode of ['empty','text']){
   const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce',serviceWorkers:'allow'});
   await c.addCookies([{name:'qa-user',value:'unified'+mode,domain:'127.0.0.1',path:'/'}]);
   const state=seed(mode),old=await (await c.request.get(root+'/api/kitchen')).json();
   const put=await c.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state}});
   assert.equal(put.status(),200);
   const p=await c.newPage();await p.goto(root);await p.locator('.today-stage').waitFor();
   await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
   const tab=name=>p.locator('.workspace-navigation').getByRole('button',{name,exact:true}).click();
   const shot=async(name)=>{
    await p.evaluate(async()=>{window.scrollTo(0,0);await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.getBoundingClientRect().top<innerHeight&&x.getBoundingClientRect().height>0).map(x=>x.decode().catch(()=>{})))});
    for(const width of [320,390,430]){await p.setViewportSize({width,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),mode+' '+name+' '+width+' overflow')}
    await p.setViewportSize({width:390,height:844});await p.screenshot({path:out+'/'+mode+'-'+name+'.png'});
   };
   await shot('Today');
   await tab('Fridge');await shot('Fridge');
   if(mode==='text'){
    const item=p.locator('.living-shelf-item').filter({hasText:'unillustrated test food'});
    await item.waitFor();assert.equal(await item.locator('img').count(),0,'unknown ingredient must not display unrelated art');
    await item.click();await shot('FoodDetails');await p.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
   }else assert.equal(await p.locator('.living-shelf-item').count(),0);
   for(const zone of ['Freezer','Pantry']){
    await p.locator('.fridge-storage-switch').getByRole('button',{name:new RegExp('^'+zone)}).click();await shot(zone);
    assert.equal(await p.locator('.living-shelf-item').count(),0,'empty storage zone must not display stock');
   }
   await tab('Cook');await shot('Cook');await tab('Plan');await shot('Plan');
   await p.getByRole('button',{name:'Shopping list',exact:true}).click();await shot('Shopping');
   await p.getByRole('button',{name:'Close shopping list'}).click();await tab('Kitchen');await shot('Kitchen');
   const current=await (await c.request.get(root+'/api/kitchen')).json();
   assert.deepEqual(current.state.batches,state.batches);assert.deepEqual(current.state.logs,state.logs);
   console.log('PASS: authenticated',mode,'five tabs, empty storage zones, shopping and correct stock/history');
   await c.close();
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
