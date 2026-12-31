const {isApprovedGalleryRequest}=require('./approved-gallery.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const root='http://127.0.0.1:4184';
const out=process.env.SPOON_V2_SCREENS||'test-reports/screens/receipt-v2';fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});
try{for(const [width,height,id,touch] of [[390,844,'phasemobile',true],[768,1024,'phasetablet',true],[1440,900,'phasedesktop',false]]){
 const ctx=await browser.newContext({viewport:{width,height},screen:{width,height},hasTouch:touch,isMobile:touch,locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});
 await ctx.addCookies([{name:'qa-user',value:id,domain:'127.0.0.1',path:'/'}]);
 const old=await(await ctx.request.get(root+'/api/kitchen')).json();
 const state={version:1,batches:[],logs:[],meals:[],shopping:[],favorites:[],customRecipes:[],demo:false,settings:{country:'Australia',city:'Melbourne',currency:'AUD',language:'English',household:2,cuisine:'Any cuisine',customCuisine:'',allergens:'',groceryBudget:{currency:'AUD',amount:100}}};
 assert.equal((await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state}})).status(),200);
 const p=await ctx.newPage(),modal=p.locator('dialog[open]');const external=[],errors=[];
 p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>{if(isApprovedGalleryRequest(r.request()))return r.abort();if(new URL(r.request().url()).origin!==root){external.push(r.request().url());return r.abort()}return r.continue()});
 const tab=n=>p.locator('.workspace-navigation').getByRole('button',{name:n,exact:true}).click();
 async function open(){await p.getByRole('button',{name:'Add groceries',exact:true}).first().click();await modal.getByRole('button',{name:touch?'Receipt':'Upload receipt',exact:true}).click();}
 const raw='COLES 0283\nDATE 30/12/2026 15:14\nReceipt No: TEST001\nTOMATOES 3.00\n600 g @ $5.00/kg\nTOILET PAPER 4.00\nMULTIBUY -1.00\nGST 0.36\nTOTAL 6.00';
 async function extract(){await modal.getByText('Paste or edit receipt text',{exact:true}).click();await modal.getByLabel('Receipt text (editable or paste electronic receipt)').fill(raw);await modal.getByRole('button',{name:'Extract items from text'}).click();}
 await p.goto(root);await tab('Fridge');await open();
 assert.equal(await modal.getByRole('button',{name:'Multiple items',exact:true}).count(),1);assert.equal(await modal.getByRole('button',{name:'Barcode',exact:true}).count(),touch?1:0);
 await extract();assert.equal(await modal.getByLabel('Store',{exact:true}).inputValue(),'Coles');assert.equal(await modal.getByLabel('Date',{exact:true}).inputValue(),'2026-12-30');
 assert.equal(await modal.getByLabel('Quantity',{exact:true}).first().inputValue(),'600');assert.equal(await modal.getByLabel('Paid price',{exact:true}).first().inputValue(),'3.00');
 assert(await modal.getByText('Possibly not food.',{exact:false}).isVisible());assert(await modal.getByRole('button',{name:'Confirm 2 items'}).isDisabled());
 await modal.getByLabel('Apply storage to all').selectOption('Fridge');assert(await modal.getByRole('button',{name:'Confirm 2 items'}).isDisabled());
 await modal.getByRole('button',{name:'Remove row',exact:true}).last().click();
 assert(await modal.getByText('Discount or adjustment lines found.',{exact:false}).isVisible());
 await p.screenshot({path:`${out}/${width}-receipt-review.png`});
 const dialogHandler=d=>d.accept();p.once('dialog',dialogHandler);
 let saving=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT'&&r.ok());await modal.getByRole('button',{name:'Confirm 1 item'}).click();await saving;await modal.waitFor({state:'hidden'});
 let saved=(await(await ctx.request.get(root+'/api/kitchen')).json()).state;assert.equal(saved.batches.length,1);assert.equal(saved.logs.length,1);assert.equal(saved.logs[0].amount,3);assert.equal(saved.logs[0].items[0].qty,600);assert.equal(saved.logs[0].items[0].unit,'g');assert.match(saved.logs[0].receipt,/^receipt-v2-/);assert(!JSON.stringify(saved).includes('TEST001'));assert.equal(saved.settings.groceryBudget.amount,100);
 // Reopen the same receipt; accept total mismatch then explicitly reject duplicate.
 await open();await extract();await modal.getByLabel('Apply storage to all').selectOption('Fridge');await modal.getByRole('button',{name:'Remove row',exact:true}).last().click();
 assert(await modal.getByText('Already in your kitchen:',{exact:false}).isVisible());
 let confirms=0;const handle=d=>{confirms++;return confirms===1?d.accept():d.dismiss()};p.on('dialog',handle);
 await modal.getByRole('button',{name:'Confirm 1 item'}).click();await p.waitForFunction(()=>!document.querySelector('dialog[open] .batch-confirm-action')?.disabled);p.off('dialog',handle);
 assert.equal(confirms,2);assert.deepEqual((await(await ctx.request.get(root+'/api/kitchen')).json()).state,saved);
 await modal.getByRole('button',{name:'Multiple items',exact:true}).click();await modal.getByLabel('Food 1',{exact:true}).fill('tomato');assert(await modal.getByText('Already in your kitchen:',{exact:false}).isVisible());await modal.evaluate(el=>el.scrollTop=0);await p.screenshot({path:`${out}/${width}-bulk-entry.png`});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 await ctx.close();console.log('PASS receipt review, ID dedup, paid quantity, non-food guard, mobile bulk, no external traffic',width);
 }}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
