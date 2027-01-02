import {base,combinedNeeds,fromBase,key,needIdentity,scaled,expired,type Batch,type Meal,type Need,type Recipe,type State} from './model.ts';
import {planAllocation} from './business.ts';
import {avoidedNames,recipeEligible,knownRecipeMinutes} from './recommendationPolicy.ts';
import {calendarWeek,civilAdd,createWeeklyBudgetEvaluator} from './weeklyFinance.ts';
import {monthlyGoal,monthBudgetStatus} from './monthlyBudget.ts';
import {estimateDatedNeeds,plannedDateInputs} from './datedFinance.ts';
import {createPurchaseEstimator} from './weeklyFinance.ts';
import {reviewedDefinition} from './reviewedRecipes.ts';
import {nutritionEstimate} from './nutrition.ts';

export const mealSlots=['Breakfast','Lunch','Dinner'] as const;
export type Slot=typeof mealSlots[number];
export type WeeklyGoal='balanced'|'budget'|'inventory'|'quick'|'explore';
export type WeekPreferences={date:string;servings:number;goal:WeeklyGoal;budget:number|null;maxMinutes?:number;avoid?:string;cuisines?:string[];allowRepeats?:boolean;replaceUnlocked?:boolean;preserveCells?:readonly string[];forcedRecipes?:Record<string,string>;reviewedAllergenRecipeIds?:readonly string[];slotOverrides?:Record<string,readonly Slot[]>;retainMealServings?:boolean;useSpecials?:boolean;basketPolicy?:'balanced'|'budget'|'pantry'};
// Explicit meal suitability of reviewed built-ins and grandfathered recipes.
// Never guess from a title, promote a snack, or classify a custom recipe.
const breakfast=new Set(['au','au-eggs','us','banana','global-omelet','cn-congee','eg','de','es']);
const mains=new Set(['ch-egg','ch-steamed','ch-stew','jp','kr','th','vn','in','me','it','mx','br','eg','cn-tofu','jp-rice','gr','tr','mor','au','us','it-pizza','global-omelet','cn-yu','jp-miso','id','sg','in-dal','es','pt','lb','et','pe','au-eggs','ng-beans','cn-pepper','jp-tofu','de-soup']);
function suitable(r:Recipe,slot:Slot,opts:WeekPreferences){
 const override=opts.slotOverrides&&Object.hasOwn(opts.slotOverrides,r.id)?opts.slotOverrides[r.id]:undefined;
 return override?override.includes(slot):reviewedDefinition(r)?.slots.includes(slot)??(slot==='Breakfast'?breakfast.has(r.id):mains.has(r.id));
}
export function usableRecipes(s:State,recipes:Recipe[],prefs:WeekPreferences,slot:Slot){
 const allergies=avoidedNames(s.settings.allergens),avoid=[...allergies,...avoidedNames(prefs.avoid||'')],confirmed=new Set(prefs.reviewedAllergenRecipeIds||[]);
 return recipes.filter(r=>recipeEligible(r,avoid)&&suitable(r,slot,prefs)&&(!allergies.length||confirmed.has(r.id))&&(!prefs.maxMinutes||(knownRecipeMinutes(r)??Infinity)<=prefs.maxMinutes)&&(!prefs.cuisines?.length||prefs.cuisines.some(c=>key(r.region)===key(c)||key(r.region).startsWith(key(c)+' · '))));
}
const same=(a:Need,b:Need)=>needIdentity(a)===needIdentity(b);
export function extraNeeds(before:readonly Need[],after:readonly Need[]){
 const prior=new Map(before.map(n=>[needIdentity(n),base(n.qty,n.unit)]));
 return after.flatMap(n=>{const qty=fromBase(Math.max(0,base(n.qty,n.unit)-(prior.get(needIdentity(n))||0)),n.unit);return qty>0.00001?[{...n,qty}]:[];});
}
type Allocation=ReturnType<typeof planAllocation>;
/** Weekly shortage must come from the same whole-plan date-aware allocation
 * as actual reservations and shopping. A later exact SKU can reserve before
 * an earlier generic need: a truncated week would incorrectly call it free. */
