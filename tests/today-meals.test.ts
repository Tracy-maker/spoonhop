import {test} from 'node:test';
import assert from 'node:assert/strict';
import {todayMeals} from '../src/todayMeals.ts';
import {recipes} from '../src/recipes.ts';
import {initial,addBatch,type Recipe,type State} from '../src/model.ts';
import {putMeal} from '../src/business.ts';
const date='2030-01-07';
const base=()=>{const s=initial();s.settings={...s.settings,country:'Australia',city:'Melbourne',currency:'AUD',language:'English',household:2};return s};
function add(s:State,name:string,qty:number,unit:'g'|'pcs'|'ml',label:'Unknown'|'Use by'='Unknown',expiry=''){return addBatch(s,{id:'today-'+name,name,qty,unit,storage:'Fridge',date:expiry,label,paid:null,original:null,currency:'AUD',purchaseDate:date})}
test('Today menu treats saved meal, intentional eating out and a general idea honestly',()=>{
 let s=base();s=putMeal(s,{id:'saved',date,slot:'Breakfast',recipeId:'au-eggs',servings:2,locked:true},recipes);s={...s,meals:[...s.meals,{id:'out',date,slot:'Lunch',recipeId:'',servings:2,intent:'dine-out'}]};
 const snapshot=JSON.stringify(s),menu=todayMeals(s,recipes,date);assert.equal(menu.length,3);assert.equal(menu[0].meal?.id,'saved');assert.equal(menu[0].suggested,false);assert.equal(menu[1].meal?.intent,'dine-out');assert.equal(menu[2].basis,'general');assert(menu[2].recipe);assert(menu[2].missing?.length);assert.equal(JSON.stringify(s),snapshot);
});
test('Empty kitchen gives three distinct meal ideas with all listed needs missing, without saving',()=>{
 const s=base(),before=JSON.stringify(s),menu=todayMeals(s,recipes,date);
 assert.equal(menu.length,3);assert(menu.every(m=>m.suggested&&m.basis==='general'&&m.recipe&&m.missing?.length===m.recipe.ingredients.length));assert.equal(new Set(menu.map(m=>m.recipe?.id)).size,3);assert.equal(JSON.stringify(s),before);
});
test('Today suggestions use unreserved current inventory; uncertain or expired stock never presented as usable',()=>{
 let s=base();s=add(s,'oats',400,'g');s=add(s,'milk',600,'ml');s=add(s,'apple',400,'g');s=add(s,'yogurt',300,'g');const before=JSON.stringify(s);const menu=todayMeals(s,recipes,date);
 assert(menu[0].suggested&&menu[0].recipe&&menu[0].basis==='stock');assert.equal(menu[0].meal,undefined);assert.equal(JSON.stringify(s),before);
 const noMatch=add(base(),'unknown kitchen item',1,'pcs');assert(todayMeals(noMatch,recipes,date).every(x=>x.suggested&&x.basis==='general'));
 const unsafe=add(base(),'oats',400,'g','Use by','2030-01-06');assert(todayMeals(unsafe,recipes,date).every(x=>x.suggested&&x.basis==='general'));
 const allergen={...s,settings:{...s.settings,allergens:'milk'}};assert(todayMeals(allergen,recipes,date).every(x=>!x.suggested));
});
test('The saved plan reserves stock before Today can suggest another meal',()=>{
 let s=add(base(),'egg',2,'pcs');s=putMeal(s,{id:'saved',date,slot:'Breakfast',recipeId:'au-eggs',servings:2,locked:true},recipes);
 const before=JSON.stringify(s),menu=todayMeals(s,recipes,date);assert.equal(menu[0].meal?.id,'saved');assert(menu.slice(1).every(x=>x.suggested&&x.basis==='general'));assert.equal(JSON.stringify(s),before);
});
test('Three ideas share stock conservatively and never count the same batch twice',()=>{
 const one=(id:string):Recipe=>({id,name:id,region:'Australian',time:10,servings:2,emoji:'',ingredients:[{name:'egg',qty:2,unit:'pcs'}],steps:['Cook']});
 const s=add(base(),'egg',2,'pcs'),menu=todayMeals(s,['au','au-eggs','ch-egg','ch-stew'].map(one),date);
 assert.equal(menu.filter(m=>m.basis==='stock').length,1);assert.equal(menu.filter(m=>m.basis==='general').length,2);assert.equal(menu.find(m=>m.basis==='stock')?.missing?.length,0);
});
test('Prefer selected cuisine where suitable, but use safe general ideas for remaining slots',()=>{
 const s=base();s.settings.cuisine='Japanese';const menu=todayMeals(s,recipes,date);
 assert(menu.every(m=>m.recipe));assert(menu.some(m=>m.recipe?.region.startsWith('Japanese')));assert.equal(s.meals.length,0);
});
