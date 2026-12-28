import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,dayOffset,localDate,validState,type Batch,type Recipe,type Meal} from '../src/model.ts';
import {purchaseGroceries,putMeal,removeMeal,addManualShopping,finishMeal,editPurchaseForm,updateBatch,discardBatch,reconcileShopping,planDemand} from '../src/business.ts';
const recipe:Recipe={id:'r',name:'Potato dish',region:'Test',time:10,servings:2,ingredients:[{name:'potato',qty:400,unit:'g'}],steps:['Cook'],emoji:''};
const recipes=[recipe];
const b=(id:string,qty:number,paid:number,currency='AUD'):Batch=>({id,name:'potato',qty,unit:'g',storage:'Pantry',date:'',label:'Unknown',paid,original:null,currency,store:'Grocery',purchaseDate:localDate()});
const init=()=>({...initial(),settings:{...initial().settings,country:'Australia',currency:'AUD'}});
const meal=(id:string,date:string,servings=2):Meal=>({id,date,slot:'Dinner',recipeId:'r',servings});
test('planned demand allocates stock once across meals, respects dates and cancels obsolete needs',()=>{
 let s=purchaseGroceries(init(),[b('one',500,5)],recipes);
 s=putMeal(s,meal('m1',localDate()),recipes);assert.equal(s.shopping.length,0);
 s=putMeal(s,meal('m2',dayOffset(1)),recipes);assert.equal(s.shopping[0].qty,300);
 s=putMeal(s,meal('m2b',dayOffset(1),4),recipes);assert.equal(s.shopping[0].qty,700);
 s=removeMeal(s,'m2b',recipes);assert.equal(s.shopping.length,0);
 const expires={...b('expire',400,4),date:localDate(),label:'Use by' as const};
 assert.equal(planDemand([meal('later',dayOffset(1))],recipes,[expires])[0].qty,400);
});
test('manual shopping persists, partial purchase reduces remaining, duplicate id cannot count twice',()=>{
 let s=addManualShopping(init(),{name:'potatoes',qty:1,unit:'kg'},recipes);
 s=putMeal(s,meal('m1',localDate()),recipes);assert.equal(s.shopping.length,1);
 const row=s.shopping[0];s=purchaseGroceries(s,[b('one',300,3)],recipes,row.id);assert.equal(s.shopping[0].qty,.7);assert.equal(s.shopping[0].purchasedQty,.3);assert.equal(s.logs.length,1);
 s=purchaseGroceries(s,[b('one',300,3)],recipes,row.id);assert.equal(s.shopping[0].qty,.7);assert.equal(s.logs.length,1);
 s=purchaseGroceries(s,[b('two',700,7)],recipes,row.id);assert.equal(s.shopping[0].bought,true);assert.equal(s.shopping[0].purchasedQty,1);assert(validState(s));
});
test('purchase correction separates historical price, remaining stock and waste amount',()=>{
 let s=purchaseGroceries(init(),[b('one',1000,10)],recipes);
 s=finishMeal(s,recipe,[{name:'potato',qty:400,unit:'g'}],0,'cook1',2,recipes);
 assert.equal(s.batches[0].qty,600);assert.equal(s.batches[0].paid,6);assert.equal(s.logs[0].amount,10);assert.equal(s.logs[1].costs?.AUD,4);
 const edited={...editPurchaseForm(s,s.batches[0]),qty:500,paid:12};
 s=updateBatch(s,edited,recipes);assert.equal(s.logs[0].amount,12);assert.equal(s.batches[0].paid,6);
 s=updateBatch(s,{...editPurchaseForm(s,s.batches[0]),storage:'Freezer'},recipes);assert.equal(s.logs[0].amount,12);assert.equal(s.batches[0].paid,6);
 s=discardBatch(s,'one',200,'spoiled',recipes);assert.equal(s.batches[0].qty,300);assert.ok(Math.abs(s.logs.at(-1)!.amount!-2.4)<1e-6);assert.equal(s.logs[0].amount,12);assert(validState(s));
});
test('cook operation is idempotent, meal completed once, separate currencies and known cost',()=>{
 let s=purchaseGroceries(init(),[b('a',200,2),b('b',200,300,'JPY')],recipes);
 s=putMeal(s,meal('m1',localDate()),recipes);const used=recipe.ingredients;
 s=finishMeal(s,recipe,used,0,'cook1',2,recipes,'m1');assert.equal(s.batches.length,0);assert.deepEqual(s.logs.at(-1)?.costs,{AUD:2,JPY:300});assert.equal(s.logs.at(-1)?.amount,null);assert.equal(s.meals[0].completedAt,localDate());assert.equal(s.shopping.length,0);assert.deepEqual(finishMeal(s,recipe,used,0,'cook1',2,recipes,'m1'),s);assert.throws(()=>finishMeal(s,recipe,used,0,'cook2',2,recipes,'m1'));assert(validState(s));
});
test('legacy record with unknown original quantity keeps history and never invents remaining price',()=>{
 const old=b('legacy',100,2),s={...init(),batches:[old],logs:[{id:'legacy',date:localDate(),type:'Purchase' as const,name:'potato',amount:5,currency:'AUD'}]};
 assert(validState(s));const changed=updateBatch(s,{...editPurchaseForm(s,old),storage:'Freezer'},recipes);assert.equal(changed.batches[0].paid,2);assert.equal(changed.logs[0].amount,5);
});
test('normal use and inventory correction do not enter purchase or waste totals',async()=>{
 const {adjustBatch}=await import('../src/business.ts');let s=purchaseGroceries(init(),[b('use',1000,10)],recipes);
 s=adjustBatch(s,'use',100,'ate',recipes,'Use');s=adjustBatch(s,'use',100,'count corrected',recipes,'Adjust');
 assert.equal(s.batches[0].qty,800);assert.equal(s.logs.filter(x=>x.type==='Purchase').length,1);assert.equal(s.logs.filter(x=>x.type==='Waste').length,0);assert(validState(s));
});
