const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');const assert=require('node:assert/strict');
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox']});try{
 const base='http://127.0.0.1:4184',ctx=await browser.newContext({viewport:{width:390,height:844},locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});
 const account=async(value)=>{await ctx.clearCookies();if(value)await ctx.addCookies([{name:'qa-user',value,domain:'127.0.0.1',path:'/'}])};
 await account('securityalpha');const p=await ctx.newPage();p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 await p.goto(base);await p.getByRole('button',{name:/Melbourne.*AUD/}).waitFor();
 await p.getByRole('button',{name:'Settings',exact:true}).click();await p.locator('dialog[open]').getByRole('button',{name:'Backup & sync',exact:true}).click();await p.getByRole('button',{name:'Enable cloud sync'}).click();await p.getByText('Cloud kitchen · synced',{exact:true}).waitFor();await p.getByRole('button',{name:'Close',exact:true}).click();
 await p.getByRole('button',{name:'Fridge',exact:true}).click();
 const add=async name=>{await p.getByRole('button',{name:'Add groceries',exact:true}).first().click();const m=p.locator('dialog[open]');await m.getByLabel('Ingredient',{exact:true}).fill(name);await m.getByRole('button',{name:/^Save to (fridge|freezer|pantry)$/i}).click()};
 const first=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT');await add('private alpha food');assert.equal((await first).status(),200);
 const initial=await(await ctx.request.get(base+'/api/kitchen')).json();assert(initial.state.batches.some(x=>x.name==='private alpha food'));
 // Swap the server session before pending edits reach the server.
 const attempt=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT');
 await add('private pending edit');await account('securitybeta');assert.equal((await attempt).status(),409);
 await p.getByRole('heading',{name:'Kitchen locked'}).waitFor();assert.equal(await p.getByText('private alpha food',{exact:true}).count(),0);
 assert.equal((await(await ctx.request.get(base+'/api/kitchen')).json()).state,null);
 await p.getByRole('button',{name:'Verify original account'}).click();await p.waitForTimeout(300);assert.equal(await p.getByRole('heading',{name:'Kitchen locked'}).count(),1);
 await account('securityalpha');const recovered=p.waitForResponse(r=>r.url().endsWith('/api/kitchen')&&r.request().method()==='PUT');await p.getByRole('button',{name:'Verify original account'}).click();assert.equal((await recovered).status(),200);
 await p.getByRole('button',{name:'Fridge',exact:true}).waitFor();const final=await(await ctx.request.get(base+'/api/kitchen')).json();assert(final.state.batches.some(x=>x.name==='private alpha food'));assert(final.state.batches.some(x=>x.name==='private pending edit'));
 // Re-open the same view on a confirmed sign-out: a focus refresh must hide it even if clean.
 await account(null);await p.evaluate(()=>window.dispatchEvent(new Event('focus')));await p.getByRole('heading',{name:'Kitchen locked'}).waitFor();assert.equal(await p.getByText('private pending edit',{exact:true}).count(),0);
 assert.equal((await ctx.request.get(base+'/api/kitchen')).status(),401);
 await account('securityalpha');await p.getByRole('button',{name:'Verify original account'}).click();await p.getByRole('button',{name:'Fridge',exact:true}).waitFor();
 // Import a prohibited field through the real backup UI; no write or replacement.
 await p.getByRole('button',{name:'Kitchen',exact:true}).click();await p.getByRole('button',{name:'Settings',exact:true}).click();await p.locator('dialog[open]').getByRole('button',{name:'Backup & sync',exact:true}).click();const input=p.locator('dialog[open] input[type=file][accept="application/json"]');await input.setInputFiles({name:'fixture.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...final.state,unrecognized:true}))});
 await p.getByText(/Backup has invalid or unsupported fields/).waitFor();const after=await(await ctx.request.get(base+'/api/kitchen')).json();assert.equal(after.revision,final.revision);assert.deepEqual(after.state,final.state);assert.deepEqual(errors,[]);
 console.log('PASS: stale account PUT denied; previous kitchen hidden on mismatch/signout; wrong recovery denied; original account and unsynced edits recovered; invalid import leaves cloud unchanged; no page errors');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exit(1)});
