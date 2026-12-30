const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const root='http://127.0.0.1:4184',out='test-reports/screens';
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 const p=await browser.newPage({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce'});
 await p.route('**/*',r=>new URL(r.request().url()).origin===root?r.continue():r.abort());await p.goto(root);
 await p.getByRole('button',{name:'Try sample kitchen'}).click();
 await p.locator('.today-stage .today-fridge').click();
 assert.equal(await p.locator('.living-shelf-item').count(),6);
 const tomato=p.locator('.living-shelf-item').filter({hasText:'tomato'});
 assert.match(await tomato.innerText(),/4 pcs/);
 await tomato.click();
 const m=p.locator('dialog[open]');await m.getByRole('button',{name:'Use one',exact:true}).click();
 await m.waitFor({state:'hidden'});assert.match(await tomato.innerText(),/3 pcs/);
 await p.getByRole('button',{name:'Close door',exact:true}).click();
 assert.equal(await p.locator('.living-storage-items').isVisible(),false);
 await p.getByRole('button',{name:'Open door',exact:true}).last().click();
 assert.equal(await p.locator('.living-storage-items').isVisible(),true);
 await p.locator('.fridge-storage-switch button').filter({hasText:'Pantry'}).click();
 assert.equal(await p.locator('.living-shelf-item').count(),0);assert(await p.locator('.living-empty-storage').isVisible());
 await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();
 await p.getByRole('button',{name:'Shopping list',exact:true}).click();
 assert.equal(await p.locator('.plan-day').count(),0);assert(await p.getByRole('button',{name:'Close shopping list'}).isVisible());
 await p.getByRole('button',{name:'Scan receipt',exact:true}).click();
 assert.equal(await m.locator('.grocery-flow').getAttribute('data-entry-mode'),'Receipt');
 await m.getByRole('button',{name:'Close',exact:true}).click();
 await p.getByRole('button',{name:'Add an item',exact:true}).click();await p.getByLabel('Shopping ingredient').fill('unpriced test');await p.locator('.shopform').getByRole('button',{name:'Add',exact:true}).click();
 assert.match(await p.locator('.living-shopping-summary').innerText(),/1 item\(s\) with unknown price/);
 // Render actual app and business states only, no screenshot backgrounds or injected demo data.
 fs.mkdirSync(out,{recursive:true});await p.screenshot({path:out+'/living-shopping.png',fullPage:true});
 await p.locator('.workspace-navigation').getByRole('button',{name:'Today',exact:true}).click();await p.locator('.today-stage .today-cook').click();
 assert.equal(await p.locator('.cook-scenes button').count(),4);
 await p.locator('.recipe-card').filter({hasText:'Tomato & egg'}).getByRole('button',{name:'View recipe'}).click();
 await m.getByLabel('Servings').fill('1');await m.getByRole('button',{name:'Add to meal plan'}).click();
 assert(await p.getByText(/Tomato & egg/).first().isVisible());await p.locator('.toast').waitFor({state:'hidden'});
 for(const w of [320,390,430,768,1440]){await p.setViewportSize({width:w,height:844});for(const tab of ['Today','Fridge','Cook','Plan','Kitchen']){await p.locator('.workspace-navigation').getByRole('button',{name:tab,exact:true}).click();assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),w+' '+tab);if(w===390){await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(x=>x.getBoundingClientRect().top<innerHeight&&x.getBoundingClientRect().height>0).map(x=>x.decode().catch(()=>{})))});await p.screenshot({path:out+'/living-'+tab.toLowerCase()+'.png',fullPage:false})}}}
 console.log('PASS: living scene hotspots, actual inventory one-click consumption, door visibility, empty pantry, receipt shortcut, explicit unknown subtotal, actual meal selection and mobile/desktop layout.'); 
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)})
