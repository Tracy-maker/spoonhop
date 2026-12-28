import test from 'node:test';
import assert from 'node:assert/strict';
import {allocateInventory,initial,foodProductKey,legacyProductKey,needIdentity,match,deduct,estimatedCost,localDate,dayOffset,stock,validWritableState,type Batch,type Need,type Recipe,type State} from '../src/model.ts';
import {addManualShopping,purchaseGroceries,planDemand,finishMeal,editPurchaseForm,updateBatch,adjustBatch} from '../src/business.ts';
import {groupFridgeBatches} from '../src/fridgeGroups.ts';

const kitchen=():State=>({...initial(),settings:{...initial().settings,country:'Australia',currency:'AUD'}});
const milk=(id:string,barcode:string,paid:number|null,currency='AUD'):Batch=>({id,name:'milk',qty:100,unit:'ml',storage:'Fridge',date:dayOffset(id==='a'?1:2),label:'Best before',paid,original:paid===null?null:paid+1,currency,store:'test shop',purchaseDate:localDate(),food:{category:'Dairy & Eggs',tags:[],processing:'Fresh / raw',barcode}});
const a=milk('a','12345678',1),b=milk('b','23456789',9,'CNY');
const exact:Need={name:'milk',qty:100,unit:'ml',productKey:foodProductKey(a)},generic:Need={name:'milk',qty:.1,unit:'L'};
const recipe=(ingredients:Need[],id='r'):Recipe=>({id,name:'Test meal',region:'Test',time:5,servings:1,ingredients,steps:['Prepare'],emoji:''});

test('one exact-first allocation serves cost, match, deduction and final meal regardless of input order',()=>{
 const known=structuredClone([a,b]);
 for(const needs of [[exact,generic],[generic,exact]]) {
  const result=allocateInventory(known,needs);
  assert.deepEqual(result.missing,[]);assert.equal(result.batches.length,0);assert.deepEqual(result.costs,{totals:{AUD:1,CNY:9},unknown:false});
  assert.equal(result.allocations.find(x=>needIdentity(x.need)===needIdentity(exact))?.batchId,'a');
  assert.equal(result.allocations.find(x=>needIdentity(x.need)===needIdentity(generic))?.batchId,'b');
  assert.deepEqual(estimatedCost(known,needs),result.costs);assert.deepEqual(deduct(known,needs),[]);
  assert.equal(match(known,recipe(needs),1).available,2);
  let s=purchaseGroceries(kitchen(),known,[]);s=finishMeal(s,recipe(needs),needs,0,'cook',1,[]);
  assert.equal(s.batches.length,0);assert.deepEqual(s.logs.at(-1)?.costs,{AUD:1,CNY:9});assert.equal(s.logs.at(-1)?.amount,null);assert.equal(s.logs.at(-1)?.costUnknown,false);
  assert.equal(s.logs.filter(x=>x.type==='Purchase').length,2);assert(validWritableState(s));
 }
 assert.deepEqual(known,[a,b]);
});

test('missing and unknown costs use only stock actually allocated, no partial state mutation',()=>{
 const source=structuredClone([a,{...b,paid:null,qty:80}]);
 const result=allocateInventory(source,[generic,exact]);assert.equal(result.missing[0].unit,'L');assert.ok(Math.abs(result.missing[0].qty-.02)<1e-9);
 assert.deepEqual(result.costs,{totals:{AUD:1},unknown:true});
 assert.throws(()=>deduct(source,[generic,exact]),/Not enough usable/);assert.equal(source[1].qty,80);assert.equal(source[0].paid,1);
 const s=purchaseGroceries(kitchen(),source,[]),copy=structuredClone(s);
 assert.throws(()=>finishMeal(s,recipe([generic,exact]),[generic,exact],0,'cook',1,[]));assert.deepEqual(s,copy);
});

test('planning reserves later exact SKU before flexible demand and evaluates expiry at each date',()=>{
 const recipes=[recipe([generic],'generic'),recipe([exact],'sku')];
 const meals=[{id:'m1',date:localDate(),slot:'Breakfast' as const,recipeId:'generic',servings:1},{id:'m2',date:dayOffset(1),slot:'Dinner' as const,recipeId:'sku',servings:1}];
 assert.deepEqual(planDemand(meals,recipes,[a,b]),[]);
 const expiredA={...a,label:'Use by' as const,date:localDate()};
 const missing=planDemand(meals,recipes,[expiredA,b]);assert.equal(missing.length,1);assert.equal(missing[0].productKey,exact.productKey);assert.equal(missing[0].qty,100);
});

