const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const root=process.env.SPOON_QA_ROOT||'http://127.0.0.1:4184',out=process.env.SPOON_TODAY_SCREEN_DIR||'test-reports/screens/today-review';fs.mkdirSync(out,{recursive:true});
const state=mode=>JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/today-states.mts',mode],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
(async()=>{const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 for(const mode of ['tabletop','editorial','text','empty']){
 const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce',serviceWorkers:'allow'});
 await c.addCookies([{name:'qa-user',value:'today'+mode,domain:'127.0.0.1',path:'/'}]);const seed=state(mode);if(mode!=='empty'){const date=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Melbourne',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());seed.meals=[{id:'fixture-visual-meal',date,slot:'Breakfast',recipeId:mode==='tabletop'?'ch-egg':mode==='editorial'?'qa-frozen-dumpling':'qa-no-image',servings:2}];}
 const old=await (await c.request.get(root+'/api/kitchen')).json();
 const put=await c.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}});assert.equal(put.status(),200);
 const p=await c.newPage();await p.goto(root);await p.locator('.today-meal-slot').first().waitFor();
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.getBoundingClientRect().top<innerHeight).map(x=>x.decode().catch(()=>{})))});
 const build=await p.locator('[data-build]').getAttribute('data-build');assert.equal((await (await c.request.get(root+'/build-info.json')).json()).build,build);
 assert(await p.evaluate(async id=>(await caches.keys()).includes('spoonhop-shell-'+id),build));
 const measures=await p.evaluate(()=>Object.fromEntries(['.workspace-header','.today-stage','.today-meal-workspace','.meal-week-cta','.meal-discovery','.meal-groceries','.workspace-navigation'].flatMap(k=>{const el=document.querySelector(k);if(!el)return [];const r=el.getBoundingClientRect();return [[k,[r.x,r.y,r.width,r.height]]]})));
 assert(measures['.workspace-header'][3]>=44);// Editorial lead art may extend the menu past the first viewport; ensure
 // all three real meals are before the weekly/discovery sections, the first
 // choice is usable above the bottom navigation, and no choice is covered
 // after scrolling it into the working viewport.
 assert.equal(await p.locator('.today-meal-slot').count(),3);
 const first=await p.locator('.today-meal-slot').first().boundingBox();assert(first.y<measures['.workspace-navigation'][1]&&first.height>=44);
 assert(measures['.meal-week-cta'][1]>=measures['.today-meal-workspace'][1]+measures['.today-meal-workspace'][3]-1);
 await p.locator('.today-meal-slot').last().evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));assert(await p.locator('.today-meal-slot').last().evaluate(e=>{const r=e.getBoundingClientRect(),n=document.querySelector('.workspace-bottom').getBoundingClientRect();return r.top>=0&&r.bottom<=n.top+1}));await p.evaluate(()=>window.scrollTo(0,0));assert(measures['.today-stage'][1]>measures['.meal-discovery'][1]);assert(measures['.today-stage'][3]<250);
 const breakfast=p.locator('.today-meal-slot').filter({hasText:'Breakfast'});
 if(mode==='tabletop')assert(await breakfast.locator('.meal-dish-art img').isVisible());
 if(mode==='editorial')assert(await breakfast.locator('.meal-dish-art img').isVisible());
 if(mode==='text'){assert.equal(await breakfast.locator('img').count(),0);assert.match(await breakfast.innerText(),/very long family/)}
 if(mode==='empty'){assert.equal(await p.locator('.today-meal-slot[data-basis=general]').count(),3);assert.match(await breakfast.innerText(),/Prepare:/)}
 await p.screenshot({path:out+'/'+mode+'.png'});fs.writeFileSync(out+'/'+mode+'.json',JSON.stringify(measures,null,2));
 for(const width of [320,360,430]){await p.setViewportSize({width,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert(await p.locator('.today-stage').isVisible());if(width===320)await p.screenshot({path:out+'/'+mode+'-320.png'})}
 await p.setViewportSize({width:390,height:844});await p.getByRole('button',{name:'Settings',exact:true}).click();assert(await p.getByText(build,{exact:true}).isVisible());await p.getByRole('button',{name:'Check for update'}).click();await p.getByText('You are running the current build.').waitFor();await p.getByRole('button',{name:'Close',exact:true}).click();
 await p.reload();await p.locator('.today-meal-slot').first().waitFor();
 const current=await (await c.request.get(root+'/api/kitchen')).json();assert.deepEqual(current.state.batches,seed.batches);assert.deepEqual(current.state.logs,seed.logs);
 console.log('PASS',mode,build,JSON.stringify(measures));await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
