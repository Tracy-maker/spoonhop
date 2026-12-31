import test from 'node:test';
import assert from 'node:assert/strict';
import {base,combinedNeeds,foodProductKey,initial,type Batch,type Meal,type Recipe,type State} from '../src/model.ts';
import {planAllocation,planDemand,purchaseGroceries,reconcileShopping} from '../src/business.ts';
import {createWeekDraft,applyWeekDraft,missingForWeek,usableRecipes,type WeekPreferences} from '../src/weeklyPlanner.ts';
import {createDecisionEngine,decisionLimits} from '../src/decisionEngine.ts';
import {recipeEligible,avoidedNames} from '../src/recommendationPolicy.ts';
import {decisionHouseholds,decisionToday as today} from './fixtures/decision-households.ts';
const state=():State=>({...initial(),settings:{...initial().settings,country:'Australia',city:'Melbourne',currency:'AUD',groceryBudget:{currency:'AUD',amount:500}}});
const batch=(id:string,name:string,qty:number,unit:Batch['unit']='g',extra:Partial<Batch>={}):Batch=>({id,name,qty,unit,storage:'Fridge',date:'',label:'Unknown',paid:null,original:null,currency:'AUD',store:'Fixture',purchaseDate:today,...extra});
const recipe=(id:string,name:string,qty:number,unit:Batch['unit']='g',productKey?:string):Recipe=>({id,name:id,region:'Australian',time:10,servings:1,ingredients:[{name,qty,unit,...(productKey?{productKey}:{})}],steps:['Cook'],emoji:''});
const meal=(id:string,date:string,slot:Meal['slot'],recipeId:string,more:Partial<Meal>={}):Meal=>({id,date,slot,recipeId,servings:1,...more});
const prefs:WeekPreferences={date:today,servings:1,goal:'budget',budget:100,slotOverrides:{generic:['Breakfast'],exact:['Breakfast'],known:['Breakfast'],unknown:['Breakfast'],a:['Breakfast'],b:['Lunch']},replaceUnlocked:true};
test('same full-horizon ledger drives week shortage, including later protected exact products',()=>{
 const a=batch('brand','flour',500,'g',{food:{category:'Pantry',tags:[],processing:'Shelf-stable',country:'AU',barcode:'9312345678901'}});
 const r=[recipe('generic','flour',300),recipe('exact','flour',500,'g',foodProductKey(a))];
 const s={...state(),batches:[a],meals:[meal('this',today,'Breakfast','generic'),meal('future','2030-01-14','Breakfast','exact',{locked:true})]};
 const allocation=planAllocation(s.meals,r,s.batches,today);assert.equal(allocation.allocations[0].batchId,a.id);assert.equal(allocation.allocations[0].quantity,500);
 assert.deepEqual(missingForWeek(s,s.meals,r,today,'2030-01-13',today),[{name:'flour',qty:300,unit:'g'}]);
 assert.deepEqual(planDemand(s.meals,r,s.batches,today),[{name:'flour',qty:300,unit:'g'}]);
 const draft=createWeekDraft(s,r,{...prefs,replaceUnlocked:false},today);
 assert.deepEqual(draft.reservations.find(x=>x.batchId==='brand')?.reserved,500);
 assert.equal(draft.budget.complete,false);assert(draft.missing.some(n=>n.name==='flour'));
 assert.deepEqual(reconcileShopping(s,r,today).shopping.map(x=>({name:x.name,qty:x.qty})),[{name:'flour',qty:300}]);
});
test('whole historic packs are forecast once across two meals; future and unknown prices stay separate',()=>{
 const r=[recipe('a','flour',300),recipe('b','flour',200)];
 const bought=batch('buy','flour',500,'g',{paid:4,purchaseDate:'2030-01-01',food:{category:'Pantry',tags:[],processing:'Shelf-stable',country:'AU',package:{kind:'bag',count:1,perPack:500,unit:'g'}}});
 const s=purchaseGroceries(state(),[bought],r),spent={...s,batches:[]};
 const e=createDecisionEngine(spent,r,prefs,today);
 const a=e.evaluate([meal('a',today,'Breakfast','a')]),b=e.evaluate([meal('a',today,'Breakfast','a'),meal('b',today,'Lunch','b')]);
 assert.equal(a.budget.knownPlanned,4);assert.equal(b.budget.knownPlanned,4);assert.equal(b.budget.lines[0].buyQty,500);
 assert.equal(b.budget.actual,0);assert.equal(b.budget.complete,true);
 const summary=e.summarize(b,[meal('a',today,'Breakfast','a'),meal('b',today,'Lunch','b')]);assert.equal(summary.monthly?.knownActual,4);assert.equal(summary.monthly?.projectedKnown,8);
 const changed={...spent,logs:[...spent.logs,{id:'unknown-actual',type:'Purchase' as const,date:today,name:'unknown',amount:null,currency:'AUD'}]};
 assert.equal(createDecisionEngine(changed,r,prefs,today).evaluate([meal('a',today,'Breakfast','a')]).budget.complete,false);
});
test('known and unknown costs are not equivalent, and a lower-bound overspend has no auto budget suggestion',()=>{
 const r=[recipe('unknown','unknown ingredient',100),recipe('known','flour',100)];
 const b=batch('history','flour',100,'g',{paid:6,purchaseDate:'2030-01-01'});
 const purchased=purchaseGroceries(state(),[b],r),s={...purchased,batches:[]};
 const one={...prefs,preserveCells:Array.from({length:7},(_,i)=>`2030-01-${String(7+i).padStart(2,'0')}`).flatMap(d=>['Breakfast','Lunch','Dinner'].map(slot=>d+'|'+slot)).filter(k=>k!==today+'|Breakfast')};
 const d=createWeekDraft(s,r,one,today);assert.equal(d.cells[0].meal?.recipeId,'known');assert.equal(d.budget.knownPlanned,6);
 const tight=createWeekDraft(s,[r[1]],{...one,budget:5},today);assert.equal(tight.cells[0].status,'open');
 const unknown=createWeekDraft(s,[r[0]],one,today);assert.equal(unknown.budget.complete,false);assert.equal(unknown.budget.lines[0].amount,null);assert.equal(unknown.cells[0].why?.newUnknownPrices,true);
});
test('repeated decisions use real snapshot and never mutate inputs; new purchases and household size recompute demand',()=>{
 const r=[recipe('a','egg',2,'pcs'),recipe('b','egg',3,'pcs')];let s={...state(),batches:[batch('egg','egg',3,'pcs')]};
 const p={...prefs,goal:'inventory' as const,budget:100};
 const before=JSON.stringify(s),a=createWeekDraft(s,r,p,today),b=createWeekDraft(s,r,p,today);
 assert.deepEqual(a,b);assert.equal(JSON.stringify(s),before);assert.equal(a.reservations[0].reserved,3);assert.equal(a.missing[0].qty,2);
 const people=createWeekDraft(s,r,{...p,servings:2},today);assert.equal(people.missing[0].qty,7);
 s=purchaseGroceries(s,[batch('new','egg',2,'pcs',{paid:3})],r);assert.throws(()=>applyWeekDraft(s,r,a,today),/kitchen changed/);
 const d=createWeekDraft(s,r,p,today);assert.equal(d.missing.length,0);assert.equal(d.reservations.reduce((sum,x)=>sum+x.reserved,0),5);
 const applied=applyWeekDraft(s,r,d,today);assert.deepEqual(applied.batches,s.batches);assert.deepEqual(applied.logs,s.logs);assert.deepEqual(applied.settings.groceryBudget,s.settings.groceryBudget);
});
test('named legacy ingredient avoidance remains conservative, and reviewed-allergen override cannot bypass explicit restriction',()=>{
 const cheese=recipe('known','cheese',50),egg=recipe('a','egg',1,'pcs'),s={...state(),settings:{...state().settings,allergens:'egg'}};
 assert(!recipeEligible(cheese,avoidedNames('dairy')));assert(!recipeEligible(recipe('generic','flour',50),avoidedNames('gluten')));assert(!recipeEligible(recipe('b','prawn',50),avoidedNames('shellfish')));
 assert.equal(usableRecipes(s,[egg],{...prefs,reviewedAllergenRecipeIds:['a']},'Breakfast').length,0);
 const d=createWeekDraft(state(),[cheese],{...prefs,avoid:'dairy',forcedRecipes:{[today+'|Breakfast']:'known'}},today);
 assert.equal(d.cells[0].status,'open');
});
test('hard work bound returns honest open slots instead of truncating stock or silently choosing from a subset',()=>{
 const recipes=Array.from({length:160},(_,i)=>recipe('candidate-'+i,'egg',1,'pcs'));
 const stock=Array.from({length:3000},(_,i)=>batch('stock-'+i,'egg',1,'pcs'));
 const s={...state(),batches:stock};
 const p={...prefs,slotOverrides:Object.fromEntries(recipes.map(r=>[r.id,['Breakfast' as const]]))};
 const d=createWeekDraft(s,recipes,p,today);
 assert(d.decision.limitReached);assert(d.decision.candidateEvaluations<=decisionLimits.candidateEvaluations);assert(d.decision.workUnits<=decisionLimits.workUnits);
 assert.equal(d.reservations.length,3000);assert.equal(d.cells.filter(c=>c.status==='suggested').length,0);assert(d.notes.some(n=>n.includes('work limit')));
 assert(s.batches.every(b=>b.qty===1));assert(d.cells.some(c=>c.reason?.includes('work limit')));
});
test('fixed household fixtures enforce reservation, safety, eligibility and preserved meals',()=>{
 for(const f of decisionHouseholds()){
  const before=JSON.stringify(f.state),d=createWeekDraft(f.state,f.recipes,f.prefs,today);
  assert.equal(JSON.stringify(f.state),before,f.name);
  for(const m of f.state.meals.filter(m=>m.locked||m.completedAt||m.intent))assert.deepEqual(d.meals.find(x=>x.id===m.id),m,f.name);
  const allocated=planAllocation(d.meals,f.recipes,f.state.batches,today);
  for(const b of f.state.batches){const used=allocated.allocations.filter(x=>x.batchId===b.id).reduce((sum,x)=>sum+base(x.quantity,x.unit),0);assert(used<=base(b.qty,b.unit)+.00001,f.name);}
  assert.deepEqual(d.missing,combinedNeeds(allocated.datedMissing.filter(x=>x.date>=today&&x.date<='2030-01-13').map(x=>x.need)),f.name);
  for(const c of d.cells.filter(c=>c.status==='suggested'))assert(usableRecipes(f.state,f.recipes,f.prefs,c.slot).some(r=>r.id===c.meal?.recipeId),f.name);
  assert(!allocated.allocations.some(x=>['expired','quality'].includes(x.batchId)),f.name);
  assert.equal(d.budget.complete,d.budget.unknownActual===0&&d.budget.unknownPlanned===0,f.name);
 }
});
