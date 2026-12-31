import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auCatalogue,catalogueEntry,catalogueCanonical,searchCatalogue,catalogueGroups} from '../src/auCatalogue.ts';
import {ingredientIllustration} from '../src/visualAssets.ts';
import {foodProductKey,initial,stock,type Batch} from '../src/model.ts';
import {catalogueArtResponse} from '../worker/index.ts';
import {approvedCatalogueAsset,hostedCatalogueUrl,reviewedCatalogueArt} from '../src/catalogueArt.ts';
test('AU catalogue has distinct generic foods and comprehensive produce categories',()=>{
 assert.equal(auCatalogue.length,401);assert.equal(new Set(auCatalogue.map(x=>x.name)).size,401);assert.equal(catalogueGroups.length,19);
 for(const name of ['swede','silverbeet','wombok','choy sum','nashi pear','beetroot','fennel','portobello mushroom','thai basil','rockmelon','passionfruit','frozen pizza','tangyuan','canned tuna','biscuit','cheddar','chicken wings','frozen meat pie','frozen chicken schnitzel','frozen battered fish','frozen shortcrust pastry','frozen naan','frozen potato wedges','soy milk','oat milk','almond milk','rice milk'])assert(catalogueEntry(name),name);
 assert.equal(searchCatalogue('granny smith')[0].name,'apple');assert.equal(searchCatalogue('organic apples')[0].name,'apple');assert.equal(searchCatalogue('香菇')[0].name,'shiitake mushroom');assert.equal(searchCatalogue('YOGHURT')[0].name,'yogurt');assert.equal(searchCatalogue('not in catalogue').length,0);assert.equal(searchCatalogue('','Fruit',500).length,48);
});

