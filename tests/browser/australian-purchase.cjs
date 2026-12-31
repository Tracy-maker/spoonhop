const {isApprovedGalleryRequest}=require('./approved-gallery.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const root='http://127.0.0.1:4184';
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 for(const [width,account] of [[390,'purchasephone'],[1440,'purchasedesktop']]){
 const ctx=await browser.newContext({viewport:{width,height:900},locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});
 try{
 await ctx.addCookies([{name:'qa-user',value:account,domain:'127.0.0.1',path:'/'}]);let external=0;
 const date='2026-12-20',food={category:'Vegetables & fruit',tags:[],processing:'Fresh / raw',country:'AU'};
 const seed={version:1,batches:[{id:'part-used',name:'potato',qty:500,unit:'g',storage:'Pantry',date:'',label:'Unknown',paid:5,original:null,currency:'AUD',store:'Old Local Grocer',purchaseDate:date,food}],logs:[{id:'part-used',date,type:'Purchase',name:'potato',amount:10,currency:'AUD',store:'Old Local Grocer',food:{...food,priceSource:'receipt'},items:[{name:'potato',qty:1000,unit:'g'}]},{id:'past-foreign',date,type:'Purchase',name:'Imported rice',amount:950,currency:'JPY',store:'Tokyo test store',food:{...food,country:'JP'},items:[{name:'Imported rice',qty:1,unit:'pcs'}]},{id:'unknown-cost',date,type:'Purchase',name:'Broccoli',amount:null,currency:'AUD',store:'',food,items:[{name:'Broccoli',qty:1,unit:'pcs'}]}],meals:[],shopping:[],favorites:[],customRecipes:[],demo:false,settings:{country:'Australia',city:'Melbourne',currency:'AUD',language:'English',household:2,cuisine:'Any cuisine',customCuisine:'',allergens:''}};
 const old=await(await ctx.request.get(root+'/api/kitchen')).json();
 assert.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}})).status(),200);
 const getState=async()=> (await(await ctx.request.get(root+'/api/kitchen')).json()).state;
 const p=await ctx.newPage();
 await p.route('**/*',r=>isApprovedGalleryRequest(r.request())?r.abort():new URL(r.request().url()).origin===root?r.continue():(external++,r.abort()));
 await p.goto(root);
 const m=p.locator('dialog[open]'),tab=name=>p.locator('.workspace-navigation').getByRole('button',{name,exact:true}).click();
 await tab('Kitchen');await p.getByRole('button',{name:'Price history',exact:true}).click();
 const record=m.locator('.foodrow').filter({hasText:'potato'});
 assert.equal(await record.count(),1);
 assert.match(await record.innerText(),/1,?000 g|1000 g/);assert.match(await record.innerText(),/10\.00 AUD/);
 assert.doesNotMatch(await record.innerText(),/5\.00 AUD/);
 assert.match(await m.locator('.foodrow').filter({hasText:'Imported rice'}).innerText(),/JPY/);
 assert.match(await m.locator('.foodrow').filter({hasText:'Broccoli'}).innerText(),/Price unknown/);
 await m.getByLabel('Search ingredient').fill('Old Local Grocer');assert.equal(await m.locator('.foodrow').count(),1);
 await m.getByRole('button',{name:'Close',exact:true}).click();
 await tab('Fridge');const add=()=>p.getByRole('button',{name:'Add groceries',exact:true}).first().click();
 await add();await m.getByLabel('Ingredient',{exact:true}).fill('QA apples');await m.getByLabel('Paid price (original purchase total)').fill('3');
 await m.getByText('Purchase date & store',{exact:true}).click();const store=m.getByLabel('Store (optional)',{exact:true});
 assert.equal(await store.inputValue(),'');const suggestions=await store.evaluate(input=>[...input.list.options].map(o=>o.value));assert.ok(suggestions.includes('Coles')&&suggestions.includes('ALDI')&&suggestions.includes('Old Local Grocer'));assert.ok(!suggestions.includes('Tokyo test store'));
 await store.fill('QA independent market');let saving=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());
 await m.getByRole('button',{name:/^Save to (fridge|freezer|pantry)$/i}).click();await saving;await m.waitFor({state:'hidden'});
 let state=await getState();assert.deepEqual(state.logs.slice(0,seed.logs.length),seed.logs);
 const apple=state.logs.find(l=>l.name==='QA apples');assert.deepEqual([apple.amount,apple.currency,apple.store,apple.food.country,apple.food.priceSource],[3,'AUD','QA independent market','AU','user-confirmed']);
 await add();await m.getByRole('button',{name:width===390?'Receipt':'Upload receipt',exact:true}).click();await m.getByText('Paste or edit receipt text',{exact:true}).click();
 const raw=m.getByLabel('Receipt text (editable or paste electronic receipt)');
 await raw.fill('CURRENCY: JPY\nAPPLE 2.50');await m.getByRole('button',{name:'Extract items from text'}).click();
 await m.getByRole('alert').filter({hasText:'foreign currency'}).waitFor();assert.equal(await m.getByLabel('Item 1',{exact:true}).count(),0);assert.equal((await getState()).logs.length,state.logs.length);
 await raw.fill('CURRENCY: AUD\nSTORE: QA receipt grocer\nBANANAS 2.50');await m.getByRole('button',{name:'Extract items from text'}).click();
 assert.equal(await m.getByLabel('Store',{exact:true}).inputValue(),'QA receipt grocer');await m.getByLabel('Apply storage to all').selectOption('Pantry');
 saving=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());await m.getByRole('button',{name:/Confirm 1 item/}).click();await saving;await m.waitFor({state:'hidden'});
 state=await getState();const receipt=state.logs.find(l=>l.name==='BANANAS');assert.deepEqual([receipt.amount,receipt.currency,receipt.store,receipt.food.country,receipt.food.priceSource],[2.5,'AUD','QA receipt grocer','AU','receipt']);
 assert.deepEqual(state.logs.slice(0,seed.logs.length),seed.logs);
 assert.equal(external,0);console.log('PASS AU price history original totals, custom stores, foreign receipt guard and AUD purchase at '+width);
 }finally{await ctx.close()}
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
