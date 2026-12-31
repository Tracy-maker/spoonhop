import {key,type Recipe} from './model.ts';
import {recipeIngredientSignals} from './nutrition.ts';

// Explicit name avoidance only. It cannot establish allergy or dietary safety;
// packaged ingredients still need to be read and confirmed by the user.
export function avoidedNames(text:string){
 return text.split(/[,，、;；\n]/).map(key).filter(Boolean);
}
export function avoidsName(name:string,avoid:string[]){
 const normalized=key(name),words=normalized.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(key),phrase=' '+words.join(' ')+' ';
 return avoid.some(a=>normalized===a||words.includes(a)||phrase.includes(' '+a+' '));
}
// Name-based negative evidence for obvious, explicitly named ingredients
// in legacy recipes. Not a complete allergen catalogue or safety guarantee;
// packaged sauces, optional ingredients and cross-contact still need review.
const knownIngredientConcepts:Record<string,readonly string[]>={
 milk:['milk','skim milk','full cream milk','whole milk','milk powder','yogurt','greek yogurt','cheese','cheddar','cottage cheese','cream cheese','cream','butter','mozzarella','ricotta','parmesan','feta'],
 egg:['egg','duck egg','egg noodles'],
 soy:['soybeans','tofu','soy milk','soy sauce','edamame'],
 wheat:['wheat flour','flour','bread','bread roll','wholemeal bread','pita','flatbread','pasta','wholemeal pasta','couscous','tortilla','egg noodles'],
 oats:['oats','oat milk'],barley:['barley'],
 peanut:['peanut','peanut butter'],
 'tree nuts':['almond','almond milk','walnut','cashew','hazelnut','pecan','pistachio','macadamia','brazil nut'],
 fish:['fish','salmon','tuna','barramundi','mackerel','sardines','fish sauce'],
 crustacean:['prawn','crab','lobster'],
 mollusc:['mussels','oyster','squid','scallop','oyster sauce'],
 sesame:['sesame','sesame oil','tahini']
};
const namedConcepts=new Map<string,Set<string>>();
for(const [signal,names] of Object.entries(knownIngredientConcepts))for(const name of names){
 const k=key(name),signals=namedConcepts.get(k)||new Set<string>();signals.add(signal);namedConcepts.set(k,signals);
}
const avoidConcepts:Record<string,string[]>={milk:['milk','dairy','乳制品','奶'],egg:['egg','鸡蛋'],soy:['soy','soybean','soybeans','大豆','黄豆'],wheat:['wheat','gluten','小麦','麸质'],oats:['oats','gluten','燕麦','麸质'],peanut:['peanut','peanuts','nuts','花生','坚果'],fish:['fish','鱼'],barley:['barley','gluten','大麦','麸质'],almond:['almond','almonds','杏仁'],walnut:['walnut','walnuts','核桃'],'tree nuts':['tree nuts','tree nut','nuts','坚果'],sesame:['sesame','芝麻'],crustacean:['crustacean','crustaceans','shellfish','prawn','虾','甲壳类'],mollusc:['mollusc','molluscs','shellfish','贝类']};
const avoidsSignal=(signal:string,avoid:string[])=>{const concept=signal.replace(/ \(check label\)$/,'');return (avoidConcepts[concept]||[concept]).some(a=>avoid.includes(key(a)));};
export function recipeEligible(recipe:Recipe,avoid:string[]){
 if(recipe.quick||!recipe.ingredients.length||!recipe.steps.length)return false;
 if(!avoid.length)return true;
 const signals=recipeIngredientSignals(recipe)||[];
 const named=recipe.ingredients.flatMap(n=>[...(namedConcepts.get(key(n.name))||[])]);
 const matchesSignal=[...signals,...named].some(signal=>avoidsSignal(signal,avoid));
 return !avoidsName(recipe.name,avoid)&&!recipe.ingredients.some(n=>avoidsName(n.name,avoid))&&!matchesSignal;
}
export function knownRecipeMinutes(recipe:Recipe):number|undefined{
 return !recipe.quick&&Number.isFinite(recipe.time)&&recipe.time>0?recipe.time:undefined;
}
