import {localDate,uid,type Batch,type Meal,type Need,type Recipe,type State} from './model.ts';
import {setWeekBudget} from './monthlyBudget.ts';
import {plannedWeekAdvice} from './monthlyFinance.ts';
import {planAllocation,reconcileShopping} from './business.ts';
import {avoidedNames} from './recommendationPolicy.ts';
import {householdDate,weeklyBudgetSnapshot} from './weeklyFinance.ts';
import {createDecisionEngine,mealSlots,weekMissing,reservationSnapshot,type Slot,type WeekPreferences,type DecisionExplanation} from './decisionEngine.ts';
export {mealSlots,usableRecipes} from './decisionEngine.ts';
export type {Slot,WeeklyGoal,WeekPreferences} from './decisionEngine.ts';

export type DraftCell={date:string;slot:Slot;status:'past'|'retained'|'suggested'|'open';meal?:Meal;reason?:string;why?:DecisionExplanation};
export type WeekDraft={preferences:WeekPreferences;today:string;fingerprint:string;cells:DraftCell[];meals:Meal[];missing:Need[];budget:ReturnType<typeof weeklyBudgetSnapshot>;reservations:ReturnType<typeof reservationView>;notes:string[];decision:ReturnType<ReturnType<typeof createDecisionEngine>['summarize']>};
const cellKey=(m:Pick<Meal,'date'|'slot'>)=>m.date+'|'+m.slot;
function planFingerprint(s:State,recipes:Recipe[],today:string){return JSON.stringify([today,s.batches,s.meals,s.logs,s.shopping,s.settings,s.favorites,recipes.map(r=>[r.id,r.name,r.servings,r.ingredients,r.time,r.region,r.steps,r.quick])]);}
export function missingForWeek(s:State,meals:Meal[],recipes:Recipe[],start:string,end:string,today:string){
 return weekMissing(planAllocation(meals,recipes,s.batches,today),start,end);
}
export function reservationView(batches:Batch[],meals:Meal[],recipes:Recipe[],today=localDate()){
 return reservationSnapshot(batches,planAllocation(meals,recipes,batches,today),today);
}
export function createWeekDraft(s:State,recipes:Recipe[],prefs:WeekPreferences,today=householdDate(s.settings).date):WeekDraft{
 if(!Number.isInteger(prefs.servings)||prefs.servings<1||prefs.servings>20||prefs.budget!==null&&(!Number.isFinite(prefs.budget)||prefs.budget<0)||prefs.maxMinutes!==undefined&&(!Number.isFinite(prefs.maxMinutes)||prefs.maxMinutes<=0))throw Error('Check household size and weekly budget.');
 const engine=createDecisionEngine(s,recipes,prefs,today),week=engine.week,cellList:DraftCell[]=[],notes:string[]=[];
 const existing=new Map(s.meals.map(m=>[cellKey(m),m]));if(existing.size!==s.meals.length)throw Error('Two saved meals share a time slot. Review your existing plan before regenerating.');
 // Reserve future existing meals, including other weeks. Keep completed,
 // locked, past or explicitly not replacing rows. Existing open/unlocked
 // cells with no alternative remain unchanged rather than being erased.
 const protectedMeal=(m:Meal)=>m.date<today||m.date<week.start||m.date>week.end||!!m.completedAt||!!m.locked||!!m.intent||!!prefs.preserveCells?.includes(cellKey(m))||!prefs.replaceUnlocked;
 let working=s.meals.filter(protectedMeal),current=engine.evaluate(working);
 const used=new Set(working.filter(m=>m.date>=week.start&&m.date<=week.end).map(m=>m.recipeId));
 for(const date of week.days)for(const slot of mealSlots){const old=existing.get(cellKey({date,slot}));
  if(date<today){cellList.push({date,slot,status:'past',meal:old});continue;}
  if(prefs.preserveCells?.includes(cellKey({date,slot}))&&!old){cellList.push({date,slot,status:'open',reason:'Kept open by you.'});continue;}
  if(old&&protectedMeal(old)){cellList.push({date,slot,status:'retained',meal:old});continue;}
  const forceKey=cellKey({date,slot}),forced=prefs.forcedRecipes&&Object.hasOwn(prefs.forcedRecipes,forceKey)?prefs.forcedRecipes[forceKey]:undefined;
  const eligible=(engine.eligible.get(slot)||[]).filter(r=>forced?r.id===forced:prefs.allowRepeats||!used.has(r.id));
  const admitted=engine.admit(working,eligible);
  const candidates=admitted?engine.rank(working,current,eligible,r=>({id:old?.id||`draft-${date}-${slot}`,date,slot,recipeId:r.id,servings:prefs.retainMealServings&&old?old.servings:prefs.servings}),used):[];
  const choice=engine.choose(candidates,!!forced);
  if(!choice){
   if(old){working.push(old);used.add(old.recipeId);current=engine.evaluate(working);}
   cellList.push({date,slot,status:old?'retained':'open',meal:old,reason:!admitted?'Automatic planning paused at its work limit. Arrange remaining meals manually.':avoidedNames(s.settings.allergens).length&&!prefs.reviewedAllergenRecipeIds?.length?'Allergen review required before automatic suggestions.':'No suitable recipe within your preferences or known budget.'});continue;
  }
  working.push(choice.meal);current=choice.evaluation;used.add(choice.r.id);cellList.push({date,slot,status:'suggested',meal:choice.meal,why:choice.why});

 }
 const {missing,budget,allocation}=current,decision=engine.summarize(current,working);
 if(decision.limitReached)notes.push('Automatic planning paused at its work limit; remaining meals can be arranged manually.');
 if(!budget.complete)notes.push('Prices are incomplete; known totals are not a complete cost forecast.');if(prefs.budget!==null&&budget.knownTotal>prefs.budget)notes.push('The known projected cost exceeds your weekly budget. Review before applying.');if(cellList.some(c=>c.status==='open'))notes.push('Some meals remain open because no suitable recipe was found.');notes.push('Food-group variety is general guidance, not a personalised nutrition assessment. Some legacy recipes lack complete composition and portion information; review food labels and allergens.');
 return {preferences:structuredClone(prefs),today,fingerprint:planFingerprint(s,recipes,today),cells:cellList,meals:working,missing,budget,reservations:reservationSnapshot(s.batches,allocation,today),notes,decision};
}
/** Recompute against the latest kitchen and reject stale reviewed drafts. A
 * successful apply changes only the plan and derived shopping, not batches,
 * purchase history or the monthly budget. */
