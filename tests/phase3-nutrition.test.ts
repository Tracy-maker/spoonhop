import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import data from '../src/data/afcd/release3.json' with {type:'json'};
import {catalogueEntry} from '../src/auCatalogue.ts';
import {recipes} from '../src/recipes.ts';
import {reviewedDefinition,reviewedRecipeCount} from '../src/reviewedRecipes.ts';
import {nutritionEstimate,recipeIngredientSignals} from '../src/nutrition.ts';
import {recipeName,recipeSteps} from '../src/i18n.ts';
import {avoidedNames,recipeEligible} from '../src/recommendationPolicy.ts';
import {initial,addBatch,scaled,type Recipe} from '../src/model.ts';
import {createWeekDraft,applyWeekDraft,usableRecipes} from '../src/weeklyPlanner.ts';

test('AFCD released subset has explicit exact food identity, basis, source key and legal notices',()=>{
 assert.equal(Object.keys(data).length,79);
 for(const row of Object.values(data)){assert.equal(catalogueEntry(row.foodId)?.name,row.foodId);assert.match(row.key,/^F\d{6}$/);assert(['g','ml'].includes(row.basis));assert(row.ediblePortionPercent!==null&&row.ediblePortionPercent>0&&row.ediblePortionPercent<=100);assert(row.analysedPortion);assert(row.derivation);for(const n of Object.values(row.nutrients))assert(n===null||Number.isFinite(n)&&n>=0);}
 assert.equal(data.rice.key,'F007682');assert.equal(data.cookedrice.key,'F007661');assert.notEqual(data.rice.foodId,data.cookedrice.foodId);assert.equal(data.egg.ediblePortionPercent,87);assert.equal(data.milk.basis,'ml');
 const notice=readFileSync('public/afcd-notice.txt','utf8');assert.match(notice,/Food Standards Australia New Zealand/);assert.match(notice,/ShareAlike/);assert.match(notice,/Limitation of Data Statement/);
});
test('all new recipes have original explicit slots, measured weights, English and Chinese steps, no guessed legacy estimates',()=>{
 assert.equal(recipes.length,150);assert.equal(reviewedRecipeCount,100);assert.equal(new Set(recipes.map(r=>r.id)).size,recipes.length);
 for(const r of recipes){const d=reviewedDefinition(r);if(!d){assert.equal(nutritionEstimate(r),null);continue;}assert(d.slots.length>0);assert(r.ingredients.length>=3);assert(r.ingredients.every(n=>n.qty>0&&['g','ml'].includes(n.unit)));assert(r.steps.length>=3);assert.equal(recipeSteps('中文',r).length,r.steps.length);assert.match(recipeName('中文',r),/\p{Script=Han}/u);assert(nutritionEstimate(r)?.complete);assert.equal(r.emoji,'');}
 const r=recipes.find(r=>r.id==='p3-apple-porridge')!;assert.equal(nutritionEstimate({...r,ingredients:[...r.ingredients,{name:'apple',qty:7,unit:'pcs'}]}),null);assert.equal(nutritionEstimate({...r,id:'custom-copy'}),null);
 const n=nutritionEstimate(r,4)!;assert.equal(n.perServing.energyKJ,1569.8);assert.equal(n.perServing.proteinG,13.93);assert.equal(n.total.energyKJ,6279.2);assert(n.groups.includes('fruit'));assert(n.groups.includes('dairy'));assert.equal(n.items[1].reference.basis,'ml');
});
test('known ingredient signals improve explicit avoid filtering but never certify allergy safety',()=>{
 const peanut=recipes.find(r=>r.id==='p3-banana-oats')!,tofu=recipes.find(r=>r.id==='p3-japanese-tofu-bowl')!,oats=recipes.find(r=>r.id==='p3-apple-porridge')!;
 assert(recipeIngredientSignals(peanut)?.includes('peanut'));assert(!recipeEligible(peanut,avoidedNames('peanut')));assert(!recipeEligible(tofu,avoidedNames('soy')));assert(!recipeEligible(oats,avoidedNames('dairy')));assert(!recipeEligible(oats,avoidedNames('gluten')));
 const soba=recipes.find(r=>r.id==='p3b-soba-prawn')!,tahini=recipes.find(r=>r.id==='p3b-tahini-chickpea')!,walnut=recipes.find(r=>r.id==='p3b-apple-walnut-toast')||recipes.find(r=>r.id==='p3c-baked-millet-apple')!;
 assert(!recipeEligible(soba,avoidedNames('shellfish')));assert(!recipeEligible(soba,avoidedNames('gluten')));assert(!recipeEligible(tahini,avoidedNames('sesame')));assert(!recipeEligible(walnut,avoidedNames('tree nuts')));
 const s=initial();s.settings.allergens='prawn';
 assert.equal(usableRecipes(s,recipes,{date:'2030-01-07',servings:2,budget:null,goal:'balanced'},'Breakfast').length,0);
});
test('reviewed recipe candidates participate in weeks and preserve original inventory/history/budget',()=>{
 let s=initial();s.settings={...s.settings,country:'Australia',city:'Melbourne',currency:'AUD',groceryBudget:{currency:'AUD',amount:500}};
 s=addBatch(s,{id:'oats',name:'oats',qty:2000,unit:'g',storage:'Pantry',date:'',label:'Unknown',paid:8,original:null,currency:'AUD',store:'Synthetic',purchaseDate:'2030-01-01'});
 const today='2030-01-07',prefs={date:today,servings:2,budget:100,goal:'balanced' as const};
 const choices=usableRecipes(s,recipes,prefs,'Breakfast');assert(choices.some(r=>r.id==='p3-apple-porridge'));assert(!choices.some(r=>r.id==='p3-chicken-bokchoy'));
 const d=createWeekDraft(s,recipes,prefs,today);assert.equal(d.cells.filter(c=>c.status==='suggested').length,21);assert.equal(new Set(d.cells.map(c=>c.meal?.recipeId)).size,21);assert(d.cells.some(c=>c.meal?.recipeId.startsWith('p3-')));
 const after=applyWeekDraft(s,recipes,d,today);assert.deepEqual(after.batches,s.batches);assert.deepEqual(after.logs,s.logs);assert.deepEqual(after.settings.groceryBudget,s.settings.groceryBudget);assert.equal(after.settings.weeklyGroceryBudget?.amount,100);assert(after.shopping.some(x=>x.source==='plan'));
});
