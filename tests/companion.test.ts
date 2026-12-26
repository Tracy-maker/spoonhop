import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,localDate,dayOffset,type Batch,type Recipe,type Meal,type Log} from '../src/model.ts';
import {companionSuggestions,currentBudget,mealMissing,passport,proactiveNeeds,purchaseEstimate,recordedRecipe,replacementChanges} from '../src/companion.ts';

const date=localDate();
const egg:Recipe={id:'egg',name:'Egg breakfast',region:'Chinese · Home cooking',time:10,servings:2,ingredients:[{name:'egg',qty:2,unit:'pcs'}],steps:['Beat eggs','Cook until set'],emoji:''};
const tomatoes:Recipe={id:'tomato',name:'Tomato dish',region:'Italian',time:15,servings:2,ingredients:[{name:'tomato',qty:2,unit:'pcs'}],steps:['Chop','Cook'],emoji:''};
const rice:Recipe={id:'rice',name:'Rice dish',region:'Japanese',time:40,servings:2,ingredients:[{name:'rice',qty:100,unit:'g'}],steps:['Cook rice'],emoji:''};
const recipes=[egg,tomatoes,rice];
const batch=(id:string,name:string,qty:number,unit:Batch['unit']='pcs',overrides:Partial<Batch>={}):Batch=>({id,name,qty,unit,currency:'AUD',storage:'Fridge',date:'',label:'Unknown',paid:2,original:null,store:'Test',purchaseDate:date,...overrides});
const state=()=>({...initial(),settings:{...initial().settings,country:'Australia',currency:'AUD',household:2}});
const meal=(id:string,recipeId:string,slot:Meal['slot']='Lunch',day=date):Meal=>({id,date:day,slot,recipeId,servings:2});
const cooking=(name:string,overrides:Partial<Log>={}):Log=>({id:crypto.randomUUID(),date,type:'Cook',name,amount:null,currency:'AUD',...overrides});

test('15 minute suggestions only and stock mode excludes expired food and avoids aliased ingredients',()=>{
 const s={...state(),batches:[batch('e','eggs',2,'pcs',{date:dayOffset(-1),label:'Use by'}),batch('t','番茄',4,'pcs',{date:date,label:'Best before'}),batch('r','rice',1,'kg')]};
 assert.deepEqual(companionSuggestions(s,recipes,'quick',2).map(x=>x.recipe.id),['tomato','egg']);
 assert.deepEqual(companionSuggestions(s,recipes,'stock',2).map(x=>x.recipe.id),['tomato','rice']);
 const avoid={...s,settings:{...s.settings,allergens:'西红柿'}};
 assert.ok(companionSuggestions(avoid,recipes,'tonight',2).every(x=>x.recipe.id!=='tomato'));
 assert.equal(companionSuggestions(s,recipes,'stock',6).some(x=>x.recipe.id==='tomato'),false);
});

test('budget ranks no extra purchase first and estimates only same-currency historically recorded quantities',()=>{
 const s={...state(),batches:[batch('e','egg',2)],logs:[{id:'history',date,type:'Purchase' as const,name:'tomato',amount:5,currency:'AUD',items:[{name:'tomato',qty:5,unit:'pcs' as const}]},{id:'ricehistory',date,type:'Purchase' as const,name:'rice',amount:600,currency:'JPY',items:[{name:'rice',qty:1,unit:'kg' as const}]}]};
 const picks=companionSuggestions(s,recipes,'budget',2);
 assert.deepEqual(picks.map(x=>x.recipe.id),['egg','tomato','rice']);
 assert.deepEqual(picks.map(x=>x.purchase),[{amount:0,currency:'AUD',complete:true},{amount:2,currency:'AUD',complete:true},{amount:0,currency:'AUD',complete:false}]);
 const missing={name:'onion',qty:1,unit:'pcs' as const};
 assert.equal(purchaseEstimate(s,[missing]).complete,false);
 assert.equal(purchaseEstimate(s,[{name:'tomato',qty:1,unit:'kg'}]).complete,false);
 const budget={...s,settings:{...s.settings,groceryBudget:{currency:'AUD',amount:20}},logs:[...s.logs,{id:'unknown',date,type:'Purchase' as const,name:'onion',amount:null,currency:'AUD'}]};
 assert.deepEqual(currentBudget(budget),{currency:'AUD',remaining:15,complete:false});
});

