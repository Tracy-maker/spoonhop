import test from 'node:test';import assert from 'node:assert/strict';
import {initial,validState,validWritableState,validShoppingOffer,type ShoppingOffer} from '../src/model.ts';
import {saveShoppingOffer,removeShoppingOffer,offerExpiry} from '../src/shoppingOffers.ts';
import {weeklyBudgetSnapshot} from '../src/weeklyFinance.ts';
import {purchaseGroceries} from '../src/business.ts';
const today='2026-12-31';
const note:ShoppingOffer={id:'offer-1',name:'Apples',store:'Coles',observedOn:today,expiresOn:'2027-01-02',currency:'AUD',amount:3,quantity:1,unit:'kg',source:'Shelf ticket',notes:'Single pack'};
test('old-state import and writable shape remain valid; offer notes do not affect real purchases or inventory',()=>{
 const old=JSON.parse(JSON.stringify(initial()));assert(!('offers' in old));assert(validState(old));assert(validWritableState(old));
 const state=purchaseGroceries(old,[{id:'buy-1',name:'apple',qty:1,unit:'kg',storage:'Fridge',date:'',label:'Unknown',paid:5,original:null,currency:'AUD',store:'Coles',purchaseDate:today}]);
 const forecast=weeklyBudgetSnapshot(state,today,[],100,today);
 const saved=saveShoppingOffer(state,note,null,today);assert(validState(saved));assert(validWritableState(saved));
 assert.deepEqual(saved.offers,[note]);assert.deepEqual({...saved,offers:undefined},{...state,offers:undefined});
 assert.deepEqual(weeklyBudgetSnapshot(saved,today,[],100,today),forecast);
 const changed=saveShoppingOffer(saved,{...note,amount:2},note,today);assert.equal(changed.offers?.[0].amount,2);
 assert.throws(()=>saveShoppingOffer(changed,note,note,today),/changed/);assert.throws(()=>removeShoppingOffer(changed,note),/changed/);
 assert.deepEqual(removeShoppingOffer(changed,changed.offers![0]).offers,[]);
});
test('untrusted notes validate calendar dates, AU currency, quantity, source, uniqueness and bounds',()=>{
 for(const patch of [{observedOn:'2026-02-30'},{expiresOn:'2026-12-30'},{currency:'USD'},{unit:undefined},{quantity:0},{amount:-1},{name:'  '},{notes:'x'.repeat(501)},{extra:true}]){
  const broken={...note,...patch};assert(!validShoppingOffer(broken));assert(!validWritableState({...initial(),offers:[broken]}));
 }
 assert(!validWritableState({...initial(),offers:[note,note]}));
 assert(!validWritableState({...initial(),offers:Array.from({length:101},(_,i)=>({...note,id:'n'+i}))}));
 assert.throws(()=>saveShoppingOffer(initial(),{...note,observedOn:'2027-01-01'},null,today));
 assert.throws(()=>saveShoppingOffer({...initial(),offers:[note]},note,null,today));
 assert.equal(offerExpiry(note,today),'dated');assert.equal(offerExpiry(note,'2027-01-03'),'expired');
 const unpriced:ShoppingOffer={id:'unpriced',name:'Tea',store:'Market',observedOn:today,currency:'AUD'};
 assert(validShoppingOffer(unpriced));assert.equal(offerExpiry(unpriced,today),'unknown');
});
