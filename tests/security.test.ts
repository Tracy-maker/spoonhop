import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,key,validState,validWritableState,validCalendarDate,type Batch,type Recipe} from '../src/model.ts';
import {foodSearch} from '../src/food.ts';
import {genericFoodName} from '../src/food-names.ts';
import {recipeSteps,translatedSteps} from '../src/i18n.ts';
import {substitutes} from '../src/substitutions.ts';
import {ingredientIllustration,dishIllustration} from '../src/visualAssets.ts';
import {lookupPrices} from '../src/prices.ts';
import {finance} from '../src/finance.ts';
import {readCloud,writeCloud,SyncError} from '../src/sync.ts';
const b:Batch={id:'safe',name:'__proto__',qty:1,unit:'pcs',storage:'Pantry',label:'Unknown',date:'',paid:null,original:null,currency:'AUD',store:'constructor',purchaseDate:'2026-12-26'};
test('special names are ordinary user strings, not inherited properties of maps',async()=>{
 for(const name of ['__proto__','constructor','toString','hasOwnProperty']){
  const food={...b,name};assert.equal(typeof key(name),'string');assert.equal(foodSearch(food,name),true);
  assert.equal(genericFoodName('简体中文',name),name);assert.deepEqual(substitutes({name,qty:1,unit:'pcs'},''),[]);assert.equal(ingredientIllustration(name),undefined);assert.equal(dishIllustration(name),undefined);
  const r:Recipe={id:name,name,region:'Custom',time:1,servings:1,ingredients:[],steps:['User step'],emoji:''};assert.deepEqual(recipeSteps('简体中文',r),r.steps);assert.equal(translatedSteps('简体中文',r),false);
  let calls=0;await assert.rejects(lookupPrices(name,'AU','AUD',async()=>{calls++;throw Error('must not call') }));assert.equal(calls,0);
 }
 assert.equal(key('番茄'),'tomato');assert.equal(foodSearch({...b,name:'Tomatoes'},'番茄'),true);
});
test('strict writes preserve known v1 fields and reject unknown nested fields while legacy reads survive',()=>{
 const s=initial();s.batches=[{...b,food:{category:'Custom',tags:['tag'],processing:'Unknown',package:{kind:'pack',count:2,perPack:1,unit:'pcs'}}}];assert(validWritableState(s));assert(validWritableState(JSON.parse(JSON.stringify(s))));
 const invalid={...s,batches:[{...s.batches[0],food:{...s.batches[0].food,package:{...s.batches[0].food!.package,unexpected:1}}}]};assert(validState(invalid));assert(!validWritableState(invalid));assert(!validWritableState({...s,unrecognized:true}));
 const malicious=JSON.parse(JSON.stringify(s).replace('"version":1','"__proto__":{"AUD":3},"version":1'));assert(!validWritableState(malicious));
 for(const date of ['2026-02-31','2026-02-29','2026-04-31','2026-13-01'])assert(!validCalendarDate(date));
 for(const date of ['2024-02-29','2026-12-26',''])assert(validCalendarDate(date));
 assert(validState({...s,batches:[{...b,purchaseDate:'2026-02-31'}]}));assert(!validWritableState({...s,batches:[{...b,purchaseDate:'2026-02-31'}]}));
});
test('cloud client rejects absent scope, refuses unbound writes, and verifies save response scope',async()=>{
 const old=globalThis.fetch;let calls=0;const scope='1'.repeat(64);
 try{
  globalThis.fetch=async()=>{calls++;return Response.json({revision:0,state:null})};await assert.rejects(readCloud(),(e:unknown)=>e instanceof SyncError&&e.code==='account_changed');assert.equal(calls,1);
  await assert.rejects(writeCloud(initial(),0), (e:unknown)=>e instanceof SyncError&&e.code==='account_changed');assert.equal(calls,1);
  globalThis.fetch=async()=>{calls++;return Response.json({revision:1,scope:'2'.repeat(64)})};await assert.rejects(writeCloud(initial(),0,scope),(e:unknown)=>e instanceof SyncError&&e.code==='account_changed');
  globalThis.fetch=async(_url,options)=>{assert.equal(JSON.parse(String(options?.body)).expectedScope,scope);return Response.json({revision:1,scope})};assert.equal(await writeCloud(initial(),0,scope),1);
 }finally{globalThis.fetch=old}
});

test('user-entered store and category keys do not modify inherited object properties',()=>{
 const log={id:'one',date:'2026-12-26',type:'Purchase' as const,name:'fixture',amount:4,currency:'AUD',store:'__proto__',food:{category:'constructor',tags:[],processing:'Unknown' as const}};
 const f=finance([log],'','');assert.equal(f.purchases.AUD,4);assert.equal(f.stores['__proto__'].AUD,4);assert.equal(f.categories['constructor'].AUD,4);assert.equal(Object.hasOwn(Object.prototype,'AUD'),false);
});

test('JSON object values that override coercion are rejected without throwing',()=>{
 const s=initial();const invalid={...s,batches:[{...b,storage:{toString:null,valueOf:null}}]};assert.equal(validState(invalid),false);assert.equal(validWritableState(invalid),false);assert.equal(validWritableState({...s,batches:[{...b,storage:['Pantry']}]}),false);
});
