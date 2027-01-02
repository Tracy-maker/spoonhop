import {base,combinedNeeds,compatible,dayOffset,dimension,needIdentity,expired,fromBase,key,localDate,match,scaled,soon,type Log,type Meal,type Need,type Recipe,type State} from './model.ts';
import {monthBudgetStatus,monthlyGoal} from './monthlyBudget.ts';
import {planDemand} from './business.ts';
import {createPurchaseEstimator,householdDate} from './weeklyFinance.ts';
import {avoidedNames,recipeEligible,knownRecipeMinutes} from './recommendationPolicy.ts';

export type CompanionMode='tonight'|'quick'|'budget'|'stock'|'fresh'|'world'|'easy'|'replace';
export type PurchaseEstimate={amount:number;currency:string;complete:boolean};
export type Suggestion={recipe:Recipe;missing:Need[];servings:number;urgent:number;purchase:PurchaseEstimate;score:number;liked:boolean;newCuisine:boolean;observedMinutes?:number};
export type PlanChange={name:string;unit:Need['unit'];before:number;after:number};
export const foodGroup=needIdentity;
const rounded=(v:number)=>Math.round(v*100000)/100000;
const order={Breakfast:0,Lunch:1,Dinner:2};
function subtract(needs:Need[],covered:Need[]){
 return needs.map(n=>({...n,qty:rounded(Math.max(0,n.qty-fromBase(covered.filter(c=>foodGroup(c)===foodGroup(n)).reduce((v,c)=>v+base(c.qty,c.unit),0),n.unit)))})).filter(n=>n.qty>0.00001);
}

/** Legacy cooking logs may not have a recipe ID. Attribute only unambiguous
 * exact-name matches; don't invent where an old or deleted recipe comes from. */
export function recordedRecipe(log:Log,s:State,recipes:Recipe[]):Recipe|undefined{
 if(log.type!=='Cook')return undefined;
 if(log.recipeId)return recipes.find(r=>r.id===log.recipeId);
 const meal=s.meals.find(m=>m.completedAt&&(m.cookId===log.cookId&&!!log.cookId||m.id===log.mealId&&!!log.mealId));
 if(meal)return recipes.find(r=>r.id===meal.recipeId);
 const exact=recipes.filter(r=>r.name===log.name);
 return exact.length===1?exact[0]:undefined;
}

export function passport(s:State,recipes:Recipe[]){
 const cooked=[...s.logs].reverse().filter(l=>l.type==='Cook').map(log=>({log,recipe:recordedRecipe(log,s,recipes)})).sort((a,b)=>b.log.date.localeCompare(a.log.date));
 const stamps=new Map<string,{region:string;recipes:Set<string>;count:number;latest:string}>();
 for(const {log,recipe} of cooked){
  const region=recipe?.region.trim();
  if(log.quickMeal||recipe?.quick||!recipe||!region||key(region)==='any cuisine'||key(region)==='custom cuisine')continue;
  const entry=stamps.get(region)||{region,recipes:new Set<string>(),count:0,latest:log.date};entry.recipes.add(recipe.id);entry.count++;if(log.date>entry.latest)entry.latest=log.date;stamps.set(region,entry);
 }
 const cookedIds=new Set(cooked.flatMap(x=>x.recipe?[x.recipe.id]:[]));
 return {cooked,stamps:[...stamps.values()].sort((a,b)=>b.latest.localeCompare(a.latest)||a.region.localeCompare(b.region)).map(x=>({...x,recipes:[...x.recipes]})),
  favorites:recipes.filter(r=>s.favorites.includes(r.id)),wishlist:recipes.filter(r=>s.favorites.includes(r.id)&&!cookedIds.has(r.id))};
}

/** The budget is for next purchases, not the historical value of food already
 * bought. Never add other currencies or treat missing historical prices as zero. */
