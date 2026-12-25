import {key} from './model.ts';
const chart='https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts';
const keeper='https://www.foodsafety.gov/keep-food-safe/foodkeeper-app';
export function storageGuide(name:string,storage:string){
const n=key(name);
if(storage==='Freezer')return {title:'Freezer care',body:'Keep frozen food continuously at −18°C (0°F) or colder. Frozen storage times concern quality; follow the package and safe thawing guidance.',source:chart};
if(['chicken','fish','ground meat','mince'].includes(n))return {title:'Check this high-priority food',body:'Store raw meat, poultry or fish sealed and separate from ready-to-eat foods, in a cold refrigerator. Fresh raw poultry and ground meat generally have a 1–2 day refrigerated storage guide at 4°C or colder; check the actual label and use earlier applicable limits. Freeze promptly if suitable.',source:chart};
if(n==='egg')return {title:'Egg storage',body:'Follow the local package guidance. For refrigerated eggs, keep them in the original carton on an interior shelf, not the door. Do not assign a use-by date from an app estimate.',source:'https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety'};
if(['rice','beans','pasta','lentils','noodles'].includes(n))return {title:'Dry or cooked?',body:'Keep dry goods sealed and dry, following the label. For cooked food, cool and refrigerate promptly in shallow containers, and check local food safety guidance; dry and cooked storage times are different.',source:keeper};
if(['potato','onion','garlic'].includes(n))return {title:'Storage depends on preparation',body:'Check the food-specific guidance for whole, cut or cooked produce. Keep cut or cooked perishable foods appropriately chilled; use package and local guidance.',source:keeper};
return {title:'Freshness guide',body:'Check the package and food-specific storage guidance. Promptly chill perishable or cut food; never rely on smell, appearance or a photo alone to determine safety.',source:keeper};
}
