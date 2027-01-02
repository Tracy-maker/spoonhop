import {calendarWeek,monthBounds,monthOffset} from './calendarFinance.ts';
import {scopedFoodActual} from './finance.ts';
import {validCalendarDate,validWritableState,type FoodBudgetScope,type MonthlyFoodGoal,type State} from './model.ts';
export const centsToAUD=(n:number)=>n/100;
export const toCents=(n:number)=>{if(!Number.isFinite(n)||n<0||n>1e9)throw Error('Enter a valid AUD amount.');return Math.round(n*100)};
export function monthlyGoal(s:State,month:string):MonthlyFoodGoal|undefined{return s.monthlyGoals?.find(m=>m.month===month)}
export function previousMonthlyGoal(s:State,month:string){return monthlyGoal(s,monthOffset(month,-1))}
export function monthPromptNeeded(s:State,month:string){return !monthlyGoal(s,month)}
/** Exact largest-remainder apportionment in integer cents across civil day counts, tie earliest. */
export function apportionCents(total:number,counts:readonly number[]){
 if(!Number.isSafeInteger(total)||total<0||counts.some(c=>!Number.isInteger(c)||c<0))throw Error('Invalid budget allocation.');
 const n=counts.reduce((a,b)=>a+b,0);if(!n)return counts.map(()=>0);
 const den=BigInt(n),parts=counts.map((c,i)=>{const product=BigInt(total)*BigInt(c);return {i,cents:Number(product/den),remainder:Number(product%den)}});
 let left=total-parts.reduce((a,p)=>a+p.cents,0);for(const p of [...parts].sort((a,b)=>b.remainder-a.remainder||a.i-b.i))if(left>0&&counts[p.i]>0){p.cents++;left--;}
 return parts.map(p=>p.cents);
}
export function saveMonthlyGoal(s:State,goal:MonthlyFoodGoal,today:string):State{
 if(!validCalendarDate(today)||!today||goal.month!==today.slice(0,7))throw Error('Only the current month can be edited.');
 const weeklyFoodOverrides=goal.amountCents===null&&s.weeklyFoodOverrides?s.weeklyFoodOverrides.filter(w=>calendarWeek(w.start).end<today||!calendarWeek(w.start).days.some(d=>d.startsWith(goal.month))):s.weeklyFoodOverrides;
 const next:State={...s,version:2,...(weeklyFoodOverrides?{weeklyFoodOverrides}:{}),monthlyGoals:[...(s.monthlyGoals||[]).filter(x=>x.month!==goal.month),{...goal,updatedOn:today}].sort((a,b)=>a.month.localeCompare(b.month)),settings:goal.decision==='saved'?{...s.settings,household:goal.household,cuisine:goal.cuisine||'Any cuisine'}:s.settings};
 if(!validWritableState(next))throw Error('Check the monthly goal and household information.');return next;
}
export function skipMonthlyGoal(s:State,today:string):State{
 return saveMonthlyGoal(s,{month:today.slice(0,7),amountCents:null,household:s.settings.household,cuisine:s.settings.cuisine,scope:'groceries',decision:'skipped',updatedOn:today},today)
}
export function monthBudgetStatus(s:State,month:string,today:string){
 const bounds=monthBounds(month),goal=monthlyGoal(s,month);
 const scope:FoodBudgetScope=goal?.scope||'groceries',target=goal?.amountCents??null;
 const to=today<bounds.end?today:bounds.end;
 const actual=scopedFoodActual(s.logs,s.foodExpenses||[],bounds.start,to,scope);
 const groups=new Map<string,string[]>();for(const day of bounds.days){const w=calendarWeek(day).start;const list=groups.get(w)||[];list.push(day);groups.set(w,list)}
 const groupRows=[...groups.entries()],initial=target===null?groupRows.map(()=>null):apportionCents(target,groupRows.map(([,d])=>d.length));
 const remaining=target===null?null:target-actual.cents;
 const futureDays=groupRows.map(([,days])=>days.filter(d=>d>=today).length);
 const future=remaining===null?groupRows.map(()=>null):apportionCents(Math.max(0,remaining),futureDays);
 const weeks=groupRows.map(([start,days],i)=>{
  const recorded=scopedFoodActual(s.logs,s.foodExpenses||[],days[0],days.at(-1)!<today?days.at(-1)!:today,scope);
  return {start,segmentStart:days[0],segmentEnd:days.at(-1)!,days:days.length,remainingDays:futureDays[i],initialCents:initial[i],actualCents:recorded.cents,unknownActual:recorded.unknown,foreign:recorded.foreign,remainingAdviceCents:future[i],suggestedTotalCents:future[i]===null?null:futureDays[i]?recorded.cents+future[i]!:initial[i]};
 });
 return {month,bounds,goal,scope,targetCents:target,knownActualCents:actual.cents,unknownActual:actual.unknown,foreign:actual.foreign,actualCount:actual.count,remainingCents:remaining,weeks,report:actual.report};
}
/** Cross-month overlap counted only for its own month's days and scope. A
 * missing target in either segment cannot masquerade as a full week limit. */