test('today plan shortage respects chronological allocation and future use-by; preview preserves manual shopping',()=>{
 const earlier=meal('breakfast','egg','Breakfast'),later=meal('lunch','egg','Lunch'),future=meal('future','tomato','Dinner',dayOffset(2));
 const s={...state(),batches:[batch('e','egg',2),batch('t','tomato',2,'pcs',{date,label:'Use by'})],meals:[earlier,later,future],shopping:[{name:'egg',qty:1,unit:'pcs' as const,id:'manual',bought:false,source:'manual' as const}]};
 assert.deepEqual(mealMissing(s,recipes,earlier),[]);
 assert.deepEqual(mealMissing(s,recipes,later),[{name:'egg',qty:2,unit:'pcs'}]);
 assert.deepEqual(mealMissing(s,recipes,future),[{name:'tomato',qty:2,unit:'pcs'}]);
 const info=proactiveNeeds(s,recipes);assert.deepEqual(info.todayMissing.map(x=>x.meal.id),['lunch']);
 const before=JSON.stringify(s);
 assert.deepEqual(replacementChanges(s,recipes,later,tomatoes),[{name:'egg',unit:'pcs',before:1,after:0}]);
 // Lunch stock allocation is clear; later trip still needs its own tomatoes.
 assert.equal(companionSuggestions(s,recipes,'replace',2,later).find(x=>x.recipe.id==='tomato')?.missing.length,0);
 assert.equal(JSON.stringify(s),before);
});

test('passport uses real Cook logs only and separates saved future dishes and ambiguous history',()=>{
 const s={...state(),favorites:['egg','rice'],meals:[meal('next','rice')],logs:[
   cooking('Old egg title',{recipeId:'egg'}),
   cooking('Egg breakfast'),
   cooking('Unrecognised old meal'),
   {...cooking('Tomato',{recipeId:'tomato'}),type:'Purchase' as const}
 ]};
 const story=passport(s,recipes);
 assert.deepEqual(story.stamps.map(x=>({region:x.region,count:x.count,recipes:x.recipes})),[{region:'Chinese · Home cooking',count:2,recipes:['egg']}]);
 assert.deepEqual(story.wishlist.map(x=>x.id),['rice']);
 assert.equal(story.cooked.length,3);
 const ambiguous=[...recipes,{...egg,id:'egg-other',region:'Different'}];
 assert.equal(recordedRecipe(cooking(egg.name),s,ambiguous),undefined);
 assert.equal(recordedRecipe(cooking(egg.name,{recipeId:'deleted'}),s,recipes),undefined);
});

test('unavailable current recipe is visible rather than treated as zero shortage',()=>{
 const s={...state(),meals:[meal('unknown','missing')]};
 assert.deepEqual(proactiveNeeds(s,recipes).unavailableMeals.map(m=>m.id),['unknown']);
});

test('explicit personal feedback changes results and new cuisine is based on actual cooked recipe',()=>{
 const other={...egg,id:'other',name:'Other eggs',region:'Other'};const all=[egg,other];
 const s={...state(),batches:[batch('e','egg',2)],logs:[
 cooking(egg.name,{recipeId:egg.id,feedback:{like:'dislike',again:false,difficulty:'hard'}}),
 cooking(egg.name,{recipeId:other.id,feedback:{like:'like',again:true,difficulty:'right'}})
 ]};
 assert.equal(companionSuggestions(s,all,'easy',2)[0].recipe.id,other.id);
 assert.equal(companionSuggestions(s,all,'easy',2)[0].liked,true);
 assert.equal(companionSuggestions(s,all,'world',2).every(x=>!x.newCuisine),true);
});

test('quick mode respects recorded actual cooking duration without mislabelling recipe time',()=>{
 const s={...state(),logs:[cooking(egg.name,{recipeId:'egg',feedback:{like:'like',minutes:24}})]};
 assert.ok(!companionSuggestions(s,recipes,'quick',2).some(x=>x.recipe.id==='egg'));
 const pick=companionSuggestions(s,recipes,'tonight',2).find(x=>x.recipe.id==='egg');
 assert.equal(pick?.observedMinutes,24);
});
