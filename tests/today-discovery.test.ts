import {test} from 'node:test';
import assert from 'node:assert/strict';
import {discoveryRecipes,weeklyCuisine,vegetarianIngredients} from '../src/todayDiscovery.ts';
import {recipes} from '../src/recipes.ts';
import {initial} from '../src/model.ts';
import {nutritionEstimate} from '../src/nutrition.ts';
import {reviewedDefinition} from '../src/reviewedRecipes.ts';
const s=initial();s.settings={...s.settings,country:'Australia',city:'Melbourne',currency:'AUD',language:'English'};const date='2030-01-07';
test('All five themes offer real distinct recipes; health is measured food groups, not weight claims',()=>{
 for(const theme of ['everyday','healthy','budget','quick','vegetarian'] as const){
  const rows=discoveryRecipes(s,recipes,date,theme).slice(0,3);assert.equal(rows.length,3);assert.equal(new Set(rows.map(x=>x.recipe.id)).size,3);
  if(theme==='healthy')assert(rows.every(x=>(nutritionEstimate(x.recipe)?.groups.length??0)>=3));
  if(theme==='quick')assert(rows.every(x=>x.prepared<=20));
  if(theme==='vegetarian')assert(rows.every(x=>vegetarianIngredients(x.recipe)&&!!reviewedDefinition(x.recipe)));
  if(theme==='budget')assert(rows.every(x=>!x.allPricesKnown));
 }
});
test('Cuisine choices and weekly spotlight use actual bundled cuisine',()=>{
 const group=weeklyCuisine(recipes,date);assert(group);assert.equal(weeklyCuisine(recipes,'2030-01-08'),group);
 const rows=discoveryRecipes(s,recipes,date,'everyday','Japanese');assert(rows.length>0&&rows.every(x=>x.recipe.region.startsWith('Japanese')));
});
