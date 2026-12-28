import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,dayOffset,localDate,type Batch,type Recipe} from '../src/model.ts';
import {recommend} from '../src/recommend.ts';
import {companionSuggestions} from '../src/companion.ts';
import {makeQuickRecipe,quickCandidates} from '../src/food.ts';
import {avoidedNames,avoidsName,knownRecipeMinutes} from '../src/recommendationPolicy.ts';
import {substitutes} from '../src/substitutions.ts';
const fresh=(name:string,overrides:Partial<Batch>={}):Batch=>({id:name,name,qty:2,unit:'pcs',storage:'Fridge',date:'',label:'Unknown',paid:null,original:null,currency:'AUD',store:'',purchaseDate:localDate(),...overrides});
const quick=(name:string,overrides:Partial<Batch>={}):Batch=>fresh(name,{storage:'Freezer',unit:'pack',food:{category:'Frozen foods',processing:'Heat and eat',tags:[],preparation:{method:'Oven',instructions:'Follow the package.',confirmed:true}},...overrides});
const tomato:Recipe={id:'tomato',name:'Tomato dish',time:10,servings:2,region:'Italian',emoji:'',ingredients:[{name:'tomato',qty:2,unit:'pcs'}],steps:['Cook']};
const state=()=>({...initial(),settings:{...initial().settings,country:'Australia',currency:'AUD'}});
test('unknown-duration package snapshot is not a generic recipe or a timed recommendation',()=>{
 const b=quick('Frozen pizza'),s={...state(),batches:[b]},r=makeQuickRecipe(b,1);
 assert.equal(r.time,0);assert.equal(knownRecipeMinutes(r),undefined);
 for(const mode of ['tonight','quick','budget','stock','fresh','world','easy','replace'] as const)assert.ok(!companionSuggestions(s,[r,tomato],mode,2).some(x=>x.recipe.id===r.id),mode);
 assert.ok(!recommend(s,[r,tomato],2,'Taste the world').some(x=>x.id===r.id));
 assert.deepEqual(quickCandidates(s).map(x=>x.id),[b.id]);
});
test('actual urgency and preparation confirmation rank before illustration availability',()=>{
 const plain=quick('Unillustrated pizza',{label:'Use by',date:dayOffset(1)}),art=quick('Frozen dumplings'),expired=quick('Old',{label:'Use by',date:dayOffset(-1)}),s={...state(),batches:[art,plain,expired]};
 assert.equal(quickCandidates(s)[0].id,plain.id);
 assert.deepEqual(quickCandidates(s,{query:'dumplings'}).map(x=>x.id),[art.id]);
 assert.deepEqual(quickCandidates(s,{freshOnly:true}).map(x=>x.id),[plain.id]);
 assert.deepEqual(quickCandidates(s,{excludePackaged:true}),[]);
});
test('explicit food-name avoidance understands aliases and delimiters consistently',()=>{
 const s={...state(),settings:{...state().settings,allergens:'鸡蛋，西红柿；cheese'},batches:[fresh('tomato'),quick('Cheese pizza')]};
 assert.ok(avoidsName('cheese pizza',avoidedNames(s.settings.allergens)));
 assert.deepEqual(quickCandidates(s),[]);
 assert.deepEqual(recommend(s,[tomato],2,'Cook what I have'),[]);
 assert.deepEqual(companionSuggestions(s,[tomato],'tonight',2),[]);
 assert.deepEqual(substitutes({name:'spinach',qty:1,unit:'pcs'},'kale；bok choy'),[]);
});
