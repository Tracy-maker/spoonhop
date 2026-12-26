import {planDemand,reconcileShopping} from './business.ts';
import {base,dimension,key,fromBase,localDate,match,estimatedCost,scaled,type State,type Meal,type Recipe,type Need} from './model.ts';
export function changeMeal(s:State,id:string,changes:Pick<Meal,'date'|'slot'|'recipeId'|'servings'>,recipes:Recipe[]):State {
 const old=s.meals.find(m=>m.id===id); if(!old||old.completedAt)throw Error('Only an uncompleted meal can be changed.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(changes.date)||changes.date<localDate()||!['Breakfast','Lunch','Dinner'].includes(changes.slot)||!Number.isInteger(changes.servings)||changes.servings<1||changes.servings>20||!recipes.some(r=>r.id===changes.recipeId))throw Error('Choose a valid future meal and serving count.');
 const target=s.meals.find(m=>m.id!==id&&m.date===changes.date&&m.slot===changes.slot);
 if(target?.completedAt)throw Error('A cooked meal cannot be moved or replaced.');
 // Swap dates/slots if occupied; preserve each recipe, serving count and id.
 return reconcileShopping({...s,meals:s.meals.map(m=>m.id===id?{...m,...changes}:m.id===target?.id?{...m,date:old.date,slot:old.slot}:m)},recipes);
}
export function demandDelta(before:State,after:State,recipes:Recipe[]):(Need&{change:number})[]{
 const a=planDemand(before.meals,recipes,before.batches),b=planDemand(after.meals,recipes,after.batches);
 const groups=new Map<string,Need&{change:number}>();
 for(const [list,sign] of [[a,-1],[b,1]] as const)for(const n of list){const group=key(n.name)+'|'+dimension(n.unit),old=groups.get(group);if(old)old.change+=sign*fromBase(base(n.qty,n.unit),old.unit);else groups.set(group,{...n,change:sign*n.qty})}
 return [...groups.values()].filter(n=>Math.abs(n.change)>0.00001).map(n=>({...n,change:Math.round(n.change*100000)/100000}));
}
export function alternatives(s:State,meal:Meal,recipes:Recipe[],mode:'stock'|'time'|'cost'){
 const avoid=s.settings.allergens.split(',').map(key).filter(Boolean);
 const local=s.settings.currency;
 const rows=recipes.filter(r=>r.id!==meal.recipeId&&!r.ingredients.some(n=>avoid.includes(key(n.name)))).map(r=>({r,m:match(s.batches,r,meal.servings),cost:estimatedCost(s.batches,scaled(r,meal.servings))}));
 if(mode==='time')return rows.filter(x=>x.r.time<=15).sort((a,b)=>a.r.time-b.r.time||a.m.missing.length-b.m.missing.length).slice(0,6);
 if(mode==='cost')return rows.filter(x=>!x.cost.unknown&&Object.keys(x.cost.totals).length===1&&local in x.cost.totals).sort((a,b)=>a.cost.totals[local]-b.cost.totals[local]).slice(0,6);
 return rows.sort((a,b)=>a.m.missing.length-b.m.missing.length||b.m.urgency-a.m.urgency||a.r.time-b.r.time).slice(0,6);
}
