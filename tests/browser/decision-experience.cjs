const {isApprovedGalleryRequest}=require('./approved-gallery.cjs');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const root='http://127.0.0.1:4184',out=process.env.SPOON_INTEGRATED_SCREENS||'test-reports/screens/decision-experience';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({args:['--no-sandbox'],...(process.env.CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH}:{})});try{
 for(const [width,height,touch] of [[320,700,true],[390,844,true],[768,1024,true],[1024,820,false],[1440,900,false],[1920,1080,false]]){
 const ctx=await b.newContext({viewport:{width,height},screen:{width,height},hasTouch:touch,isMobile:touch,locale:'en-AU',timezoneId:'Australia/Melbourne',serviceWorkers:'block',reducedMotion:'reduce'});await ctx.addCookies([{name:'qa-user',value:'integrated'+({320:'tiny',390:'phone',768:'tablet',1024:'laptop',1440:'desktop',1920:'wide'}[width]),domain:'127.0.0.1',path:'/'}]);
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Melbourne',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));const today=parts.year+'-'+parts.month+'-'+parts.day;
 const dateAfter=new Date(today+'T12:00:00Z');dateAfter.setUTCDate(dateAfter.getUTCDate()+7);const expiry=dateAfter.toISOString().slice(0,10);
 const egg={id:'integrated-eggs',name:'egg',qty:6,unit:'pcs',storage:'Fridge',date:expiry,label:'Use by',paid:4,original:null,currency:'AUD',store:'Synthetic shop',purchaseDate:today};
 const rice={...egg,id:'integrated-rice',name:'rice',qty:500,unit:'g',date:'',label:'Unknown',storage:'Pantry'};
 const seed={version:1,batches:[egg,rice],logs:[{id:'actual-eggs',date:today,type:'Purchase',name:'egg',amount:4,currency:'AUD',items:[{name:'egg',qty:6,unit:'pcs'}],store:'Synthetic shop'}],meals:[
 {id:'locked',date:today,slot:'Breakfast',recipeId:'au-eggs',servings:1,locked:true},
 {id:'lunch',date:today,slot:'Lunch',recipeId:'jp',servings:1},
 {id:'dinner',date:today,slot:'Dinner',recipeId:'cn-tofu',servings:2}
 ],shopping:[{id:'manual',name:'tea',qty:1,unit:'pack',bought:false,source:'manual'}],favorites:[],customRecipes:[],demo:false,settings:{country:'Australia',city:'Melbourne',currency:'AUD',language:'English',household:2,cuisine:'Any cuisine',customCuisine:'',allergens:'',groceryBudget:{currency:'AUD',amount:500},weeklyGroceryBudget:{currency:'AUD',amount:50}}};
 const old=await(await ctx.request.get(root+'/api/kitchen')).json();const seedResult=await ctx.request.put(root+'/api/kitchen',{headers:{origin:root},data:{expectedScope:old.scope,expectedRevision:old.revision,state:seed}});assert.equal(seedResult.status(),200,await seedResult.text());
 const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));await p.route('**/*',r=>{if(isApprovedGalleryRequest(r.request()))return r.abort();if(new URL(r.request().url()).origin!==root){external.push(r.request().url());return r.abort()}return r.continue()});
 const state=async()=> (await(await ctx.request.get(root+'/api/kitchen')).json()).state;
 const noOverflow=async label=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),width+' '+label+' overflow');
 const tabs=()=>p.getByRole('group',{name:'Plan workspace'});
 const nav=p.locator('.workspace-navigation');
 await p.goto(root);await p.getByRole('button',{name:'Review this week’s meals',exact:true}).waitFor();assert.equal(await nav.getByRole('button').count(),5);await noOverflow('Today');
 if([390,1440].includes(width)){await p.getByRole('button',{name:'Review this week’s meals'}).scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+width+'-today-review.png'});}
 await p.getByRole('button',{name:'Review this week’s meals',exact:true}).click();const adapt=p.getByRole('region',{name:'Adaptive meal intelligence'});await adapt.getByRole('button',{name:'Compare menus'}).waitFor();assert.equal(await tabs().getByRole('button',{name:'My Week'}).getAttribute('aria-pressed'),'true');
 await adapt.getByRole('button',{name:'Compare menus'}).click();await adapt.getByRole('heading',{name:'Original vs suggested'}).waitFor();await noOverflow('adaptive');assert.deepEqual((await state()).batches,seed.batches);assert.deepEqual((await state()).logs,seed.logs);
 await adapt.getByRole('button',{name:'Keep original',exact:true}).click();
 await tabs().getByRole('button',{name:'Explore Alternatives'}).click();const scenario=p.getByRole('region',{name:'Food Scenario Lab'});await scenario.getByRole('heading',{name:'What changed at home?'}).waitFor();await scenario.getByLabel('Choose a scenario').selectOption('household');await scenario.getByLabel('People for remaining meals').fill('4');await scenario.getByRole('button',{name:'Preview alternative'}).click();await scenario.getByRole('heading',{name:'Household change · Preview'}).waitFor();await noOverflow('scenario');
 if([390,768,1440].includes(width)){await scenario.getByRole('heading',{name:'Household change · Preview'}).scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+width+'-scenario.png'});}
 assert.equal(await tabs().getByRole('button',{name:'Explore Alternatives'}).getAttribute('aria-pressed'),'true');
 // Switching away from an unconfirmed scenario must not write state. The
 // direct basket has the same internal tabs and uses the selected week.
 const before=await state();await tabs().getByRole('button',{name:'Smart Basket'}).click();const basket=p.getByRole('region',{name:'Smart Basket'});await basket.getByRole('button',{name:'Compare three baskets'}).waitFor();assert.equal(await tabs().getByRole('button',{name:'Smart Basket'}).getAttribute('aria-pressed'),'true');assert.equal(await p.locator('.shopping-segments').count(),0);assert.deepEqual(await state(),before);
 const tabRect=await tabs().boundingBox(),basketRect=await basket.boundingBox();assert(basketRect.y>=tabRect.y+tabRect.height-1,'basket must not overlap workspace tabs');
 assert(basketRect.width>=(width>=1440?850:width===1024?650:width===768?580:width===390?320:260),'basket work area too narrow '+basketRect.width);
 await basket.getByRole('button',{name:'Compare three baskets'}).click();await basket.getByRole('heading',{name:'Compare grocery plans'}).waitFor();assert.equal(await basket.locator('.basket-choice').count(),3);await noOverflow('basket');
 if([320,390,768,1024,1440,1920].includes(width)){await basket.getByRole('heading',{name:'Compare grocery plans'}).scrollIntoViewIfNeeded();await p.screenshot({path:out+'/'+width+'-basket.png'});}
 await tabs().getByRole('button',{name:'Explore Alternatives'}).click();await p.getByRole('region',{name:'Food Scenario Lab'}).getByRole('heading',{name:'What changed at home?'}).waitFor();assert.deepEqual(await state(),before);await tabs().getByRole('button',{name:'My Week'}).click();assert(await p.getByRole('button',{name:'Create My Week',exact:true}).isVisible());await noOverflow('my week');
 // Product/help direct entry and honest claims, mobile settings vs desktop footer.
 if(width>=1024){await p.locator('.product-footer').getByRole('button',{name:'Household decisions'}).click();}
 else{await p.getByRole('button',{name:'Settings',exact:true}).first().click();await p.locator('.settings-information').getByRole('button',{name:'Help Centre & product information'}).click();await p.locator('dialog[open]').getByText('Product',{exact:true}).click();await p.locator('dialog[open]').getByRole('button',{name:'Household decisions'}).click();}
 const modal=p.locator('dialog[open]');await modal.getByRole('heading',{name:'Household decisions'}).waitFor();await modal.getByRole('button',{name:'Smart Basket',exact:true}).click();await modal.getByRole('heading',{name:'Smart Basket',exact:true}).waitFor();assert(await modal.getByText(/Unknown prices are not free/).isVisible());assert.equal(await modal.locator('.decision-guide-steps li').count(),3);await noOverflow('guide');
 if([390,1440].includes(width))await p.screenshot({path:out+'/'+width+'-guide.png'});
 await modal.getByRole('button',{name:'Open Smart Basket',exact:true}).click();await p.getByRole('region',{name:'Smart Basket'}).getByRole('button',{name:'Compare three baskets'}).waitFor();assert.equal(await tabs().getByRole('button',{name:'Smart Basket'}).getAttribute('aria-pressed'),'true');
 await tabs().getByRole('button',{name:'My Week'}).click();await nav.getByRole('button',{name:'Today',exact:true}).click();
 if(width>=1024){const footer=p.locator('.product-footer');await footer.scrollIntoViewIfNeeded();assert.equal(await footer.locator('.footer-information-grid section').count(),4);if(width===1440)await p.screenshot({path:out+'/'+width+'-footer.png'});}
 else assert.equal(await p.locator('.product-footer').count(),0);
 assert.deepEqual((await state()).batches,seed.batches);assert.deepEqual((await state()).logs,seed.logs);assert.deepEqual((await state()).meals,seed.meals);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await ctx.close();console.log('PASS integrated Today → adaptive → scenario → basket → help → direct workspace',width);
 }}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
