import {plannedWeekAdvice} from './monthlyFinance.ts';
import {setWeekBudget} from './monthlyBudget.ts';
import {type State,type Recipe,type Meal,uid,key,validCalendarDate} from './model.ts';
import {calendarWeek,householdDate} from './weeklyFinance.ts';
import {createDecisionEngine,mealSlots,reservationSnapshot,type DecisionExplanation,type Slot} from './decisionEngine.ts';
import {adaptivePreferences,createAdaptiveDraft,decisionStateSnapshot,samePlannedMeal,needDelta,type AdaptivePrefs} from './adaptivePlan.ts';
import {comparableCoverage} from './smartBasket.ts';
import {reconcileShopping} from './business.ts';
import {avoidedNames,recipeEligible,knownRecipeMinutes} from './recommendationPolicy.ts';
export const scenarioKinds=['budget','cuisine','household','schedule','pantry','balanced'] as const;
export type ScenarioKind=typeof scenarioKinds[number];
export type ScenarioInput=(
 |{kind:'budget';amount:number;saveBudget:boolean}
 |{kind:'cuisine';cuisines:string[]}
 |{kind:'household';people:number}
 |{kind:'schedule';day:string;slot:Slot;action:'dine-out'|'skip'|'home'|'quick';minutes?:number}
 |{kind:'pantry';start:string;end:string;fillOpen?:boolean}
 |{kind:'balanced'})&{keepCells?:readonly string[]};
