import test from 'node:test';import assert from 'node:assert/strict';
import {initial,validState,localDate,foodProductKey,stock,expired,type Batch,type State} from '../src/model.ts';
import {purchaseGroceries,putMeal,finishMeal,adjustBatch,addManualShopping} from '../src/business.ts';
import {allFoodCategories,packageQuantity,emptyFood,cachedProduct,cachePrefill,quickCandidates,makeQuickRecipe,persistQuickRecipe,personalPriceProvider,communityReference,outsideReference} from '../src/food.ts';
import {passport} from '../src/companion.ts';
function start():State{const s=initial();return {...s,settings:{...s.settings,country:'Australia',currency:'AUD'}}}
const food=(barcode='12345678')=>({...emptyFood('AU','barcode'),barcode,category:'Frozen foods',tags:['dumplings','家常'],processing:'Heat and eat' as const,packLabel:'20 pieces',package:{kind:'bag' as const,count:2,perPack:20,unit:'pcs' as const},preparation:{method:'Boil' as const,instructions:'Follow the confirmed packet directions.',confirmed:true as const},priceSource:'user-confirmed' as const});
const batch=(id:string,barcode='12345678',paid:number|null=12):Batch=>({id,name:'Frozen dumplings',qty:40,unit:'pcs',storage:'Freezer',date:'',label:'Unknown',paid,original:null,currency:'AUD',store:'Test shop',purchaseDate:localDate(),food:food(barcode)});
test('package math never guesses unknown contents; legacy state remains valid',()=>{
 assert(validState(initial()));assert.deepEqual(packageQuantity({kind:'bag',count:2,perPack:20,unit:'pcs'}),{qty:40,unit:'pcs'});assert.deepEqual(packageQuantity({kind:'bottle',count:3,perPack:500,unit:'ml'}),{qty:1500,unit:'ml'});assert.deepEqual(packageQuantity({kind:'box',count:2}),{qty:2,unit:'pack'});assert.throws(()=>packageQuantity({kind:'bag',count:2,perPack:0,unit:'g'}));
});
test('confirmed SKU cache, unknown price, partial count and historical currency stay independent',()=>{
 let s=purchaseGroceries(start(),[batch('a','12345678',null)],[]);assert(validState(JSON.parse(JSON.stringify(s))));assert.equal(s.logs[0].amount,null);const c=cachedProduct(s,'12345678')!;assert.equal(c.food.brand,undefined);const draft=cachePrefill(c,'CN');assert.equal(draft.qty,20);assert.equal(draft.food?.country,'CN');assert.equal(draft.paid,undefined);
 s={...s,settings:{...s.settings,country:'China',currency:'CNY'}};assert.equal(s.logs[0].currency,'AUD');assert.equal(s.logs[0].food?.country,'AU');
});
test('quick meal plan uses exact SKU not raw components or same-name other SKU; cost and decrement preserved',()=>{
 const a=batch('a'),other=batch('b','22222222',24);let s=purchaseGroceries(start(),[a,other],[]);const r=makeQuickRecipe(a,5);assert.equal(r.time,0);assert.equal(r.ingredients.length,1);assert.equal(r.ingredients[0].productKey,foodProductKey(a));assert.equal(stock(s.batches,r.ingredients[0]),40);
 const saved=persistQuickRecipe(s,r);s=putMeal(saved.state,{id:'meal',date:localDate(),slot:'Dinner',recipeId:saved.recipe.id,servings:1},[saved.recipe]);assert.equal(s.shopping.length,0);s=finishMeal(s,saved.recipe,r.ingredients,0,'cook',1,[saved.recipe],'meal');assert.equal(s.batches.find(b=>b.id==='a')?.qty,35);assert.equal(s.batches.find(b=>b.id==='b')?.qty,40);assert.equal(s.logs.at(-1)?.amount,1.5);assert.equal(s.meals[0].cookId,'cook');assert.equal(passport(s,[saved.recipe]).stamps.length,0);assert.equal(s.logs.filter(l=>l.type==='Purchase').length,2);assert(validState(JSON.parse(JSON.stringify(s))));
 const r2=makeQuickRecipe(a,40);s=putMeal(s,{id:'m2',date:localDate(),slot:'Lunch',recipeId:r2.id,servings:1},[saved.recipe,r2]);assert.equal(s.shopping[0].qty,5);assert.equal(s.shopping[0].productKey,foodProductKey(a));
});
test('unknown prep and expired use-by do not become executable quick meals; custom categories work without a new country rule',()=>{
 const a=batch('a');const bad={...a,food:{...a.food!,preparation:undefined}};assert.throws(()=>makeQuickRecipe(bad,3));const old={...a,id:'expired',label:'Use by' as const,date:'2000-01-01'};assert(expired(old));assert.throws(()=>makeQuickRecipe(old,3));
 const s=purchaseGroceries(start(),[{...bad,food:{...bad.food!,category:'Custom dumpling category'}},old],[]);assert(allFoodCategories(s).includes('Custom dumpling category'));assert.equal(quickCandidates(s).some(b=>b.id===old.id),false);
});
test('history and external reference prices use same original country/currency/GTIN/package; no unknown price as zero',async()=>{
 let s=purchaseGroceries(start(),[batch('a','12345678',12),batch('b','12345678',16),batch('x','22222222',1)],[]);const candidate=batch('new','12345678',40);
 const r=await personalPriceProvider.reference(s,candidate);assert(r);assert.equal(r.low,6);assert.equal(r.high,8);assert(outsideReference(candidate,r));
 assert.equal(await personalPriceProvider.reference(s,{...candidate,currency:'CNY'}),undefined);
 assert.equal(await personalPriceProvider.reference(s,{...candidate,food:{...candidate.food!,packLabel:'different'}}),undefined);
 const row={id:1,name:'dumplings',price:6,currency:'AUD',date:localDate(),unit:'UNIT',store:'Test shop',city:'Melbourne',productCode:'12345678',packLabel:'20 pieces',country:'AU'};
 assert.equal(communityReference([row],candidate),undefined);assert.equal(communityReference([row,{...row,id:2,price:7}],candidate)?.high,7);assert.equal(communityReference([row,{...row,id:2,price:7,productCode:'22222222'}],candidate),undefined);
});
test('simple use-up and precise restock use original package identity',()=>{
 const a=batch('a');let s=purchaseGroceries(start(),[a],[]);s=adjustBatch(s,'a',40,'Used up',[],'Use');assert.equal(s.batches.length,0);assert.equal(s.logs[0].amount,12);assert.equal(s.logs[1].type,'Use');assert(cachedProduct(s,'12345678'));
 s=addManualShopping(s,{name:a.name,qty:20,unit:'pcs',productKey:foodProductKey(a)},[]);assert.equal(s.shopping[0].qty,20);s=purchaseGroceries(s,[{...batch('b'),qty:20,food:{...food(),package:{...food().package,count:1}}}],[]);assert(s.shopping[0].bought);
});
