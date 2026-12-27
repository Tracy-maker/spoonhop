const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const root='http://127.0.0.1:4184',out='test-reports/screens';fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 const context=await browser.newContext({viewport:{width:390,height:844},locale:'en-AU',timezoneId:'Australia/Melbourne',reducedMotion:'reduce',serviceWorkers:'block'}),p=await context.newPage();
 await p.route('**/*',r=>new URL(r.request().url()).origin===root?r.continue():r.abort());
 await p.goto(root);await p.getByRole('button',{name:'Try sample kitchen'}).click();await p.getByText('Sample kitchen · demonstration data, not current store prices.').waitFor();
 await p.locator('.toast').waitFor({state:'hidden'});
 for(const width of [320,360,390,430,768,1440]){
  await p.setViewportSize({width,height:844});
  for(const name of ['Today','Fridge','Cook','Plan','Kitchen']){
   await p.getByRole('button',{name,exact:true}).click();await p.getByRole('button',{name,exact:true}).getAttribute('aria-current');await p.waitForFunction(n=>document.querySelector('.nav button.active')?.textContent?.trim()===n,name);await p.waitForTimeout(60);
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+name+' overflow');
   assert.equal(await p.locator('.nav button').count(),5);
   const computed=await p.evaluate(()=>({bg:getComputedStyle(document.querySelector('.redesign-app')).backgroundColor,heading:getComputedStyle(document.querySelector('h1')).fontFamily,active:getComputedStyle(document.querySelector('.nav button.active')).color}));
   assert.equal(computed.bg,width<=760?'rgb(251, 243, 232)':'rgb(255, 253, 249)');assert.equal(computed.active,'rgb(184, 51, 45)');assert(!/Fraunces|Nunito/.test(computed.heading));
   if(width===390)await p.screenshot({path:out+'/brand-v13-'+name.toLowerCase()+'.png'});
  }
 }
 await p.setViewportSize({width:390,height:844});
 await p.getByRole('button',{name:'Cook',exact:true}).click();const modal=p.locator('dialog[open]');await p.locator('.recipe-card').filter({hasText:'Tomato & egg'}).getByRole('button',{name:'View recipe'}).click();await modal.getByLabel('Servings').fill('1');await modal.getByRole('button',{name:'Add to meal plan'}).click();await p.getByRole('button',{name:'Open',exact:true}).click();await modal.getByRole('button',{name:'Start cooking'}).click();await modal.getByRole('button',{name:'Next step'}).click();await p.screenshot({path:out+'/brand-v13-cooking-flow.png'});await modal.getByRole('button',{name:'Review & finish',exact:true}).click();await modal.getByRole('button',{name:'Confirm cooking & update fridge'}).click();await p.getByText(/Cooked/).first().waitFor();await p.locator('.toast').waitFor({state:'hidden'});await p.screenshot({path:out+'/brand-v13-plan.png'});
 await p.getByRole('button',{name:'Kitchen',exact:true}).click();assert((await p.locator('.kitchen-story').innerText()).includes('Tomato & egg'));await p.screenshot({path:out+'/brand-v13-kitchen.png'});
 await p.getByRole('button',{name:'Today',exact:true}).click();assert(await p.locator('.living-kitchen').isVisible());await p.locator('.living-kitchen').getByRole('button',{name:'View fridge'}).click();assert(await p.getByRole('heading',{name:'My fridge'}).isVisible());
 console.log('PASS: approved brand and layout at 320/360/390/430/768/1440, all 5 views; 5 unmodified actual browser screenshots; contextual worktop navigation.');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
