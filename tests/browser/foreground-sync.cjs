const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict');
const base=process.env.SPOON_QA_BASE||'http://127.0.0.1:4184';
(async()=>{const b=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 const context=async(user,width)=>{const c=await b.newContext({viewport:{width,height:844},locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});await c.addCookies([{name:'qa-user',value:user,domain:'127.0.0.1',path:'/'}]);const p=await c.newPage();await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());await p.clock.install();await p.goto(base);await p.getByRole('button',{name:/Melbourne.*AUD/}).waitFor();await p.getByRole('button',{name:'Fridge',exact:true}).click();return {c,p}};
 const openSync=async p=>{await p.getByRole('button',{name:'Settings',exact:true}).click();await p.locator('dialog[open]').getByRole('button',{name:'Backup & sync',exact:true}).click()};
 const enable=async p=>{await openSync(p);await p.getByRole('button',{name:'Enable cloud sync'}).click();await p.getByText('Cloud kitchen · synced',{exact:true}).waitFor();await p.getByRole('button',{name:'Close',exact:true}).click()};
 const add=async(p,n)=>{await p.getByRole('button',{name:'Add groceries',exact:true}).first().click();const m=p.locator('dialog[open]');await m.getByLabel('Ingredient',{exact:true}).fill(n);await m.getByLabel('Paid price (original purchase total)').fill('3');await m.getByRole('button',{name:/^Save to (fridge|freezer|pantry)$/i}).click()};
 const refresh=async p=>{const read=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='GET');await p.clock.fastForward(46_000);assert.equal((await read).status(),200);};
 const a=await context('foregroundboth',390),d=await context('foregroundboth',1440),other=await context('foregroundother',768);
 await enable(a.p);await refresh(d.p);await openSync(d.p);await d.p.locator('dialog[open]').getByText('Cloud kitchen · synced',{exact:true}).waitFor();await d.p.getByRole('button',{name:'Close',exact:true}).click();console.log('activated on both devices');
 const written=a.p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT');await add(a.p,'Pear');await a.p.clock.runFor(1700);assert.equal((await written).status(),200);
 await refresh(d.p);await d.p.getByText(/Pear/i).first().waitFor();console.log('pear received');assert.equal(await other.p.getByText(/^Pear$/i).count(),0);
 // Dirty local edits made before another device activates must not disappear.
 const first=await context('foregroundconflict',390),pending=await context('foregroundconflict',1440);
 await add(pending.p,'Pending mango');await pending.p.getByText(/Pending mango/i).first().waitFor();
 await enable(first.p);await pending.p.clock.fastForward(46_000);
 // Foreground automatic reads skip dirty edits; explicit refresh via refocus detects conflict.
 const read=pending.p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='GET');
 await pending.p.evaluate(()=>window.dispatchEvent(new Event('focus')));assert.equal((await read).status(),200);
 await pending.p.getByText(/Conflict · another device changed/).first().waitFor();await pending.p.getByText(/Pending mango/i).first().waitFor();
 await openSync(pending.p);pending.p.once('dialog',x=>x.accept());await pending.p.getByRole('button',{name:'Load latest cloud version'}).click();await pending.p.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await pending.p.getByText(/^Pending mango$/i).count(),0);
 // Hidden and idle tabs do not poll; no browser or live provider traffic outside this synthetic endpoint.
 let reads=0;d.p.on('request',r=>{if(r.url().endsWith('/api/kitchen')&&r.method()==='GET')reads++});
 await d.p.evaluate(()=>Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'hidden'}));
 await d.p.clock.fastForward(90_000);assert.equal(reads,0);
 await d.p.evaluate(()=>Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'}));
 await d.p.clock.fastForward(11*60_000);assert.equal(reads,0);
 console.log('PASS: automatic same-account activation and inventory refresh at 390/1440, second account isolated (768), dirty pre-activation edits preserved, explicit conflict recovery, hidden/idle polling skipped; synthetic Worker/SQLite, no live data.');
 }finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)});
