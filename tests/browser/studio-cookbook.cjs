const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),a=require('node:assert/strict'),cp=require('node:child_process');
const root='http://127.0.0.1:4184';
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--disable-gpu']});try{
 for(const width of [390,1440]){const ctx=await b.newContext({viewport:{width,height:width===390?844:900},locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'allow'});await ctx.addCookies([{name:'qa-user',value:'cookbook'+(width===390?'phone':'desktop'),domain:'127.0.0.1',path:'/'}]);const state=JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/today-states.mts','empty'],{encoding:'utf8'}));const old=await(await ctx.request.get(root+'/api/kitchen')).json();a.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state}})).status(),200);
 const p=await ctx.newPage();await p.goto(root);await p.locator('.today-stage').waitFor();await p.locator('.workspace-navigation').getByRole('button',{name:'Cook'}).click();await p.locator('.recipe-advanced summary').click();const select=p.locator('.cookbook-cuisine-select').getByLabel('Cuisine');a((await select.locator('option').count())>20);a(await select.isVisible(),'cuisine selector is available in the progressive filter panel');a(await select.locator('option[value="group:Chinese"]').count());a(await select.locator('option[value="group:Japanese"]').count());
 const list=p.locator('.studio-catalogue .studio-recipe-list');a((await list.locator('.recipe-card').count())<50);
 await select.selectOption('group:Chinese');await p.getByText(/recipes/).first().waitFor();const total=Number((await select.locator('option[value="group:Chinese"]').textContent()).split('·').pop());a(total>=8);
 const revealAll=async()=>{for(let i=0;i<60;i++){
  const more=p.locator('.studio-catalogue-more');if(!await more.count())break;
  // The intersection observer may remove/recreate the button while scrolling.
  // Scroll in the page atomically, then use the explicit fallback if it remains.
  await p.evaluate(()=>document.querySelector('.studio-catalogue-more')?.scrollIntoView({block:'center'}));await p.waitForTimeout(120);
  if(await more.count())await more.click({timeout:2500}).catch(e=>{if(!/not attached|Timeout/.test(e.message))throw e});
 }};await revealAll();
 const allDisplayed=await p.locator('.unified-cook .recipe-card').count();a.equal(allDisplayed,total);
 await select.selectOption('group:Japanese');await revealAll();a((await p.locator('.unified-cook .recipe-card').count())===Number((await select.locator('option[value="group:Japanese"]').textContent()).split('·').pop()));
 await p.locator('.unified-cook .recipe-card').first().getByRole('button',{name:'View recipe'}).click();await p.locator('dialog[open]').waitFor();a(await p.locator('dialog[open]').getByText('Japanese',{exact:true}).isVisible());await ctx.close();
 console.log('PASS: catalogue '+width+'px, data-derived cuisines, all matching recipes reachable via scroll, exact Japanese detail.');
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
