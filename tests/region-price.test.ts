import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestRegion,regionOptions} from '../src/locale.ts';
import {normalizeObservations,lookupPrices} from '../src/prices.ts';
import {storageGuide} from '../src/storage.ts';
import {dayOffset} from '../src/model.ts';
test('region detection follows device zone and leaves ambiguous region editable',()=>{assert.equal(suggestRegion('Australia/Melbourne','en-US')?.currency,'AUD');assert.equal(suggestRegion('Asia/Tokyo','en-AU')?.currency,'JPY');assert.equal(suggestRegion('Africa/Cairo','en')?.currency,'EGP');assert.equal(suggestRegion('UTC','en') ,null);assert(regionOptions.length>180)});
test('price results are restricted to country, currency and recent verified date',()=>{const item={id:1,price:4,currency:'AUD',date:dayOffset(-1),category_tag:'en:tomatoes',price_per:'KILOGRAM',location:{osm_address_country_code:'au',osm_name:'Test store'}};const rows=normalizeObservations({items:[item,{...item,id:2,currency:'JPY'},{...item,id:3,date:dayOffset(1)},{...item,id:4,date:dayOffset(-60)},{...item,id:5,location:{osm_address_country_code:'nz'}}]},'AU','AUD');assert.equal(rows.length,1);assert.equal(rows[0].store,'Test store')});
test('price lookup is narrow and cached, no network calls in test',async()=>{let calls=0;const f=async(input:RequestInfo|URL)=>{calls++;assert(String(input).includes('category_tag=en%3Atomatoes'));assert(String(input).includes('location__osm_address_country_code=au'));return Response.json({items:[]})};await lookupPrices('tomato','AU','AUD',f as typeof fetch);await lookupPrices('tomatoes','AU','AUD',f as typeof fetch);assert.equal(calls,1)});
test('storage advice has a primary source and never invents a use-by date',()=>{assert(storageGuide('chicken','Fridge').source.includes('foodsafety.gov'));assert(storageGuide('potato','Pantry').body.includes('whole, cut or cooked'));assert(storageGuide('egg','Fridge').body.includes('local package'))});

test('seven target regions suggest appropriate purchase currency without GPS',()=>{
 for(const [zone,currency] of [['Australia/Melbourne','AUD'],['Asia/Shanghai','CNY'],['Asia/Tokyo','JPY'],['Europe/Berlin','EUR'],['America/New_York','USD'],['Asia/Singapore','SGD'],['Asia/Kolkata','INR']])assert.equal(suggestRegion(zone,'en')?.currency,currency);
});
