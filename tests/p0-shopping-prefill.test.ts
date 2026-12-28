import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,foodProductKey,type Batch} from '../src/model.ts';
import {purchaseGroceries} from '../src/business.ts';
import {shoppingProductPrefill} from '../src/food.ts';

test('exact restock preserves confirmed non-barcode package specification and never copies price',()=>{
 const input:Batch={id:'source-pack',name:'Frozen buns',qty:20,unit:'pcs',storage:'Freezer',date:'',label:'Unknown',paid:12,original:null,currency:'AUD',store:'test',purchaseDate:'2026-12-10',food:{category:'Frozen foods',tags:[],processing:'Heat and eat',brand:'Test brand',packLabel:'20 pcs',package:{kind:'bag',count:1,perPack:20,unit:'pcs'}}};
 const state=purchaseGroceries(initial(),[input],[]),productKey=foodProductKey(input)!;
 const partial=shoppingProductPrefill(state,{name:input.name,qty:6,unit:'pcs',productKey},'CN');
 assert.equal(partial.qty,20);assert.equal(partial.storage,'Freezer');assert.equal(partial.food?.package?.count,1);assert.equal(partial.food?.country,'CN');assert.equal(partial.paid,undefined);assert.equal(partial.food?.priceSource,undefined);assert.equal(foodProductKey({name:partial.name!,food:partial.food}),productKey);
 const multiple=shoppingProductPrefill(state,{name:input.name,qty:25,unit:'pcs',productKey},'CN');assert.equal(multiple.qty,40);assert.equal(multiple.food?.package?.count,2);assert.equal(foodProductKey({name:multiple.name!,food:multiple.food}),productKey);
});
test('unknown product remains manual entry rather than assigning unrelated packaging or cost',()=>{
 const result=shoppingProductPrefill(initial(),{name:'Local vegetable',qty:300,unit:'g',productKey:'unknown-exact'},'AU');assert.equal(result.qty,300);assert.equal(result.unit,'g');assert.equal(result.food?.package,undefined);assert.equal(result.paid,undefined);
});
