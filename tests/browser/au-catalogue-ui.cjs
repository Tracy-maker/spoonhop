const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const root='http://127.0.0.1:4184';
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});
try{for(const [width,height] of [[390,844],[768,1024],[1440,900]]){
 const ctx=await browser.newContext({viewport:{width,height},locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});
 try{
  await ctx.route('**/*',route=>new URL(route.request().url()).origin===root?route.continue():route.abort());
  const p=await ctx.newPage();await p.goto(root);await p.getByRole('button',{name:/Melbourne.*AUD/}).waitFor();
  // The working, initialized local catalogue is still available with no network.
  if(width===390)await ctx.setOffline(true);
  await p.locator('.workspace-navigation').getByRole('button',{name:'Fridge',exact:true}).click();
  await p.getByRole('button',{name:'Add groceries',exact:true}).first().click();
  const dialog=p.locator('dialog[open]'),ingredient=dialog.getByLabel('Ingredient',{exact:true});
  await ingredient.fill('apple');await dialog.getByRole('button',{name:'Browse Australian groceries'}).click();
  const catalogue=dialog.getByRole('region',{name:'Australian grocery catalogue'}),search=catalogue.getByLabel('Search groceries');
  const dimensions=await p.evaluate(()=>({panel:document.querySelector('.au-catalogue-panel').getBoundingClientRect().width,product:document.querySelector('.grocery-product-review').getBoundingClientRect().width,search:document.querySelector('.au-catalogue-panel input').getBoundingClientRect().width}));
  assert(dimensions.panel>=dimensions.product-4,'catalogue needs the whole product row, not the illustration-constrained text column');
  assert(dimensions.search>=110,'phone search must remain usable while an approved product illustration is visible');
  await search.fill('shiitake');await search.press('Enter');
  assert(await dialog.isVisible(),'search Enter must not silently submit a purchase');
  assert.equal(await ingredient.inputValue(),'apple');
  const mushroom=catalogue.getByRole('button',{name:/^shiitake mushroom(?: |$)/});
  await mushroom.waitFor();// This harness blocks external networking, so absent or unavailable remote art must degrade to a usable text result.
  await mushroom.locator('img').waitFor({state:'detached',timeout:10000});
  await mushroom.click();assert.equal(await ingredient.inputValue(),'shiitake mushroom');
  await dialog.getByRole('button',{name:/^Save to (fridge|freezer|pantry)$/i}).click();await dialog.waitFor({state:'hidden'});
  const list=p.getByRole('button',{name:'List view',exact:true});if(await list.isVisible())await list.click();
  await p.getByText('shiitake mushroom',{exact:true}).filter({visible:true}).first().waitFor();
  assert.equal(await p.getByText('apple',{exact:true}).filter({visible:true}).count(),0,'no stale pre-search item may be purchased');
  if(width===390){
   await p.getByRole('button',{name:'Add groceries',exact:true}).first().click();await ingredient.fill('apple');
   await dialog.getByRole('button',{name:'Browse Australian groceries'}).click();
   await catalogue.getByRole('button',{name:/^apple\b/i}).first().click();await ingredient.fill('milk');
   await dialog.getByText('Food type, package & label',{exact:true}).click();
   assert.equal(await dialog.getByLabel('Food category',{exact:true}).inputValue(),'Dairy & Eggs','a corrected name cannot retain a stale catalogue category');
   await dialog.getByRole('button',{name:'Close',exact:true}).click();await dialog.waitFor({state:'hidden'});
  }


  await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();
  const open=p.getByRole('button',{name:'Open shopping list',exact:true});
  if(await open.isVisible())await open.click();else await p.getByRole('button',{name:'Shopping list',exact:true}).click();
  await p.getByRole('button',{name:'Add an item'}).click();const shoppingName=p.getByLabel('Shopping ingredient');
  await shoppingName.fill('appl');await p.getByRole('button',{name:'Browse Australian groceries'}).click();
  const shop=p.getByRole('region',{name:'Australian grocery catalogue'}),shopSearch=shop.getByLabel('Search groceries');
  await shopSearch.fill('tomato');await shopSearch.press('Enter');assert(await shop.isVisible());
  assert.equal(await shoppingName.inputValue(),'appl');
  assert.equal(await p.locator('.shopping-task').filter({hasText:'appl'}).count(),0,'catalogue search must not add an unconfirmed partial grocery');
  await shop.getByRole('button',{name:/^tomato\b/i}).first().click();
  await p.locator('.shopform').getByRole('button',{name:'Add',exact:true}).click();
  assert.equal(await p.locator('.shopping-task').filter({hasText:'tomato'}).count(),1);
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log('PASS catalogue search confirmation, text-only missing art and full-width controls',width,width===390?'offline after initialization':'');
 }finally{await ctx.close()}
}}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
