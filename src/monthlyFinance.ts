import {base,fromBase,needIdentity,type Need,type Recipe,type State} from './model.ts';
import {calendarWeek,monthBounds} from './calendarFinance.ts';
import {planAllocation} from './business.ts';
import {createPurchaseEstimator} from './weeklyFinance.ts';
import {monthBudgetStatus,weekBudgetAdvice,apportionCents,centsToAUD} from './monthlyBudget.ts';
import {plannedDateInputs,estimateDatedNeeds} from './datedFinance.ts';
import {weeklyBudgetSnapshot} from './weeklyFinance.ts';
import {combinedNeeds} from './model.ts';
export {estimateDatedNeeds} from './datedFinance.ts';
export function datedPlannedFoodCosts(s:State,recipes:Recipe[],today:string){
 const allocated=planAllocation(s.meals,recipes,s.batches,today);
 return estimateDatedNeeds(plannedDateInputs(s,allocated,today),createPurchaseEstimator(s,today));
}
export function weeklyPlanFinancials(s:State,recipes:Recipe[],date:string,limit:number|null,today:string){
 const week=calendarWeek(date),allocation=planAllocation(s.meals,recipes,s.batches,today);
 const needs=combinedNeeds(allocation.datedMissing.filter(x=>x.date>=week.start&&x.date<=week.end).map(x=>x.need));
 return weeklyBudgetSnapshot(s,date,needs,limit,today,s.monthlyGoals?.length?plannedDateInputs(s,allocation,today):undefined);
}
export function monthlyFoodIntelligence(s:State,recipes:Recipe[],month:string,today:string,dated=datedPlannedFoodCosts(s,recipes,today)){
 const status=monthBudgetStatus(s,month,today),{bounds}=status,rows=dated.filter(r=>r.date>=today&&r.date>=bounds.start&&r.date<=bounds.end);
 let knownPlannedCents=0;const unknown=new Set<string>();for(const r of rows){knownPlannedCents+=r.knownCents;if(r.unknown)unknown.add(needIdentity(r.need))}
 const projectedKnownCents=status.knownActualCents+knownPlannedCents;
 const weeks=status.weeks.map(w=>{const entries=rows.filter(r=>r.date>=w.segmentStart&&r.date<=w.segmentEnd);return {...w,knownPlannedCents:entries.reduce((n,r)=>n+r.knownCents,0),unknownPlanned:new Set(entries.filter(r=>r.unknown).map(r=>needIdentity(r.need))).size}});
 // Reserve known future shopping before distributing the unallocated
 // remaining allowance. If already over the target, show the shortfall;
 // do not remove necessary meals or fabricate cheaper prices.
 const remaining=status.remainingCents;
 if(remaining!==null&&remaining>=knownPlannedCents){
  const flexible=apportionCents(remaining-knownPlannedCents,weeks.map(w=>w.remainingDays));
  for(const [i,w] of weeks.entries())if(w.remainingDays){w.remainingAdviceCents=w.knownPlannedCents+flexible[i];w.suggestedTotalCents=w.actualCents+w.remainingAdviceCents;}
 }
 return {...status,weeks,knownPlannedCents,unknownPlanned:unknown.size,projectedKnownCents,projectedBalanceCents:status.targetCents===null?null:status.targetCents-projectedKnownCents,complete:status.unknownActual===0&&unknown.size===0,forecastScope:'known planned grocery shopping only' as const};
}
/** One real plan allocation across all overlapping months. Partial goal
 * coverage exposes contributions without pretending to be a whole-week cap. */
export function plannedWeekAdvice(s:State,recipes:Recipe[],date:string,today:string){
 const base=weekBudgetAdvice(s,date,today);if(base.source==='legacy'&&!s.monthlyGoals?.length)return base;
 const dated=datedPlannedFoodCosts(s,recipes,today),segments=base.segments.map(x=>({...x,row:monthlyFoodIntelligence(s,recipes,x.month,today,dated).weeks.find(w=>w.start===base.week.start)!}));
 const suggestedCents=base.complete?segments.reduce((n,x)=>n+(x.row.suggestedTotalCents??0),0):null;
 const partialCents=segments.filter(x=>x.goal&&x.goal.amountCents!==null).reduce((n,x)=>n+(x.row.suggestedTotalCents??0),0);
 return {...base,segments,suggestedCents,partialCents,limit:base.override?base.limit:suggestedCents===null?null:centsToAUD(suggestedCents)};
}
