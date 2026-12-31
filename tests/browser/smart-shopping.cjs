const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),cp=require('node:child_process'),fs=require('node:fs');
const root=process.env.SPOON_QA_ORIGIN||'http://127.0.0.1:4184';
(async()=>{const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});
try{
 const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce'});
 await c.addCookies([{name:'qa-user',value:'smartshoppingqa',domain:'127.0.0.1',path:'/'}]);
 const seed=JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/today-states.mts','empty'],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
 const old=await(await c.request.get(root+'/api/kitchen')).json();assert.equal((await c.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}})).status(),200);
 const p=await c.newPage();const open=async()=>{await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p.getByRole('button',{name:'Shopping list',exact:true}).click();await p.getByRole('button',{name:'Smart shopping',exact:true}).click();await p.getByRole('heading',{name:'Shop with a plan'}).waitFor()};
 const read=async()=>(await(await c.request.get(root+'/api/kitchen')).json()).state;
 const saved=async(predicate)=>{for(let i=0;i<40;i++){const s=await read();if(predicate(s))return s;await p.waitForTimeout(100)}throw Error('expected sync update did not arrive')};
 await p.goto(root);await open();
 assert.equal(await p.getByTestId('smart-week-estimate').innerText(),'No meals planned this week');
 assert.equal(await p.getByRole('link',{name:/Coles/}).getAttribute('href'),'https://www.coles.com.au/catalogues');
 assert.equal(await p.getByRole('link',{name:/ALDI/}).getAttribute('rel'),'noopener noreferrer');
 await p.locator('.smart-shopping-external summary').click();assert.equal(await p.getByRole('link',{name:/Shopfully/}).count(),1);
 await p.getByRole('button',{name:'Record an offer',exact:true}).click();
 await p.getByLabel('Food or product').fill('Pink Lady apples');await p.getByLabel('Store',{exact:true}).fill('Coles');await p.getByLabel('Offer total (AUD)').fill('3.99');await p.getByLabel('Offer quantity').fill('1');await p.locator('.smart-shopping-form select').selectOption('kg');await p.getByLabel('Source (optional)').fill('Shelf ticket');await p.getByLabel('Notes (optional)').fill('Observed in store, not paid');
 await p.getByRole('button',{name:'Save offer note'}).click();const row=p.locator('.smart-offer-note');await row.getByText('Pink Lady apples').waitFor();assert.match(await row.innerText(),/3\.99/);
 const first=await saved(s=>s.offers?.length===1);assert.deepEqual(first.batches,seed.batches);assert.deepEqual(first.logs,seed.logs);assert.deepEqual(first.shopping,seed.shopping);
 await p.getByRole('button',{name:'Edit note',exact:true}).click();await p.getByLabel('Offer total (AUD)').fill('4.25');await p.getByRole('button',{name:'Save offer note'}).click();assert.match(await row.innerText(),/4\.25/);await saved(s=>s.offers?.[0]?.amount===4.25);
 fs.mkdirSync('test-reports/smart-shopping',{recursive:true});
 for(const width of [320,390,768,1440]){await p.setViewportSize({width,height:900});await p.waitForTimeout(200);assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'shopping width '+width);if(width!==320){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'test-reports/smart-shopping/'+width+'.png'})};}
 await p.setViewportSize({width:390,height:844});await p.reload();await open();await row.getByText('Pink Lady apples').waitFor();
 await p.getByRole('button',{name:'Delete note',exact:true}).click();await p.getByRole('button',{name:'Keep note'}).click();await row.waitFor();await p.getByRole('button',{name:'Delete note',exact:true}).click();await p.getByRole('button',{name:'Remove note'}).click();await row.waitFor({state:'detached'});
 const last=await saved(s=>Array.isArray(s.offers)&&!s.offers.length);assert.deepEqual(last.batches,seed.batches);assert.deepEqual(last.logs,seed.logs);assert.deepEqual(last.shopping,seed.shopping);
 const second=await b.newContext();await second.addCookies([{name:'qa-user',value:'smartshoppingother',domain:'127.0.0.1',path:'/'}]);const other=await(await second.request.get(root+'/api/kitchen')).json();assert(!other.state?.offers?.length);await second.close();
 await c.close();console.log('PASS smart shopping: old-state seed, linked catalogues, add/edit/refresh/keep/delete personal observation, unchanged real ledgers and shopping, synthetic account isolation, 320/390/768/1440 widths.');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
