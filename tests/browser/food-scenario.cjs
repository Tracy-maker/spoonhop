const {isApprovedGalleryRequest}=require('./approved-gallery.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const root='http://127.0.0.1:4184',out=process.env.SPOON_SCENARIO_SCREENS||'test-reports/screens/food-scenario';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});try{for(const [width,height,id,touch] of [[390,844,'scenariophone',true],[768,1024,'scenariotablet',true],[1440,900,'scenariodesktop',false]]){
 const ctx=await b.newContext({viewport:{width,height},screen:{width,height},hasTouch:touch,isMobile:touch,locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});await ctx.addCookies([{name:'qa-user',value:id,domain:'127.0.0.1',path:'/'}]);
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Melbourne',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));const today=parts.year+'-'+parts.month+'-'+parts.day;
 const d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+7-((d.getUTCDay()+6)%7));const dates=Array.from({length:7},(_,i)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+i);return x.toISOString().slice(0,10)}),monday=dates[0],sunday=dates[6];
 const egg={id:'scenario-eggs',name:'egg',qty:6,unit:'pcs',storage:'Fridge',date:sunday,label:'Use by',paid:4,original:null,currency:'AUD',store:'Synthetic shop',purchaseDate:today};
 const rice={...egg,id:'scenario-rice',name:'rice',qty:800,unit:'g',date:'',label:'Unknown',storage:'Pantry'};
 const chickenHistory={id:'past-chicken',date:today,type:'Purchase',name:'chicken',amount:8,currency:'AUD',items:[{name:'chicken',qty:500,unit:'g'}],store:'Synthetic shop',food:{country:'AU',category:'Meat',tags:[],processing:'Fresh / raw',package:{kind:'pack',count:1,perPack:500,unit:'g'}}};
 const seed={version:1,batches:[egg,rice],logs:[chickenHistory],meals:[
 {id:'locked',date:monday,slot:'Dinner',recipeId:'ch-stew',servings:2,locked:true},
 {id:'dineout',date:monday,slot:'Lunch',recipeId:'',servings:1,intent:'dine-out'},
 {id:'editable1',date:monday,slot:'Breakfast',recipeId:'au-eggs',servings:1},
 {id:'editable2',date:dates[1],slot:'Dinner',recipeId:'it',servings:3},
 {id:'editable3',date:dates[2],slot:'Breakfast',recipeId:'au',servings:2},
 {id:'editable4',date:dates[2],slot:'Dinner',recipeId:'kr',servings:2},
 {id:'editable5',date:dates[3],slot:'Lunch',recipeId:'in',servings:2},
 {id:'editable6',date:dates[3],slot:'Dinner',recipeId:'cn-tofu',servings:2}
 ],shopping:[{id:'manual',name:'tea',qty:1,unit:'pack',bought:false,source:'manual'}],favorites:[],customRecipes:[],demo:false,settings:{country:'Australia',city:'Melbourne',currency:'AUD',language:'English',household:2,cuisine:'Any cuisine',customCuisine:'',allergens:'',groceryBudget:{currency:'AUD',amount:500},weeklyGroceryBudget:{currency:'AUD',amount:50}}};
 const old=await(await ctx.request.get(root+'/api/kitchen')).json();assert.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}})).status(),200);
 const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>{if(isApprovedGalleryRequest(r.request()))return r.abort();if(new URL(r.request().url()).origin!==root){external.push(r.request().url());return r.abort()}return r.continue()});
 if(width===390)await p.clock.install();
 const state=async()=> (await(await ctx.request.get(root+'/api/kitchen')).json()).state;
 await p.goto(root);await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p.getByRole('button',{name:'Next week',exact:true}).click();
 const tabs=p.getByRole('group',{name:'Plan workspace'});assert.equal(await tabs.getByRole('button').count(),3);await tabs.getByRole('button',{name:'Explore Alternatives'}).click();
 const panel=p.getByRole('region',{name:'Food Scenario Lab'});await panel.getByRole('heading',{name:'What changed at home?'}).waitFor();const panelWidth=await panel.evaluate(el=>el.getBoundingClientRect().width);assert(panelWidth>=(width===1440?900:width===768?650:320),'Scenario workspace too narrow: '+panelWidth);await p.screenshot({path:out+'/'+width+'-workspace.png'});assert.equal(await p.getByRole('button',{name:'Create My Week',exact:true}).count(),0);
 const initial=await state();assert.deepEqual(initial.meals,seed.meals);
 const preview=async(value)=>{await panel.getByRole('button',{name:'Preview alternative'}).click();await panel.getByRole('heading',{name:value+' · Preview'}).waitFor();};
 const select=async(kind)=>panel.getByLabel('Choose a scenario').selectOption(kind);
 const keep=async()=>{await panel.getByRole('button',{name:'Keep original',exact:true}).click();assert.deepEqual(await state(),initial)};
 const apply=async()=>{const writing=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());await panel.getByRole('button',{name:'Apply alternative'}).click();await writing;return state()};
 const undo=async()=>{p.once('dialog',d=>d.accept());const writing=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());await panel.getByRole('button',{name:'Undo scenario'}).click();await writing;assert.deepEqual(await state(),initial)};
 await panel.getByLabel('New weekly grocery budget (AUD)').fill('15');await preview('Budget change');assert(await panel.getByText('Weekly budget limit',{exact:true}).isVisible());assert(await panel.getByText(/Prices are incomplete; no reliable cost difference/).isVisible());assert.deepEqual(await state(),initial);
 await panel.getByRole('heading',{name:'Budget change · Preview'}).scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+width+'-budget.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await panel.getByRole('button',{name:'Edit scenario',exact:true}).click();await panel.getByLabel('Also save this weekly budget if I apply').check();await preview('Budget change');const changedBudget=await apply();assert.equal(changedBudget.settings.weeklyGroceryBudget.amount,15);assert.equal(changedBudget.settings.groceryBudget.amount,500);assert.deepEqual(changedBudget.logs,initial.logs);assert.deepEqual(changedBudget.batches,initial.batches);await undo();
 await select('cuisine');await panel.getByLabel('Desired cuisine').selectOption('Japanese');await preview('Cuisine change');assert(await panel.getByRole('heading',{name:/meal changes/}).isVisible());await keep();
 await select('household');await panel.getByLabel('People for remaining meals').fill('4');await preview('Household change');assert(await panel.getByText(/Meal coverage or portions changed/).isVisible());assert.deepEqual(await state(),initial);await p.locator('.toast').waitFor({state:'hidden'});await panel.getByRole('heading',{name:'Household change · Preview'}).scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+width+'-household.png'});
 const resized=await apply();assert.equal(resized.settings.household,2);for(const m of initial.meals){const n=resized.meals.find(x=>x.id===m.id);assert.equal(n.recipeId,m.recipeId);if(m.locked||m.intent)assert.deepEqual(n,m);else assert.equal(n.servings,4);}
 assert.deepEqual(resized.batches,initial.batches);assert.deepEqual(resized.logs,initial.logs);assert.deepEqual(resized.shopping.filter(x=>x.source!=='plan'),initial.shopping);await undo();
 await select('schedule');await panel.getByLabel('Meal date').fill(monday);await panel.getByLabel('Meal slot').selectOption('Lunch');await panel.getByLabel('New arrangement').selectOption('home');await preview('Schedule change');assert(await panel.getByText(/You added a home meal to this slot\./).isVisible());const home=await apply();assert(home.meals.find(x=>x.id==='dineout').recipeId);assert.equal(home.meals.find(x=>x.id==='dineout').intent,undefined);assert.deepEqual(home.logs,initial.logs);await undo();
 await select('schedule');await panel.getByLabel('Meal date').fill(dates[1]);await panel.getByLabel('Meal slot').selectOption('Dinner');await panel.getByLabel('New arrangement').selectOption('quick');await panel.getByLabel('Maximum preparation minutes').fill('15');await preview('Schedule change');await keep();
 await select('pantry');await panel.getByLabel('Challenge starts').fill(dates[1]);await panel.getByLabel('Challenge ends').fill(dates[2]);await preview('Pantry challenge');await keep();if(width===390){await panel.getByLabel('Also fill open meal slots in this period').check();await preview('Pantry challenge');assert(await panel.getByText(/Meal coverage or portions changed/).isVisible());await keep();}
 await select('balanced');await preview('Balanced eating');const changes=panel.locator('.scenario-change');if(await changes.count()>0){const first=await changes.first().locator('small').first().textContent();await changes.first().getByRole('button',{name:'Keep this meal'}).click();await panel.getByRole('heading',{name:'Balanced eating · Preview'}).waitFor();assert.equal(await changes.filter({hasText:first}).count(),0);}await keep();
 // Plan's direct basket workspace reaches the already-implemented Smart Basket.
 await tabs.getByRole('button',{name:'Smart Basket'}).click();await p.getByRole('region',{name:'Smart Basket'}).getByRole('button',{name:'Compare three baskets'}).waitFor();
 await p.getByRole('button',{name:'Close shopping list'}).click();assert(await p.getByRole('button',{name:'Create My Week',exact:true}).isVisible());
 if(width===390){
  await p.getByRole('button',{name:'Explore Alternatives'}).click();await select('balanced');await preview('Balanced eating');
  const latest=await(await ctx.request.get(root+'/api/kitchen')).json();const updated={...latest.state,settings:{...latest.state.settings,weeklyGroceryBudget:{currency:'AUD',amount:45}}};
  assert.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:latest.scope,expectedRevision:latest.revision,state:updated}})).status(),200);
  await p.clock.runFor(500);const fetching=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='GET'&&r.ok());await p.clock.fastForward(46_000);await fetching;
  await panel.getByRole('alert').filter({hasText:'Kitchen data changed.'}).waitFor();assert(await panel.getByRole('button',{name:'Apply alternative'}).isDisabled());assert.deepEqual((await state()).batches,seed.batches);
 }
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();console.log('PASS Food Scenario Lab six scenario UI, budget opt-in, household serving-only, schedule home, edit/keep/apply/undo and direct basket workspace',width);
 }}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
