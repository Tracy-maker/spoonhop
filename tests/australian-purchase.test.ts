import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateShoppingItem,adjustBatch,purchaseGroceries,addManualShopping} from '../src/business.ts';
import {purchaseHistoryRows,purchaseStoreSuggestions} from '../src/purchaseHistory.ts';
import {hasForeignReceiptCurrency,parseReceipt} from '../src/receipt.ts';
import {dayOffset,foodProductKey,initial,localDate,type Batch,type FoodProfile,type Log,type Shop} from '../src/model.ts';
const kitchen=()=>({...initial(),settings:{...initial().settings,country:'Australia',currency:'AUD'}});
const food=(country?:string,overrides:Partial<FoodProfile>={}):FoodProfile=>({category:'Vegetables & fruit',tags:[],processing:'Fresh / raw',...country?{country}:{},...overrides});
const item:Shop={id:'buy',name:'potatoes',qty:.5,unit:'kg',bought:false,source:'plan'};
const purchase=(id:string,currency='AUD',profile=food('AU'),date=dayOffset(-1),amount:number|null=10,unit:Batch['unit']='g',qty=1000):Log=>
 ({type:'Purchase',id,date,name:'potato',currency,amount,store:id,food:profile,items:[{name:'potato',unit,qty}]});
test('Australian generic shopping estimate excludes other currencies, known foreign country, wrong dimension and future/unknown observations',()=>{
 const baseline=kitchen();
 const incompatible=[purchase('overseas-no-country','JPY',food(),localDate(),400),purchase('overseas-AUD','AUD',food('NZ'),localDate()),purchase('pcs','AUD',food('AU'),localDate(),10,'pcs',5),purchase('future','AUD',food('AU'),dayOffset(1)),purchase('unknown-price','AUD',food('AU'),localDate(),null),purchase('prepared','AUD',food('AU',{processing:'Heat and eat'}),localDate(),12)];
 assert.equal(estimateShoppingItem({...baseline,logs:incompatible},item),null);
 const legacy=purchase('legacy-AUD','AUD',food(),localDate(),12);
 const verified=purchase('Coles','AUD',food('AU'),dayOffset(-3),8);
 const s={...baseline,logs:[...incompatible,legacy,verified]};
 assert.deepEqual(estimateShoppingItem(s,item),{amount:4,currency:'AUD',store:'Coles',date:dayOffset(-3),country:'AU'});
 assert.deepEqual(estimateShoppingItem({...s,logs:[legacy]},item),{amount:6,currency:'AUD',store:'legacy-AUD',date:localDate(),country:''});
 assert.equal(s.logs[0].currency,'JPY','historical currency is not rewritten');
 assert.equal(s.logs[1].food?.country,'NZ');
});
test('exact product estimate never uses another GTIN, spec or market',()=>{
 const a=food('AU',{barcode:'12345678'}),b=food('AU',{barcode:'87654321'});
 const exact={...item,productKey:foodProductKey({name:'potato',food:a})};
 const first=purchase('exact','AUD',a,dayOffset(-2),8);
 const wrong=[purchase('wrong-code','AUD',b,localDate(),99),purchase('foreign-AUD','AUD',food('NZ',{barcode:'12345678'}),localDate(),99),purchase('wrong-currency','JPY',a,localDate(),99)];
 assert.equal(estimateShoppingItem({...kitchen(),logs:wrong},exact),null);
 assert.deepEqual(estimateShoppingItem({...kitchen(),logs:[first,...wrong]},exact),{amount:4,currency:'AUD',store:'exact',date:dayOffset(-2),country:'AU'});
});
test('store suggestions are optional and remember Australian personal store names, not foreign history',()=>{
 const records=[purchase('My Local Grocer'),purchase('coles'),purchase('Tokyo Store','JPY',food('JP')),purchase('Foreign Market','AUD',food('NZ'))];
 const suggestions=purchaseStoreSuggestions(records);
 assert.ok(suggestions.includes('Coles')&&suggestions.includes('Woolworths')&&suggestions.includes('ALDI')&&suggestions.includes('My Local Grocer'));
 assert.ok(!suggestions.includes('coles')&&!suggestions.includes('Tokyo Store')&&!suggestions.includes('Foreign Market'));
});
test('price history stays on the original receipt after inventory use and retains other currencies separately',()=>{
 const b:Batch={id:'paid',name:'potato',qty:1000,unit:'g',storage:'Pantry',date:'',label:'Unknown',paid:10,original:null,currency:'AUD',store:'My Custom Shop',purchaseDate:localDate(),food:food('AU',{priceSource:'receipt'})};
 let s=purchaseGroceries(addManualShopping(kitchen(),{...item,qty:1},[]),[b],[]);
 assert.equal(s.shopping[0].bought,true);
 s=adjustBatch(s,b.id,400,'Used',[],'Use');
 assert.equal(s.batches[0].paid,6);
 const historical=purchase('old-overseas','JPY',food('JP'),dayOffset(-2),900);
 const rows=purchaseHistoryRows([...s.logs,historical]);
 assert.deepEqual(rows.map(l=>[l.id,l.amount,l.currency]),[['paid',10,'AUD'],['old-overseas',900,'JPY']]);
 assert.equal(rows[0].items?.[0].qty,1000);
 assert.equal(rows[0].store,'My Custom Shop');
 assert.equal(purchaseHistoryRows(rows,'custom shop').length,1);
});
test('explicit foreign receipt currencies cannot silently become AUD; historical parsing remains intact',()=>{
 for(const raw of ['CURRENCY: USD\nAPPLE 5.00','CURRENCY: AUD\nCURRENCY: JPY','MILK € 2.50','TOTAL 3.25£','TOTAL NZ$ 3.25','合計 300円'])assert.equal(hasForeignReceiptCurrency(raw),true,raw);
 for(const raw of ['CURRENCY: AUD\nAPPLE 5.00','TOTAL A$ 5.00','TOTAL AUS$ 5.00','MILK $ 2.50','STORE: Coles'])assert.equal(hasForeignReceiptCurrency(raw),false,raw);
 assert.deepEqual(parseReceipt('APPLE 300','JPY'),[{name:'APPLE',qty:'1',unit:'pcs',price:'300'}]);
});