function projectedPurchase(s:State,missing:Need[],estimate:ReturnType<typeof createPurchaseEstimator>):PurchaseEstimate{
 const currency=s.settings.groceryBudget?.currency||s.settings.currency;let amount=0,complete=true;
 for(const n of combinedNeeds(missing)){
  const line=estimate(n);
  if(line.amount===null||currency!=='AUD'){complete=false;continue;}
  amount+=line.amount;
 }
 return {amount:rounded(amount),currency,complete};
}
export function purchaseEstimate(s:State,missing:Need[]):PurchaseEstimate{
 return projectedPurchase(s,missing,createPurchaseEstimator(s,householdDate(s.settings).date));
}

export function currentBudget(s:State){
 const date=householdDate(s.settings).date,goal=monthlyGoal(s,date.slice(0,7));
 if(goal){if(goal.amountCents===null)return null;const m=monthBudgetStatus(s,goal.month,date);return {currency:'AUD',remaining:m.remainingCents!/100,complete:m.unknownActual===0};}
 if(s.monthlyGoals?.length)return null;
 const b=s.settings.groceryBudget;if(!b)return null;
 const today=localDate(),rows=s.logs.filter(l=>l.type==='Purchase'&&l.date>=today.slice(0,7)+'-01'&&l.date<=today&&l.currency===b.currency);
 const known=rows.reduce((v,l)=>v+(l.amount??0),0);
 return {currency:b.currency,remaining:rounded(b.amount-known),complete:rows.every(l=>l.amount!==null)};
}

function mealBefore(x:Meal,m:Meal){return x.date<m.date||x.date===m.date&&order[x.slot]<order[m.slot];}
export function mealMissing(s:State,recipes:Recipe[],meal:Meal,recipe?:Recipe):Need[]{
 if(meal.completedAt||meal.date<localDate())return [];
 if(!recipe)recipe=recipes.find(r=>r.id===meal.recipeId);if(!recipe)return [];
 const prior=s.meals.filter(x=>x.id!==meal.id&&mealBefore(x,meal));
 return subtract(planDemand([...prior,{...meal,recipeId:recipe.id}],recipes,s.batches),planDemand(prior,recipes,s.batches));
}
function plannedShortage(s:State,recipes:Recipe[],meals:Meal[]):Need[]{
 const needs=planDemand(meals,recipes,s.batches);
 return subtract(needs,s.shopping.filter(item=>!item.bought&&item.source!=='plan'));
}

