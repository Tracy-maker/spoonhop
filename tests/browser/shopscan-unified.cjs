const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),cp=require('node:child_process');
const root=process.env.SPOON_QA_ORIGIN||'http://127.0.0.1:4184';
(async()=>{
 const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
  const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce',serviceWorkers:'allow'});
  await c.addCookies([{name:'qa-user',value:'shopscanqa',domain:'127.0.0.1',path:'/'}]);
  const seed=JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/today-states.mts','empty'],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
  const old=await(await c.request.get(root+'/api/kitchen')).json();assert.equal((await c.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}})).status(),200);
  const p=await c.newPage();await p.goto(root);
  const tab=n=>p.locator('.workspace-navigation').getByRole('button',{name:n,exact:true}).click(),m=p.locator('dialog[open]');
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const read=async()=>(await(await c.request.get(root+'/api/kitchen')).json()).state;
  const saved=async(predicate)=>{for(let i=0;i<40;i++){const s=await read();if(predicate(s))return s;await p.waitForTimeout(100)}throw Error('expected cloud update did not arrive')};
  await tab('Plan');await p.getByRole('button',{name:'Shopping list',exact:true}).click();
  await p.getByText('No outstanding shopping tasks.').waitFor();await p.getByRole('button',{name:'Add an item',exact:true}).click();
  const manual='Unknown-price household food with an unusually long but honest product description';
  await p.getByLabel('Shopping ingredient').fill(manual);await p.getByLabel('Shopping quantity').fill('2');await p.getByLabel('Shopping unit').selectOption('pack');await p.locator('.shopform').getByRole('button',{name:'Add',exact:true}).click();
  const row=p.locator('.shopping-task').filter({hasText:manual});
  assert.equal(await row.locator('img').count(),0);
  await p.getByRole('button',{name:'Search ingredients',exact:true}).click();await p.getByRole('textbox',{name:'Search ingredients'}).fill('no match');await p.getByText('No matching ingredients.').waitFor();await p.getByRole('textbox',{name:'Search ingredients'}).fill('household');await row.waitFor();await p.getByRole('button',{name:'Search ingredients',exact:true}).click();
  await row.getByRole('checkbox').click();await p.getByRole('button',{name:/Bought/}).click();await row.waitFor();assert.match(await row.innerText(),/no purchase amount recorded/i);
  const marked=await saved(s=>s.shopping.some(x=>x.name===manual&&x.bought));
  assert.deepEqual(marked.batches,seed.batches);assert.deepEqual(marked.logs,seed.logs);
  await row.getByRole('checkbox').click();await p.getByRole('button',{name:/To buy/}).click();await row.waitFor();assert.match(await row.innerText(),/Price unknown/);
  for(const width of [320,360,430,390]){await p.setViewportSize({width,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'shopping width '+width)}
  // A plan checkbox opens purchase review rather than marking a payment or stock.
  await p.getByRole('button',{name:'Close shopping list',exact:true}).click();await tab('Cook');
  const card=p.locator('.recipe-card').filter({hasText:'Tomato & egg'});await card.getByRole('button',{name:'View recipe'}).click();await m.getByRole('button',{name:'Add to meal plan'}).click();
  if(!await p.locator('#shopping-list').isVisible())await p.getByRole('button',{name:'Shopping list',exact:true}).click();
  const tomato=p.locator('.shopping-task').filter({hasText:/tomato/i}).first();await tomato.getByRole('checkbox').click();await m.getByLabel('Ingredient',{exact:true}).waitFor();
  assert.equal(await m.getByLabel('Ingredient',{exact:true}).inputValue(),'tomato');await m.getByRole('button',{name:'Close',exact:true}).click();
  const plan=await saved(s=>s.shopping.some(x=>x.source==='plan'&&x.name==='tomato'));assert.equal(plan.batches.length,seed.batches.length);assert.deepEqual(plan.logs,seed.logs);
  // Unknown barcode stays a user-entered product. No external lookup or inferred price.
  await tab('Fridge');await p.getByRole('button',{name:'Scan groceries',exact:true}).first().click();
  assert.equal(await m.getByLabel('Photograph barcode').getAttribute('capture'),'environment');
  await m.getByLabel('Barcode digits').fill('4006381333931');await m.getByRole('button',{name:'Enter manually'}).click();
  await m.getByLabel('Ingredient',{exact:true}).fill('Unlisted freezer product');
  await m.getByLabel('Unit',{exact:true}).selectOption('pack');await m.getByLabel('Quantity',{exact:true}).fill('2');await m.getByRole('radio',{name:'Freezer',exact:true}).check();
  await m.getByLabel('Paid price (original purchase total)').fill('0');await m.getByRole('button',{name:'Skip price',exact:true}).click();
  assert.equal(await m.getByLabel('Paid price (original purchase total)').inputValue(),'');
  for(const width of [320,360,430,390]){await p.setViewportSize({width,height:844});assert(await m.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'scan width '+width)}
  await m.getByRole('button',{name:/^Save to (fridge|freezer|pantry)$/i,exact:true}).click();await m.waitFor({state:'hidden'});
  const done=await saved(s=>s.batches.some(x=>x.name==='Unlisted freezer product'));const item=done.batches.find(x=>x.name==='Unlisted freezer product');
  assert.equal(item.storage,'Freezer');assert.equal(item.qty,2);assert.equal(item.unit,'pack');assert.equal(item.paid,null);assert.equal(item.food.barcode,'4006381333931');
  assert.equal(done.logs.length,seed.logs.length+1);assert.equal(done.logs[done.logs.length-1].amount,null);
  await c.close();console.log('PASS authenticated service-worker-on shopping: unknown/long item, search, manual marking without purchase, plan checkbox review without purchase, explicit unknown-price barcode confirmation into Freezer, 320/360/390/430 widths.');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
