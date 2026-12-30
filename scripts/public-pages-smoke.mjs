import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {chromium} from 'playwright';
const root=resolve('dist'), prefix='/spoonhop/';
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost');
 if(!u.pathname.startsWith(prefix))throw Error();
 const p=resolve(root,u.pathname.slice(prefix.length)||'index.html');
 if(!p.startsWith(root+'/')||!(await stat(p)).isFile())throw Error();
 res.writeHead(200,{'content-type':mime[extname(p)]||'application/octet-stream'});res.end(await readFile(p));
}catch{res.writeHead(404);res.end('Not found')}});
await new Promise(r=>server.listen(4188,'127.0.0.1',r));
const browser=await chromium.launch();
try{
 const base='http://127.0.0.1:4188/spoonhop/';
 for(const [width,height] of [[320,700],[390,844],[430,932],[768,1024],[1180,820],[1024,768],[1280,800],[1440,900],[1920,1080]]){
  const handheld=width<=768||width===1180;
  const ctx=await browser.newContext({viewport:{width,height},screen:{width,height},hasTouch:handheld,isMobile:handheld,locale:'en-AU',timezoneId:'Australia/Melbourne'});
  const page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(base))external.push(r.url())});
  await page.addInitScript(()=>Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:undefined}));
  await page.goto(base);await page.locator('.today-stage').waitFor();
  assert(await page.getByRole('button',{name:/Melbourne.*AUD/}).first().isVisible());
  assert.equal(await page.locator('.today-meal-workspace .today-meal-slot').count(),3);
  for(const meal of ['Breakfast','Lunch','Dinner'])assert(await page.locator('.today-meal-workspace .today-meal-slot').filter({hasText:meal}).isVisible());
  if([390,768,1440].includes(width)){await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('.settings-information').getByRole('button',{name:'Help & User Guide',exact:true}).click();const help=page.locator('dialog[open]');await help.getByText(/Choose today’s meals/).waitFor();await help.getByText(/Review spending and keep your data/).click();assert.match(await help.innerText(),/this browser only/);await page.keyboard.press('Escape');await help.waitFor({state:'hidden'});}
  assert.equal(await page.locator('.today-quick').getByRole('button',{name:handheld?'Scan groceries':'Add groceries',exact:true}).count(),1);
  if(handheld)assert.equal(await page.locator('.product-footer').count(),0);
  const nav=name=>page.locator('.workspace-navigation').getByRole('button',{name,exact:true}).click();
  for(const tab of ['Today','Fridge','Cook','Plan','Kitchen']){
   await nav(tab);
   assert.equal(await page.locator('.kitchen-workspace[data-surface="'+tab+'"]').count(),1);
   assert.equal(await page.locator('.demo-disclosure').count(),0);
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tab+' horizontal overflow at '+width);
   const images=await page.locator('img').evaluateAll(async es=>Promise.all(es.map(async e=>{try{await e.decode();return e.naturalWidth>0}catch{return false}})));
   assert(images.every(Boolean),tab+' image load at '+width);
  }
  const reg=await page.evaluate(async()=>{const r=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('SW did not activate')),15000))]);return r.scope});
  assert.equal(reg,base);assert.equal((await ctx.request.get(base+'api/kitchen')).status(),404);
  if(width===390||width===1440){
   await nav('Today');await page.locator('.today-pantry').click();
   await page.locator('.fridge-unified[data-storage=pantry]').waitFor();
   await page.locator('.fridge-room-header').getByRole('button',{name:'Add groceries',exact:true}).click();
   const dialog=page.locator('dialog[open]');
   await dialog.getByLabel('Ingredient',{exact:true}).fill('apple');await dialog.getByLabel('Quantity',{exact:true}).fill('3');
   await dialog.getByLabel('Paid price (original purchase total)').fill('4.50');
   assert(await dialog.getByRole('radio',{name:'Pantry',exact:true}).isChecked());await dialog.getByRole('button',{name:'Save to pantry',exact:true}).click();
   await page.locator('.living-shelf-item').filter({hasText:'apple'}).waitFor();
   await page.reload();await page.locator('.today-stage').waitFor();await nav('Fridge');await page.locator('.fridge-storage-switch').getByRole('button',{name:/^Pantry/}).click();
   await page.locator('.living-shelf-item').filter({hasText:'apple'}).waitFor();
  }
  if(width===390||width===1180||width===1440){
   await nav('Today');await page.locator('.today-quick').getByRole('button',{name:handheld?'Scan groceries':'Add groceries',exact:true}).click();const dialog=page.locator('dialog[open]');
   if(handheld){await dialog.getByLabel('Upload barcode image',{exact:true}).waitFor({state:'attached'});}
   else{assert.equal(await dialog.getByRole('button',{name:'Enter barcode',exact:true}).count(),0);assert.equal(await dialog.locator('input[capture], .barcode-input-stage, video').count(),0);await dialog.getByLabel('Ingredient',{exact:true}).fill('pot');await dialog.getByRole('region',{name:'Suggested groceries'}).getByRole('button',{name:/^potato\b/i}).first().waitFor();await dialog.getByRole('button',{name:'Upload receipt',exact:true}).click();await dialog.getByLabel('Upload existing receipt image',{exact:true}).waitFor({state:'attached'});assert.equal(await dialog.locator('input[capture]').count(),0);await dialog.getByText('Paste or edit receipt text',{exact:true}).click();await dialog.getByLabel('Receipt text (editable or paste electronic receipt)').fill('TEST GROCER\nTOMATO 3.00\nTOTAL 3.00');await dialog.getByRole('button',{name:'Extract items from text'}).click();await dialog.getByLabel('Item 1',{exact:true}).waitFor();}
   await dialog.getByRole('button',{name:'Close',exact:true}).click();await dialog.waitFor({state:'hidden'});
   if(width===390||width===1440){await nav('Fridge');await page.getByRole('button',{name:'Add groceries',exact:true}).first().click();await dialog.getByLabel('Ingredient',{exact:true}).fill('apple');await dialog.getByRole('button',{name:'Browse Australian groceries'}).click();const cat=dialog.getByRole('region',{name:'Australian grocery catalogue'});await cat.getByLabel('Search groceries').fill('shiitake');const item=cat.getByRole('button',{name:/^shiitake mushroom(?: |$)/});await item.waitFor();assert.equal(await item.locator('img').count(),0);await item.click();assert.equal(await dialog.getByLabel('Ingredient',{exact:true}).inputValue(),'shiitake mushroom');await dialog.getByRole('button',{name:/^Save to (fridge|freezer|pantry)$/i}).click();await dialog.waitFor({state:'hidden'});}
  }
  if(width===390||width===1440){
   await nav('Fridge');
   const dialog=page.locator('dialog[open]');
   const receipt='COLES 0283\nDATE 30/12/2026\nReceipt No: QAPUBLIC123\nTOMATOES 3.00\n600 g @ $5.00/kg\nTOTAL 3.00';
   const enterReceipt=async()=>{await page.getByRole('button',{name:'Add groceries',exact:true}).first().click();await dialog.getByRole('button',{name:handheld?'Receipt':'Upload receipt',exact:true}).click();await dialog.getByText('Paste or edit receipt text',{exact:true}).click();await dialog.getByLabel('Receipt text (editable or paste electronic receipt)').fill(receipt);await dialog.getByRole('button',{name:'Extract items from text'}).click();await dialog.getByLabel('Apply storage to all').selectOption('Fridge');assert.equal(await dialog.getByLabel('Quantity',{exact:true}).inputValue(),'600');};
   const state=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const o=indexedDB.open('spoonhop-pages-demo',1);o.onerror=()=>reject(o.error);o.onsuccess=()=>{const db=o.result;const r=db.transaction('kitchen').objectStore('kitchen').get('state');r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>{db.close();reject(r.error)}}}));
   await enterReceipt(); await dialog.getByRole('button',{name:'Confirm 1 item',exact:true}).click();await dialog.waitFor({state:'hidden'});
   let saved;for(let n=0;n<40;n++){saved=await state();if(saved?.logs?.some(l=>l.receipt?.startsWith('receipt-v2-')))break;await page.waitForTimeout(100)}
   const recorded=saved.logs.filter(l=>l.receipt?.startsWith('receipt-v2-'));assert.equal(recorded.length,1);assert.equal(recorded[0].amount,3);assert.equal(recorded[0].items[0].qty,600);assert.equal(recorded[0].items[0].unit,'g');assert(!JSON.stringify(saved).includes('QAPUBLIC123'));
   await page.reload();await page.locator('.today-stage').waitFor();await nav('Fridge');await enterReceipt();let warning='';page.once('dialog',d=>{warning=d.message();return d.dismiss()});await dialog.getByRole('button',{name:'Confirm 1 item',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('dialog[open] .batch-confirm-action')?.disabled);assert(warning.includes('already recorded'));assert.deepEqual((await state()).logs,saved.logs);await dialog.getByRole('button',{name:'Close',exact:true}).click();
   if(width===390||width===1440){
    const original=await state();await nav('Plan');
    if(width===390){const layout=await page.evaluate(()=>({shopping:document.querySelector('.plan-shopping-link').getBoundingClientRect().bottom,nav:document.querySelector('.workspace-navigation').getBoundingClientRect().top}));assert(layout.shopping<=layout.nav+1,JSON.stringify(layout));}
    await page.getByRole('button',{name:'Next week',exact:true}).click();await page.getByRole('button',{name:'Create My Week',exact:true}).click();await page.getByLabel('Weekly grocery budget (AUD)',{exact:true}).fill('100');await page.getByRole('button',{name:'Preview my week',exact:true}).click();await page.getByRole('heading',{name:'Your suggested menu'}).waitFor();
    assert.deepEqual((await state()).meals,original.meals);assert.deepEqual((await state()).batches,original.batches);
    await page.getByRole('button',{name:'Apply This Week',exact:true}).click();
    let planned;for(let n=0;n<50;n++){planned=await state();if(planned?.settings?.weeklyGroceryBudget?.amount===100&&planned.meals.length>original.meals.length)break;await page.waitForTimeout(100)}
    assert.equal(planned.settings.weeklyGroceryBudget.amount,100);assert(planned.meals.length>original.meals.length);assert.deepEqual(planned.logs,original.logs);assert.deepEqual(planned.batches,original.batches);
    await page.reload();await page.locator('.today-stage').waitFor();assert.deepEqual((await state()).meals,planned.meals);
   }

  }
  if([390,768,1440].includes(width)){
   await nav('Cook');const search=page.getByRole('textbox',{name:'Find a recipe or ingredient'});if(!await search.isVisible())await page.getByRole('button',{name:'Find a recipe or ingredient',exact:true}).click();await search.fill('Roasted carrot chickpea tahini bowl');const card=page.locator('.recipe-card').filter({hasText:'Roasted carrot chickpea tahini bowl'});await card.first().waitFor();assert.equal(await card.locator('img').count(),0);await card.getByRole('button',{name:'View recipe'}).click();const detail=page.locator('dialog[open]');await detail.getByText('Nutrition estimate & ingredient notes',{exact:true}).click();await detail.getByText('2601 kJ',{exact:true}).waitFor();assert(await detail.getByText('21.9 g',{exact:true}).isVisible());assert(await detail.getByText(/Ingredient signals:.*sesame/).isVisible());await detail.getByText('See exact reference food forms & IDs',{exact:true}).click();await detail.getByText(/F009076/).waitFor();await page.keyboard.press('Escape');await detail.waitFor({state:'hidden'});
  }
  if([390,768,1440].includes(width)){
   const combos={390:['繁體中文','zh-Hant','今日三餐','儲存設定'],768:['日本語','ja','今日の献立','設定を保存'],1440:['한국어','ko','오늘의 식단','설정 저장']};const [lang,tag,menu,save]=combos[width];
   const read=()=>page.evaluate(()=>new Promise((resolve,reject)=>{const o=indexedDB.open('spoonhop-pages-demo',1);o.onerror=()=>reject(o.error);o.onsuccess=()=>{const db=o.result,r=db.transaction('kitchen').objectStore('kitchen').get('state');r.onsuccess=()=>{db.close();resolve(r.result)};r.onerror=()=>{db.close();reject(r.error)}}}));
   const before=await read();await nav('Today');await page.locator('.workspace-region').click();const m=page.locator('dialog[open]');assert.equal(await m.locator('[data-region-market=country] strong').innerText(),'Australia');assert.equal(await m.locator('[data-region-market=currency] strong').innerText(),'AUD');assert.equal(await m.locator('.settings-market input,.settings-market select').count(),0);assert.equal(await m.getByLabel('App language').locator('option').count(),7);await m.getByLabel('State or territory (optional)').selectOption('QLD');await m.getByLabel('City or suburb (optional)').fill('South Brisbane');await m.getByLabel('App language').selectOption(lang);await m.getByRole('button',{name:'Save preferences',exact:true}).click();await page.getByRole('heading',{name:menu,exact:true}).waitFor();assert.equal(await page.locator('html').getAttribute('lang'),tag);assert.match(await page.locator('.workspace-region').getAttribute('aria-label'),/South Brisbane, QLD/);
   let saved;for(let n=0;n<40;n++){saved=await read();if(saved?.settings?.language===lang&&saved.settings.stateOrTerritory==='QLD')break;await page.waitForTimeout(100)}assert.equal(saved.settings.city,'South Brisbane');assert.equal(saved.settings.currency,'AUD');assert.deepEqual(saved.logs,before.logs);assert.deepEqual(saved.batches,before.batches);assert.deepEqual(saved.meals,before.meals);await page.reload();await page.getByRole('heading',{name:menu,exact:true}).waitFor();await page.locator('.workspace-region').click();assert.equal(await m.locator('select').first().inputValue(),lang);await m.locator('select').first().selectOption('English');await m.locator('select').nth(1).selectOption('');await m.locator('input[placeholder]').first().fill('');await m.getByRole('button',{name:save,exact:true}).click();await page.getByRole('heading',{name:'Today’s menu',exact:true}).waitFor();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('Public Pages layout and local-only checks passed:',width);await ctx.close();
 }
}finally{await browser.close();server.close()}