export function applyWeekDraft(s:State,recipes:Recipe[],draft:WeekDraft,today=householdDate(s.settings).date):State{
 if(draft.today!==today||draft.fingerprint!==planFingerprint(s,recipes,today))throw Error('Your kitchen changed. Review a new draft before applying.');
 const original=new Map(s.meals.map(m=>[cellKey(m),m]));let next=[...s.meals];const recomputed=createWeekDraft(s,recipes,draft.preferences,today);
 // Do not trust manipulated draft cells; compare choices exactly.
 if(JSON.stringify(recomputed.cells)!==JSON.stringify(draft.cells))throw Error('The week draft changed. Review it again.');
 for(const cell of recomputed.cells){if(cell.status!=='suggested'||!cell.meal)continue;const old=original.get(cellKey(cell.meal));if(old&&(old.locked||old.completedAt||old.intent||!draft.preferences.replaceUnlocked))throw Error('A protected meal cannot be replaced.');
  next=next.filter(m=>cellKey(m)!==cellKey(cell.meal!));next.push({...cell.meal,id:old?.id||uid()});}
 const baseline=plannedWeekAdvice(s,recipes,draft.preferences.date,today).limit;
 const budgeted=draft.preferences.budget!==baseline&&(draft.preferences.budget!==null||s.monthlyGoals?.length)?setWeekBudget(s,draft.preferences.date,draft.preferences.budget,today):s;
 return reconcileShopping({...budgeted,meals:next},recipes,today);
}
