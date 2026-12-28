// Authenticated, local-only Plan geometry and task-flow proof. Uses synthetic
// kitchen records in the acceptance Worker, never an existing user account.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),cp=require('node:child_process');
const root=process.env.SPOON_QA_ROOT||'http://127.0.0.1:4184';
const out=process.env.SPOON_PLAN_SCREEN_DIR||'test-reports/screens/plan-review';fs.mkdirSync(out,{recursive:true});
const fixture=()=>JSON.parse(cp.execFileSync(process.execPath,['--experimental-strip-types','tests/fixtures/reference-kitchen.mts'],{encoding:'utf8',env:{...process.env,TZ:'Australia/Melbourne'}}));
(async()=>{
 const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 const context=()=>b.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce',serviceWorkers:'allow'});
 const seed=async(c,user,state)=>{
   await c.addCookies([{name:'qa-user',value:user,domain:'127.0.0.1',path:'/'}]);
   const current=await(await c.request.get(root+'/api/kitchen')).json();
   assert.equal((await c.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:current.scope,expectedRevision:current.revision,state}})).status(),200);
   const p=await c.newPage();await p.goto(root);await p.locator('.today-page').waitFor();
   await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
   await p.locator('.workspace-navigation button').nth(3).click();await p.locator('.plan-page').waitFor();
   await p.evaluate(async()=>{await document.fonts.ready;const images=[...document.querySelectorAll('.plan-page img')].filter(i=>i.getClientRects().length>0&&getComputedStyle(i).visibility!=='hidden');images.forEach(i=>i.loading='eager');await Promise.race([Promise.all(images.map(i=>i.decode())),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Visible Plan images did not decode')),10000))])});
   return p;
 };
 const widthCheck=async(p,w)=>{
   await p.setViewportSize({width:w,height:844});
   const layout=await p.evaluate(()=>({
    width:document.documentElement.scrollWidth,viewport:innerWidth,
    minTarget:Math.min(...Array.from(document.querySelectorAll('.plan-page button')).filter(el=>el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden').map(el=>Math.min(el.getBoundingClientRect().height,el.getBoundingClientRect().width))),
    navTop:document.querySelector('.workspace-navigation').getBoundingClientRect().top,
    shoppingBottom:document.querySelector('.plan-shopping-link').getBoundingClientRect().bottom
   }));
   assert(layout.width<=layout.viewport+1,JSON.stringify(layout));assert(layout.minTarget>=44,JSON.stringify(layout));return layout;
 };
 const syn=fixture(), c=await context(), p=await seed(c,'planfidelity',syn);
 assert.equal(await p.locator('.plan-meal-row').count(),3);assert.equal(await p.locator('.plan-dish-art').count(),3);
 await p.screenshot({path:out+'/plan-390.png'});
 const size=await widthCheck(p,390);assert(size.shoppingBottom<=size.navTop+1,JSON.stringify(size));
 for(const w of [320,360,430,768]){await widthCheck(p,w);if(w===320)await p.screenshot({path:out+'/plan-320.png'})}
 await p.setViewportSize({width:390,height:844});
 await p.getByRole('button',{name:'Next week',exact:true}).click();
 assert.equal(await p.locator('.plan-meal-row[data-empty="true"]').count(),3);
 await p.screenshot({path:out+'/plan-empty-week.png'});
 await p.getByRole('button',{name:'Jump to today',exact:true}).click();
 assert.equal(await p.locator('.plan-dish-art').count(),3);
 const dinner=p.locator('.mealrow').filter({hasText:'Dinner'}),m=p.locator('dialog[open]');
 await dinner.getByRole('button',{name:'Change',exact:true}).click();await m.getByLabel('Servings',{exact:true}).fill('4');
 await m.getByText('Purchase needs after change',{exact:true}).waitFor();await p.screenshot({path:out+'/plan-adjustment.png'});
 await m.getByRole('button',{name:'Confirm meal change'}).click();await dinner.getByText('4 servings',{exact:true}).waitFor();
 const read=async()=> (await(await c.request.get(root+'/api/kitchen')).json()).state;
 const poll=async(predicate)=>{for(let i=0;i<70;i++){const state=await read();if(predicate(state))return state;await new Promise(r=>setTimeout(r,100))}throw Error('Plan sync did not reach expected state')};
 const changed=await poll(s=>s.meals.find(x=>x.slot==='Dinner')?.servings===4);
 assert.deepEqual(changed.batches,syn.batches);assert.deepEqual(changed.logs,syn.logs);
 await dinner.getByRole('button',{name:'Remove Dinner'}).click();await dinner.getByText('Nothing planned',{exact:true}).waitFor();
 const removed=await poll(s=>!s.meals.some(x=>x.slot==='Dinner'));assert.deepEqual(removed.batches,syn.batches);assert(removed.shopping.filter(x=>x.source==='manual').length>=syn.shopping.filter(x=>x.source==='manual').length);
 p.once('dialog',dialog=>dialog.accept());await p.getByRole('button',{name:'Undo last kitchen change'}).click();
 await dinner.getByText('4 servings',{exact:true}).waitFor();const restored=await poll(s=>s.meals.find(x=>x.slot==='Dinner')?.servings===4);assert.deepEqual(restored.shopping,changed.shopping);
 await p.getByRole('button',{name:'Shopping list',exact:true}).click();await p.locator('#shopping-list').waitFor();
 await p.getByRole('button',{name:'Close shopping list'}).click();await p.locator('.plan-page').waitFor();
 await p.reload();await p.locator('.today-page').waitFor();await p.locator('.workspace-navigation button').nth(3).click();await dinner.getByText('4 servings',{exact:true}).waitFor();
 await c.close();
 const chineseState=fixture();chineseState.settings.language='中文';
 const r={...chineseState.customRecipes[0],id:'qa-text-only-recipe',name:'没有插画的长名称自定义家常餐食测试：必须保持文字清晰且不可被截断'};
 chineseState.customRecipes=[...chineseState.customRecipes,r];chineseState.meals=chineseState.meals.map(x=>x.slot==='Lunch'?{...x,recipeId:r.id}:x);
 const cc=await context(),cp=await seed(cc,'planlocalized',chineseState);await cp.getByText(r.name,{exact:true}).waitFor();
 const lunch=cp.locator('.mealrow').filter({hasText:r.name});assert.equal(await lunch.locator('img').count(),0);
 await widthCheck(cp,320);await cp.screenshot({path:out+'/plan-localized-text-320.png'});assert(await cp.getByText(r.name,{exact:true}).isVisible());await cc.close();
 console.log('PASS: isolated authenticated Plan artwork, 390px shopping link on first screen, 320/360/430/768px no overflow and 44px controls; week navigation, empty slots, servings, shopping allocation, cancel/undo, cloud reload, long Chinese text-only recipe.')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
