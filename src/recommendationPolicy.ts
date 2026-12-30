import {key,type Recipe} from './model.ts';
import {recipeIngredientSignals} from './nutrition.ts';

// Explicit name avoidance only. It cannot establish allergy or dietary safety;
// packaged ingredients still need to be read and confirmed by the user.
export function avoidedNames(text:string){
 return text.split(/[,，、;；\n]/).map(key).filter(Boolean);
}
export function avoidsName(name:string,avoid:string[]){
 const normalized=key(name),words=normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(key);
 return avoid.some(a=>normalized===a||words.includes(a));
}
export function recipeEligible(recipe:Recipe,avoid:string[]){
 const signals=recipeIngredientSignals(recipe)||[];const avoidConcepts:Record<string,string[]>={milk:['milk','dairy','乳制品','奶'],egg:['egg','鸡蛋'],soy:['soy','soybean','soybeans','大豆','黄豆'],wheat:['wheat','gluten','小麦','麸质'],oats:['oats','gluten','燕麦','麸质'],peanut:['peanut','peanuts','花生'],fish:['fish','鱼'],barley:['barley','gluten','大麦','麸质'],almond:['almond','almonds','杏仁'],walnut:['walnut','walnuts','核桃'],'tree nuts':['tree nuts','tree nut','坚果'],sesame:['sesame','芝麻'],crustacean:['crustacean','crustaceans','shellfish','prawn','虾','甲壳类']};
 const matchesSignal=signals.some(signal=>{const concept=signal.replace(/ \(check label\)$/,'');return (avoidConcepts[concept]||[concept]).some(a=>avoid.includes(key(a)));});
 return !recipe.quick&&recipe.ingredients.length>0&&recipe.steps.length>0&&!avoidsName(recipe.name,avoid)&&!recipe.ingredients.some(n=>avoidsName(n.name,avoid))&&!matchesSignal;
}
export function knownRecipeMinutes(recipe:Recipe):number|undefined{
 return !recipe.quick&&Number.isFinite(recipe.time)&&recipe.time>0?recipe.time:undefined;
}
