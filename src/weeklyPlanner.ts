import {base,combinedNeeds,fromBase,key,localDate,needIdentity,scaled,uid,expired, type Batch,type Meal,type Need,type Recipe,type State} from './model.ts';
import {planAllocation,planDemand,reconcileShopping} from './business.ts';
import {avoidedNames,recipeEligible,knownRecipeMinutes} from './recommendationPolicy.ts';
import {calendarWeek,civilAdd,householdDate,weeklyBudgetSnapshot} from './weeklyFinance.ts';
import {reviewedDefinition} from './reviewedRecipes.ts';
import {nutritionEstimate} from './nutrition.ts';

export const mealSlots=['Breakfast','Lunch','Dinner'] as const;
export type Slot=typeof mealSlots[number];
export type WeeklyGoal='balanced'|'budget'|'inventory'|'quick'|'explore';
export type WeekPreferences={date:string;servings:number;goal:WeeklyGoal;budget:number|null;maxMinutes?:number;avoid?:string;cuisines?:string[];allowRepeats?:boolean;replaceUnlocked?:boolean;preserveCells?:readonly string[];forcedRecipes?:Record<string,string>;reviewedAllergenRecipeIds?:readonly string[];slotOverrides?:Record<string,readonly Slot[]>};
export type DraftCell={date:string;slot:Slot;status:'past'|'retained'|'suggested'|'open';meal?:Meal;reason?:string};
export type WeekDraft={preferences:WeekPreferences;today:string;fingerprint:string;cells:DraftCell[];meals:Meal[];missing:Need[];budget:ReturnType<typeof weeklyBudgetSnapshot>;reservations:ReturnType<typeof reservationView>;notes:string[]};
// Explicit reviewed meal suitability of current built-in catalogue, not a
// guessed classifier. Sides/snacks are not automatically promoted to full
// meals. Nutritional adequacy and ingredients in optional sauces are not yet
// verified: Phase 3 adds audited recipe metadata and completeness.
const breakfast=new Set(['au','au-eggs','us','banana','global-omelet','cn-congee','eg','de','es']);
const mains=new Set(['ch-egg','ch-steamed','ch-stew','jp','kr','th','vn','in','me','it','mx','br','eg','cn-tofu','jp-rice','gr','tr','mor','au','us','it-pizza','global-omelet','cn-yu','jp-miso','id','sg','in-dal','es','pt','lb','et','pe','au-eggs','ng-beans','cn-pepper','jp-tofu','de-soup']);
function suitable(r:Recipe,slot:Slot,opts:WeekPreferences){const override=opts.slotOverrides&&Object.hasOwn(opts.slotOverrides,r.id)?opts.slotOverrides[r.id]:undefined;return override?override.includes(slot):reviewedDefinition(r)?.slots.includes(slot)??(slot==='Breakfast'?breakfast.has(r.id):mains.has(r.id));}
const cellKey=(m:Pick<Meal,'date'|'slot'>)=>m.date+'|'+m.slot;
const same=(a:Need,b:Need)=>needIdentity(a)===needIdentity(b);
function extraNeeds(before:Need[],after:Need[]){return after.flatMap(n=>{const old=before.find(x=>same(x,n));const qty=fromBase(Math.max(0,base(n.qty,n.unit)-(old?base(old.qty,old.unit):0)),n.unit);return qty>0.00001?[{...n,qty}]:[]});}
function planFingerprint(s:State,recipes:Recipe[],today:string){return JSON.stringify([today,s.batches,s.meals,s.logs,s.shopping,s.settings,s.favorites,recipes.map(r=>[r.id,r.servings,r.ingredients,r.time,r.region,r.steps,r.quick])]);}
function throughWeek(meals:Meal[],end:string){return meals.filter(m=>m.date<=end);}
export function missingForWeek(s:State,meals:Meal[],recipes:Recipe[],start:string,end:string,today:string){return extraNeeds(planDemand(meals.filter(m=>m.date<start),recipes,s.batches,today),planDemand(throughWeek(meals,end),recipes,s.batches,today));}
export function usableRecipes(s:State,recipes:Recipe[],prefs:WeekPreferences,slot:Slot){
 const allergies=avoidedNames(s.settings.allergens),avoid=[...allergies,...avoidedNames(prefs.avoid||'')];const confirmed=new Set(prefs.reviewedAllergenRecipeIds||[]);
 return recipes.filter(r=>recipeEligible(r,avoid)&&suitable(r,slot,prefs)&&(!allergies.length||confirmed.has(r.id))&&(!prefs.maxMinutes||(knownRecipeMinutes(r)??Infinity)<=prefs.maxMinutes)&&(!prefs.cuisines?.length||prefs.cuisines.some(c=>key(r.region)===key(c)||key(r.region).startsWith(key(c)+' · '))));
}
export function reservationView(batches:Batch[],meals:Meal[],recipes:Recipe[],today=localDate()){
 const allocation=planAllocation(meals,recipes,batches,today);
 return batches.map(b=>{const reserved=allocation.allocations.filter(a=>a.batchId===b.id).reduce((n,a)=>n+base(a.quantity,a.unit),0);const actual=base(b.qty,b.unit),review=b.label==='Best before'&&!!b.date&&b.date<today;const unsafe=expired(b,today);return {batchId:b.id,name:b.name,unit:b.unit,actual:b.qty,reserved:fromBase(reserved,b.unit),available:unsafe||review?0:fromBase(Math.max(0,actual-reserved),b.unit),reviewRequired:review,expired:unsafe};});
}
export function createWeekDraft(s:State,recipes:Recipe[],prefs:WeekPreferences,today=householdDate(s.settings).date):WeekDraft{
 if(!Number.isInteger(prefs.servings)||prefs.servings<1||prefs.servings>20||prefs.budget!==null&&(!Number.isFinite(prefs.budget)||prefs.budget<0)||prefs.maxMinutes!==undefined&&(!Number.isFinite(prefs.maxMinutes)||prefs.maxMinutes<=0))throw Error('Check household size and weekly budget.');
 const week=calendarWeek(prefs.date),cellList:DraftCell[]=[],notes:string[]=[];
 const existing=new Map(s.meals.map(m=>[cellKey(m),m]));if(existing.size!==s.meals.length)throw Error('Two saved meals share a time slot. Review your existing plan before regenerating.');
 // Reserve future existing meals, including other weeks. Keep completed,
 // locked, past or explicitly not replacing rows. Existing open/unlocked
 // cells with no alternative remain unchanged rather than being erased.
 const protectedMeal=(m:Meal)=>m.date<today||m.date<week.start||m.date>week.end||!!m.completedAt||!!m.locked||!!m.intent||!!prefs.preserveCells?.includes(cellKey(m))||!prefs.replaceUnlocked;
 let working=s.meals.filter(protectedMeal);const recentStart=civilAdd(today,-14),recent=new Set(s.logs.filter(l=>l.type==='Cook'&&l.date>=recentStart&&l.date<=today&&l.recipeId).map(l=>l.recipeId!));
 const used=new Set(working.filter(m=>m.date>=week.start&&m.date<=week.end).map(m=>m.recipeId));
 for(const date of week.days)for(const slot of mealSlots){const old=existing.get(cellKey({date,slot}));
  if(date<today){cellList.push({date,slot,status:'past',meal:old});continue;}
  if(prefs.preserveCells?.includes(cellKey({date,slot}))&&!old){cellList.push({date,slot,status:'open',reason:'Kept open by you.'});continue;}
  if(old&&protectedMeal(old)){cellList.push({date,slot,status:'retained',meal:old});continue;}
  const forceKey=cellKey({date,slot}),forced=prefs.forcedRecipes&&Object.hasOwn(prefs.forcedRecipes,forceKey)?prefs.forcedRecipes[forceKey]:undefined;const eligible=usableRecipes(s,recipes,prefs,slot).filter(r=>forced?r.id===forced:prefs.allowRepeats||!used.has(r.id));
  const currentAllocation=planAllocation(working,recipes,s.batches,today);const before=currentAllocation.missing;
  const candidates=eligible.map(r=>{
   const meal:Meal={id:old?.id||`draft-${date}-${slot}`,date,slot,recipeId:r.id,servings:prefs.servings};const next=[...working,meal];
   const nextAllocation=planAllocation(next,recipes,s.batches,today),after=nextAllocation.missing,added=extraNeeds(before,after),needs=combinedNeeds(scaled(r,prefs.servings));
   const missingWithinWeek=missingForWeek(s,next,recipes,week.start,week.end,today);
   const finances=weeklyBudgetSnapshot(s,date,missingWithinWeek,prefs.budget,today);
   const stockRatio=Math.max(0,1-added.reduce((n,x)=>{const target=needs.find(y=>same(x,y));return n+(target?Math.min(1,base(x.qty,x.unit)/base(target.qty,target.unit)):1)},0)/Math.max(1,needs.length));
   const urgency=Math.max(0,nextAllocation.urgency-currentAllocation.urgency);
   const repeat=used.has(r.id),recently=recent.has(r.id),priorRegions=new Set(working.filter(m=>m.date>=week.start&&m.date<=week.end).map(m=>recipes.find(x=>x.id===m.recipeId)?.region));
   const over=prefs.budget!==null&&finances.knownTotal>prefs.budget;const hasUnknown=!finances.complete;
   const variety=prefs.goal==='balanced'?nutritionEstimate(r)?.groups.filter(g=>['vegetables','fruit','grains','protein','dairy'].includes(g)).length||0:0;
   const score=variety*5+stockRatio*(prefs.goal==='inventory'?220:125)+urgency*16+(prefs.goal==='explore'&&!priorRegions.has(r.region)?22:0)+(s.favorites.includes(r.id)?8:0)-(repeat?45:0)-(recently?15:0)-(knownRecipeMinutes(r)||30)*(prefs.goal==='quick'?1.5:.3)-(over?120:0)-(hasUnknown?12:0)-(prefs.goal==='budget'?finances.knownPlanned*1.8:finances.knownPlanned*.08)-Math.max(0,added.length-1)*4;
   return {meal,r,score,finances,over,added};
  }).sort((a,b)=>b.score-a.score||a.r.id.localeCompare(b.r.id));
  let choice:typeof candidates[number]|undefined=candidates[0];
  if(!forced&&prefs.budget!==null&&prefs.goal==='budget'){
   // Do not treat unknown prices as zero or propose known overspend as if it
   // were affordable. A partial plan with a clear reason is valid.
   choice=candidates.find(x=>!x.over&&x.finances.complete)||candidates.find(x=>x.added.length===0)||candidates.find(x=>!x.over);
  }
  if(!choice){if(old){working.push(old);used.add(old.recipeId)};cellList.push({date,slot,status:old?'retained':'open',meal:old,reason:avoidedNames(s.settings.allergens).length&&!prefs.reviewedAllergenRecipeIds?.length?'Allergen review required before automatic suggestions.':'No suitable recipe within your preferences or known budget.'});continue;}
  working.push(choice.meal);used.add(choice.r.id);cellList.push({date,slot,status:'suggested',meal:choice.meal});
 }
 const missing=missingForWeek(s,working,recipes,week.start,week.end,today),budget=weeklyBudgetSnapshot(s,prefs.date,missing,prefs.budget,today);
 if(!budget.complete)notes.push('Prices are incomplete; known totals are not a complete cost forecast.');if(prefs.budget!==null&&budget.knownTotal>prefs.budget)notes.push('The known projected cost exceeds your weekly budget. Review before applying.');if(cellList.some(c=>c.status==='open'))notes.push('Some meals remain open because no suitable recipe was found.');notes.push('Food-group variety is general guidance, not a personalised nutrition assessment. Some legacy recipes lack complete composition and portion information; review food labels and allergens.');
 return {preferences:{...prefs},today,fingerprint:planFingerprint(s,recipes,today),cells:cellList,meals:working,missing,budget,reservations:reservationView(s.batches,working,recipes,today),notes};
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
 const settings={...s.settings,...(draft.preferences.budget===null?{}:{weeklyGroceryBudget:{currency:'AUD' as const,amount:draft.preferences.budget}})};
 return reconcileShopping({...s,settings,meals:next},recipes,today);
}
