import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auCatalogue,catalogueEntry,searchCatalogue,catalogueGroups} from '../src/auCatalogue.ts';
import {ingredientIllustration} from '../src/visualAssets.ts';
import {foodProductKey,initial,stock,type Batch} from '../src/model.ts';
import {catalogueArtResponse} from '../worker/index.ts';
import {approvedCatalogueAsset} from '../src/catalogueArt.ts';
test('AU catalogue has distinct generic foods and comprehensive produce categories',()=>{
 assert.equal(auCatalogue.length,280);assert.equal(new Set(auCatalogue.map(x=>x.name)).size,280);assert.equal(catalogueGroups.length,19);
 for(const name of ['swede','silverbeet','wombok','choy sum','nashi pear','beetroot','fennel','portobello mushroom','thai basil','rockmelon','passionfruit','frozen pizza','tangyuan','canned tuna','biscuit','cheddar','chicken wings'])assert(catalogueEntry(name),name);
 assert.equal(searchCatalogue('granny smith')[0].name,'apple');assert.equal(searchCatalogue('organic apples')[0].name,'apple');assert.equal(searchCatalogue('香菇')[0].name,'shiitake mushroom');assert.equal(searchCatalogue('YOGHURT')[0].name,'yogurt');assert.equal(searchCatalogue('not in catalogue').length,0);assert.equal(searchCatalogue('','Fruit',500).length,40);
});
test('exact spelling equivalents work without replacing branded or different physical foods',()=>{
 const base:Batch={id:'id',name:'capsicum',qty:1,unit:'pcs',storage:'Fridge',date:'',label:'Unknown',paid:null,original:null,currency:'AUD',store:'',purchaseDate:'2026-12-29',food:{category:'Vegetables & fruit',tags:[],processing:'Fresh / raw',country:'AU'}};
 assert.equal(stock([base],{name:'bell pepper',qty:1,unit:'pcs'}),1);
 assert.notEqual(foodProductKey(base),foodProductKey({...base,name:'red capsicum'}));
 assert.equal(stock([{...base,name:'frozen peas'}],{name:'peas',qty:1,unit:'pcs'}),0);
 assert.equal(initial().batches.length,0);assert(ingredientIllustration('apple'));assert.equal(ingredientIllustration('shiitake mushroom'),undefined);
});
test('artwork plan is exact, missing artwork cannot invoke an unapproved object store key',async()=>{
 const manifest=JSON.parse(readFileSync('docs/au-catalogue-artwork.json','utf8'));
 assert.equal(manifest.entries.length,auCatalogue.length);assert.deepEqual(manifest.entries.map((x:{name:string})=>x.name),auCatalogue.map(x=>x.name));
 assert.equal(manifest.existingReviewed+manifest.pending,manifest.total);assert.equal(approvedCatalogueAsset('shiitake mushroom'),undefined);
 let reads=0;const bucket={get:async()=>{reads++;return null}};
 const r=await catalogueArtResponse(new Request('https://example.invalid/catalogue-art/au/shiitake-mushroom/0000000000000000.webp'),{BUCKET:bucket});assert.equal(r.status,404);assert.equal(reads,0);
 assert.equal((await catalogueArtResponse(new Request('https://example.invalid/catalogue-art/au/shiitake-mushroom/0000000000000000.webp',{method:'PUT'}),{BUCKET:bucket})).status,405);
});
