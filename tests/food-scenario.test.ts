import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decisionHouseholds,decisionToday} from './fixtures/decision-households.ts';
import {createScenarioDraft,applyScenarioDraft,isScenarioCurrent,type ScenarioInput} from '../src/foodScenario.ts';
import {reconcileShopping} from '../src/business.ts';
import {type State,type Meal} from '../src/model.ts';

function household(){
 const {state,recipes}=decisionHouseholds()[0];
 const planned:Meal[]=[
 {id:'one',date:'2030-01-07',slot:'Dinner',recipeId:'ch-stew',servings:2},
 {id:'two',date:'2030-01-08',slot:'Breakfast',recipeId:'au-eggs',servings:1},
 {id:'three',date:'2030-01-08',slot:'Lunch',recipeId:'jp',servings:2},
 {id:'four',date:'2030-01-08',slot:'Dinner',recipeId:'it',servings:3},
 {id:'five',date:'2030-01-09',slot:'Breakfast',recipeId:'au',servings:2},
 {id:'six',date:'2030-01-09',slot:'Lunch',recipeId:'kr',servings:2},
 {id:'seven',date:'2030-01-10',slot:'Lunch',recipeId:'in',servings:2},
 {id:'eight',date:'2030-01-10',slot:'Dinner',recipeId:'cn-tofu',servings:2},
 {id:'past',date:'2030-01-06',slot:'Lunch',recipeId:'au',servings:2},
 {id:'outside',date:'2030-01-15',slot:'Lunch',recipeId:'au',servings:2}];
 const s:State={...state,meals:[...state.meals,...planned],shopping:[{id:'manual',name:'tea',qty:1,unit:'pack',source:'manual',bought:false}]};
 return {s,recipes};
}
const inputCases:ScenarioInput[]=[{kind:'budget',amount:24,saveBudget:false},{kind:'cuisine',cuisines:['Japanese']},{kind:'household',people:3},{kind:'schedule',day:'2030-01-08',slot:'Dinner',action:'dine-out'},{kind:'pantry',start:'2030-01-08',end:'2030-01-09'},{kind:'balanced'}];
test('all six real scenario transformations preserve protected rows and actual stock, ledgers and manual shopping',()=>{
 const {s,recipes}=household(),before=JSON.stringify(s);
 for(const input of inputCases){
  const review=createScenarioDraft(s,recipes,decisionToday,input,decisionToday);
  assert.equal(JSON.stringify(s),before);
  assert(review.changes.length>0,'observable change '+input.kind);
  assert(review.proposed.reservations.every(r=>r.reserved<=r.actual));
  assert(review.proposed.reservations.filter(r=>r.expired||r.reviewRequired).every(r=>r.reserved===0));
  if(review.original.budget.unknownPlanned||review.proposed.budget.unknownPlanned||!review.sameCoverage)assert.equal(review.knownDelta,null);
  const after=applyScenarioDraft(s,recipes,review,decisionToday);
  assert.deepEqual(after.batches,s.batches);assert.deepEqual(after.logs,s.logs);assert.deepEqual(after.settings,s.settings);assert.deepEqual(after.shopping.filter(i=>i.source!=='plan'),s.shopping);
  for(const m of s.meals.filter(m=>m.locked||m.completedAt||m.intent||m.date<decisionToday||m.id==='outside'))assert.deepEqual(after.meals.find(n=>n.id===m.id),m);
  assert.deepEqual(after.shopping.map(({id,...n})=>n),reconcileShopping(after,recipes,decisionToday).shopping.map(({id,...n})=>n));
  console.log('SCENARIO FIXTURE',input.kind,{changes:review.changes.length,beforeKnown:review.original.budget.knownPlanned,afterKnown:review.proposed.budget.knownPlanned,unknown:review.proposed.budget.unknownPlanned,missing:review.proposed.missing.length,unresolved:review.unresolved.length});
 }
});
test('budget scenario simulates limit, optionally saves only weekly budget, and flags impossible/unknown forecasts',()=>{
 const {s,recipes}=household();
 const review=createScenarioDraft(s,recipes,decisionToday,{kind:'budget',amount:0,saveBudget:true},decisionToday);
 assert.equal(review.original.budget.limit,100);assert.equal(review.proposed.budget.limit,0);assert(review.budgetTooHigh||review.budgetUncertain);
 const after=applyScenarioDraft(s,recipes,review,decisionToday);
 assert.equal(after.settings.weeklyGroceryBudget?.amount,0);assert.deepEqual(after.settings.groceryBudget,s.settings.groceryBudget);
});
test('household portion change keeps recipe identity, not global household profile, and does not scale protected meals',()=>{
 const {s,recipes}=household(),review=createScenarioDraft(s,recipes,decisionToday,{kind:'household',people:4},decisionToday);
 assert(review.changes.every(c=>c.before?.recipeId===c.after?.recipeId&&c.after?.servings===4));assert(!review.sameCoverage);
 const after=applyScenarioDraft(s,recipes,review,decisionToday);assert.equal(after.settings.household,2);
 const restricted={...s,settings:{...s.settings,allergens:'egg'}};
 const denied=createScenarioDraft(restricted,recipes,decisionToday,{kind:'household',people:4},decisionToday);assert(!denied.changes.length);assert(denied.unresolved.length>0);
});
test('schedule change allows explicit eat-out, skip, add home meal, quick target; protected and no-match retained',()=>{
 const {s,recipes}=household();
 const noOp=createScenarioDraft(s,recipes,decisionToday,{kind:'schedule',day:'2030-01-09',slot:'Dinner',action:'dine-out'},decisionToday);assert.equal(noOp.changes.length,0);assert.equal(noOp.mayApply,false);
 const out=createScenarioDraft(s,recipes,decisionToday,{kind:'schedule',day:'2030-01-08',slot:'Dinner',action:'dine-out'},decisionToday);
 assert.equal(out.candidate.find(m=>m.date==='2030-01-08'&&m.slot==='Dinner')?.intent,'dine-out');assert(!out.sameCoverage);
 const skip=createScenarioDraft(s,recipes,decisionToday,{kind:'schedule',day:'2030-01-08',slot:'Dinner',action:'skip'},decisionToday);assert.equal(skip.candidate.find(m=>m.date==='2030-01-08'&&m.slot==='Dinner')?.intent,'skip');
 const home=createScenarioDraft(s,recipes,decisionToday,{kind:'schedule',day:'2030-01-09',slot:'Dinner',action:'home'},decisionToday);
 assert.equal(home.changes.length,1);assert(home.changes[0].after?.recipeId);assert.equal(home.changes[0].before?.intent,'dine-out');
 const quick=createScenarioDraft(s,recipes,decisionToday,{kind:'schedule',day:'2030-01-08',slot:'Dinner',action:'quick',minutes:15},decisionToday);
 assert(quick.changes.length===1||quick.unresolved.length===1);if(quick.changes.length)assert(recipes.find(r=>r.id===quick.changes[0].after?.recipeId)!.time<=15);
 assert.throws(()=>createScenarioDraft(s,recipes,decisionToday,{kind:'schedule',day:decisionToday,slot:'Breakfast',action:'skip'},decisionToday),/locked/);
 const restricted={...s,settings:{...s.settings,allergens:'egg'}};
 const failed=createScenarioDraft(restricted,recipes,decisionToday,{kind:'schedule',day:'2030-01-09',slot:'Dinner',action:'home'},decisionToday);
 assert.equal(failed.candidate.find(m=>m.id==='rest')?.intent,'dine-out');assert(failed.unresolved.length>0);assert.equal(failed.changes.length,0);
});
test('pantry range and individual keep-cell respect user scope, cuisine changes match available region',()=>{
 const {s,recipes}=household(),pantry=createScenarioDraft(s,recipes,decisionToday,{kind:'pantry',start:'2030-01-08',end:'2030-01-09'},decisionToday);
 assert(pantry.changes.every(c=>c.date>='2030-01-08'&&c.date<='2030-01-09'&&c.before));
 const empty={...s,meals:[]};const open=createScenarioDraft(empty,recipes,decisionToday,{kind:'pantry',start:'2030-01-08',end:'2030-01-09',fillOpen:true},decisionToday);assert(open.changes.length>0);assert(open.changes.every(c=>c.date>='2030-01-08'&&c.date<='2030-01-09'));assert(!open.sameCoverage);assert.deepEqual(empty.meals,[]);
 const cuisine=createScenarioDraft(s,recipes,decisionToday,{kind:'cuisine',cuisines:['Japanese']},decisionToday);assert(cuisine.changes.every(c=>recipes.find(r=>r.id===c.after?.recipeId)?.region==='Japanese'));
 const retained=createScenarioDraft(s,recipes,decisionToday,{kind:'balanced',keepCells:['2030-01-08|Dinner']},decisionToday);assert(!retained.changes.some(c=>c.key==='2030-01-08|Dinner'));
});
test('stale or tampered scenario cannot apply; latest stock, meal, budget, household, shopping, date, recipes checked',()=>{
 const {s,recipes}=household(),review=createScenarioDraft(s,recipes,decisionToday,{kind:'balanced'},decisionToday);
 for(const next of [{...s,batches:s.batches.slice(1)},{...s,logs:s.logs.slice(1)},{...s,settings:{...s.settings,weeklyGroceryBudget:{currency:'AUD' as const,amount:10}}},{...s,settings:{...s.settings,household:3}},{...s,meals:s.meals.slice(1)},{...s,shopping:[]}]){assert(!isScenarioCurrent(next,recipes,review,decisionToday));assert.throws(()=>applyScenarioDraft(next,recipes,review,decisionToday),/changed/);}
 assert(!isScenarioCurrent(s,recipes,review,'2030-01-08'));const tampered=structuredClone(review);tampered.proposed.budget.knownPlanned=0.01;assert.throws(()=>applyScenarioDraft(s,recipes,tampered,decisionToday),/changed/);
});
