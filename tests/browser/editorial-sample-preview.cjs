// Run only on the opt-in owner review artifact (VITE_EDITORIAL_REVIEW=1).
// No real site, account, data, D1, or Firebase is accessed.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {isApprovedGalleryRequest}=require('./approved-gallery.cjs');
(async()=>{const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 const c=await b.newContext({viewport:{width:390,height:844},timezoneId:'Australia/Melbourne',locale:'en-AU',serviceWorkers:'block'}),p=await c.newPage(),requests=[];
 await p.route('**/*',r=>{if(isApprovedGalleryRequest(r.request()))return r.abort();if(new URL(r.request().url()).origin!=='http://127.0.0.1:4184')return r.abort();return r.continue()});
 p.on('request',r=>{if(/\/api\/kitchen|googleapis\.com/.test(r.url()))requests.push(r.url())});
 await p.goto('http://127.0.0.1:4184/?editorial-sample=1');await p.getByText(/Design sample · synthetic records only/).waitFor();assert.equal(await p.locator('.today-meal-slot[data-status=saved]').count(),3);
 await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p.getByRole('group',{name:'Lunch',exact:true}).getByRole('button',{name:'Change',exact:true}).click();const modal=p.locator('dialog[open]');await modal.getByLabel('Servings',{exact:true}).fill('4');await modal.getByRole('heading',{name:'Before & after'}).waitFor();await modal.getByRole('button',{name:'Confirm meal change',exact:true}).click();await p.getByRole('group',{name:'Lunch',exact:true}).getByText('4 servings',{exact:true}).waitFor();
 await p.reload();await p.getByText(/Design sample · synthetic records only/).waitFor();await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p.getByRole('group',{name:'Lunch',exact:true}).getByText('2 servings',{exact:true}).waitFor();assert.deepEqual(requests,[]);
 await p.goto('http://127.0.0.1:4184/');await p.locator('.today-meal-slot[data-basis=general]').first().waitFor();assert.equal(await p.locator('.today-meal-slot[data-status=saved]').count(),0);assert.equal(await p.locator('.editorial-sample-banner').count(),0);assert(requests.some(r=>r.endsWith('/api/kitchen')));console.log('PASS isolated review sample real change, reload restores sample, zero API/account requests; normal review uses ordinary kitchen path');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