export function weekMissing(allocation:Allocation,start:string,end:string){
 return combinedNeeds(allocation.datedMissing.filter(x=>x.date>=start&&x.date<=end).map(x=>x.need));
}
export function reservationSnapshot(batches:readonly Batch[],allocation:Allocation,today:string){
 const reservedByBatch=new Map<string,number>();
 for(const a of allocation.allocations)reservedByBatch.set(a.batchId,(reservedByBatch.get(a.batchId)||0)+base(a.quantity,a.unit));
 return batches.map(b=>{
  const reserved=reservedByBatch.get(b.id)||0,actual=base(b.qty,b.unit),review=b.label==='Best before'&&!!b.date&&b.date<today,unsafe=expired(b,today);
  return {batchId:b.id,name:b.name,unit:b.unit,actual:b.qty,reserved:fromBase(reserved,b.unit),available:unsafe||review?0:fromBase(Math.max(0,actual-reserved),b.unit),reviewRequired:review,expired:unsafe};
 });
}
export type DecisionExplanation={stockFit:'full'|'partial'|'groceries';newUnknownPrices:boolean;wholePackForecast:boolean;moreDemandOutsideWeek:boolean;favourite:boolean;reviewedNutrition:boolean;newCuisine:boolean};
type Evaluation={allocation:Allocation;missing:Need[];budget:ReturnType<ReturnType<typeof createWeeklyBudgetEvaluator>>;outsideMissing:Need[]};
export type DecisionCandidate={meal:Meal;r:Recipe;evaluation:Evaluation;score:number;over:boolean;added:Need[];priceComparable:boolean;why:DecisionExplanation};
export const decisionLimits={candidateEvaluations:5000,workUnits:450000} as const;
/** One immutable local decision context for the weekly planner. Future
 * alternatives and baskets can use evaluate() without inventing stock,
 * cost, nutrition or another persistent state model. */
