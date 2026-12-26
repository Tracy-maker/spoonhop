const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const out='./test-reports/screens';fs.mkdirSync(out,{recursive:true});
const local='http://127.0.0.1:4184';
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',reducedMotion:'reduce'});
 const p=await context.newPage();
 const external=[];await p.route('**/*',r=>{if(new URL(r.request().url()).origin!==local){external.push(new URL(r.request().url()).origin);return r.abort()}return r.continue()});
 await p.goto(local);
 await p.getByRole('button',{name:'Try sample kitchen'}).click();
 await p.locator('.living-room').waitFor();
 const room=p.locator('.living-room');assert(/light-(dawn|day|dusk|night)/.test(await room.getAttribute('class')));
 await p.locator('.spot-fridge').click();await p.getByRole('button',{name:'Interactive view',exact:true}).click();
 const door=p.locator('.virtual-door-btn');
 assert.equal(await door.getAttribute('aria-expanded'),'true');assert(await p.locator('.shelf-batch').count()>0);
 await p.getByRole('searchbox',{name:'Search storage area'}).fill('carrot');assert.equal(await p.locator('.shelf-batch').count(),1);
 await p.locator('.shelf-batch').click();
 const dialog=p.getByRole('dialog');await dialog.waitFor();
 assert.equal(await dialog.getByRole('textbox',{name:'Ingredient',exact:true}).inputValue(),'carrot');
 await dialog.getByLabel('Quantity',{exact:true}).fill('2');
 await dialog.getByLabel('Storage',{exact:true}).selectOption('Freezer');
 await dialog.getByRole('button',{name:'Save changes'}).click();
 assert.equal(await p.locator('.shelf-batch').count(),0);
 await p.locator('.fridge-storage-switch button').filter({hasText:'Freezer'}).click();
 assert.equal(await p.locator('.shelf-batch').count(),1);assert.match(await p.locator('.shelf-batch').innerText(),/2 pcs/);
 await p.locator('.shelf-batch').click();await dialog.getByLabel('Storage',{exact:true}).selectOption('Fridge');await dialog.getByRole('button',{name:'Save changes'}).click();
 assert.equal(await p.locator('.shelf-batch').count(),0);
 await p.locator('.fridge-storage-switch button').filter({hasText:'Fridge'}).click();
 await door.click();assert.equal(await door.getAttribute('aria-expanded'),'false');assert.equal(await p.locator('.virtual-interior').isVisible(),false);await p.screenshot({path:out+'/mobile-fridge-closed.png'});await door.click();assert.equal(await p.locator('.virtual-interior').isVisible(),true);
 await p.locator('.fridge-storage-switch button').filter({hasText:'Freezer'}).click();assert.equal(await p.locator('.shelf-batch').count(),0);
 await p.locator('.fridge-storage-switch button').filter({hasText:'Fridge'}).click();assert(await p.locator('.shelf-batch').count()>0);
 await p.getByRole('button',{name:'List view',exact:true}).first().click();assert(await p.locator('.foodrow').count()>0);assert.match(await p.locator('.foodrow').filter({hasText:'carrot'}).innerText(),/2 pcs/);
 await p.getByRole('button',{name:'Today',exact:true}).click();
 for(const [spot,nav] of [['stove','Cook'],['table','Plan'],['basket','Plan'],['journal','Kitchen']]){
  await p.locator('.spot-'+spot).click();assert.equal(await p.getByRole('button',{name:nav,exact:true}).getAttribute('aria-current'),'page');
  if(spot==='basket'){assert(await p.locator('#shopping-list').isVisible());}
  await p.getByRole('button',{name:'Today',exact:true}).click();
 }
 for(const w of [320,390,768,1440]){await p.setViewportSize({width:w,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+w);await p.locator('.spot-fridge').click();await p.getByRole('button',{name:'Interactive view',exact:true}).click();assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'fridge overflow '+w);if(w===390||w===1440){await p.screenshot({path:out+'/'+(w===390?'mobile':'desktop')+'-fridge-interactive.png'});}await p.getByRole('button',{name:'Today',exact:true}).click();}
 assert.deepEqual(external,[]);
 console.log('PASS: real batch quantity edit and move between storage areas, storage toggle, closed/open, batch search, consistent fallback list, all 5 hotspots, no horizontal overflow at 320/390/768/1440, reduced motion emulation.');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)})