function manual(id:string,perPack:number,count=1):Batch{return {...a,id,name:'dumplings',qty:perPack*count,unit:'pcs',storage:'Freezer',food:{category:'Frozen foods',tags:[],processing:'Heat and eat',brand:'Test brand',package:{kind:'bag',count,perPack,unit:'pcs'},packLabel:perPack+' pieces'}}}
test('manual exact identity separates packaging sizes, ignores purchased package count, and preserves old keys',()=>{
 const x=manual('x',20),y=manual('y',30),x2=manual('x2',20,2);
 assert.notEqual(foodProductKey(x),foodProductKey(y));assert.equal(foodProductKey(x),foodProductKey(x2));assert.equal(legacyProductKey(x),legacyProductKey(y));
 const modern={name:x.name,qty:5,unit:'pcs' as const,productKey:foodProductKey(x)};
 const legacy={...modern,productKey:legacyProductKey(x)};
 assert.equal(stock([x,y],modern),20);assert.equal(stock([x,y],legacy),0);assert.equal(stock([x,x2],legacy),60);
 assert.equal(allocateInventory([x,y],[legacy]).missing.length,1);assert.equal(allocateInventory([x,x2],[legacy]).missing.length,0);
 assert.equal(groupFridgeBatches([x,y,x2]).length,2);
 const unknownSpec={...x,id:'unknown',food:{...x.food!,package:undefined,packLabel:undefined}};
 assert.notEqual(foodProductKey(unknownSpec),foodProductKey(x));assert.equal(stock([x],{...modern,productKey:foodProductKey(unknownSpec)}),0);
 let s=purchaseGroceries(kitchen(),[x],[]);
 s={...s,logs:s.logs.map(l=>({...l,items:l.items?.map(n=>({...n,productKey:legacy.productKey}))}))};const log=structuredClone(s.logs[0]);
 s=updateBatch(s,{...editPurchaseForm(s,s.batches[0]),storage:'Pantry'},[]);
 assert.deepEqual(s.logs[0],log);assert(validWritableState(s));
});

test('manual restock exact SKU is not satisfied by a different same-name specification',()=>{
 const x=manual('x',20),y=manual('y',30);
 let s=addManualShopping(kitchen(),{name:x.name,qty:20,unit:'pcs',productKey:foodProductKey(x)},[]);
 s=purchaseGroceries(s,[y],[]);assert.equal(s.shopping[0].bought,false);
 s=purchaseGroceries(s,[x],[]);assert.equal(s.shopping[0].bought,true);assert.equal(s.shopping[0].purchasedQty,20);
 // Legacy ambiguous shopping should not be fulfilled against a bulk receipt
 // whose multiple known specifications make the prior identifier ambiguous.
 let old=addManualShopping(kitchen(),{name:x.name,qty:20,unit:'pcs',productKey:legacyProductKey(x)},[]);
 old=purchaseGroceries(old,[x,y],[]);assert.equal(old.shopping[0].bought,false);
});

test('quantity correction after consumption retains purchase and prior use; no invented remaining value',()=>{
 const purchased={...manual('pack',20),paid:10,original:12};
 let s=purchaseGroceries(kitchen(),[purchased],[]);s=adjustBatch(s,'pack',10,'Used',[],'Use');
 const history=structuredClone(s.logs);assert.equal(s.batches[0].paid,5);
 s=updateBatch(s,{...editPurchaseForm(s,s.batches[0]),qty:20},[]);
 assert.equal(s.batches[0].qty,20);assert.equal(s.batches[0].paid,null);assert.equal(s.batches[0].original,null);
 assert.deepEqual(s.logs.slice(0,2),history);assert.equal(s.logs.at(-1)?.type,'Adjust');assert.equal(s.logs.at(-1)?.amount,null);
 assert(estimatedCost(s.batches,[{name:purchased.name,qty:5,unit:'pcs',productKey:foodProductKey(purchased)}]).unknown);
 const after=structuredClone(s.logs);s=updateBatch(s,{...editPurchaseForm(s,s.batches[0]),storage:'Fridge'},[]);assert.deepEqual(s.logs,after);assert.equal(s.batches[0].paid,null);
 assert(validWritableState(s));
});

test('decreasing count and unit-equivalent conversion cannot restore exhausted value; leftover freezer date recorded',()=>{
 let s=purchaseGroceries(kitchen(),[a],[]);s=adjustBatch(s,'a',20,'Use',[],'Use');
 const history=structuredClone(s.logs);
 s=updateBatch(s,{...editPurchaseForm(s,s.batches[0]),qty:.08,unit:'L'},[]);
 assert.deepEqual(s.logs,history);assert.equal(s.batches[0].paid,.8);
 s=updateBatch(s,{...editPurchaseForm(s,s.batches[0]),qty:.04,unit:'L'},[]);
 assert.equal(s.batches[0].paid,.4);assert.deepEqual(s.logs.slice(0,2),history);
 const leftover={...a,id:'leftovers',food:undefined,paid:null,original:null,preparedDate:localDate()};
 const moved=updateBatch({...kitchen(),batches:[leftover]},{...leftover,storage:'Freezer'},[]);
 assert.equal(moved.batches[0].frozenDate,localDate());assert.equal(moved.logs.length,0);
});
