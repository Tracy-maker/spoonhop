import data from './data/afcd/release3.json' with {type:'json'};
import {reviewedDefinition} from './reviewedRecipes.ts';
import type {Recipe} from './model.ts';

export const afcdSource={
 title:'Australian Food Composition Database (AFCD), Release 3, December 2025',
 author:'Food Standards Australia New Zealand (FSANZ)',
 source:'https://www.foodstandards.gov.au/science-data/food-nutrient-databases/afcd/data-files',
 licence:'https://www.foodstandards.gov.au/science-data/monitoringnutrients/afcd/datauserlicenceagreement',
 guide:'https://www.eatforhealth.gov.au/food-essentials/five-food-groups',
 licenseLabel:'FSANZ Data User Licence, based on CC BY-SA 3.0 Australia',
 allergenSource:'https://www.foodstandards.gov.au/consumer/labelling/allergen-labelling'
};
type Nutrient=keyof typeof data.tomato.nutrients;
export type FoodGroup='vegetables'|'fruit'|'grains'|'protein'|'dairy'|'other';
const commonSignals:Partial<Record<keyof typeof data,readonly string[]>>={oats:['oats'],milk:['milk'],skim:['milk'],yogurt:['milk'],cheddar:['milk'],cottage:['milk'],egg:['egg'],tofu:['soy'],soy:['soy','wheat (check label)'],pasta:['wheat'],wholemealpasta:['wheat'],pita:['wheat'],peanut:['peanut'],salmon:['fish'],tuna:['fish'],bread:['wheat'],barley:['barley'],couscous:['wheat'],soba:['wheat (check label)'],tortilla:['wheat'],almond:['almond','tree nuts'],walnut:['walnut','tree nuts'],tahini:['sesame'],barramundi:['fish'],mackerel:['fish'],prawn:['crustacean'],lowfatmilk:['milk']};
export const recipeIngredientSignals=(recipe:Recipe)=>{const d=reviewedDefinition(recipe);return d?[...new Set(d.inputs.flatMap(([token])=>commonSignals[token]||[]))]:null};
export const nutrientUnits:Record<Nutrient,string>={energyKJ:'kJ',proteinG:'g',fatG:'g',fibreG:'g',sugarsG:'g',carbsG:'g',sodiumMg:'mg'};
/** Ingredient estimates only, based on the exact measured edible raw/cooked
 * form in this recipe. No inventory/product nutrition inference. Per-serve
 * estimate is independent of number of diners; total scales to portions.
 * Unknown source values remain null even when other ingredients are known. */
export function nutritionEstimate(recipe:Recipe,servings=recipe.servings){
 const d=reviewedDefinition(recipe);if(!d||!Number.isFinite(servings)||servings<=0)return null;
 const table=Object.keys(nutrientUnits) as Nutrient[];
 const items=d.inputs.map(([token,quantity])=>({reference:data[token],quantity}));
 const values=Object.fromEntries(table.map(k=>{let sum=0;for(const item of items){const n=item.reference.nutrients[k];if(n===null)return [k,null];sum+=n*item.quantity/100;}return [k,sum/recipe.servings]})) as Record<Nutrient,number|null>;
 const totals=Object.fromEntries(table.map(k=>[k,values[k]===null?null:values[k]!*servings])) as Record<Nutrient,number|null>;
 const groups=[...new Set(items.filter(x=>x.quantity>0).map(x=>x.reference.group as FoodGroup))].filter(g=>g!=='other');
 return {perServing:values,total:totals,complete:table.every(k=>values[k]!==null),groups,items};
}
