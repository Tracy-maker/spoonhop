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
