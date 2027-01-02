import {plannedWeekAdvice} from './monthlyFinance.ts';
import {allocateInventory,combinedNeeds,scaled,type Meal,type Recipe,type Need,type State} from './model.ts';
import {planAllocation} from './business.ts';
import {calendarWeek,householdDate} from './weeklyFinance.ts';
import {createWeekDraft,mealSlots,type Slot,type WeekPreferences} from './weeklyPlanner.ts';

export type TodayMeal={slot:Slot;meal:Meal|undefined;recipe:Recipe|undefined;suggested:boolean;basis?:'stock'|'general';missing?:Need[]};
/** A suggestion is not a saved meal. All actual plans are reserved before
 * evaluating any idea. Missing quantities are shown against a single
 * conservative hypothetical allocation across today's ideas, including
 * existing future reservations. The weekly planner enforces allergy review,
 * known prices, past dates and protected meals. */
export function todayMeals(s:State,recipes:Recipe[],today=householdDate(s.settings).date):TodayMeal[]{
 const actual=mealSlots.map(slot=>({slot,meal:s.meals.find(m=>m.date===today&&m.slot===slot)}));
 const ideas=new Map<Slot,Pick<TodayMeal,'recipe'|'basis'|'missing'>>();
 if(actual.some(x=>!x.meal)){
  try{
   const preserveCells=calendarWeek(today).days.filter(d=>d!==today).flatMap(d=>mealSlots.map(slot=>d+'|'+slot));
   const working=[...s.meals]; const remaining=planAllocation(working,recipes,s.batches,today).batches;
   const pref=s.settings.cuisine==='Custom cuisine'?s.settings.customCuisine:s.settings.cuisine;
   const goal=remaining.length?'inventory':'balanced';
   const prefs:WeekPreferences={date:today,servings:s.settings.household,goal,budget:plannedWeekAdvice(s,recipes,today,today).limit,preserveCells,replaceUnlocked:false};
   const matchingCuisine=pref&&pref!=='Any cuisine'&&pref!=='My preferences'?pref:undefined;
   // Prefer the household cuisine if a suitable recipe exists; an unfilled
   // slot may use a different cuisine. The full catalogue is always supplied
   // so existing plans in other cuisines continue reserving their stock.
   const preferred=matchingCuisine?createWeekDraft(s,recipes,{...prefs,cuisines:[matchingCuisine]},today):null;
   const preferredIdeas=preferred?.cells.filter(c=>c.date===today&&c.status==='suggested'&&c.meal).map(c=>c.meal!)||[];
   const draft=createWeekDraft({...s,meals:[...working,...preferredIdeas]},recipes,prefs,today);
   const proposed=new Map([...preferredIdeas,...draft.cells.filter(c=>c.date===today&&c.status==='suggested'&&c.meal).map(c=>c.meal!)].map(m=>[m.slot,m]));
   let stock=remaining;
   for(const {slot,meal} of actual){
    if(meal)continue;const suggestion=proposed.get(slot),recipe=suggestion&&recipes.find(r=>r.id===suggestion.recipeId);if(!recipe||!suggestion)continue;
    const allocation=allocateInventory(stock,combinedNeeds(scaled(recipe,suggestion.servings)),today,'plan');
    ideas.set(slot,{recipe,basis:allocation.allocations.length?'stock':'general',missing:allocation.missing});
    stock=allocation.batches;
   }
  }catch{/* An inconsistent or unavailable draft never hides the saved menu. */}
 }
 return actual.map(({slot,meal})=>({slot,meal,recipe:meal?recipes.find(r=>r.id===meal.recipeId):ideas.get(slot)?.recipe,suggested:!meal&&ideas.has(slot),...(!meal?{basis:ideas.get(slot)?.basis,missing:ideas.get(slot)?.missing}:{})}));
}
