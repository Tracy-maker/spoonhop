const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
// Isolated QA account via the built Worker. No real kitchen, production DB, or inference.
const root=process.env.SPOON_COOK_TEST_ROOT||'http://127.0.0.1:4184',out=process.env.SPOON_COOK_SCREEN_DIR||'test-reports/screens/cook-unified';
fs.mkdirSync(out,{recursive:true});
const fixture=JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/reference-kitchen.mts'],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
fixture.customRecipes.push({id:'qa-unillustrated-cook',name:'Unillustrated family dish with a very long name for small screens',region:'QA recipe',time:15,servings:2,emoji:'',ingredients:[{name:'tomato',qty:1,unit:'pcs'}],steps:Array.from({length:14},(_,i)=>'Follow the written recipe, step '+(i+1)+'. No process illustration has been reviewed for this instruction.')});
(async()=>{
 const b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-gpu'],...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
 try{
  const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce',serviceWorkers:'allow'});
  await c.addCookies([{name:'qa-user',value:'cookingqa',domain:'127.0.0.1',path:'/'}]);
  const old=await(await c.request.get(root+'/api/kitchen')).json();
  const write=await c.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:fixture}});assert.equal(write.status(),200);
  const p=await c.newPage();await p.goto(root);
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const tab=n=>p.locator('.workspace-navigation').getByRole('button',{name:n,exact:true}).click(),m=p.locator('dialog[open]');
  const capture=async(name)=>{await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.getBoundingClientRect().top<innerHeight&&x.getBoundingClientRect().height>0).map(x=>x.decode().catch(()=>{})))});await p.screenshot({path:out+'/'+name+'.png'});};
  const noOverflow=async()=>assert(await p.evaluate(()=>{const d=document.querySelector('dialog[open]');return document.documentElement.scrollWidth<=innerWidth+1&&(!d||d.scrollWidth<=d.clientWidth+2)}));
  await tab('Cook');await p.locator('.quick-culinary-lead').getByRole('heading',{name:'Pan-fried dumplings'}).waitFor();
  assert.match(await p.locator('.quick-culinary-lead').innerText(),/Confirmed package directions/);
  assert.match(await p.locator('.quick-culinary-lead').innerText(),/From your freezer · 2 pack/);
  await capture('cook');
  await p.locator('.quick-culinary-lead').getByRole('button',{name:'Start cooking'}).click();
  assert(await m.getByText('No automatic cooking time or safety estimate.').isVisible());
  await m.getByRole('button',{name:'Close',exact:true}).click();
  await p.getByRole('button',{name:'Find a recipe or ingredient',exact:true}).click();assert(await p.getByRole('button',{name:'Find a dish',exact:true}).isVisible());
  await p.getByRole('button',{name:'Find a dish',exact:true}).click();await m.getByRole('button',{name:'Close',exact:true}).click();
  await p.getByRole('textbox',{name:'Find a recipe or ingredient',exact:true}).fill('Unillustrated family dish');
  assert.equal(await p.locator('.studio-lead img').count(),0);
  await p.locator('.studio-lead').getByRole('button',{name:'Start cooking',exact:true}).click();
  assert(await m.getByText('Step 1 of 14',{exact:true}).isVisible());
  assert.equal(await m.locator('.step-process-art').count(),0);
  assert(await m.getByText(/No process illustration has been reviewed/).isVisible());
  await p.setViewportSize({width:320,height:844});await noOverflow();await capture('cook-text-long-320');
  await p.setViewportSize({width:390,height:844});await m.getByRole('button',{name:'Close',exact:true}).click();
  await tab('Plan');await p.locator('.mealrow').filter({hasText:'Dinner'}).getByRole('button',{name:'Open',exact:true}).click();
  await m.getByRole('button',{name:'Start cooking',exact:true}).click();await m.getByRole('button',{name:'Next step',exact:true}).click();
  assert.equal(await m.getByText('Step 2 of 4',{exact:true}).count(),1);
  assert.match(await m.locator('.step-process-art').getAttribute('src'),/pan-fry-dumplings/);
  await m.getByLabel('Custom timer (minutes)').fill('3');await m.getByRole('button',{name:'Set custom timer'}).click();await m.getByRole('button',{name:'Pause',exact:true}).click();
  const remaining=async()=>{const [mm,ss]=(await m.getByRole('timer').innerText()).split(':').map(Number);return mm*60+ss};
  let seconds=await remaining();assert(seconds>=170&&seconds<=180);
  await m.getByRole('button',{name:'+ 1 min',exact:true}).click();assert.equal(await remaining(),seconds+60);
  await m.getByRole('button',{name:'Previous',exact:true}).click();assert.equal(await remaining(),seconds+60);
  await m.getByRole('button',{name:'Next step',exact:true}).click();assert.equal(await remaining(),seconds+60);
  await m.getByRole('button',{name:'Reset',exact:true}).click();assert.equal(await remaining(),0);
  await m.getByLabel('Custom timer (minutes)').fill('3');await m.getByRole('button',{name:'Set custom timer'}).click();await m.getByRole('button',{name:'Pause',exact:true}).click();
  await capture('cooking-mode');for(const w of [320,360,430]){await p.setViewportSize({width:w,height:844});await noOverflow()}
  await m.getByRole('button',{name:'Close',exact:true}).click();
  const final=await(await c.request.get(root+'/api/kitchen')).json();assert.deepEqual(final.state.batches,fixture.batches);assert.deepEqual(final.state.logs,fixture.logs);
  console.log('PASS: Cook and Cooking Mode; authenticated isolated Worker + enabled SW; exact quick art/source/storage; text-only long recipe; 14-step progress; timer pause/add/reset/step preservation; 320/360/390/430; no stock mutation before review.');
  await c.close();
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
