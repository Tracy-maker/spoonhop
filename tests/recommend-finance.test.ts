import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,localDate,type Batch,type Recipe} from '../src/model.ts';
import {recommend} from '../src/recommend.ts';
import {lookupGate,RateLimitError} from '../src/publicLookup.ts';
test('cookable recommendations reject missing and use-by expired ingredients; allergies excluded',()=>{
 const r:Recipe={id:'x',name:'Tomato dish',region:'Chinese',servings:2,time:15,ingredients:[{name:'tomato',qty:2,unit:'pcs'}],steps:['cook'],emoji:''};
 const b:Batch={id:'b',name:'番茄',qty:2,unit:'pcs',storage:'Fridge',date:localDate(),label:'Use by',paid:2,original:null,currency:'AUD',store:'Test',purchaseDate:localDate()};
 assert.equal(recommend(initial(),[r],2,'Cook what I have').length,0);const s={...initial(),batches:[b]};assert.equal(recommend(s,[r],2,'Cook what I have').length,1);assert.equal(recommend({...s,settings:{...s.settings,allergens:'tomato'}},[r],2,'Taste the world').length,0);
});
test('same-request deduplication and rate-limited cool-down',async()=>{const get=lookupGate<number>(10000,2);let calls=0;const f=()=>Promise.resolve(++calls);assert.deepEqual(await Promise.all([get('a',f),get('a',f)]),[1,1]);assert.equal(await get('a',f),1);await assert.rejects(get('b',async()=>{throw new RateLimitError('429')}));await assert.rejects(get('c',f));assert.equal(calls,1)});

test('monthly purchase totals retain original currencies; cooking and waste are not additional grocery spending',async()=>{
 const {finance}=await import('../src/finance.ts');
 const {currentBudget}=await import('../src/companion.ts');
 const today=localDate(), previous='2000-01-01';
 const s=initial();
 s.settings={...s.settings,country:'China',currency:'CNY',groceryBudget:{currency:'AUD',amount:50}};
 s.logs=[
  {id:'older',date:previous,type:'Purchase',name:'older purchase',amount:100,currency:'AUD'},
  {id:'known',date:today,type:'Purchase',name:'milk',amount:5,currency:'AUD'},
  {id:'zero',date:today,type:'Purchase',name:'gift',amount:0,currency:'AUD'},
  {id:'unknown',date:today,type:'Purchase',name:'other grocery',amount:null,currency:'CNY'},
  {id:'cook',date:today,type:'Cook',name:'meal',amount:2,currency:'AUD'},
  {id:'waste',date:today,type:'Waste',name:'milk',amount:1,currency:'AUD'}
 ];
 const report=finance(s.logs,today.slice(0,7)+'-01',today);
 assert.deepEqual(report.purchases,{AUD:5});
 assert.deepEqual(report.cooking,{AUD:2});
 assert.deepEqual(report.waste,{AUD:1});
 assert.equal(report.unknownPurchase,1);
 assert.deepEqual(currentBudget(s),{currency:'AUD',remaining:45,complete:true});
 assert.deepEqual(currentBudget({...s,logs:[...s.logs,{id:'other',date:today,type:'Purchase',name:'milk',amount:null,currency:'AUD'}]}),{currency:'AUD',remaining:45,complete:false});
});
