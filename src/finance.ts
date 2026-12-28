import {key,type Log} from './model.ts';
const category=(name:string)=>{const k=key(name);if(['tomato','potato','onion','carrot','broccoli','spinach','apple','banana','orange','mushroom','cabbage','cauliflower','kale','zucchini','eggplant','cucumber','garlic','bell pepper'].includes(k))return 'Fruit & vegetables';if(['chicken','fish','beef','pork','tofu','egg','shrimp'].includes(k))return 'Protein';if(['milk','cheese','yogurt','butter'].includes(k))return 'Dairy';if(['rice','pasta','noodles','lentils','bread','beans','chickpeas','oats'].includes(k))return 'Pantry & grains';return 'Unclassified'};
export function finance(logs:Log[],start:string,end:string){
 const rows=logs.filter(l=>(!start||l.date>=start)&&(!end||l.date<=end));
 const purchases:Record<string,number>={},discounts:Record<string,number>={},waste:Record<string,number>={},cooking:Record<string,number>={},stores:Record<string,Record<string,number>>=Object.create(null),categories:Record<string,Record<string,number>>=Object.create(null);let unknownPurchase=0,unknownWaste=0,unknownCook=0;
 const add=(target:Record<string,number>,c:string,v:number)=>target[c]=(target[c]||0)+v;
 for(const l of rows){
  if(l.type==='Purchase'){if(l.amount===null)unknownPurchase++;else{add(purchases,l.currency,l.amount);const store=l.store||'Store not recorded';add(stores[store]??={},l.currency,l.amount);add(categories[l.food?.category&&l.food.category!=='Unclassified'?l.food.category:category(l.name)]??={},l.currency,l.amount)}if(l.savings!==undefined)add(discounts,l.currency,l.savings);}
  if(l.type==='Waste'){if(l.amount===null)unknownWaste++;else add(waste,l.currency,l.amount)}
  if(l.type==='Cook'){if(l.costs)Object.entries(l.costs).forEach(([c,v])=>add(cooking,c,v));else if(l.amount!==null)add(cooking,l.currency,l.amount);if(l.costUnknown||!l.costs&&l.amount===null)unknownCook++;}
 }
 return {rows,purchases,discounts,waste,cooking,stores,categories,unknownPurchase,unknownWaste,unknownCook};
}