const cellKey=(m:Pick<Meal,'date'|'slot'>)=>m.date+'|'+m.slot;
const scope=(m:Meal,week:ReturnType<typeof calendarWeek>,today:string)=>m.date>=today&&m.date>=week.start&&m.date<=week.end;
const protectedMeal=(m:Meal)=>!!(m.locked||m.completedAt||m.intent);
const rangeValid=(date:string,week:ReturnType<typeof calendarWeek>,today:string)=>!!date&&validCalendarDate(date)&&date>=today&&date>=week.start&&date<=week.end;
const cuisineMatch=(recipe:Recipe,cuisines:string[])=>cuisines.some(c=>key(recipe.region)===key(c)||key(recipe.region).startsWith(key(c)+' · '));
export function scenarioCuisineGroups(recipes:Recipe[]){
 const regions=[...new Set(recipes.map(r=>r.region).filter(r=>r&&r!=='Any cuisine'))].sort();
 const groups=[{name:'Chinese',cuisines:['Chinese']},{name:'Southeast Asian',cuisines:['Thai','Vietnamese','Malaysian','Singaporean','Indonesian','Filipino']}];
 return [...groups.filter(g=>recipes.some(r=>cuisineMatch(r,g.cuisines))),...regions.map(region=>({name:region,cuisines:[region]}))];
}
type ChangeReason='planner'|'portion'|'scheduled-out'|'scheduled-skip'|'scheduled-home'|'quick';
type ScenarioChange={key:string;date:string;slot:Slot;before?:Meal;after?:Meal;reason:ChangeReason;why?:DecisionExplanation};
export function createScenarioDraft(s:State,recipes:Recipe[],date:string,input:ScenarioInput,today=householdDate(s.settings).date){
 if(new Set(s.meals.map(cellKey)).size!==s.meals.length)throw Error('Two saved meals share a slot. Review your current plan first.');
 const week=calendarWeek(date);if(week.end<today)throw Error('Choose a current or future week.');
 const editable=s.meals.filter(m=>scope(m,week,today)&&!protectedMeal(m)),allCells=week.days.flatMap(day=>mealSlots.map(slot=>cellKey({date:day,slot})));
 const keep=[...new Set(input.keepCells||[])];if(keep.some(k=>!allCells.includes(k)))throw Error('Review retained meal cells for this week.');
 const originalEngine=createDecisionEngine(s,recipes,adaptivePreferences(s,date,{goal:'inventory'},recipes,today),today),origEval=originalEngine.evaluate(s.meals);
 const original={budget:origEval.budget,missing:origEval.missing,decision:originalEngine.summarize(origEval,s.meals),reservations:reservationSnapshot(s.batches,origEval.allocation,today)};
 let hypothetical:State=s,opts:AdaptivePrefs={goal:'inventory',fillOpen:false,retainMealServings:true,allowRepeats:false,preserveCells:keep},candidate:Meal[]=s.meals,runPlanner=true,reason:ChangeReason='planner',targetKey:string|undefined,unresolved:string[]=[],limited=false;
 let explicitTarget:Meal|undefined;
 const byRecipe=new Map(recipes.map(r=>[r.id,r]));
 switch(input.kind){
  case 'budget':{
   if(!Number.isFinite(input.amount)||input.amount<0||input.amount>1e9||typeof input.saveBudget!=='boolean')throw Error('Enter a valid AUD weekly budget.');
   hypothetical=setWeekBudget(s,date,input.amount,today);opts={...opts,goal:'budget',basketPolicy:'budget'};break;
  }
  case 'cuisine':{
   if(!Array.isArray(input.cuisines)||!input.cuisines.length||!input.cuisines.every(c=>typeof c==='string'&&c.trim().length>0)||!recipes.some(r=>cuisineMatch(r,input.cuisines)))throw Error('Choose a cuisine available in the recipe library.');
   opts={...opts,goal:'explore',cuisines:input.cuisines};break;
  }
  case 'household':{
   if(!Number.isInteger(input.people)||input.people<1||input.people>20)throw Error('Choose 1 to 20 people.');
   // Portion-only simulation preserves recipe choices and global household
   // settings. A restriction needing review is not silently scaled.
   runPlanner=false;reason='portion';const avoid=avoidedNames(s.settings.allergens);
   candidate=s.meals.map(m=>{
    if(!scope(m,week,today)||protectedMeal(m)||keep.includes(cellKey(m))||m.servings===input.people)return m;
    const r=byRecipe.get(m.recipeId);
    if(!r||avoid.length||!recipeEligible(r,avoid)){unresolved.push(cellKey(m));return m;}
    return {...m,servings:input.people};
   });break;
  }
  case 'schedule':{
   if(!rangeValid(input.day,week,today)||!mealSlots.includes(input.slot)||!['dine-out','skip','home','quick'].includes(input.action))throw Error('Choose a valid future meal slot in this week.');
   targetKey=cellKey({date:input.day,slot:input.slot});explicitTarget=s.meals.find(m=>cellKey(m)===targetKey);
   if(explicitTarget?.locked||explicitTarget?.completedAt)throw Error('That meal is locked or completed. Choose another slot.');
   if(input.action==='dine-out'||input.action==='skip'){
    const intent=input.action;if(explicitTarget?.intent===intent){runPlanner=false;candidate=s.meals;break;}const meal:Meal={id:explicitTarget?.id||'scenario-'+targetKey,date:input.day,slot:input.slot,recipeId:'',servings:explicitTarget?.servings||s.settings.household,intent};
    hypothetical={...s,meals:[...s.meals.filter(m=>cellKey(m)!==targetKey),meal]};
    reason=intent==='dine-out'?'scheduled-out':'scheduled-skip';
   }else{
    if(input.action==='home'&&explicitTarget&&!explicitTarget.intent)throw Error('This slot already has a home meal. Choose an open or eating-out slot.');
    if(input.action==='quick'&&(!Number.isInteger(input.minutes)||input.minutes!<1||input.minutes!>240))throw Error('Enter a cooking time from 1 to 240 minutes.');
    // Only the requested slot may change. Explicitly opening a skipped /
    // eating-out slot is reversible if no eligible home meal can be found.
    hypothetical={...s,meals:s.meals.filter(m=>cellKey(m)!==targetKey||!m.intent)};
    opts={...opts,fillOpen:true,preserveCells:allCells.filter(k=>k!==targetKey),...(input.action==='quick'?{goal:'quick' as const,maxMinutes:input.minutes}:{})};
    reason=input.action==='quick'?'quick':'scheduled-home';
   }break;
  }
  case 'pantry':{
   if(!rangeValid(input.start,week,today)||!rangeValid(input.end,week,today)||input.end<input.start)throw Error('Choose a valid pantry challenge date range within the selected week.');
   opts={...opts,fillOpen:!!input.fillOpen,basketPolicy:'pantry',preserveCells:[...keep,...allCells.filter(k=>k.slice(0,10)<input.start||k.slice(0,10)>input.end)]};break;
  }
  case 'balanced':opts={...opts,goal:'balanced',basketPolicy:'balanced'};break;
  default:throw Error('Choose a supported household scenario.');
 }
 const explanation=new Map<string,DecisionExplanation>();
 if(runPlanner){
  const review=createAdaptiveDraft(hypothetical,recipes,date,opts,today);limited=review.draft.decision.limitReached;candidate=review.draft.meals;
  for(const cell of review.draft.cells)if(cell.why)explanation.set(cellKey(cell),cell.why);
  if(input.kind==='schedule'&&(input.action==='home'||input.action==='quick')){
   const result=candidate.find(m=>cellKey(m)===targetKey);
   if(!result||result.intent||input.action==='quick'&&(!byRecipe.has(result.recipeId)||(knownRecipeMinutes(byRecipe.get(result.recipeId)!)??Infinity)>input.minutes!)){
    candidate=candidate.filter(m=>cellKey(m)!==targetKey);if(explicitTarget)candidate.push(explicitTarget);
    unresolved.push(targetKey!);
   }
  }
  if(input.kind==='cuisine')for(const m of editable){const r=byRecipe.get(candidate.find(n=>cellKey(n)===cellKey(m))?.recipeId||'');if(!r||!cuisineMatch(r,input.cuisines))unresolved.push(cellKey(m));}
 }
 const beforeMap=new Map(s.meals.map(m=>[cellKey(m),m])),afterMap=new Map(candidate.map(m=>[cellKey(m),m]));
 const changes:ScenarioChange[]=[...new Set([...beforeMap.keys(),...afterMap.keys()])].sort().flatMap(k=>{
  const old=beforeMap.get(k),next=afterMap.get(k);if(samePlannedMeal(old,next))return [];
  const m=next||old!;return [{key:k,date:m.date,slot:m.slot,before:old,after:next,reason:reason==='portion'||targetKey===k?reason:'planner',why:explanation.get(k)}];
 });
 const engine=createDecisionEngine(hypothetical,recipes,adaptivePreferences(hypothetical,date,opts,recipes,today),today),evalAfter=engine.evaluate(candidate);
 const proposed={budget:evalAfter.budget,missing:evalAfter.missing,decision:engine.summarize(evalAfter,candidate),reservations:reservationSnapshot(s.batches,evalAfter.allocation,today)};
 const sameCoverage=comparableCoverage(s.meals,candidate,date,today),knownDelta=original.budget.unknownPlanned===0&&proposed.budget.unknownPlanned===0&&sameCoverage?Math.round((proposed.budget.knownPlanned-original.budget.knownPlanned)*100)/100:null;
 const nextStock=new Map(proposed.reservations.map(r=>[r.batchId,r]));
 const stockChanges=original.reservations.flatMap(r=>{const next=nextStock.get(r.batchId);return next&&Math.abs(next.reserved-r.reserved)>0.00001?[{...r,nextReserved:next.reserved,nextAvailable:next.available}]:[]});
 const retainedProtected=s.meals.filter(m=>m.date>=week.start&&m.date<=week.end&&(m.locked||m.completedAt||m.intent||m.date<today)&&JSON.stringify(candidate.find(n=>cellKey(n)===cellKey(m)))===JSON.stringify(m)).length;
 const budgetTooHigh=proposed.budget.limit!==null&&proposed.budget.knownTotal>proposed.budget.limit;
 const budgetUncertain=!proposed.budget.complete;
 return {snapshot:decisionStateSnapshot(s,recipes,today),date,today,input:structuredClone(input),week,original,proposed,candidate,changes,stockChanges,missingChanges:needDelta(original.missing,proposed.missing),sameCoverage,knownDelta,limited,unresolved,retainedProtected,budgetTooHigh,budgetUncertain,mayApply:changes.length>0||input.kind==='budget'&&input.saveBudget&&plannedWeekAdvice(s,recipes,date,today).limit!==input.amount};
}
export type ScenarioDraft=ReturnType<typeof createScenarioDraft>;
export function isScenarioCurrent(s:State,recipes:Recipe[],review:ScenarioDraft,today=householdDate(s.settings).date){return review.snapshot===decisionStateSnapshot(s,recipes,today);}
export function applyScenarioDraft(s:State,recipes:Recipe[],review:ScenarioDraft,today=householdDate(s.settings).date):State{
 if(!isScenarioCurrent(s,recipes,review,today))throw Error('Your kitchen changed. Review the updated scenario before applying.');
 const verified=createScenarioDraft(s,recipes,review.date,review.input,today);
 if(!verified.mayApply||JSON.stringify(verified.candidate)!==JSON.stringify(review.candidate)||JSON.stringify(verified.changes)!==JSON.stringify(review.changes)||JSON.stringify(verified.proposed)!==JSON.stringify(review.proposed))throw Error('Nothing to apply or the preview changed. Review it again.');
 const original=new Map(s.meals.map(m=>[cellKey(m),m]));
 const next=verified.candidate.map(m=>{const prev=original.get(cellKey(m));return prev&&samePlannedMeal(prev,m)?prev:{...m,id:prev?.id||uid()};});
 // Only explicit schedule target may change a prior intent; all locks,
 // completed, past and other protected slots must be exactly retained.
 for(const old of s.meals){const now=next.find(m=>cellKey(m)===cellKey(old));const allowedIntent=review.input.kind==='schedule'&&old.date===review.input.day&&old.slot===review.input.slot&&!old.locked&&!old.completedAt;
  if((old.locked||old.completedAt||!scope(old,verified.week,today)||old.intent&&!allowedIntent)&&JSON.stringify(now)!==JSON.stringify(old))throw Error('Protected meal changed; apply refused.');
 }
 const budgeted=verified.input.kind==='budget'&&verified.input.saveBudget?setWeekBudget(s,review.date,verified.input.amount,today):s;
 return reconcileShopping({...budgeted,meals:next},recipes,today);
}
