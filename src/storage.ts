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

// Reminders are conservative *check dates*, never manufacturer expiry dates.
// For raw/frozen/cooked ambiguity, ask the user to choose the correct condition.
export function suggestedCheckDate(name:string,storage:string,purchased:string,labelDate=''){
 if(storage!=='Fridge'||!/^\d{4}-\d{2}-\d{2}$/.test(purchased))return null;
 const n=key(name);let days:number;let source=chart;
 if(['chicken','turkey','ground meat','mince','raw chicken','ground beef','fish'].includes(n)){days=1;source='https://www.foodauthority.nsw.gov.au/consumer/special-care-foods/poultry-and-raw-meat'}
 else if(n==='egg'){days=7;source=chart} // check well before the general storage guide; not an expiry estimate
 else if(['cooked leftovers','leftovers','cooked meat','cooked chicken'].includes(n)){days=2;source='https://www.foodauthority.nsw.gov.au/consumer/food-extra-care/leftovers'}
 else if(['tomato','carrot','broccoli','spinach','lettuce','apple','banana','orange','cucumber','mushroom','zucchini','kale','milk'].includes(n)){days=2;source=keeper} // optional quality check cadence, not a shelf-life claim
 else return null;
 const d=new Date(purchased+'T12:00:00');if(!Number.isFinite(d.getTime()))return null;d.setDate(d.getDate()+days);
 const result=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
 return {date:labelDate&&labelDate<result?labelDate:result,source};
}
