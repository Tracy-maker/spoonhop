import test from 'node:test';
import assert from 'node:assert/strict';
import {parseReceipt,receiptMetadata,receiptAdjustmentCount,printedReceiptReference,receiptTotal} from '../src/receipt.ts';
import {receiptIdentity,duplicateReceipt} from '../src/receiptIdentity.ts';
import {purchaseGroceries,addManualShopping,putMeal} from '../src/business.ts';
import {finance} from '../src/finance.ts';
import {initial,localDate,validWritableState,type Batch,type Recipe} from '../src/model.ts';
const today=localDate();
const b=(id:string,receipt:string,qty=0.6,unit:Batch['unit']='kg',paid:number|null=3):Batch=>({id,receipt,name:'tomato',store:'Coles',purchaseDate:today,date:'',label:'Unknown',qty,unit,paid,original:null,currency:'AUD',storage:'Fridge',food:{category:'Vegetables',processing:'Fresh / raw',tags:[],source:'receipt',priceSource:paid===null?undefined:'receipt',country:'AU'}});
const r:Recipe={id:'r',name:'Tomato salad',region:'Australian',servings:1,time:5,emoji:'',ingredients:[{name:'tomato',qty:700,unit:'g'}],steps:['Wash and prepare.']};
const start=()=>({...initial(),settings:{...initial().settings,country:'Australia',currency:'AUD',groceryBudget:{currency:'AUD',amount:100}}});
test('AU metadata, weighted produce, checkout lines, discount and non-food review are conservative',()=>{
 const raw='COLES 0283\nTAX INVOICE\nDATE 30/12/2026 15:14\nReceipt No: R00123\nABN 12 345 678 901\nTOMATOES 3.00\n600 g @ $5.00/kg\nTOILET PAPER 4.00\nMULTIBUY -1.00\nGST 0.36\nVISA 6.00\nTOTAL 6.00';
 assert.deepEqual(receiptMetadata(raw),{store:'Coles',date:'2026-12-30',currency:undefined});
 assert.equal(printedReceiptReference(raw),'R00123'); assert.equal(receiptAdjustmentCount(raw),1); assert.equal(receiptTotal(raw),6);
 assert.deepEqual(parseReceipt(raw),[{name:'TOMATOES',price:'3.00',qty:'600',unit:'g'},{name:'TOILET PAPER',price:'4.00',qty:'1',unit:'pcs',reviewReason:'non-food'}]);
 assert.equal(receiptMetadata('DATE 31/02/2026').date,undefined);
 assert.equal(printedReceiptReference('CARD NUMBER 1234567890123456'),undefined);
 assert.equal(parseReceipt('TOMATO 3.00\n0.6 kg @ $5.00/L')[0].qty,'');
 assert.deepEqual(parseReceipt('SAVING 1.00-\nSUBTOTAL 10.00'),[]);
});
test('same printed reference detects repeat even after OCR correction; no raw reference stored',async()=>{
 const first=await receiptIdentity('Coles',today,'AUD',[{name:'tomatoes',qty:'.6',unit:'kg',price:'3.00'}],'Receipt No: TESTABC');
 const second=await receiptIdentity('Coles',today,'AUD',[{name:'tomato',qty:'600',unit:'g',price:'3.10'}],'Receipt No: TESTABC');
 assert.equal(first,second);assert(!first.includes('TESTABC'));assert.match(first,/^receipt-v2-[0-9a-f]{64}$/);
 const original=purchaseGroceries(start(),[b('a',first)],[]);assert(duplicateReceipt(original.logs,[b('b',second,0.6,'kg',3.1)]));
 assert.throws(()=>purchaseGroceries(original,[b('b',second)],[]),/already be recorded/);
 assert.equal(purchaseGroceries(original,[b('a',first)],[]).logs.length,1);
 assert.equal(purchaseGroceries(original,[b('b',second)],[],undefined,true).logs.length,2);
});
test('legacy receipt ID and revised unit match; matching logs survive stock use and protect ledger',async()=>{
 const fresh=await receiptIdentity('Coles',today,'AUD',[{name:'tomato',qty:'600',unit:'g',price:'3.00'}],'');
 const s=purchaseGroceries(start(),[b('legacy','receipt-old')],[]);
 assert(duplicateReceipt(s.logs,[b('fresh',fresh,600,'g')]));assert.throws(()=>purchaseGroceries(s,[b('fresh',fresh,600,'g')],[]),/already be recorded/);
 const other=await receiptIdentity('Coles',today,'AUD',[{name:'tomato',qty:'0.6',unit:'kg',price:'3'}],'');assert.equal(fresh,other);
});
test('confirmed purchase updates quantity, actual spend and shopping once without changing plan or monthly budget',()=>{
 let s=putMeal(start(),{id:'m',date:today,slot:'Lunch',recipeId:r.id,servings:1},[r]);
 s=addManualShopping(s,{name:'tomato',qty:700,unit:'g'},[r]);
 const existing=s.meals;const known=b('a','receipt-safe');const unknown={...b('u','receipt-safe',1,'pcs',null),name:'egg'};
 s=purchaseGroceries(s,[known,unknown],[r]);assert.deepEqual(s.meals,existing);assert.equal(s.logs.length,2);assert.equal(s.shopping.find(x=>x.name==='tomato'&&!x.bought)?.qty,100);const report=finance(s.logs,today,today);assert.equal(report.purchases.AUD,3);assert.equal(report.unknownPurchase,1);assert.equal(s.settings.groceryBudget?.amount,100);assert(validWritableState(JSON.parse(JSON.stringify(s))));
 assert.throws(()=>purchaseGroceries(s,[{...known,id:'repeat'},{...unknown,id:'repeat2'}],[r]),/already be recorded/);
});
