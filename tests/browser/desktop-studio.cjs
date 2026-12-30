const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),cp=require('node:child_process');
const root='http://127.0.0.1:4184',out=process.env.SPOON_STUDIO_SCREEN_DIR||'test-reports/screens/studio';
fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--disable-gpu']});try{
 for(const [w,h] of [[390,844],[1280,800],[1440,900],[1920,1080]]){
 const ctx=await b.newContext({viewport:{width:w,height:h},locale:'en-AU',timezoneId:'Australia/Melbourne',reducedMotion:'reduce',serviceWorkers:'allow'});
 await ctx.addCookies([{name:'qa-user',value:'desktopstudio'+['phone','small','medium','large'][[[390,844],[1280,800],[1440,900],[1920,1080]].findIndex(x=>x[0]===w)],domain:'127.0.0.1',path:'/'}]);
 const seed=JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/reference-kitchen.mts'],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));seed.demo=false;
 const prior=await(await ctx.request.get(root+'/api/kitchen')).json();
 assert.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:prior.scope,expectedRevision:prior.revision,state:seed}})).status(),200);
 const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.request().url().startsWith(root)||r.request().url().startsWith('blob:')?r.continue():r.abort());
 await p.goto(root);await p.locator('.today-stage').waitFor();await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const shot=async(name)=>{await p.evaluate(async()=>{window.scrollTo(0,0);await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.getBoundingClientRect().width>0&&i.getBoundingClientRect().height>0&&i.getBoundingClientRect().top<innerHeight).map(i=>i.decode().catch(()=>{})))});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:out+'/'+w+'-'+name+'.png'});};
 await shot('Today');await p.locator('.workspace-navigation').getByRole('button',{name:'Fridge',exact:true}).click();
 await p.locator('.living-shelf-item').filter({hasText:'milk'}).click();
 if(w===390)await p.locator('dialog[open] .quick-food-title').waitFor();else await p.locator('.fridge-selection .quick-batch-summary').waitFor();
 await shot('Fridge');if(w===390)await p.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
 if(w>=1280){
  const d=p.getByRole('complementary',{name:'Food directory'});assert(await d.isVisible());await d.getByRole('button').filter({hasText:'tomato'}).click();
  const panel=p.locator('.fridge-selection');await panel.getByRole('heading',{name:'tomato',exact:true}).waitFor();
  await panel.getByRole('button',{name:'Use one',exact:true}).click();await panel.getByText(/3 pcs/).first().waitFor();
  await panel.getByRole('button',{name:'Mark opened'}).click();
  await panel.getByText(/^Opened/).first().waitFor();
  await panel.getByRole('button',{name:'Quick restock'}).click();
  await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p.getByRole('button',{name:'Open shopping list'}).click();await p.locator('.shopping-task').filter({hasText:'tomato'}).waitFor();
  let latest;for(let i=0;i<30;i++){latest=await(await ctx.request.get(root+'/api/kitchen')).json();if(latest.state.batches.find(x=>x.name==='tomato').qty===3)break;await new Promise(r=>setTimeout(r,250));}assert.equal(latest.state.batches.find(x=>x.name==='tomato').qty,3);
  await p.locator('.workspace-navigation').getByRole('button',{name:'Fridge',exact:true}).click();await p.locator('.studio-food-directory').getByRole('button').filter({hasText:'tomato'}).click();await panel.getByLabel('Quick storage').selectOption('Pantry');await panel.getByRole('button',{name:'Done',exact:true}).click();await p.locator('.fridge-storage-switch').getByRole('button',{name:/Pantry/}).click();await p.locator('.studio-food-directory').getByRole('button').filter({hasText:'tomato'}).waitFor();
  await p.locator('.workspace-navigation').getByRole('button',{name:'Today',exact:true}).click();await p.locator('.today-quick').getByRole('button',{name:'Add groceries'}).click();await p.locator('dialog[open]').getByRole('button',{name:'Manual',exact:true}).waitFor();await p.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();
  assert.equal(await p.locator('.workspace-header').count(),1);
 }
 assert.deepEqual(errors,[]);await ctx.close();console.log('PASS',w,h);
 }

 for(const mode of ['empty','text','chinese']){
  const ctx=await b.newContext({viewport:{width:1280,height:800},locale:mode==='chinese'?'zh-CN':'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'allow'});
  await ctx.addCookies([{name:'qa-user',value:'studioedge'+mode,domain:'127.0.0.1',path:'/'}]);
  const state=JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/today-states.mts',mode==='empty'?'empty':'text'],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
  if(mode==='chinese'){state.settings.language='中文';state.settings.city='一个非常非常长的地区名称用于验证导航区域的文字截断效果';}
  const old=await(await ctx.request.get(root+'/api/kitchen')).json();assert.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state}})).status(),200);
  const p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{const query=navigator.permissions.query.bind(navigator.permissions);navigator.permissions.query=async desc=>{if(desc.name==='camera'){const status=new EventTarget();Object.defineProperty(status,'state',{value:'denied'});return status}return query(desc)}});
  await p.goto(root);await p.locator('.workspace-today .today-stage').waitFor();
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const snap=async name=>{await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.screenshot({path:out+'/'+mode+'-'+name+'.png'})};
  await snap('Today');
  if(mode==='empty'){await p.locator('.today-quick').getByRole('button',{name:'Add groceries'}).click();const m=p.locator('dialog[open]');await m.getByRole('button',{name:'Upload food image',exact:true}).click();await m.getByLabel('Upload food image',{exact:true}).waitFor({state:'attached'});assert.equal(await m.locator('input[capture], .device-camera-option, video').count(),0);await m.getByRole('button',{name:'Close',exact:true}).click()}
  await p.locator('.workspace-navigation button').nth(1).click();await p.locator('.studio-food-directory').waitFor();
  if(mode==='empty'){assert.equal(await p.locator('.living-shelf-item').count(),0)}else{const item=p.locator('.studio-directory-row').filter({hasText:'unillustrated test food'});await item.click();assert.equal(await item.locator('img').count(),0)}
  await snap('Fridge');assert.deepEqual(errors,[]);await ctx.close();console.log('PASS desktop',mode);
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
