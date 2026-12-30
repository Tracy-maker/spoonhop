import {test} from 'node:test';
import assert from 'node:assert/strict';
import {foodCare,suggestedCheckDate} from '../src/storage.ts';
import {searchCatalogue,auCatalogue} from '../src/auCatalogue.ts';
import {validFoodSketch} from '../src/foodSketch.ts';
import {cuisineFamily,familyCounts,matchesCuisine} from '../src/cookbook.ts';
import {recipes} from '../src/recipes.ts';
import {initial,validWritableState,type Batch} from '../src/model.ts';
test('storage recommendations distinguish frozen, fresh, shelf-stable and opening',()=>{
 assert.equal(foodCare('potato').recommended,'Pantry');
 assert.equal(foodCare('cabbage').recommended,'Fridge');
 assert.equal(foodCare('dumplings').recommended,'Freezer');
 assert.equal(foodCare('soy sauce').recommended,'Pantry');
 assert.equal(foodCare('milk').recommended,'Fridge');
 assert.equal(foodCare('long life milk').recommended,'Pantry');
 assert.equal(foodCare('long life milk',true).recommended,'Fridge');
 assert.equal(foodCare('unknown custom food').recommended,undefined);
 assert.equal(suggestedCheckDate('milk','Fridge','2026-12-30','2026-12-31')?.date,'2026-12-31');
 assert.equal(suggestedCheckDate('milk','Fridge','2026-12-30','','2027-01-01')?.date,'2027-01-03');
 assert.equal(suggestedCheckDate('milk','Pantry','2026-12-30')?.date,'2026-12-30');
 assert.equal(suggestedCheckDate('unknown custom food','Fridge','2026-12-30'),null);
 assert(auCatalogue.every(e=>foodCare(e.name).source.startsWith('https://')));
 assert.equal(searchCatalogue('pot')[0].name,'potato');
 assert(searchCatalogue('long life').some(e=>e.name==='uht milk'));
});
test('personal sketch is bounded coordinate data; exact same old schema without sketch remains valid',()=>{
 const batch:Batch={id:'one',name:'custom',qty:1,unit:'pcs',storage:'Fridge',date:'',label:'Unknown',paid:null,original:null,currency:'AUD',store:'',purchaseDate:'2026-12-30'};
 const s={...initial(),batches:[batch]};assert(validWritableState(s));
 const sketch='3,9 12,99;8,2 7,4';assert(validFoodSketch(sketch));assert(validWritableState({...s,batches:[{...batch,sketch}]}));
 for(const v of ['<script>alert(1)</script>','100,99','data:image/png;base64,abc','1,2 '.repeat(400)]){assert(!validFoodSketch(v));assert(!validWritableState({...s,batches:[{...batch,sketch:v}]}))}
});

test('broad cuisine filters preserve the complete recipe set',()=>{assert.equal(familyCounts(recipes).reduce((n,[,c])=>n+c,0),recipes.length);assert.equal(cuisineFamily('Chinese · Sichuan'),'Chinese');assert.equal(cuisineFamily('Italian-inspired'),'Western');assert(recipes.filter(r=>matchesCuisine(r,'family:Western')).length>0);assert(recipes.filter(r=>matchesCuisine(r,'group:Japanese')).length>0)});
