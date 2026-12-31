const {isApprovedGalleryRequest}=require('./approved-gallery.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const root='http://127.0.0.1:4184',out=process.env.SPOON_BASKET_SCREENS||'test-reports/screens/smart-basket';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});try{for(const [width,height,id,touch] of [[390,844,'basketphone',true],[768,1024,'baskettablet',true],[1440,900,'basketdesktop',false]]){
 const ctx=await b.newContext({viewport:{width,height},screen:{width,height},hasTouch:touch,isMobile:touch,locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});await ctx.addCookies([{name:'qa-user',value:id,domain:'127.0.0.1',path:'/'}]);
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Melbourne',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));const today=parts.year+'-'+parts.month+'-'+parts.day;
 const d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+7-((d.getUTCDay()+6)%7));const dates=Array.from({length:7},(_,i)=>{const x=new Date(d);x.setUTCDate(x.getUTCDate()+i);return x.toISOString().slice(0,10)}),monday=dates[0],sunday=dates[6];
 const egg={id:'basket-eggs',name:'egg',qty:6,unit:'pcs',storage:'Fridge',date:sunday,label:'Use by',paid:4,original:null,currency:'AUD',store:'Synthetic shop',purchaseDate:today};
 const rice={...egg,id:'basket-rice',name:'rice',qty:800,unit:'g',date:'',label:'Unknown',storage:'Pantry'};
 const chickenHistory={id:'past-chicken',date:today,type:'Purchase',name:'chicken',amount:8,currency:'AUD',items:[{name:'chicken',qty:500,unit:'g'}],store:'Synthetic shop',food:{country:'AU',category:'Meat',tags:[],processing:'Fresh / raw',package:{kind:'pack',count:1,perPack:500,unit:'g'}}};
 const seed={version:1,batches:[egg,rice],logs:[chickenHistory],meals:[
 {id:'locked-chicken',date:monday,slot:'Dinner',recipeId:'ch-stew',servings:2,locked:true},
 {id:'locked-jp',date:dates[1],slot:'Lunch',recipeId:'jp',servings:1,locked:true},
 {id:'dineout',date:monday,slot:'Lunch',recipeId:'',servings:1,intent:'dine-out'},
 {id:'editable1',date:monday,slot:'Breakfast',recipeId:'au-eggs',servings:1},
 {id:'editable2',date:dates[1],slot:'Dinner',recipeId:'it',servings:3},
 {id:'editable3',date:dates[2],slot:'Breakfast',recipeId:'au',servings:2},
 {id:'editable4',date:dates[2],slot:'Dinner',recipeId:'kr',servings:2},
 {id:'editable5',date:dates[3],slot:'Lunch',recipeId:'in',servings:2},
 {id:'editable6',date:dates[3],slot:'Dinner',recipeId:'cn-tofu',servings:2}
 ],shopping:[{id:'manual',name:'tea',qty:1,unit:'pack',bought:false,source:'manual'}],favorites:[],customRecipes:[],demo:false,settings:{country:'Australia',city:'Melbourne',currency:'AUD',language:'English',household:2,cuisine:'Any cuisine',customCuisine:'',allergens:'',groceryBudget:{currency:'AUD',amount:500},weeklyGroceryBudget:{currency:'AUD',amount:50}}};
 const special={id:'confirmed-special',name:'chicken',store:'Synthetic local shop',observedOn:today,expiresOn:sunday,currency:'AUD',amount:5,quantity:500,unit:'g',source:'Synthetic shelf-ticket fixture',region:'Melbourne',confirmedPack:true};
 if(width!==390)seed.offers=[special];
 const old=await(await ctx.request.get(root+'/api/kitchen')).json();assert.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}})).status(),200);
 const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>{if(isApprovedGalleryRequest(r.request()))return r.abort();if(new URL(r.request().url()).origin!==root){external.push(r.request().url());return r.abort()}return r.continue()});
 const state=async()=> (await(await ctx.request.get(root+'/api/kitchen')).json()).state;
 await p.goto(root);await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p.getByRole('button',{name:'Next week',exact:true}).click();
 if(width>=768)await p.locator('.desktop-plan-needs button').first().click();else await p.locator('.plan-shopping-link button').click();
 await p.getByRole('button',{name:'Smart shopping',exact:true}).click();
 if(width===390){
  await p.getByRole('button',{name:'Record an offer',exact:true}).click();await p.getByLabel('Food or product').fill('chicken');await p.getByLabel('Store',{exact:true}).fill(special.store);await p.getByLabel('Offer expiry (optional)').fill(sunday);await p.getByLabel('Offer total (AUD)').fill('5');await p.getByLabel('Offer quantity').fill('500');await p.locator('.smart-shopping-form select').selectOption('g');await p.getByLabel('Source (optional)').fill(special.source);await p.getByLabel('Applicable region (optional)').fill('Melbourne');await p.getByLabel('I confirmed this local offer is for the stated whole pack').check();
  const saved=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());await p.getByRole('button',{name:'Save offer note'}).click();await saved;const s=await state();assert.equal(s.offers[0].confirmedPack,true);assert.equal(s.offers[0].region,'Melbourne');assert.deepEqual(s.logs,seed.logs);assert.deepEqual(s.batches,seed.batches);
 }
 const panel=p.getByRole('region',{name:'Smart Basket'});await panel.getByRole('button',{name:'Explore baskets'}).click();await panel.getByLabel('Use my confirmed local pack specials').check();await panel.getByRole('button',{name:'Compare three baskets'}).click();await panel.getByRole('heading',{name:'Compare grocery plans'}).waitFor();
 assert.equal(await panel.locator('.basket-choice').count(),3);assert.equal(await panel.locator('.basket-choice').filter({hasText:'Cost difference not verified'}).count(),3);
 for(const mode of ['Balanced Basket','Budget Basket','Pantry Basket']){await panel.getByRole('button',{name:new RegExp(mode)}).click();await panel.locator('.basket-line').filter({hasText:/chicken/i}).filter({hasText:'User-confirmed special'}).first().waitFor();assert.match(await panel.locator('.basket-line').filter({hasText:/chicken/i}).first().innerText(),/Pack size 500 g/);assert(await panel.locator('.basket-selected').getByText(/Actual|known total|Known total/i).first().count());}
 await p.locator('.toast').waitFor({state:'hidden'});await panel.getByRole('heading',{name:'Compare grocery plans'}).scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+width+'-comparison.png'});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await panel.locator('.basket-line').filter({hasText:/chicken/i}).first().scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+width+'-pack.png'});
 const before=await state();assert.deepEqual(before.meals,seed.meals);assert.deepEqual(before.logs,seed.logs);
 await panel.getByRole('button',{name:'Keep original',exact:true}).click();assert.deepEqual(await state(),before);
 await panel.getByRole('button',{name:'Explore baskets'}).click();await panel.getByRole('button',{name:'Compare three baskets'}).click();await panel.getByRole('heading',{name:'Compare grocery plans'}).waitFor();
 const applying=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());await panel.getByRole('button',{name:'Apply basket menu'}).click();await applying;const after=await state();assert.deepEqual(after.batches,before.batches);assert.deepEqual(after.logs,before.logs);assert.deepEqual(after.settings,before.settings);assert.deepEqual(after.offers,before.offers);
 for(const m of before.meals.filter(m=>m.locked||m.intent))assert.deepEqual(after.meals.find(x=>x.id===m.id),m);
 assert.deepEqual(after.meals.map(m=>[m.date,m.slot,m.servings]).sort(),before.meals.map(m=>[m.date,m.slot,m.servings]).sort());assert.deepEqual(after.shopping.filter(i=>i.source!=='plan'),before.shopping);
 p.once('dialog',d=>d.accept());const undo=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());await panel.getByRole('button',{name:'Undo basket'}).click();await undo;assert.deepEqual(await state(),before);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();console.log('PASS Smart Basket, comparable servings, pack offer source, unknown totals, keep/apply/undo, untouched household records',width);
 }}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