export function weekBudgetAdvice(s:State,date:string,today:string){
 const week=calendarWeek(date),months=[...new Set(week.days.map(d=>d.slice(0,7)))],segments=months.map(month=>({month,goal:monthlyGoal(s,month),row:monthBudgetStatus(s,month,today).weeks.find(w=>w.start===week.start)!})),override=s.weeklyFoodOverrides?.find(w=>w.start===week.start);
 const complete=segments.every(x=>x.goal&&x.goal.amountCents!==null),hasMonthly=segments.some(x=>!!x.goal)||!!s.monthlyGoals?.length;
 const suggestedCents=complete?segments.reduce((a,x)=>a+(x.row.suggestedTotalCents??0),0):null,partialCents=segments.filter(x=>x.goal?.amountCents!==null&&x.goal).reduce((n,x)=>n+(x.row.suggestedTotalCents??0),0);
 const limit=override?override.amountCents===null?null:centsToAUD(override.amountCents):hasMonthly?suggestedCents===null?null:centsToAUD(suggestedCents):s.settings.weeklyGroceryBudget?.amount??null;
 return {week,segments,complete,partialCents,suggestedCents,limit,override,source:override?'override' as const:hasMonthly?'monthly' as const:'legacy' as const};
}
export function effectiveWeekBudget(s:State,date:string,today:string){return weekBudgetAdvice(s,date,today).limit}
export function setWeekBudget(s:State,date:string,amount:number|null,today:string):State{
 // Preserve existing v1 weekly setting when month intelligence not yet used.
 if(!s.monthlyGoals?.length&&!s.weeklyFoodOverrides?.length)return {...s,settings:{...s.settings,weeklyGroceryBudget:amount===null?undefined:{currency:'AUD',amount:Math.round(amount*100)/100}}};
 const start=calendarWeek(date).start;const next:State={...s,version:2,weeklyFoodOverrides:[...(s.weeklyFoodOverrides||[]).filter(w=>w.start!==start),{start,amountCents:amount===null?null:toCents(amount)}].sort((a,b)=>a.start.localeCompare(b.start))};if(!validWritableState(next))throw Error('Check the weekly advice.');return next;
}
export function clearWeekOverride(s:State,date:string):State{return {...s,weeklyFoodOverrides:(s.weeklyFoodOverrides||[]).filter(w=>w.start!==calendarWeek(date).start)}}
export function actualForWeek(s:State,date:string,today:string){
 const week=calendarWeek(date),months=[...new Set(week.days.map(d=>d.slice(0,7)))];let cents=0,unknown=0,foreign=0;
 for(const m of months){const days=week.days.filter(d=>d.startsWith(m)),end=days.at(-1)!<today?days.at(-1)!:today,scope=monthlyGoal(s,m)?.scope||'groceries';
 const a=scopedFoodActual(s.logs,s.foodExpenses||[],days[0],end,scope);cents+=a.cents;unknown+=a.unknown;foreign+=a.foreign;}
 return {cents,unknown,foreign};
}
