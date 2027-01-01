import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {householdDate} from '../../src/weeklyFinance.ts';
import {initial,validWritableState} from '../../src/model.ts';
import {mkdir} from 'node:fs/promises';
const local='http://127.0.0.1:4195',out='./test-reports/screens';
await mkdir(out,{recursive:true});
const users=new Map([['alice@example.test',{uid:'qa-alice',email:'alice@example.test',verified:true}],['bob@example.test',{uid:'qa-bob',email:'bob@example.test',verified:true}]]);
const byUid=id=>[...users.values()].find(x=>x.uid===id);
const getPayload=t=>JSON.parse(Buffer.from(t.split('.')[1],'base64url').toString());
function token(user){
 const now=Math.floor(Date.now()/1000),b=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
 return b({alg:'RS256',kid:'fixture'})+'.'+b({iss:'https://securetoken.google.com/spoonhop-fixture',aud:'spoonhop-fixture',auth_time:now,iat:now,exp:now+3600,sub:user.uid,user_id:user.uid,email:user.email,email_verified:user.verified,firebase:{sign_in_provider:'password'}})+'.fixture';
}
const creds=u=>({localId:u.uid,email:u.email,idToken:token(u),refreshToken:'fixture:'+u.uid,expiresIn:'3600',registered:true});
const lookup=u=>({localId:u.uid,email:u.email,emailVerified:u.verified,providerUserInfo:[{providerId:'password',rawId:u.email,email:u.email}],createdAt:'1700000000000',lastLoginAt:'1700000000000'});
const calls={registration:0,verification:0,reset:0};
async function intercept(context){
 await context.route('**/*',async route=>{
 const request=route.request(),url=new URL(request.url());
 if(url.origin===local||url.protocol==='blob:'||url.protocol==='data:')return route.continue();
 const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST,OPTIONS,GET','access-control-allow-headers':'*'};
 if(url.hostname!=='identitytoolkit.googleapis.com'&&url.hostname!=='securetoken.googleapis.com')return route.abort();
 console.log('provider fixture:',request.method(),url.hostname,url.pathname);
 if(request.method()==='OPTIONS')return route.fulfill({status:204,headers,body:''});
 const respond=(status,json)=>route.fulfill({status,headers,json});
 if(url.hostname==='securetoken.googleapis.com'){
  const raw=request.postData()||'',body=new URLSearchParams(raw),u=byUid(body.get('refresh_token')?.replace('fixture:',''));console.log('refresh fixture parsed:',raw.startsWith('{')?'json':'form',Array.from(body.keys()),!!u);
  if(!u)return respond(400,{error:{message:'INVALID_REFRESH_TOKEN'}});
  return respond(200,{id_token:token(u),access_token:token(u),refresh_token:'fixture:'+u.uid,expires_in:'3600',user_id:u.uid,project_id:'1234',token_type:'Bearer'});
 }
 const body=request.postDataJSON()||{};
 if(url.pathname.endsWith('accounts:signInWithPassword')){
  const u=users.get(body.email);return u?respond(200,creds(u)):respond(400,{error:{message:'INVALID_LOGIN_CREDENTIALS'}});
 }
 if(url.pathname.endsWith('accounts:signUp')){
  if(users.has(body.email))return respond(400,{error:{message:'EMAIL_EXISTS'}});
  const u={uid:'qa-'+users.size,email:body.email,verified:false};users.set(body.email,u);calls.registration++;return respond(200,creds(u));
 }
 if(url.pathname.endsWith('accounts:lookup')){
  const u=byUid(getPayload(body.idToken).sub);return respond(200,{users:[lookup(u)]});
 }
 if(url.pathname.endsWith('accounts:sendOobCode')){
  if(body.requestType==='VERIFY_EMAIL')calls.verification++;
  if(body.requestType==='PASSWORD_RESET')calls.reset++;
  return respond(200,{email:body.email||byUid(getPayload(body.idToken).sub)?.email});
 }
 return respond(400,{error:{message:'FIXTURE_UNHANDLED_ENDPOINT'}});
 });
}
const browser=await chromium.launch({...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});await intercept(ctx);
 const p=await ctx.newPage();p.on('response',r=>{if(r.url().includes('__fixture/public-kitchen'))console.log('fixture response',r.status())});p.on('pageerror',e=>console.log('PAGE ERROR',e.message));p.on('console',m=>{if(m.type()==='error')console.log('browser console',m.text().slice(0,240))});await p.goto(local);await p.locator('.kitchen-workspace').waitFor();
 const sample=initial();sample.settings={...sample.settings,country:'Australia',currency:'AUD',language:'English',city:'Guest test'};
 const planDate=householdDate(sample.settings).date;sample.meals.push({id:'guest-planned',date:planDate,slot:'Breakfast',recipeId:'au-eggs',servings:1});
 sample.shopping.push({id:'guest-task',name:'Guest apples',qty:3,unit:'pcs',bought:false,source:'manual'});
 assert(validWritableState(sample));
 await p.evaluate(state=>new Promise((resolve,reject)=>{const r=indexedDB.open('spoonhop',1);r.onupgradeneeded=()=>r.result.createObjectStore('kitchen');r.onsuccess=()=>{const db=r.result,t=db.transaction('kitchen','readwrite');t.objectStore('kitchen').put(state,'state');t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error)};r.onerror=()=>reject(r.error)}),sample);
 await p.reload();await p.locator('.kitchen-workspace').waitFor();
 // Apply a real local household scenario while still an unsigned guest, with the network disabled.
 await ctx.setOffline(true);
 await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p.getByRole('button',{name:'Explore Alternatives',exact:true}).click();const scene=p.getByRole('region',{name:'Food Scenario Lab'});await scene.getByLabel('Choose a scenario').selectOption('household');await scene.getByLabel('People for remaining meals').fill('3');await scene.getByRole('button',{name:'Preview alternative'}).click();await scene.getByRole('heading',{name:'Household change · Preview'}).waitFor();await scene.getByRole('button',{name:'Apply alternative'}).click();await scene.getByRole('button',{name:'Undo scenario'}).waitFor();
 await p.waitForFunction(()=>new Promise(resolve=>{const r=indexedDB.open('spoonhop',1);r.onsuccess=()=>{const db=r.result;const g=db.transaction('kitchen','readonly').objectStore('kitchen').get('state');g.onsuccess=()=>{db.close();resolve(g.result?.meals?.find(m=>m.id==='guest-planned')?.servings===3)};g.onerror=()=>resolve(false)};r.onerror=()=>resolve(false)}));
 await ctx.setOffline(false);await p.reload();await p.locator('.kitchen-workspace').waitFor();
 await p.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p.getByText('3 servings',{exact:true}).first().waitFor();
 console.log('PASS offline guest apply, local persistence, reconnect and reopen');
 const dialog=()=>p.locator('dialog[open]');const openBackup=async(page)=>{const title=page.getByRole('heading',{name:'SpoonHop account'});if(await title.isVisible())return;const icon=page.locator('.workspace-cloud');if(await icon.isVisible())await icon.click();else {await page.getByRole('button',{name:'Settings',exact:true}).first().click();await page.locator('dialog[open]').getByRole('button',{name:'Backup & sync',exact:true}).click()}await title.waitFor()};
 await openBackup(p);await p.screenshot({path:out+'/public-auth-guest-390.png'});
 const signin=async(page,email)=>{const panel=page.getByRole('region',{name:'SpoonHop account'});await panel.getByLabel('Email',{exact:true}).fill(email);await panel.getByLabel('Password',{exact:true}).fill('fixture-password');await panel.getByRole('button',{name:'Sign in',exact:true}).click();};
 await signin(p,'alice@example.test');try{await p.getByRole('button',{name:'Import previous device kitchen into cloud'}).waitFor({timeout:12000})}catch(e){console.log('after sign in UI:',(await p.locator('body').innerText()).slice(0,5000));await p.screenshot({path:out+'/public-auth-fixture-debug.png'});throw e;}
 assert.equal(await p.getByRole('button',{name:'Enable cloud sync',exact:true}).count(),1);
 // The existing guest kitchen must not reach cloud until an explicit import.
 const initialCloud=await p.evaluate(async(token)=>(await fetch('/__fixture/public-kitchen',{headers:{Authorization:'Bearer '+token}})).json(),token(users.get('alice@example.test')));
 assert.equal(initialCloud.revision,0);assert.equal(initialCloud.state,null);
 p.once('dialog',d=>d.accept());await dialog().getByRole('button',{name:'Import previous device kitchen into cloud'}).click();
 await dialog().getByText('Cloud kitchen · synced',{exact:true}).waitFor();
 const imported=await p.evaluate(async(token)=>(await fetch('/__fixture/public-kitchen',{headers:{Authorization:'Bearer '+token}})).json(),token(users.get('alice@example.test')));assert.equal(imported.state.meals.find(m=>m.id==='guest-planned').servings,3);assert.equal(imported.state.settings.household,sample.settings.household);assert.deepEqual(imported.state.shopping.filter(x=>x.source!=='plan'),sample.shopping);
 await p.screenshot({path:out+'/public-auth-verified-390.png'});await p.reload();await p.locator('.kitchen-workspace').waitFor();
 await openBackup(p);await p.getByText('Cloud kitchen · synced',{exact:true}).first().waitFor();
 assert.match(await p.locator('.public-account').innerText(),/alice@example.test/);await dialog().getByRole('button',{name:'Close',exact:true}).click();
 await p.getByRole('button',{name:'Plan',exact:true}).click();await p.getByRole('button',{name:'Shopping list',exact:true}).first().click();
 await p.getByText('Guest apples',{exact:true}).first().waitFor();
 // Separate context represents another browser/device profile (not hardware).
 const ctx2=await browser.newContext({viewport:{width:1440,height:900},locale:'en-AU',serviceWorkers:'block'});await intercept(ctx2);
 const p2=await ctx2.newPage();await p2.goto(local);await p2.locator('.kitchen-workspace').waitFor();await openBackup(p2);await p2.screenshot({path:out+'/public-auth-guest-1440.png'});await signin(p2,'alice@example.test');
 await p2.waitForFunction(()=>document.querySelector('.workspace-cloud')?.getAttribute('title')==='Cloud kitchen · synced');await p2.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p2.getByText('3 servings',{exact:true}).first().waitFor();await p2.getByRole('button',{name:/^Shopping list/}).first().click();await p2.getByText('Guest apples',{exact:true}).first().waitFor();await p2.screenshot({path:out+'/public-auth-synced-1440.png'});
 // Third independent synthetic browser profile at tablet width.
 const ctx3=await browser.newContext({viewport:{width:768,height:1024},locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block'});await intercept(ctx3);const p3=await ctx3.newPage();await p3.goto(local);await p3.locator('.kitchen-workspace').waitFor();await openBackup(p3);await p3.screenshot({path:out+'/public-auth-guest-768.png'});await signin(p3,'alice@example.test');await p3.waitForFunction(()=>document.querySelector('.workspace-cloud')?.getAttribute('title')==='Cloud kitchen · synced');await p3.locator('.workspace-navigation').getByRole('button',{name:'Plan',exact:true}).click();await p3.getByText('3 servings',{exact:true}).first().waitFor();await p3.screenshot({path:out+'/public-auth-scenario-768.png'});await ctx3.close();
 await openBackup(p2);await p2.getByRole('button',{name:'Sign out of this device'}).click();await p2.waitForFunction(()=>document.querySelector('.workspace-cloud')?.getAttribute('title')?.includes('Device-only'));await openBackup(p2);
 await signin(p2,'bob@example.test');await p2.getByRole('button',{name:'Enable cloud sync',exact:true}).waitFor();
 assert.equal(await p2.getByText('Guest apples',{exact:true}).count(),0);
 assert.equal(await p2.getByRole('button',{name:'Import previous device kitchen into cloud'}).count(),0);
 await p2.getByRole('button',{name:'Sign out of this device'}).click();await p2.waitForFunction(()=>document.querySelector('.workspace-cloud')?.getAttribute('title')?.includes('Device-only'));await openBackup(p2);
 const panel=p2.getByRole('region',{name:'SpoonHop account'});await panel.getByLabel('Email',{exact:true}).fill('alice@example.test');await panel.getByRole('button',{name:'Reset password for this email'}).click();await panel.getByText('If the email belongs to an account, a reset email has been requested.').waitFor();assert.equal(calls.reset,1);await panel.getByRole('button',{name:'Create an account'}).click();
 await panel.getByLabel('Email',{exact:true}).fill('new@example.test');await panel.getByLabel('Password',{exact:true}).fill('fixture-password');
 await panel.getByRole('button',{name:'Create account',exact:true}).click();await panel.getByText('Email verification required',{exact:false}).waitFor();
 assert.equal(calls.registration,1);assert.equal(calls.verification,1);assert.equal(await p2.getByRole('button',{name:'Enable cloud sync',exact:true}).count(),0);
 users.get('new@example.test').verified=true;await panel.getByRole('button',{name:'I have verified my email'}).click();await p2.getByRole('button',{name:'Enable cloud sync',exact:true}).waitFor();
 await p2.screenshot({path:out+'/public-auth-verified-1440.png'});
 console.log('PASS: rendered mobile + tablet + desktop fixtures; offline applied guest scenario survives reconnect/reopen and explicit opt-in import, same-account three browser profiles, same-tab sign-in restoration, guest/account separation, register/verify. Firebase Auth HTTP responses and cloud CAS simulated; physical devices and hosted services NOT verified.');
 await ctx.close();await ctx2.close();
}finally{await browser.close()}
