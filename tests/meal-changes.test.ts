import test from 'node:test';import assert from 'node:assert/strict';
import {initial,localDate,dayOffset,validState,type Recipe,type Meal,type Batch} from '../src/model.ts';
import {purchaseGroceries,putMeal,addManualShopping,finishMeal} from '../src/business.ts';
import {changeMeal,demandDelta,alternatives} from '../src/mealChanges.ts';
const r:Recipe={id:'r',name:'Potatoes',region:'Original',time:10,servings:2,ingredients:[{name:'potato',qty:400,unit:'g'}],steps:['Boil'],emoji:''};
const other:Recipe={...r,id:'r2',name:'Carrots',ingredients:[{name:'carrot',qty:100,unit:'g'}]};
const recipes=[r,other],m=(id:string,date:string,slot:Meal['slot']='Dinner'):Meal=>({id,date,slot,recipeId:r.id,servings:2});
const state=()=>({...initial(),settings:{...initial().settings,country:'Australia',currency:'AUD'}});
test('move occupied slot swaps rather than dropping meal; unchanged manual shopping',()=>{
 let s=putMeal(putMeal(state(),m('a',localDate()),recipes),m('b',dayOffset(1)),recipes);s=addManualShopping(s,{name:'soap',qty:1,unit:'pcs'},recipes);
 const next=changeMeal(s,'a',{...m('a',dayOffset(1)),recipeId:other.id},recipes);
 assert.equal(s.meals[0].date,localDate());assert.equal(next.meals.find(m=>m.id==='b')?.date,localDate());assert.equal(next.meals.length,2);assert(next.shopping.some(x=>x.name==='soap'));assert.deepEqual(demandDelta(s,next,recipes).map(n=>[n.name,n.change]),[['potato',-400],['carrot',100]]);
});
test('cannot move completed meal or swap into cooked slot',()=>{
 const s={...state(),meals:[m('a',localDate()),{...m('b',dayOffset(1)),completedAt:localDate()}]};
 assert.throws(()=>changeMeal(s,'a',m('a',dayOffset(1)),recipes));assert.throws(()=>changeMeal(s,'b',m('b',localDate()),recipes));
});
test('actual feedback is optional, stored only after completed cook and validated',()=>{
 const batch:Batch={id:'a',name:'potato',unit:'g',qty:400,storage:'Pantry',date:'',label:'Unknown',paid:2,original:null,currency:'AUD',store:'',purchaseDate:localDate()};
 let s=purchaseGroceries(state(),[batch],recipes);assert.equal(alternatives(s,m('a',localDate()),recipes,'cost').length,0);
 s=finishMeal(s,r,r.ingredients,0,'cook',2,recipes,undefined,{like:'like',again:true,difficulty:'right',minutes:12});
 assert.equal(s.logs.at(-1)?.recipeId,'r');assert.equal(s.logs.at(-1)?.feedback?.minutes,12);assert(validState(s));assert(!validState({...s,logs:s.logs.map(l=>l.type==='Cook'?{...l,feedback:{like:'not-valid'}}:l)}));
});