/** Compare changes only, preserving any manually added shopping needs. */
export function replacementChanges(s:State,recipes:Recipe[],meal:Meal,replacement:Recipe):PlanChange[]{
 const live=s.meals.find(x=>x.id===meal.id);
 if(!live||live.completedAt||live.date<localDate())return [];
 const before=plannedShortage(s,recipes,s.meals),after=plannedShortage(s,recipes,s.meals.map(x=>x.id===live.id?{...x,recipeId:replacement.id}:x));
 const groups=new Map<string,PlanChange>();
 for(const n of before){groups.set(foodGroup(n),{name:n.name,unit:n.unit,before:n.qty,after:0});}
 for(const n of after){const g=groups.get(foodGroup(n));if(g)g.after=rounded(fromBase(base(n.qty,n.unit),g.unit));else groups.set(foodGroup(n),{name:n.name,unit:n.unit,before:0,after:n.qty});}
 return [...groups.values()].filter(g=>Math.abs(g.before-g.after)>0.00001).sort((a,b)=>a.name.localeCompare(b.name));
}
function regionGroup(region:string){return region.split(' · ')[0].trim();}
export function companionSuggestions(s:State,recipes:Recipe[],mode:CompanionMode,servings:number,meal?:Meal,limit=3):Suggestion[]{
 const avoid=avoidedNames(s.settings.allergens);
 const preferred=s.settings.cuisine==='Custom cuisine'?s.settings.customCuisine:s.settings.cuisine;
 const recentTime=dayOffset(-7);
 const completed=passport(s,recipes).cooked;
 const recent=new Set(completed.filter(x=>x.log.date>=recentTime).flatMap(x=>x.recipe?[x.recipe.id]:[]));
 const regions=new Set(completed.flatMap(x=>x.recipe?[regionGroup(x.recipe.region)]:[]));
 const feedback=new Map<string,NonNullable<Log['feedback']>>();
 for(const {log,recipe} of completed)if(recipe&&log.feedback&&!feedback.has(recipe.id))feedback.set(recipe.id,log.feedback);
 const budget=currentBudget(s),estimate=createPurchaseEstimator(s,householdDate(s.settings).date);
 const ranked=recipes.filter(r=>recipeEligible(r,avoid)&&!(mode==='replace'&&meal?.recipeId===r.id))
  .filter(r=>mode==='quick'?knownRecipeMinutes(r)!==undefined&&r.time<=15&&(feedback.get(r.id)?.minutes??0)<=15:mode==='easy'?knownRecipeMinutes(r)!==undefined&&r.time<=25&&r.steps.length<=4&&combinedNeeds(r.ingredients).length<=5:mode==='world'?!!r.region.trim()&&!['any cuisine','custom cuisine'].includes(key(r.region)):true)
  .map(recipe=>{
   const m=match(s.batches,recipe,servings);
   const missing=mode==='replace'&&meal?mealMissing(s,recipes,meal,recipe):m.missing;
   const needs=combinedNeeds(scaled(recipe,servings)),urgent=mode==='replace'?0:m.urgency;
   const purchase=projectedPurchase(s,missing,estimate),f=feedback.get(recipe.id);
   const liked=f?.like==='like'||s.favorites.includes(recipe.id);
   const newCuisine=!regions.has(regionGroup(recipe.region));
   const preference=preferred&&preferred!=='Any cuisine'&&recipe.region.toLowerCase().includes(preferred.toLowerCase())?8:0;
   const fit=1-missing.length/Math.max(1,needs.length),freshness=urgent*18,repeat=recent.has(recipe.id)?10:0;
   const personal=Number(liked)*8+(f?.again===true?6:f?.again===false?-16:0)+(f?.like==='dislike'?-25:0)+(f?.difficulty==='hard'&&mode==='easy'?-10:0);
   const score=fit*100+freshness+preference-repeat+personal-(knownRecipeMinutes(recipe)??30)*.4-missing.length*7+(mode==='world'&&newCuisine?35:0);
   return {recipe,servings,missing,urgent,purchase,score,liked,newCuisine,observedMinutes:f?.minutes}
  }).filter(x=>mode==='stock'?!x.missing.length:mode==='fresh'?x.urgent>0:true);
 ranked.sort((a,b)=>{
  if(mode==='budget'){
   if((a.missing.length===0)!==(b.missing.length===0))return a.missing.length===0?-1:1;
   if(a.purchase.complete!==b.purchase.complete)return a.purchase.complete?-1:1;
   if(a.purchase.complete&&b.purchase.complete){
    const inside=(p:PurchaseEstimate)=>budget&&budget.complete&&p.currency===budget.currency?p.amount<=budget.remaining:true;
    if(inside(a.purchase)!==inside(b.purchase))return inside(a.purchase)?-1:1;
    if(a.purchase.amount!==b.purchase.amount)return a.purchase.amount-b.purchase.amount;
   }
  }
  return b.score-a.score||a.recipe.name.localeCompare(b.recipe.name)
 });
 return ranked.slice(0,limit);
}

export function proactiveNeeds(s:State,recipes:Recipe[]){
 const today=localDate();
 const needsCheck=s.batches.filter(b=>!expired(b)&&soon(b));
 const expiredBatches=s.batches.filter(b=>expired(b));
 const todaysMeals=s.meals.filter(m=>m.date===today&&!m.completedAt);
 const unavailableMeals=todaysMeals.filter(m=>!m.intent&&!recipes.some(r=>r.id===m.recipeId));
 const todayMissing=todaysMeals.flatMap(meal=>{
  const recipe=recipes.find(r=>r.id===meal.recipeId);if(!recipe)return [];
  const missing=mealMissing(s,recipes,meal,recipe);
  return missing.length?[{meal,recipe,missing}]:[];
 });
 return {needsCheck,expiredBatches,todayMissing,unavailableMeals,shopping:s.shopping.filter(x=>!x.bought)};
}
