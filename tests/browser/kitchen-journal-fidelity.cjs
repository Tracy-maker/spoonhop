const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const root=process.env.SPOON_QA_ROOT||'http://127.0.0.1:4184';
const out=process.env.SPOON_KITCHEN_SCREEN_DIR||'test-reports/screens/kitchen-review';fs.mkdirSync(out,{recursive:true});
const fixture=()=>JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/reference-kitchen.mts'],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 for(const mode of ['filled','empty','long','zh','prior-month']){
 const c=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:mode==='zh'?'zh-CN':'en-AU',reducedMotion:'reduce',serviceWorkers:'allow'});
 await c.addCookies([{name:'qa-user',value:'journal'+mode,domain:'127.0.0.1',path:'/'}]);
 const seed=fixture();seed.favorites=['cn-tofu'];
 // This test checks the current calendar month's overview/report parity.
 // The shared fixture's purchases are three days old and can be in the
 // previous month. Keep this fixture deterministic at every month boundary.
 const today=seed.meals[0].date,previous=new Date(today.slice(0,7)+'-01T12:00:00Z');previous.setUTCDate(previous.getUTCDate()-1);
 const purchaseDate=mode==='prior-month'?previous.toISOString().slice(0,10):today;
 seed.logs=seed.logs.map(l=>l.type==='Purchase'?{...l,date:purchaseDate}:l);
 seed.batches=seed.batches.map(b=>({...b,purchaseDate}));
 if(mode==='empty'){seed.batches=[];seed.logs=[];seed.meals=[];seed.shopping=[];seed.favorites=[];seed.customRecipes=[];seed.products=[];}
 if(mode==='long'){const date=seed.logs.filter(l=>l.type==='Cook').at(-1).date;
 seed.logs.push({id:'journal-unknown',date,type:'Cook',name:'A very long family dish name without a matched recipe or approved illustration',currency:'AUD',amount:null,costUnknown:true});
 seed.logs.push({id:'journal-other-currency',date,type:'Purchase',name:'Synthetic receipt record',currency:'JPY',amount:890,store:'Synthetic QA'});
 seed.settings.groceryBudget={currency:'JPY',amount:1000};
 }
 if(mode==='zh')seed.settings.language='中文';
 const old=await(await c.request.get(root+'/api/kitchen')).json();
 const put=await c.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}});assert.equal(put.status(),200);
 const p=await c.newPage();await p.goto(root);await p.locator('.workspace-navigation').getByRole('button',{name:mode==='zh'?'厨房':'Kitchen',exact:true}).click();
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.getBoundingClientRect().top<innerHeight).map(x=>x.decode().catch(()=>{})))});
 const story=p.locator('.kitchen-journal');
 assert(await story.isVisible());
 assert.equal(await story.locator('.living-earned-stamp').count(),0);
 assert(await p.locator('.kitchen-overview').isVisible());
 assert(await p.locator('.kitchen-overview').evaluate((el)=>el.getBoundingClientRect().top<document.querySelector('.story-pass-entry').getBoundingClientRect().top));
 const visibleMonthSpend=await p.locator('.journal-spending-copy strong').innerText();
 if(mode==='empty'){assert.equal(await story.locator('.story-entry').count(),0);assert.match(await story.innerText(),/Your first stamp awaits/)}
 else assert.equal(await story.locator('.story-entry').count(),2);
 if(mode==='long'){assert(await story.getByText(/very long family dish/).isVisible());assert.match(await story.innerText(),/Cost unknown/);assert.equal(await story.locator('.story-memory-record img').count(),0)}
 if(mode==='zh')assert.match(await story.innerText(),/全球美食护照/);
 for(const w of [390,320,360,430,768,1440]){await p.setViewportSize({width:w,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),mode+' overflow '+w);if(w===390||w===320)await p.screenshot({path:out+'/'+mode+'-'+w+'.png'});}
 await p.setViewportSize({width:390,height:844});
 await story.getByRole('button',{name:mode==='zh'?'打开美食护照':'Open food passport'}).click();const passport=p.locator('dialog.story-sheet[open]');assert(await passport.isVisible());
 assert.equal(await passport.locator('.living-earned-stamp').count(),mode==='empty'?0:3);
 assert.equal(await passport.locator('.story-full-stamp').count(),mode==='empty'?0:3);await passport.getByRole('button',{name:mode==='zh'?'关闭厨房故事':'Close kitchen story'}).click();
 if(mode==='filled'){await story.getByRole('button',{name:'View all cooking memories'}).click();assert.equal(await passport.locator('.story-entry').count(),3);await passport.getByRole('button',{name:'Close kitchen story'}).click();
 await p.locator('.kitchen-journal-tools').getByRole('button',{name:'Saved recipes & preferences'}).click();await passport.getByRole('button',{name:'Homestyle tofu Cooked before'}).waitFor();await passport.getByRole('button',{name:'Close kitchen story'}).click();
 await story.getByRole('button',{name:/Cook again:/}).first().click();await p.locator('dialog[open]').waitFor();await p.locator('dialog[open]').getByRole('button',{name:'Close',exact:true}).click();}
 await p.getByRole('button',{name:mode==='zh'?'消费与预算':'Spending & budget',exact:true}).click();const report=p.locator('dialog[open] .kitchen-report');assert(await report.isVisible());
 if(mode==='long'){const body=await report.innerText();assert(body.includes('AUD')&&body.includes('JPY'));assert.match(body,/purchase prices unknown/);}
 if(mode==='empty'||mode==='prior-month'){
  assert.equal(visibleMonthSpend,'No purchases recorded');
  const recorded=report.locator('.journal-recorded-history .journal-report-row').first();
  assert.equal(await recorded.locator('.bigamount').count(),0);
  assert.match(await recorded.innerText(),/^Grocery spending\s+No purchases recorded\./);
  if(mode==='prior-month'){
   await report.getByLabel('Spending period').selectOption('All');
   assert((await recorded.locator('.bigamount').allInnerTexts()).join(' · ').includes('AUD'));
   await report.getByLabel('Spending period').selectOption('Month');
   assert.match(await recorded.innerText(),/No purchases recorded/);
  }
 }
 else if(mode!=='zh')assert.equal((await report.locator('.journal-recorded-history .journal-report-row').first().locator('.bigamount').allInnerTexts()).join(' · '),visibleMonthSpend);
 if(mode==='long'){await report.getByText('Monthly grocery budget',{exact:true}).click();const input=report.getByLabel('Budget (JPY)',{exact:true});assert.equal(await input.inputValue(),'1000');await input.fill('');assert(await report.getByRole('button',{name:'Save budget'}).isDisabled());await input.fill('1200');const pending=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());await report.getByRole('button',{name:'Save budget'}).click();await pending;const updated=await(await c.request.get(root+'/api/kitchen')).json();assert.deepEqual(updated.state.settings.groceryBudget,{currency:'JPY',amount:1200});}
 if(mode==='zh')assert.match(await report.innerText(),/统计周期/);
 await p.locator('dialog[open]').getByRole('button',{name:mode==='zh'?'关闭':'Close',exact:true}).click();
 await p.getByRole('button',{name:mode==='zh'?'设置':'Settings',exact:true}).click();await p.locator('dialog[open]').getByRole('button',{name:mode==='zh'?'备份与同步':'Backup & sync',exact:true}).click();await p.locator('dialog[open]').getByRole('button',{name:mode==='zh'?'关闭':'Close',exact:true}).click();
 const data=await(await c.request.get(root+'/api/kitchen')).json();assert.deepEqual(data.state.batches,seed.batches);assert.deepEqual(data.state.logs,seed.logs);
 console.log('PASS Kitchen',mode,'authenticated isolated Worker/API; versioned art + SW; 320/360/390/430/768/1440; read-only journal actions preserved records');await c.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
