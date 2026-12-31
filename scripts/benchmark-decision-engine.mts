import {performance} from 'node:perf_hooks';
import {decisionHouseholds,decisionToday} from '../tests/fixtures/decision-households.ts';
import {createWeekDraft,usableRecipes} from '../src/weeklyPlanner.ts';
import {nutritionEstimate} from '../src/nutrition.ts';
import {planAllocation} from '../src/business.ts';
import {base,dimension} from '../src/model.ts';
const iterations=3;
const rows=decisionHouseholds().map(f=>{
 const times:number[]=[];let draft!:ReturnType<typeof createWeekDraft>;
 // Warmup uses exactly the same state and catalogue, no persistence.
 createWeekDraft(f.state,f.recipes,f.prefs,decisionToday);
 for(let i=0;i<iterations;i++){const start=performance.now();draft=createWeekDraft(f.state,f.recipes,f.prefs,decisionToday);times.push(performance.now()-start)}
 const planned=draft.cells.filter(c=>c.meal&&!c.meal.intent&&c.meal.recipeId).map(c=>({cell:c,recipe:f.recipes.find(r=>r.id===c.meal!.recipeId)}));
 const suggested=draft.cells.filter(c=>c.status==='suggested');
 const matching=suggested.every(c=>usableRecipes(f.state,f.recipes,f.prefs,c.slot).some(r=>r.id===c.meal?.recipeId));
 const allocations=planAllocation(draft.meals,f.recipes,f.state.batches,decisionToday);
 const quantities:Record<string,number>={};
 for(const a of allocations.allocations)quantities[dimension(a.unit)]=(quantities[dimension(a.unit)]||0)+base(a.quantity,a.unit);
 return {household:f.name,people:f.prefs.servings,goal:f.prefs.goal,suggested:suggested.length,retained:draft.cells.filter(c=>c.status==='retained').length,open:draft.cells.filter(c=>c.status==='open').length,uniqueRecipes:new Set(planned.map(p=>p.recipe?.id).filter(Boolean)).size,uniqueCuisines:new Set(planned.map(p=>p.recipe?.region).filter(Boolean)).size,completeNutritionMeals:planned.filter(x=>x.recipe&&nutritionEstimate(x.recipe)?.complete).length,knownPlannedAUD:draft.budget.knownPlanned,unknownPlannedLines:draft.budget.unknownPlanned,knownTotalAUD:draft.budget.knownTotal,completePriceForecast:draft.budget.complete,missingGroups:draft.missing.length,allocatedBatches:new Set(allocations.allocations.map(a=>a.batchId)).size,reservedByDimension:quantities,eligibleSuggestions:matching,protectedMealsPreserved:f.state.meals.filter(m=>m.locked||m.completedAt||m.intent).every(m=>draft.meals.some(x=>JSON.stringify(x)===JSON.stringify(m))),disallowedBatchesReserved:allocations.allocations.filter(a=>['expired','quality'].includes(a.batchId)).length,medianMs:Math.round(times.sort((a,b)=>a-b)[1]*100)/100};
});
console.log(JSON.stringify({fixtureVersion:1,day:decisionToday,iterations,warmup:1,node:process.version,rows},null,2));
