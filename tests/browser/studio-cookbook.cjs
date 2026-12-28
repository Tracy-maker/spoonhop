const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),a=require('node:assert/strict'),cp=require('node:child_process');
const root='http://127.0.0.1:4184';
(async()=>{const b=await chromium.launch({args:['--no-sandbox','--disable-gpu']});try{
 for(const width of [390,1440]){const ctx=await b.newContext({viewport:{width,height:width===390?844:900},locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'allow'});await ctx.addCookies([{name:'qa-user',value:'cookbook'+(width===390?'phone':'desktop'),domain:'127.0.0.1',path:'/'}]);const state=JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/today-states.mts','empty'],{encoding:'utf8'}));const old=await(await ctx.request.get(root+'/api/kitchen')).json();a.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state}})).status(),200);
 const p=await ctx.newPage();await p.goto(root);await p.locator('.today-stage').waitFor();await p.locator('.nav').getByRole('button',{name:'Cook'}).click();const select=p.locator('.cookbook-cuisine-select').getByLabel('Cuisine');a((await select.locator('option').count())>20);a(await select.locator('option[value="group:Chinese"]').count());a(await select.locator('option[value="group:Japanese"]').count());
 const list=p.locator('.studio-catalogue .studio-recipe-list');a((await list.locator('.recipe-card').count())<50);
 await select.selectOption('group:Chinese');await p.getByText(/recipes/).first().waitFor();const total=Number((await select.locator('option[value="group:Chinese"]').textContent()).split('·').pop());a(total>=8);
 for(let i=0;i<20&&await p.locator('.studio-catalogue-more').isVisible();i++){await p.locator('.studio-catalogue-more').scrollIntoViewIfNeeded();await p.waitForTimeout(120);if(await p.locator('.studio-catalogue-more').isVisible())await p.locator('.studio-catalogue-more').click({timeout:3000}).catch(()=>{})}
 const allDisplayed=await p.locator('.unified-cook .recipe-card').count();a.equal(allDisplayed,total);
 await select.selectOption('group:Japanese');a((await p.locator('.unified-cook .recipe-card').count())===Number((await select.locator('option[value="group:Japanese"]').textContent()).split('·').pop()));
 await p.locator('.unified-cook .recipe-card').first().getByRole('button',{name:'View recipe'}).click();await p.locator('dialog[open]').waitFor();a(await p.locator('dialog[open]').getByText('Japanese',{exact:true}).isVisible());await ctx.close();
 console.log('PASS: catalogue '+width+'px, data-derived cuisines, all matching recipes reachable via scroll, exact Japanese detail.');
 }
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
