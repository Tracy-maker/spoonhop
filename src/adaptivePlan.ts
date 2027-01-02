import {effectiveWeekBudget} from './monthlyBudget.ts';
import {plannedWeekAdvice} from './monthlyFinance.ts';
import {base,fromBase,needIdentity,type Meal,type Need,type Recipe,type State} from './model.ts';
import {createDecisionEngine,reservationSnapshot,mealSlots,type WeekPreferences} from './decisionEngine.ts';
import {applyWeekDraft,createWeekDraft} from './weeklyPlanner.ts';
import {calendarWeek,civilAdd,householdDate} from './weeklyFinance.ts';
import {avoidedNames,recipeEligible} from './recommendationPolicy.ts';
const cellKey=(m:Pick<Meal,'date'|'slot'>)=>m.date+'|'+m.slot;
export const decisionStateSnapshot=(s:State,recipes:Recipe[],today:string)=>JSON.stringify([today,s,recipes]);
export const samePlannedMeal=(a:Meal|undefined,b:Meal|undefined)=>a?.recipeId===b?.recipeId&&a?.servings===b?.servings&&a?.intent===b?.intent;
export type AdaptiveReason='stock'|'budget'|'household'|'preference'|'schedule'|'general';
export type AdaptivePrefs=Pick<WeekPreferences,'goal'|'maxMinutes'|'avoid'|'cuisines'|'allowRepeats'|'preserveCells'|'forcedRecipes'|'retainMealServings'|'useSpecials'|'basketPolicy'>&{fillOpen?:boolean};
export function adaptivePreferences(s:State,date:string,opts:AdaptivePrefs,recipes?:Recipe[],today=householdDate(s.settings).date):WeekPreferences{
 const {fillOpen,...choices}=opts,existing=new Set(s.meals.map(cellKey));
 const blanks=fillOpen?[]:calendarWeek(date).days.flatMap(day=>mealSlots.map(slot=>cellKey({date:day,slot}))).filter(k=>!existing.has(k));
 return {...choices,preserveCells:[...new Set([...(choices.preserveCells||[]),...blanks])],date,servings:s.settings.household,budget:recipes?plannedWeekAdvice(s,recipes,date,today).limit:effectiveWeekBudget(s,date,today),replaceUnlocked:true};
}
/** Cheap current-state signals, not a claim of causality. Only the explicit
 * review action runs candidate generation. No background writes or requests. */
export function adaptiveSignals(s:State,recipes:Recipe[],date:string,today=householdDate(s.settings).date){
 const prefs=adaptivePreferences(s,date,{goal:'inventory'},recipes,today),engine=createDecisionEngine(s,recipes,prefs,today);
 const active=s.meals.filter(m=>m.date>=today&&m.date>=engine.week.start&&m.date<=engine.week.end&&!m.completedAt&&!m.intent);
 const editable=active.filter(m=>!m.locked),byId=new Map(recipes.map(r=>[r.id,r]));
 const assessment=engine.evaluate(s.meals),missing=assessment.missing.length,why:AdaptiveReason[]=[];
 if(missing||s.logs.some(l=>l.date>=civilAdd(today,-7)&&l.date<=today&&['Purchase','Use','Waste','Cook','Adjust'].includes(l.type)))why.push('stock');
 if(prefs.budget!==null&&assessment.budget.knownTotal>prefs.budget)why.push('budget');
 if(editable.some(m=>m.servings!==prefs.servings))why.push('household');
 if(avoidedNames(s.settings.allergens).length||editable.some(m=>!byId.has(m.recipeId)||!recipeEligible(byId.get(m.recipeId)!,avoidedNames(s.settings.allergens))))why.push('preference');
 if(s.meals.some(m=>m.date>=today&&m.date>=engine.week.start&&m.date<=engine.week.end&&m.intent))why.push('schedule');
 return {editable:editable.length,active:active.length,missing,why,available:engine.week.end>=today};
}
export function needDelta(before:Need[],after:Need[]){
 const a=new Map(before.map(n=>[needIdentity(n),n])),b=new Map(after.map(n=>[needIdentity(n),n]));
 return [...new Set([...a.keys(),...b.keys()])].flatMap(id=>{
  const old=a.get(id),next=b.get(id),n=next||old!;
  const from=old?fromBase(base(old.qty,old.unit),n.unit):0,to=next?fromBase(base(next.qty,next.unit),n.unit):0;
  return Math.abs(from-to)>0.00001?[{id,need:n,from:Math.round(from*100000)/100000,to:Math.round(to*100000)/100000}]:[];
 });
}
export function createAdaptiveDraft(s:State,recipes:Recipe[],date:string,opts:AdaptivePrefs,today=householdDate(s.settings).date){
 const prefs=adaptivePreferences(s,date,opts,recipes,today),engine=createDecisionEngine(s,recipes,prefs,today);
 const original=engine.evaluate(s.meals);
 const draft=createWeekDraft(s,recipes,prefs,today);
 const originalDecision=engine.summarize(original,s.meals);
 const before=new Map(s.meals.map(m=>[cellKey(m),m]));
 const changes=draft.cells.flatMap(c=>{
   const old=before.get(cellKey(c));
   return c.status==='suggested'&&c.meal&&!samePlannedMeal(old,c.meal)?[{date:c.date,slot:c.slot,before:old,after:c.meal,why:c.why}]:[];
 });
 const prior=reservationSnapshot(s.batches,original.allocation,today),next=new Map(draft.reservations.map(r=>[r.batchId,r]));
 const stockChanges=prior.flatMap(r=>{const other=next.get(r.batchId);return other&&Math.abs(r.reserved-other.reserved)>0.00001?[{...r,nextReserved:other.reserved,nextAvailable:other.available}]:[]});
 const knownCostDelta=original.budget.complete&&draft.budget.complete?Math.round((draft.budget.knownPlanned-original.budget.knownPlanned)*100)/100:null;
 return {snapshot:decisionStateSnapshot(s,recipes,today),date,today,opts:structuredClone(opts),draft,changes,stockChanges,missingChanges:needDelta(original.missing,draft.missing),
  original:{budget:original.budget,missing:original.missing,decision:originalDecision},knownCostDelta};
}
export type AdaptiveDraft=ReturnType<typeof createAdaptiveDraft>;
export function isAdaptiveCurrent(s:State,recipes:Recipe[],d:AdaptiveDraft,today=householdDate(s.settings).date){return d.snapshot===decisionStateSnapshot(s,recipes,today);}
/** Fail closed when any input changes. Decisions are recomputed by the shared
 * planner. Keep an unchanged meal entry byte-for-byte (including IDs). */
export function applyAdaptiveDraft(s:State,recipes:Recipe[],d:AdaptiveDraft,today=householdDate(s.settings).date):State{
 if(!isAdaptiveCurrent(s,recipes,d,today))throw Error('Your kitchen changed. Review the updated plan before applying.');
 const reviewed=createAdaptiveDraft(s,recipes,d.date,d.opts,today);
 if(JSON.stringify(reviewed.draft.cells)!==JSON.stringify(d.draft.cells)||JSON.stringify(reviewed.changes)!==JSON.stringify(d.changes)||!reviewed.changes.length)throw Error('Nothing to apply or the preview changed. Review it again.');
 const next=applyWeekDraft(s,recipes,reviewed.draft,today);
 const original=new Map(s.meals.map(m=>[cellKey(m),m]));
 return {...next,version:s.version,settings:s.settings,weeklyFoodOverrides:s.weeklyFoodOverrides,meals:next.meals.map(m=>{const old=original.get(cellKey(m));return old&&samePlannedMeal(old,m)?old:m;})};
}
