import {allocateInventory,combinedNeeds,scaled,type Recipe,type State} from './model.ts';
import {planAllocation} from './business.ts';
import {avoidedNames,recipeEligible,knownRecipeMinutes} from './recommendationPolicy.ts';
import {createPurchaseEstimator,calendarWeek} from './weeklyFinance.ts';
import {usableRecipes,mealSlots} from './weeklyPlanner.ts';
import {nutritionEstimate} from './nutrition.ts';
import {reviewedDefinition} from './reviewedRecipes.ts';
import {cuisineGroup,matchesCuisine} from './cookbook.ts';

export type MealTheme='everyday'|'healthy'|'budget'|'quick'|'vegetarian';
export const themes:MealTheme[]=['everyday','healthy','budget','quick','vegetarian'];
const meatTokens=new Set(['chicken','leanmince','salmon','tuna','pork','kidney','barramundi','mackerel','prawn']);
export function vegetarianIngredients(r:Recipe){const d=reviewedDefinition(r);return !!d&&d.inputs.every(([token])=>!meatTokens.has(token));}
export function discoveryRecipes(s:State,recipes:Recipe[],today:string,theme:MealTheme,group?:string){
 // This is a browse catalogue, not an allergy-safe recommendation. Eligibility
 // excludes explicitly named allergens, but ingredients and packaged labels
 // still require review, especially unknown/legacy ingredients.
 const avoid=avoidedNames(s.settings.allergens),noAllergens={...s,settings:{...s.settings,allergens:''}};
 const slotIds=mealSlots.map(slot=>new Set(usableRecipes(noAllergens,recipes,{date:today,servings:s.settings.household,goal:'balanced',budget:null},slot).map(r=>r.id)));
 const eligible=new Set(slotIds.flatMap(ids=>[...ids]));
 const remaining=planAllocation(s.meals,recipes,s.batches,today).batches,estimate=createPurchaseEstimator(s,today);
 const pref=s.settings.cuisine==='Custom cuisine'?s.settings.customCuisine:s.settings.cuisine;
 const hasPreference=!!pref&&pref!=='Any cuisine'&&pref!=='My preferences';
 const sorted=recipes.filter(r=>eligible.has(r.id)&&recipeEligible(r,avoid)&&(!group||matchesCuisine(r,'group:'+group))).filter(r=>{
   if(theme==='healthy'){const n=nutritionEstimate(r);return !!n&&n.groups.length>=3}
   if(theme==='quick')return (knownRecipeMinutes(r)??Infinity)<=20;
   if(theme==='vegetarian')return vegetarianIngredients(r);
   return true;
 }).map(r=>{
   const needs=combinedNeeds(scaled(r,s.settings.household)),alloc=allocateInventory(remaining,needs,today,'plan');
   const lines=alloc.missing.map(estimate);
   const allPricesKnown=lines.every(l=>l.amount!==null),known=lines.reduce((a,l)=>a+(l.amount??0),0),groups=nutritionEstimate(r)?.groups.length??0;
   const fit=needs.length-alloc.missing.length,prepared=knownRecipeMinutes(r)??Infinity;
   return {recipe:r,fit,known,allPricesKnown,missing:alloc.missing.length,groups,prepared,preferred:hasPreference&&matchesCuisine(r,pref),reviewed:!!reviewedDefinition(r)};
 }).sort((a,b)=>{
   if(theme==='budget')return Number(b.allPricesKnown)-Number(a.allPricesKnown)||(a.allPricesKnown&&b.allPricesKnown?a.known-b.known:0)||b.fit-a.fit||a.missing-b.missing||a.prepared-b.prepared||a.recipe.id.localeCompare(b.recipe.id);
   if(theme==='healthy')return b.groups-a.groups||b.fit-a.fit||Number(b.preferred)-Number(a.preferred)||a.prepared-b.prepared||a.recipe.id.localeCompare(b.recipe.id);
   if(theme==='quick')return a.prepared-b.prepared||b.fit-a.fit||Number(b.preferred)-Number(a.preferred)||a.recipe.id.localeCompare(b.recipe.id);
   return b.fit-a.fit||Number(b.preferred)-Number(a.preferred)||Number(b.reviewed)-Number(a.reviewed)||a.prepared-b.prepared||a.recipe.id.localeCompare(b.recipe.id);
 });
 const first:typeof sorted=[];for(const ids of slotIds){const pick=sorted.find(row=>ids.has(row.recipe.id)&&!first.includes(row));if(pick)first.push(pick);}
 return [...first,...sorted.filter(row=>!first.includes(row))];
}
export function weeklyCuisine(recipes:Recipe[],today:string){
 const groups=[...new Set(recipes.filter(r=>!r.quick&&reviewedDefinition(r)).map(r=>cuisineGroup(r.region)))].filter(g=>g!=='Any cuisine').sort();
 return groups.length?groups[Math.floor(Date.parse(calendarWeek(today).start+'T12:00:00Z')/604800000)%groups.length]:undefined;
}
