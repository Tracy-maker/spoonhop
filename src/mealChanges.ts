import {reconcileShopping} from './business.ts';
import {avoidedNames,recipeEligible,knownRecipeMinutes} from './recommendationPolicy.ts';
import {base,needIdentity,key,fromBase,localDate,match,estimatedCost,scaled,type State,type Meal,type Recipe,type Need} from './model.ts';
export function changeMeal(s:State,id:string,changes:Pick<Meal,'date'|'slot'|'recipeId'|'servings'>,recipes:Recipe[]):State {
 const old=s.meals.find(m=>m.id===id); if(!old||old.completedAt||old.locked||old.intent)throw Error('Only an unlocked, uncompleted recipe meal can be changed.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(changes.date)||changes.date<localDate()||!['Breakfast','Lunch','Dinner'].includes(changes.slot)||!Number.isInteger(changes.servings)||changes.servings<1||changes.servings>20||!recipes.some(r=>r.id===changes.recipeId))throw Error('Choose a valid future meal and serving count.');
 const target=s.meals.find(m=>m.id!==id&&m.date===changes.date&&m.slot===changes.slot);
 if(target?.completedAt||target?.locked||target?.intent)throw Error('A completed, locked or deliberately skipped meal cannot be moved or replaced.');
 // Swap dates/slots if occupied; preserve each recipe, serving count and id.
 return reconcileShopping({...s,meals:s.meals.map(m=>m.id===id?{...m,...changes}:m.id===target?.id?{...m,date:old.date,slot:old.slot}:m)},recipes);
}
export function demandDelta(before:State,after:State,recipes:Recipe[]):(Need&{change:number})[]{
 // Show the additional pending shopping quantities that will actually change,
 // not gross shortage before existing manual shopping coverage. Reconcile both
 // snapshots against the same local date; historical/bought rows remain intact.
 const today=localDate();
 const pending=(state:State)=>reconcileShopping(state,recipes,today).shopping.filter(i=>i.source==='plan'&&!i.bought);
 const groups=new Map<string,Need&{change:number}>();
 for(const [list,sign] of [[pending(before),-1],[pending(after),1]] as const)for(const n of list){
  const identity=needIdentity(n),old=groups.get(identity);
  if(old)old.change+=sign*fromBase(base(n.qty,n.unit),old.unit);
  else groups.set(identity,{name:n.name,qty:n.qty,unit:n.unit,...(n.productKey?{productKey:n.productKey}:{}),change:sign*n.qty});
 }
 return [...groups.values()].filter(n=>Math.abs(n.change)>0.00001).map(n=>({...n,change:Math.round(n.change*100000)/100000}));
}
export function alternatives(s:State,meal:Meal,recipes:Recipe[],mode:'stock'|'time'|'cost'){
 const avoid=avoidedNames(s.settings.allergens);
 const local=s.settings.currency;
 const rows=recipes.filter(r=>r.id!==meal.recipeId&&recipeEligible(r,avoid)).map(r=>({r,m:match(s.batches,r,meal.servings),cost:estimatedCost(s.batches,scaled(r,meal.servings))}));
 if(mode==='time')return rows.filter(x=>{const time=knownRecipeMinutes(x.r);return time!==undefined&&time<=15}).sort((a,b)=>a.r.time-b.r.time||a.m.missing.length-b.m.missing.length).slice(0,6);
 if(mode==='cost')return rows.filter(x=>!x.cost.unknown&&Object.keys(x.cost.totals).length===1&&local in x.cost.totals).sort((a,b)=>a.cost.totals[local]-b.cost.totals[local]).slice(0,6);
 return rows.sort((a,b)=>a.m.missing.length-b.m.missing.length||b.m.urgency-a.m.urgency||a.r.time-b.r.time).slice(0,6);
}
