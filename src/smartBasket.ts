import {needIdentity,type Meal,type Recipe,type State} from './model.ts';
import {createAdaptiveDraft,applyAdaptiveDraft,isAdaptiveCurrent} from './adaptivePlan.ts';
import {calendarWeek,householdDate} from './weeklyFinance.ts';
export const basketModes=['balanced','budget','pantry'] as const;
export type BasketMode=typeof basketModes[number];
const goals={balanced:'balanced',budget:'budget',pantry:'inventory'} as const;
const keyOf=(m:Meal)=>m.date+'|'+m.slot;
export function comparableCoverage(original:Meal[],candidate:Meal[],date:string,today:string){
 const week=calendarWeek(date),scope=(rows:Meal[])=>rows.filter(m=>m.date>=today&&m.date>=week.start&&m.date<=week.end&&!m.completedAt&&!m.intent).map(m=>[keyOf(m),m.servings]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
 return JSON.stringify(scope(original))===JSON.stringify(scope(candidate));
}
function basketContext(s:State,date:string,useSpecials:boolean,today:string){
 const week=calendarWeek(date),active=s.meals.filter(m=>m.date>=today&&m.date>=week.start&&m.date<=week.end&&!m.completedAt&&!m.intent);
 if(!active.length)throw Error('Plan some remaining meals before comparing baskets.');
 return {date,today,useSpecials,week,activeMeals:active.length};
}
 // All candidates retain exact planned slots and portions, including locked
 // meals, and evaluate under one price policy. No empty slot is filled.
function createVariant(s:State,recipes:Recipe[],ctx:ReturnType<typeof basketContext>,mode:BasketMode){
 const {date,today,useSpecials,week}=ctx;
  const review=createAdaptiveDraft(s,recipes,date,{goal:goals[mode],fillOpen:false,retainMealServings:true,useSpecials,basketPolicy:mode,allowRepeats:false},today);
  const sameCoverage=comparableCoverage(s.meals,review.draft.meals,date,today);
  const original=review.original.budget,suggested=review.draft.budget;
  // Only compare complete grocery estimates at identical coverage and prices.
  // Known actual spending is not part of this change.
  const delta=sameCoverage&&original.unknownPlanned===0&&suggested.unknownPlanned===0?Math.round((suggested.knownPlanned-original.knownPlanned)*100)/100:null;
  const byRecipe=new Map(recipes.map(r=>[r.id,r]));
  const planned=review.draft.meals.filter(m=>m.date>=today&&m.date>=week.start&&m.date<=week.end&&!m.completedAt&&!m.intent);
  const packLines=suggested.lines.map(line=>({...line,mealUses:planned.filter(m=>byRecipe.get(m.recipeId)?.ingredients.some(n=>needIdentity(n)===needIdentity(line.need))).length,surplus:line.basis==='whole pack'?Math.max(0,Math.round((line.buyQty-line.need.qty)*100000)/100000):null}));
  const stock=review.draft.reservations.filter(r=>r.reserved>0);
  return {mode,review,sameCoverage,delta,packLines,stock,signature:JSON.stringify(review.draft.meals.filter(m=>m.date>=week.start&&m.date<=week.end).map(m=>[keyOf(m),m.recipeId,m.servings,m.intent||'']).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))))};
}
export function createSmartBaskets(s:State,recipes:Recipe[],date:string,useSpecials=false,today=householdDate(s.settings).date){
 const ctx=basketContext(s,date,useSpecials,today);return {...ctx,variants:basketModes.map(mode=>createVariant(s,recipes,ctx,mode))};
}
// Yield to the browser between each bounded option. No remote requests and
// no background regeneration on React renders.
export async function createSmartBasketsAsync(s:State,recipes:Recipe[],date:string,useSpecials=false,today=householdDate(s.settings).date){
 const ctx=basketContext(s,date,useSpecials,today),variants:ReturnType<typeof createVariant>[]=[];
 for(const mode of basketModes){await new Promise<void>(resolve=>setTimeout(resolve,0));variants.push(createVariant(s,recipes,ctx,mode));}
 return {...ctx,variants};
}
export type SmartBasketDraft=ReturnType<typeof createSmartBaskets>;
export function isBasketCurrent(s:State,recipes:Recipe[],basket:SmartBasketDraft,today=householdDate(s.settings).date){
 return basket.variants.length===3&&basket.variants.every(v=>isAdaptiveCurrent(s,recipes,v.review,today));
}
export function applySmartBasket(s:State,recipes:Recipe[],basket:SmartBasketDraft,mode:BasketMode,today=householdDate(s.settings).date){
 const choice=basket.variants.find(v=>v.mode===mode);
 if(!choice||!isBasketCurrent(s,recipes,basket,today)||!comparableCoverage(s.meals,choice.review.draft.meals,basket.date,today))throw Error('Your kitchen changed. Compare baskets again.');
 // Shared reviewed apply revalidates all inputs; no purchases are made.
 return applyAdaptiveDraft(s,recipes,choice.review,today);
}