test('source-grounded Australian and Asian omissions are searchable in both languages without collapsing food forms',()=>{
 const examples=[['water spinach','空心菜','kang kong'],['lotus root','莲藕','藕'],['winter melon','冬瓜','wax gourd'],['snake beans','豇豆','yardlong beans'],['garlic chives','韭菜','chinese chives'],['bitter melon','苦瓜','bitter gourd'],['custard apple','番荔枝','释迦果'],['starfruit','杨桃','carambola'],['brazil nut','巴西坚果','brazil nuts'],['rice noodles','米粉','rice vermicelli'],['sesame oil','芝麻油','香油'],['glutinous rice','糯米','sticky rice'],['halloumi','哈罗米奶酪','haloumi'],['dried wood ear mushroom','干木耳','black fungus'],['adzuki beans','红小豆','aduki beans'],['shimeji mushroom','蟹味菇','brown beech mushroom']];
 for(const [name,zh,alias] of examples){
  assert.equal(catalogueEntry(zh)?.name,name);assert.equal(searchCatalogue(zh)[0].name,name);
  assert.equal(searchCatalogue(alias)[0].name,name);assert.equal(catalogueCanonical(name),name);
 }
 assert.equal(searchCatalogue('西红柿')[0].name,'tomato');assert.equal(searchCatalogue('马铃薯')[0].name,'potato');assert.equal(catalogueEntry('藕')?.name,'lotus root');assert.equal(catalogueEntry('西红柿')?.name,'tomato');assert.equal(catalogueEntry('kang kong')?.name,'water spinach');
 assert.deepEqual(searchCatalogue('fresh dates').map(x=>x.name),['fresh dates']);
 assert.deepEqual(searchCatalogue('dried dates').map(x=>x.name),['dried dates']);
 assert.equal(searchCatalogue('organic apples')[0].name,'apple');
 assert.equal(searchCatalogue('cauliflower','Fruit').length,0);
 for(const [fresh,other] of [['spinach','water spinach'],['chives','garlic chives'],['green beans','snake beans'],['water chestnut','canned water chestnuts'],['mango','dried mango'],['mango','frozen mango'],['rice','glutinous rice'],['flour','glutinous rice flour'],['tofu','fried tofu'],['shiitake mushroom','dried shiitake mushroom'],['spinach','malabar spinach']]){
  assert.notEqual(catalogueCanonical(fresh),catalogueCanonical(other));
  assert.notEqual(catalogueEntry(fresh)?.name,catalogueEntry(other)?.name);
 }
 // Search aliases do not become canonical product or ingredient identities.
 assert.equal(catalogueCanonical('granny smith'),'granny smith');
 assert.equal(catalogueCanonical('sweet potato glass noodles'),'sweet potato glass noodles');
 assert.equal(new Set(auCatalogue.map(x=>x.zh)).size,auCatalogue.length,'distinct Chinese canonical names');
 for(const item of auCatalogue){assert.equal(catalogueEntry(item.zh)?.name,item.name,item.zh);assert(catalogueGroups.includes(item.group));}
});
test('exact spelling equivalents work without replacing branded or different physical foods',()=>{
 const base:Batch={id:'id',name:'capsicum',qty:1,unit:'pcs',storage:'Fridge',date:'',label:'Unknown',paid:null,original:null,currency:'AUD',store:'',purchaseDate:'2026-12-29',food:{category:'Vegetables & fruit',tags:[],processing:'Fresh / raw',country:'AU'}};
 assert.equal(stock([base],{name:'bell pepper',qty:1,unit:'pcs'}),1);
 assert.notEqual(foodProductKey(base),foodProductKey({...base,name:'red capsicum'}));
 assert.equal(stock([{...base,name:'frozen peas'}],{name:'peas',qty:1,unit:'pcs'}),0);
 assert.equal(stock([{...base,name:'藕'}],{name:'lotus root',qty:1,unit:'pcs'}),1);
 assert.equal(stock([{...base,name:'dried shiitake mushroom'}],{name:'shiitake mushroom',qty:1,unit:'pcs'}),0);
 assert.notEqual(foodProductKey({...base,name:'藕'}),foodProductKey({...base,name:'lotus root'}));
 assert.equal(initial().batches.length,0);assert(ingredientIllustration('apple'));assert.deepEqual(ingredientIllustration('shiitake mushroom'),approvedCatalogueAsset('shiitake mushroom'));
});
test('artwork plan is exact, missing artwork cannot invoke an unapproved object store key',async()=>{
 const manifest=JSON.parse(readFileSync('docs/au-catalogue-artwork.json','utf8'));
 assert.equal(manifest.entries.length,auCatalogue.length);assert.deepEqual(manifest.entries.map((x:{name:string})=>x.name),auCatalogue.map(x=>x.name));
 assert.equal(manifest.total,401);assert.equal(manifest.existingReviewed,32);assert.equal(manifest.pending,369);assert.equal(manifest.existingReviewed+manifest.pending,manifest.total);
 assert.equal(manifest.entries.filter((x:{status:string})=>x.status==='existing-reviewed').length,32);
 const pending=manifest.entries.filter((x:{status:string})=>x.status==='pending-generation-and-hosting');
 assert.equal(new Set(pending.map((x:{objectKeyPrefix:string})=>x.objectKeyPrefix)).size,369);
 const count=Object.keys(reviewedCatalogueArt).length;
 assert(count===0||count===369,'registry is empty until all files have been independently verified');
 for(const item of pending){
  const art=approvedCatalogueAsset(item.name);
  if(!count){assert.equal(art,undefined);assert.equal(ingredientIllustration(item.name),undefined);}
  else{assert(art,item.name);assert.deepEqual(ingredientIllustration(item.name),art,item.name);assert(hostedCatalogueUrl(art.path));}
 }
 assert.equal(hostedCatalogueUrl('/catalogue-art/au/nonexistent/0000000000000000.webp'),undefined);
 assert.equal(hostedCatalogueUrl('https://malicious.invalid/image.webp'),undefined);
 let reads=0;const bucket={get:async()=>{reads++;return null}};
 const r=await catalogueArtResponse(new Request('https://example.invalid/catalogue-art/au/shiitake-mushroom/0000000000000000.webp'),{BUCKET:bucket});assert.equal(r.status,404);assert.equal(reads,0);
 assert.equal((await catalogueArtResponse(new Request('https://example.invalid/catalogue-art/au/shiitake-mushroom/0000000000000000.webp',{method:'PUT'}),{BUCKET:bucket})).status,405);
});
