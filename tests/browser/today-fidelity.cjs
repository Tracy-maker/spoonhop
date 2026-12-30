const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const root='http://127.0.0.1:4184',out=process.env.SPOON_TODAY_SCREEN_DIR||'test-reports/screens/today-review';fs.mkdirSync(out,{recursive:true});
const state=mode=>JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/today-states.mts',mode],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
(async()=>{const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 for(const mode of ['tabletop','editorial','text','empty']){
 const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce',serviceWorkers:'allow'});
 await c.addCookies([{name:'qa-user',value:'today'+mode,domain:'127.0.0.1',path:'/'}]);const seed=state(mode);
 const old=await (await c.request.get(root+'/api/kitchen')).json();
 const put=await c.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}});assert.equal(put.status(),200);
 const p=await c.newPage();await p.goto(root);await p.waitForFunction(m=>document.querySelector('.today-stage')?.dataset.artMode===m,mode);
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.getBoundingClientRect().top<innerHeight).map(x=>x.decode().catch(()=>{})))});
 const build=await p.locator('[data-build]').getAttribute('data-build');assert.equal((await (await c.request.get(root+'/build-info.json')).json()).build,build);
 assert(await p.evaluate(async id=>(await caches.keys()).includes('spoonhop-shell-'+id),build));
 const measures=await p.evaluate(()=>Object.fromEntries(['.workspace-header','.today-stage','.today-meal-ticket','.today-meal-workspace','.today-quick','.today-use-first','.today-food-strip','.workspace-navigation'].flatMap(k=>{const el=document.querySelector(k);if(!el)return [];const r=el.getBoundingClientRect();return [[k,[r.x,r.y,r.width,r.height]]]})));
 assert(measures['.workspace-header'][3]>=44&&measures['.today-quick'][3]>=44);assert(measures['.today-quick'][1]+measures['.today-quick'][3]<measures['.workspace-navigation'][1]);assert(measures['.today-meal-workspace'][1]+measures['.today-meal-workspace'][3]<measures['.workspace-navigation'][1]);assert(measures['.today-use-first'][1]>measures['.today-meal-workspace'][1]);
 if(mode==='tabletop'){assert(await p.locator('.today-on-table img').isVisible());assert.equal(await p.locator('.today-food-object').count(),2)}
 if(mode==='editorial')assert(await p.locator('.today-editorial-art img').isVisible());
 if(mode==='text'){assert.equal(await p.locator('.today-on-table,.today-editorial-art').count(),0);assert.match(await p.locator('.today-meal-copy').innerText(),/very long family/);}
 if(mode==='empty'){assert.equal(await p.locator('.today-food-object').count(),0);assert.match(await p.locator('.today-meal-copy').innerText(),/Add groceries/)}
 await p.screenshot({path:out+'/'+mode+'.png'});fs.writeFileSync(out+'/'+mode+'.json',JSON.stringify(measures,null,2));
 for(const width of [320,360,430]){await p.setViewportSize({width,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert(await p.locator('.today-stage').isVisible());if(width===320)await p.screenshot({path:out+'/'+mode+'-320.png'})}
 await p.setViewportSize({width:390,height:844});await p.getByRole('button',{name:'Settings',exact:true}).click();assert(await p.getByText(build,{exact:true}).isVisible());await p.getByRole('button',{name:'Check for update'}).click();await p.getByText('You are running the current build.').waitFor();await p.getByRole('button',{name:'Close',exact:true}).click();
 await p.reload();await p.waitForFunction(m=>document.querySelector('.today-stage')?.dataset.artMode===m,mode);
 const current=await (await c.request.get(root+'/api/kitchen')).json();assert.deepEqual(current.state.batches,seed.batches);assert.deepEqual(current.state.logs,seed.logs);
 console.log('PASS',mode,build,JSON.stringify(measures));await c.close();
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