export function createDecisionEngine(s:State,recipes:Recipe[],prefs:WeekPreferences,today:string){
 const week=calendarWeek(prefs.date),forecast=createWeeklyBudgetEvaluator(s,prefs.date,prefs.budget,today,prefs.useSpecials);
 const eligible=new Map(mealSlots.map(slot=>[slot,usableRecipes(s,recipes,prefs,slot)]));
 const byId=new Map<string,Recipe>();for(const r of recipes)if(!byId.has(r.id))byId.set(r.id,r);
 const nutrition=new Map<string,ReturnType<typeof nutritionEstimate>>();
 const info=(r:Recipe)=>{if(!nutrition.has(r.id))nutrition.set(r.id,nutritionEstimate(r));return nutrition.get(r.id)||null;};
 const recentStart=civilAdd(today,-14),recent=new Set(s.logs.filter(l=>l.type==='Cook'&&l.date>=recentStart&&l.date<=today&&l.recipeId).map(l=>l.recipeId!));
 const favourites=new Set(s.favorites);
 const feedback=new Map<string,NonNullable<State['logs'][number]['feedback']>>();
 for(const log of [...s.logs].reverse().sort((a,b)=>b.date.localeCompare(a.date)))if(log.type==='Cook'&&log.date<=today&&log.recipeId&&log.feedback&&!feedback.has(log.recipeId))feedback.set(log.recipeId,log.feedback);
 const preferred=s.settings.cuisine==='Custom cuisine'?s.settings.customCuisine:s.settings.cuisine;
 const hasPreference=!!preferred&&preferred!=='Any cuisine'&&preferred!=='My preferences';
 const legacyMonth=s.settings.groceryBudget,month=week.start.slice(0,7),legacyComparable=!s.monthlyGoals?.length&&legacyMonth?.currency==='AUD'&&week.end.startsWith(month);
 const legacyRows=legacyComparable?s.logs.filter(l=>l.type==='Purchase'&&l.date.startsWith(month)&&l.date<=today&&l.currency==='AUD'):[];
 const legacyActual=legacyRows.reduce((n,l)=>n+(l.amount??0),0),legacyUnknown=legacyRows.filter(l=>l.amount===null).length;
 const monthlyContexts=[...new Set(week.days.map(d=>d.slice(0,7)))].filter(m=>monthlyGoal(s,m)?.amountCents!=null).map(m=>monthBudgetStatus(s,m,today));
 const monthlyEstimate=createPurchaseEstimator(s,today,prefs.useSpecials,week.start>today?week.start:today);
 const monthComparisons=(evaluation:Evaluation)=>{
  if(!monthlyContexts.length)return legacyComparable?[{month,currency:'AUD' as const,limit:legacyMonth!.amount,knownActual:legacyActual,unknownActual:legacyUnknown,projectedKnown:legacyActual+evaluation.budget.knownPlanned,complete:legacyUnknown===0&&evaluation.budget.unknownPlanned===0}]:[];
  const costs=estimateDatedNeeds(plannedDateInputs(s,evaluation.allocation,today),monthlyEstimate);
  return monthlyContexts.map(m=>{const inMonth=costs.filter(x=>x.date.startsWith(m.month)),planned=inMonth.reduce((n,x)=>n+x.knownCents,0);return {month:m.month,currency:'AUD' as const,limit:m.targetCents!/100,knownActual:m.knownActualCents/100,unknownActual:m.unknownActual,projectedKnown:(m.knownActualCents+planned)/100,complete:m.unknownActual===0&&!inMonth.some(x=>x.unknown)}});
 };
 let evaluations=0,work=0,limited=false;
 const evaluate=(meals:Meal[]):Evaluation=>{
  const allocation=planAllocation(meals,recipes,s.batches,today),missing=weekMissing(allocation,week.start,week.end);
  return {allocation,missing,budget:forecast(missing,s.monthlyGoals?.length?plannedDateInputs(s,allocation,today):undefined),outsideMissing:combinedNeeds(allocation.datedMissing.filter(x=>x.date<week.start||x.date>week.end).map(x=>x.need))};
 };
 const activeNeeds=(meals:Meal[])=>meals.reduce((n,m)=>n+(!m.completedAt&&!m.intent&&m.date>=today?(byId.get(m.recipeId)?.ingredients.length||0):0),0);
 // Deterministic admission before evaluating a whole slot's candidates, not
 // wall-clock time or silently truncating the input inventory. This makes
 // review/apply reproducible on different devices. Units are an explicit
 // conservative proxy for recurring ledger work, not measured real time.
 function admit(meals:Meal[],candidates:Recipe[]){
  if(!candidates.length)return true;
  const fixed=1+s.batches.length+activeNeeds(meals);const weight=candidates.reduce((n,r)=>n+fixed+r.ingredients.length,0);
  if(limited||evaluations+candidates.length>decisionLimits.candidateEvaluations||work+weight>decisionLimits.workUnits){limited=true;return false;}
  evaluations+=candidates.length;work+=weight;return true;
 }
 function rank(working:Meal[],current:Evaluation,choices:Recipe[],makeMeal:(r:Recipe)=>Meal,used:Set<string>){
  const inWeek=working.filter(m=>m.date>=week.start&&m.date<=week.end&&!m.intent);
  const priorRecipes=inWeek.flatMap(m=>byId.has(m.recipeId)?[byId.get(m.recipeId)!]:[]);
  const priorRegions=new Set(priorRecipes.map(r=>r.region));
  const priorGroups=new Set(priorRecipes.flatMap(r=>info(r)?.groups||[]));
  return choices.map(r=>{
   const meal=makeMeal(r),evaluation=evaluate([...working,meal]),finances=evaluation.budget;
   const added=extraNeeds(current.allocation.missing,evaluation.allocation.missing),needs=combinedNeeds(scaled(r,meal.servings));
   const addedWeek=extraNeeds(current.missing,evaluation.missing),outsideAdded=extraNeeds(current.outsideMissing,evaluation.outsideMissing);
   const stockRatio=Math.max(0,1-added.reduce((n,x)=>{const target=needs.find(y=>same(x,y));return n+(target?Math.min(1,base(x.qty,x.unit)/base(target.qty,target.unit)):1)},0)/Math.max(1,needs.length));
   const newUnknownCount=addedWeek.filter(n=>finances.lines.some(l=>same(n,l.need)&&l.amount===null)).length,newUnknown=newUnknownCount>0;
   const newGroups=addedWeek.filter(n=>!current.missing.some(old=>same(n,old))).length;
   const priceComparable=!newUnknown&&!outsideAdded.length;
   // A pack already forecast in the basket is not bought again just because
   // a later meal uses the remaining quantity. Unknown marginal prices are
   // not awarded a fictitious zero cost.
   const knownDelta=priceComparable?Math.max(0,finances.knownPlanned-current.budget.knownPlanned):null;
   const urgency=Math.max(0,evaluation.allocation.urgency-current.allocation.urgency),n=info(r),groups=n?.groups||[];
   const variety=prefs.goal==='balanced'?groups.length*5+groups.filter(g=>!priorGroups.has(g)).length*3+(n?.complete?17:0):prefs.goal==='budget'?groups.length*3+(n?.complete?10:0):0;
   const repeat=used.has(r.id),newCuisine=!priorRegions.has(r.region),over=prefs.budget!==null&&finances.knownTotal>prefs.budget;
   const monthOver=monthComparisons(evaluation).some(m=>m.projectedKnown>m.limit);
   const f=feedback.get(r.id),favourite=favourites.has(r.id)||f?.like==='like';
   const preference=hasPreference&&(key(r.region)===key(preferred)||key(r.region).startsWith(key(preferred)+' · '))?8:0;
   const fitWeight=prefs.goal==='inventory'?220:125;
   const pricePenalty=knownDelta===null?(prefs.goal==='budget'?18+newUnknownCount*4:8+newUnknownCount*2):knownDelta*(prefs.goal==='budget'?1.8:.08);
   // Basket policies share the exact allocator and cost evidence but give
   // distinct weights to price uncertainty, reusable packs and stock fit.
   // The ordinary weekly-planner priorities stay unchanged.
   const knownPart=Math.max(0,finances.knownPlanned-current.budget.knownPlanned);
   const surplusRatio=(e:Evaluation)=>e.budget.lines.reduce((n,l)=>n+(l.basis==='whole pack'&&l.buyQty>0?Math.max(0,l.buyQty-l.need.qty)/l.buyQty:0),0);
   const extraSurplus=prefs.basketPolicy?Math.max(0,surplusRatio(evaluation)-surplusRatio(current)):0;
   const basketScore=prefs.basketPolicy==='budget'?-(knownPart*10+newUnknownCount*28+newGroups*5+extraSurplus*7):prefs.basketPolicy==='pantry'?stockRatio*100-added.length*11+urgency*9-extraSurplus*5:prefs.basketPolicy==='balanced'?groups.length*10+(n?.complete?20:0)+groups.filter(g=>!priorGroups.has(g)).length*8-newUnknownCount*5-extraSurplus*5:0;
   const score=basketScore+variety+stockRatio*fitWeight+urgency*16+(newCuisine?(prefs.goal==='explore'?22:prefs.goal==='balanced'?6:0):0)+(favourite?8:0)+preference+(f?.again===true?6:f?.again===false?-16:0)+(f?.like==='dislike'?-25:0)
    -(repeat?45:0)-(recent.has(r.id)?15:0)-(knownRecipeMinutes(r)||30)*(prefs.goal==='quick'?1.5:.3)-(over?120:0)-(monthOver?25:0)-pricePenalty-Math.max(0,added.length-1)*4-newGroups*(prefs.goal==='inventory'?6:4)-outsideAdded.length*20;
   const why:DecisionExplanation={stockFit:stockRatio>=.999?'full':stockRatio>0?'partial':'groceries',newUnknownPrices:newUnknown,wholePackForecast:addedWeek.some(n=>finances.lines.some(l=>same(n,l.need)&&l.basis==='whole pack')),moreDemandOutsideWeek:outsideAdded.length>0,favourite,reviewedNutrition:!!n?.complete,newCuisine};
   return {meal,r,evaluation,score,over,added,priceComparable,why};
  }).sort((a,b)=>b.score-a.score||(a.r.id<b.r.id?-1:a.r.id>b.r.id?1:0));
 }
 function choose(candidates:DecisionCandidate[],forced:boolean){
  if(forced||prefs.goal!=='budget'||prefs.budget===null)return candidates[0];
  // Known overspend is not advertised as affordable. Already incurred
  // spending is not a reason to reject an additional stock-only meal.
  const feasible=candidates.filter(c=>!c.over||!c.added.length);
  return feasible.find(c=>c.evaluation.budget.complete)||feasible.find(c=>!c.added.length)||feasible[0]|| (s.monthlyGoals?.length?candidates[0]:undefined);
 }
 function summarize(final:Evaluation,meals:Meal[]){
  const months=monthComparisons(final);
  const planned=meals.filter(m=>m.date>=week.start&&m.date<=week.end&&!m.intent&&!!m.recipeId);
  const known=planned.flatMap(m=>byId.has(m.recipeId)?[byId.get(m.recipeId)!]:[]);
  const groups=[...new Set(known.flatMap(r=>info(r)?.groups||[]))].sort();
  return {algorithm:'bounded greedy v1' as const,candidateEvaluations:evaluations,workUnits:work,limitReached:limited,plannedMeals:planned.length,completeNutritionMeals:known.filter(r=>info(r)?.complete).length,groups,
   outsideWeekMissingGroups:final.outsideMissing.length,hasAllocatedStock:final.allocation.allocations.length>0,
   monthly:months.length===1?months[0]:null,months};
 }
 return {week,evaluate,eligible,rank,choose,admit,summarize};
}
