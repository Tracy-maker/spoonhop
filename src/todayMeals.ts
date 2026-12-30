import {allocateInventory,combinedNeeds,scaled,type Meal,type Recipe,type State} from './model.ts';
import {calendarWeek,householdDate} from './weeklyFinance.ts';
import {createWeekDraft,mealSlots,reservationView,type Slot} from './weeklyPlanner.ts';

/** The Today menu never creates a saved meal. Use the existing dated planner
 * and reserve all actual plans, leaving every other date untouched. A suggestion
 * must match some usable recorded stock; a completely empty/unrelated kitchen
 * still offers a manual choice. Neither prices nor food safety are guaranteed. */
export function todayMeals(s:State,recipes:Recipe[],today=householdDate(s.settings).date){
 const actual=mealSlots.map(slot=>({slot,meal:s.meals.find(m=>m.date===today&&m.slot===slot)}));
 const needsIdeas=actual.some(x=>!x.meal),ideas=new Map<Slot,Recipe>();
 if(needsIdeas&&s.batches.some(b=>b.qty>0)){
  try{
   const preserveCells=calendarWeek(today).days.filter(d=>d!==today).flatMap(d=>mealSlots.map(slot=>d+'|'+slot));
   const draft=createWeekDraft(s,recipes,{date:today,servings:s.settings.household,goal:'inventory',budget:null,preserveCells,replaceUnlocked:false},today);
   let working=[...s.meals];let before=reservationView(s.batches,working,recipes,today);
   for(const cell of draft.cells){
    if(cell.date!==today||cell.status!=='suggested'||!cell.meal)continue;
    const recipe=recipes.find(r=>r.id===cell.meal!.recipeId);
    if(!recipe)continue;
    const next=[...working,cell.meal],after=reservationView(s.batches,next,recipes,today),previous=new Map(before.map(row=>[row.batchId,row.reserved]));
    const remaining=s.batches.map(b=>({...b,qty:Math.max(0,b.qty-(previous.get(b.id)||0))}));
    const needs=combinedNeeds(scaled(recipe,cell.meal.servings)),uncovered=allocateInventory(remaining,needs,today,'plan').missing;
    // A meal idea should be practical from today's unreserved stock: require
    // at least half its distinct ingredient needs fully covered. Otherwise
    // leave the slot open for a deliberate manual choice.
    if(needs.length>0&&(needs.length-uncovered.length)*2>=needs.length&&after.some(row=>row.reserved>(previous.get(row.batchId)||0)+.00001)){ideas.set(cell.slot,recipe);working=next;before=after;}
   }
  }catch{/* An inconsistent or unavailable draft never hides the saved menu. */}
 }
 return actual.map(({slot,meal})=>({slot,meal,recipe:meal?recipes.find(r=>r.id===meal.recipeId):ideas.get(slot),suggested:!meal&&ideas.has(slot)} satisfies {slot:Slot;meal:Meal|undefined;recipe:Recipe|undefined;suggested:boolean}));
}
