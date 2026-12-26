import test from 'node:test';
import assert from 'node:assert/strict';
import {parseReceipt,receiptTotal} from '../src/receipt.ts';
test('Australian weight and count details reconcile to two line totals, not extra groceries',()=>{
 const rows=parseReceipt('TOMATOES 3.00\n0.600 kg @ $5.00/kg\nONIONS 2.40\n2 x $1.20\nSUBTOTAL 5.40\nSAVINGS 1.00\nTOTAL 5.40');
 assert.deepEqual(rows,[{name:'TOMATOES',price:'3.00',qty:'0.6',unit:'kg'},{name:'ONIONS',price:'2.40',qty:'2',unit:'pcs'}]);
 assert.equal(rows.reduce((s,r)=>s+Number(r.price),0),5.4);
});
test('ambiguous or mismatching quantities are not silently counted',()=>{
 assert.deepEqual(parseReceipt('CARROTS 2.00\n3 x $1.20\n2 x $1.20\nTOTAL 2.00'),[{name:'CARROTS',price:'2.00',qty:'',unit:'pcs'}]);
 assert.deepEqual(parseReceipt('0.600 kg @ $5.00/kg\n2 x $1.20'),[]);
 assert.equal(parseReceipt('POTATOES 4.50\n0.6 kg @ $5.00/kg')[0].qty,'');
 assert.equal(parseReceipt('2L Milk 3.50')[0].name,'2L Milk');
});
test('simple OCR and decimal comma receipt lines retain original paid line totals',()=>{
 assert.deepEqual(parseReceipt('Carrot 2,30\nApples €3,00\nTOTAL 5,30'),[{name:'Carrot',price:'2.30',qty:'1',unit:'pcs'},{name:'Apples',price:'3.00',qty:'1',unit:'pcs'}]);
});
test('zero-decimal Japanese yen lines are read without forcing cents',()=>{
 assert.deepEqual(parseReceipt('TOFU ¥198\nTOTAL ¥198','JPY'),[{name:'TOFU',price:'198',qty:'1',unit:'pcs'}]);
});
test('Chinese settlement line is not imported as an item',()=>{const rows=parseReceipt('西红柿 3.00\n洋葱 2.40\n合计 5.40','CNY');assert.equal(rows.length,2);assert.equal(rows[0].name,'西红柿');});
test('stray OCR quote before Chinese price is treated as a separator, not part of amount',()=>{
 assert.deepEqual(parseReceipt('西红柿 ”3.00\n洋葱 ”2.40\n合计 5.40','CNY').map(x=>[x.name,x.price]),[['西红柿','3.00'],['洋葱','2.40']]);
});
test('recognizes common German and Japanese summary lines without adding them as food',()=>{
 assert.deepEqual(parseReceipt('Apfel 2,50 €\nMWST 0,15 €\nSUMME 2,50 €','EUR'),[{name:'Apfel',price:'2.50',qty:'1',unit:'pcs'}]);
 assert.equal(receiptTotal('SUMME 2,50 €','EUR'),2.5);
 assert.deepEqual(parseReceipt('りんご ￥150\n消費税 10円\n合計 150円','JPY'),[{name:'りんご',price:'150',qty:'1',unit:'pcs'}]);
 assert.equal(receiptTotal('合計 150円','JPY'),150);
});
