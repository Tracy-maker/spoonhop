import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,localDate,type Need,type Recipe,type Meal,needIdentity} from '../src/model.ts';
import {addManualShopping,putMeal} from '../src/business.ts';
import {changeMeal,demandDelta} from '../src/mealChanges.ts';

const recipe=(id:string,ingredient:Need):Recipe=>({id,name:id,region:'Test',time:10,servings:1,ingredients:[ingredient],steps:['Prepare'],emoji:''});
const setup=(r:Recipe,replacement:Recipe,manual?:Need)=>{
 const recipes=[r,replacement];
 const meal:Meal={id:'m',date:localDate(),slot:'Dinner',recipeId:r.id,servings:1};
 const start=initial();
 const before=putMeal(manual?addManualShopping(start,manual,recipes):start,meal,recipes);
 const after=changeMeal(before,meal.id,{date:meal.date,slot:meal.slot,recipeId:replacement.id,servings:1},recipes);
 return {before,after,recipes,delta:demandDelta(before,after,recipes)};
};
const milk=(productKey?:string,qty=200,unit:Need['unit']='ml',name='Milk'):Need=>({name,qty,unit,...(productKey?{productKey}:{})});
const summary=(list:(Need&{change:number})[])=>list.map(i=>[i.productKey||i.name,i.change,i.unit]);
test('P0: replacing equal-name/equal-quantity products with distinct GTINs reports both actual shopping changes',()=>{
 const a='gtin:12345678',b='gtin:87654321';
 const {before,after,delta}=setup(recipe('a',milk(a)),recipe('b',milk(b)));
 assert.deepEqual(summary(delta),[[a,-200,'ml'],[b,200,'ml']]);
 assert.equal(before.shopping[0].productKey,a);
 assert.equal(after.shopping[0].productKey,b);
});
test('P0: same confirmed product with renamed label and compatible units does not invent procurement',()=>{
 const a='gtin:12345678';
 const {delta}=setup(recipe('a',milk(a,200)),recipe('b',milk(a,.2,'L','牛奶')));
 assert.deepEqual(delta,[]);
});
test('P0: same exact product adjusts quantity with compatible units in original display unit',()=>{
 const a='gtin:12345678';
 const {delta}=setup(recipe('a',milk(a,200)),recipe('b',milk(a,.5,'L','牛奶')));
 assert.deepEqual(summary(delta),[[a,300,'ml']]);
});
test('P0: distinct package specification keys and generic needs remain separate identities',()=>{
 const a='food:["milk","brand","Ready to eat",["bottle",250,"volume","250ml"]]';
 const b='food:["milk","brand","Ready to eat",["bottle",500,"volume","500ml"]]';
 const {delta}=setup(recipe('a',milk(a)),recipe('b',milk(b)));
 assert.deepEqual(summary(delta),[[a,-200,'ml'],[b,200,'ml']]);
 assert.notEqual(needIdentity(milk()),needIdentity(milk(a)));
 const generic=setup(recipe('a',milk(a)),recipe('b',milk()));
 assert.deepEqual(summary(generic.delta),[[a,-200,'ml'],['Milk',200,'ml']]);
});
test('P0: preview shows only actual planned purchase changes after manual shopping coverage',()=>{
 const a='gtin:12345678',b='gtin:87654321';
 const {before,after,delta}=setup(recipe('a',milk(a)),recipe('b',milk(b,400)),milk(b,300));
 assert.deepEqual(summary(delta),[[a,-200,'ml'],[b,100,'ml']]);
 assert.deepEqual(before.shopping.filter(i=>i.source==='manual'),after.shopping.filter(i=>i.source==='manual'));
 assert.equal(after.shopping.find(i=>i.source==='plan')?.qty,100);
});
