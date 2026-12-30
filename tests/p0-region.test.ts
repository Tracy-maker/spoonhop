import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,addBatch,type Batch} from '../src/model.ts';
import {initializeRegion,prepareAustralianKitchen,selectRegion,suggestRegion} from '../src/locale.ts';
test('Australian market is independent of device language or foreign time zones',()=>{
 const base=initial().settings;
 for(const zone of ['Asia/Shanghai','Asia/Tokyo','UTC','Australia/Melbourne']){
  const first=initializeRegion(base,suggestRegion(zone,'zh-CN'));assert.equal(first.country,'Australia');assert.equal(first.currency,'AUD');assert.equal(first.language,base.language);assert.equal(first.city,zone==='Australia/Melbourne'?'Melbourne':'');
 }
 const selected=initializeRegion({...base,country:'Australia',city:'Sydney',currency:'AUD'},suggestRegion('Australia/Melbourne','en-AU'));assert.equal(selected.city,'Sydney');
 assert.deepEqual(selectRegion(selected,'Japan'),selected);
});
test('normalising a legacy kitchen never rewrites historical original currency or records',()=>{
 const b:Batch={id:'historic',name:'egg',qty:2,unit:'pcs',storage:'Fridge',date:'',label:'Unknown',paid:300,original:null,currency:'JPY',store:'Historical shop',purchaseDate:'2026-12-01',food:{category:'Dairy & Eggs',tags:[],processing:'Fresh / raw',country:'JP'}};
 const old=addBatch({...initial(),settings:{...initial().settings,country:'Japan',city:'Tokyo',currency:'JPY',language:'中文',groceryBudget:{currency:'JPY',amount:2000}}},b);
 const next=prepareAustralianKitchen(old,suggestRegion('Asia/Tokyo','ja-JP'));
 assert.equal(next.settings.country,'Australia');assert.equal(next.settings.city,'');assert.equal(next.settings.currency,'AUD');assert.equal(next.settings.language,'中文');assert.deepEqual(next.settings.groceryBudget,old.settings.groceryBudget);assert.deepEqual(next.batches,old.batches);assert.deepEqual(next.logs,old.logs);assert.equal(next.logs[0].currency,'JPY');assert.strictEqual(prepareAustralianKitchen(next),next);
});
