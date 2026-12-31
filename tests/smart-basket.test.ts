import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decisionHouseholds,decisionToday} from './fixtures/decision-households.ts';
import {createSmartBaskets,applySmartBasket,isBasketCurrent,comparableCoverage} from '../src/smartBasket.ts';
import {createPurchaseEstimator} from '../src/weeklyFinance.ts';
import {saveShoppingOffer} from '../src/shoppingOffers.ts';
import {validWritableState,type State,type Meal,type ShoppingOffer} from '../src/model.ts';
function household(){
 const {state,recipes}=decisionHouseholds()[0];
 const meals:Meal[]=[...state.meals,{id:'one',date:'2030-01-07',slot:'Dinner',recipeId:'ch-stew',servings:2},{id:'two',date:'2030-01-08',slot:'Breakfast',recipeId:'au-eggs',servings:1},{id:'three',date:'2030-01-08',slot:'Lunch',recipeId:'jp',servings:2},{id:'four',date:'2030-01-08',slot:'Dinner',recipeId:'it',servings:3},{id:'five',date:'2030-01-09',slot:'Breakfast',recipeId:'au',servings:2},{id:'six',date:'2030-01-09',slot:'Lunch',recipeId:'kr',servings:2},{id:'seven',date:'2030-01-10',slot:'Lunch',recipeId:'in',servings:2},{id:'eight',date:'2030-01-10',slot:'Dinner',recipeId:'cn-tofu',servings:2}];
 const s:State={...state,meals,shopping:[{id:'manual',name:'tea',qty:1,unit:'pack',source:'manual',bought:false}]};
 return {s,recipes};
}
test('three distinct optimized baskets retain exact coverage and servings, no fabricated estimates or real mutations',()=>{
 const {s,recipes}=household(),before=JSON.stringify(s),basket=createSmartBaskets(s,recipes,decisionToday,false,decisionToday);
 assert.equal(JSON.stringify(s),before);assert.equal(basket.variants.length,3);
 // These fixture ingredients and historical prices are synthetic, not retailer observations.
 assert(new Set(basket.variants.map(v=>v.signature)).size===3,'three genuinely different menus, not relabeled copies in this fixture');
 for(const variant of basket.variants){assert(variant.sameCoverage);assert(comparableCoverage(s.meals,variant.review.draft.meals,decisionToday,decisionToday));
  for(const m of s.meals.filter(m=>m.locked||m.completedAt||m.intent))assert.deepEqual(variant.review.draft.meals.find(n=>n.id===m.id),m);
  assert(variant.review.draft.reservations.filter(r=>r.reviewRequired||r.expired).every(r=>r.reserved===0));assert(variant.review.draft.reservations.every(r=>r.reserved<=r.actual));
  if(variant.review.original.budget.unknownPlanned||variant.review.draft.budget.unknownPlanned)assert.equal(variant.delta,null);
  assert(variant.packLines.every(l=>l.amount!==null||l.basis==='unknown'));
 }
 const variant=basket.variants.find(v=>v.review.changes.length)!;const after=applySmartBasket(s,recipes,basket,variant.mode,decisionToday);
 assert.deepEqual(after.batches,s.batches);assert.deepEqual(after.logs,s.logs);assert.deepEqual(after.settings,s.settings);assert.deepEqual(after.shopping.filter(n=>n.source!=='plan'),s.shopping);
 assert.throws(()=>applySmartBasket({...s,settings:{...s.settings,household:4}},recipes,basket,variant.mode,decisionToday),/changed/);
 assert(!isBasketCurrent({...s,batches:s.batches.slice(1)},recipes,basket,decisionToday));
 console.log('FIXTURE BASKETS',basket.variants.map(v=>({mode:v.mode,changes:v.review.changes.length,known:v.review.draft.budget.knownPlanned,unknown:v.review.draft.budget.unknownPlanned,groups:v.review.draft.decision.groups.length,missing:v.packLines.length,stock:v.stock.length})));
});
test('300g needs an actual 500g pack estimate; shared 500g demand never charges two packs',()=>{
 const {s}=household(),estimate=createPurchaseEstimator(s,decisionToday);
 const line=estimate({name:'chicken',qty:300,unit:'g'});
 assert.equal(line.basis,'whole pack');assert.equal(line.buyQty,500);assert.equal(line.amount,8);assert.equal(line.packageQty,500);
 assert.equal(estimate({name:'chicken',qty:500,unit:'g'}).amount,8);
 assert.equal(estimate({name:'chicken',qty:501,unit:'g'}).amount,16);
 assert.equal(estimate({name:'missing unknown',qty:10,unit:'g'}).amount,null);
});
test('confirmed pack special uses locally matched source, region, validity and explicit opt-in; never exact SKU or actual purchase',()=>{
 const {s}=household(),offer:ShoppingOffer={id:'local',name:'chicken',store:'Synthetic shop',observedOn:'2030-01-06',expiresOn:'2030-01-10',currency:'AUD',amount:5,quantity:500,unit:'g',source:'Fixture shelf ticket',region:'Melbourne',confirmedPack:true};
 const withOffer=saveShoppingOffer(s,offer,null,decisionToday);assert(validWritableState(withOffer));assert.deepEqual(withOffer.logs,s.logs);
 const need={name:'chicken',qty:300,unit:'g' as const};assert.equal(createPurchaseEstimator(withOffer,decisionToday)(need).amount,8);
 const special=createPurchaseEstimator(withOffer,decisionToday,true)(need);assert.equal(special.amount,5);assert.equal(special.buyQty,500);assert.equal(special.sourceType,'user-confirmed-special');
 assert.equal(createPurchaseEstimator(withOffer,decisionToday,true,'2030-01-11')(need).amount,8);
 assert.equal(createPurchaseEstimator({...withOffer,settings:{...withOffer.settings,city:'Perth'}},decisionToday,true)(need).amount,8);
 assert.equal(createPurchaseEstimator({...withOffer,offers:[{...offer,confirmedPack:undefined}]},decisionToday,true)(need).amount,8);
 assert.equal(createPurchaseEstimator(withOffer,decisionToday,true)({...need,productKey:'gtin:12345678'}).amount,null);
 assert.throws(()=>saveShoppingOffer(s,{...offer,region:undefined},null,decisionToday),/Check/);
});
test('allergy uncertainty and no usable meals do not invent alternatives; no basket without a plan',()=>{
 const {s,recipes}=household(),restricted={...s,settings:{...s.settings,allergens:'egg'}};
 const basket=createSmartBaskets(restricted,recipes,decisionToday,false,decisionToday);
 assert(basket.variants.every(v=>v.review.changes.length===0));
 assert.throws(()=>createSmartBaskets({...s,meals:[]},recipes,decisionToday,false,decisionToday),/Plan some/);
});
