import assert from 'node:assert/strict';
import {test} from 'node:test';
import {decisionHouseholds,decisionToday} from './fixtures/decision-households.ts';
import {createAdaptiveDraft,applyAdaptiveDraft,isAdaptiveCurrent,adaptiveSignals} from '../src/adaptivePlan.ts';
import {purchaseGroceries,adjustBatch,reconcileShopping} from '../src/business.ts';
import type {State} from '../src/model.ts';

const opts={goal:'inventory' as const,allowRepeats:false,fillOpen:true};
test('adaptive comparison uses real purchase and use state, preserves locked, completed, eating out, manual shopping and frozen ledger',()=>{
 const {state,recipes}=decisionHouseholds()[0];
 const s:State={...state,meals:[...state.meals,{id:'manual-meal',date:'2030-01-08',slot:'Breakfast',recipeId:'au-eggs',servings:1}],shopping:[{id:'manual-shop',name:'tea',qty:1,unit:'pack',source:'manual',bought:false}]};
 const purchased=purchaseGroceries(s,[{id:'new',name:'egg',qty:6,unit:'pcs',storage:'Fridge',date:'2030-01-12',label:'Use by',paid:5,original:null,currency:'AUD',store:'Fixture',purchaseDate:decisionToday}],recipes);
 const revised=adjustBatch(purchased,'eggs',1,'Used',recipes,'Use');
 const before=JSON.stringify(revised),review=createAdaptiveDraft(revised,recipes,decisionToday,opts,decisionToday);
 assert.equal(JSON.stringify(revised),before);
 assert(review.changes.length>0);assert.equal(review.knownCostDelta,null);assert(review.draft.reservations.every(r=>r.reserved<=r.actual));
 assert(review.draft.reservations.filter(r=>r.expired||r.reviewRequired).every(r=>r.reserved===0));
 assert(adaptiveSignals(revised,recipes,decisionToday,decisionToday).why.includes('household'));
 const after=applyAdaptiveDraft(revised,recipes,review,decisionToday);
 assert.deepEqual(after.batches,revised.batches);assert.deepEqual(after.logs,revised.logs);assert.deepEqual(after.settings,revised.settings);
 for(const m of s.meals.filter(m=>m.locked||m.completedAt||m.intent))assert.deepEqual(after.meals.find(n=>n.id===m.id),m);
 assert.deepEqual(after.shopping.filter(n=>n.source!=='plan'),revised.shopping.filter(n=>n.source!=='plan'));
 assert.deepEqual(after.shopping.map(({id,...n})=>n),reconcileShopping(after,recipes,decisionToday).shopping.map(({id,...n})=>n));
});
test('adaptive stale protection includes inventory, ledger, budget, household, preference, plan, shopping, recipes and date',()=>{
 const {state:s,recipes}=decisionHouseholds()[0],d=createAdaptiveDraft(s,recipes,decisionToday,opts,decisionToday);
 const states:State[]=[
 {...s,batches:s.batches.map(b=>({...b,qty:b.qty+1}))},
 {...s,logs:[...s.logs,{id:'new-log',date:decisionToday,type:'Purchase',name:'Butter',amount:3,currency:'AUD'}]},
 {...s,settings:{...s.settings,household:3}},
 {...s,settings:{...s.settings,weeklyGroceryBudget:{currency:'AUD',amount:24}}},
 {...s,settings:{...s.settings,allergens:'milk'}},
 {...s,meals:[...s.meals,{id:'new-skip',date:'2030-01-10',slot:'Lunch',recipeId:'',servings:2,intent:'skip'}]},
 {...s,shopping:[{id:'new-manual',name:'tea',qty:1,unit:'pack',source:'manual',bought:false}]}
 ];
 for(const newer of states){assert(!isAdaptiveCurrent(newer,recipes,d,decisionToday));assert.throws(()=>applyAdaptiveDraft(newer,recipes,d,decisionToday),/changed/);}
 assert(!isAdaptiveCurrent(s,recipes,d,'2030-01-08'));
 assert(!isAdaptiveCurrent(s,recipes.map(r=>({...r,time:r.time+1})),d,decisionToday));
 const tampered=structuredClone(d);tampered.draft.cells.find(c=>c.status==='suggested')!.meal!.servings=999;
 assert.throws(()=>applyAdaptiveDraft(s,recipes,tampered,decisionToday),/changed/);
});
test('explicit allergy review and no alternative never overwrite existing plan; kept empty slots respected',()=>{
 const {state,recipes}=decisionHouseholds()[0],s={...state,settings:{...state.settings,allergens:'egg'}};
 const d=createAdaptiveDraft(s,recipes,decisionToday,opts,decisionToday);assert.equal(d.changes.length,0);assert.throws(()=>applyAdaptiveDraft(s,recipes,d,decisionToday),/Nothing/);
 const d2=createAdaptiveDraft(state,recipes,decisionToday,{...opts,preserveCells:['2030-01-07|Dinner']},decisionToday);assert(!d2.changes.some(c=>c.date===decisionToday&&c.slot==='Dinner'));
});
test('six eggs cannot be double allocated in an adaptive preview',()=>{
 const {state,recipes,prefs}=decisionHouseholds()[3];
 // Use reviewed built-ins for the public adaptive path; test reservation pressure through actual household rows.
 const s={...state,meals:[{id:'existing-1',date:decisionToday,slot:'Breakfast',recipeId:'a',servings:1,locked:true},{id:'existing-2',date:decisionToday,slot:'Lunch',recipeId:'b',servings:1,locked:true},{id:'existing-3',date:decisionToday,slot:'Dinner',recipeId:'c',servings:1,locked:true}]} as State;
 const d=createAdaptiveDraft(s,recipes,prefs.date,opts,decisionToday);
 assert.equal(d.draft.reservations.find(r=>r.batchId==='six')?.reserved,6);assert.equal(d.draft.reservations.find(r=>r.batchId==='six')?.available,0);assert.equal(d.draft.missing.find(n=>n.name==='egg')?.qty,1);
});

test('ordinary adaptive review preserves unplanned cells unless the household explicitly opts in',()=>{const {state,recipes}=decisionHouseholds()[0];const s={...state,meals:[...state.meals,{id:'change',date:'2030-01-08',slot:'Breakfast',recipeId:'au-eggs',servings:1}] as State['meals']};const d=createAdaptiveDraft(s,recipes,decisionToday,{goal:'inventory'},decisionToday);assert(d.changes.every(c=>c.before));assert.equal(d.draft.meals.length,s.meals.length);});
