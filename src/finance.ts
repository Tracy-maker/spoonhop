import {key,type Log,type FoodExpense,type FoodSpendingKind,type FoodBudgetScope} from './model.ts';
const category=(name:string)=>{const k=key(name);if(['tomato','potato','onion','carrot','broccoli','spinach','apple','banana','orange','mushroom','cabbage','cauliflower','kale','zucchini','eggplant','cucumber','garlic','bell pepper'].includes(k))return 'Fruit & vegetables';if(['chicken','fish','beef','pork','tofu','egg','shrimp'].includes(k))return 'Protein';if(['milk','cheese','yogurt','butter'].includes(k))return 'Dairy';if(['rice','pasta','noodles','lentils','bread','beans','chickpeas','oats'].includes(k))return 'Pantry & grains';return 'Unclassified'};
type Totals=Record<string,number>;
const add=(target:Totals,c:string,v:number)=>target[c]=c==='AUD'?(Math.round((target[c]||0)*100)+Math.round(v*100))/100:(target[c]||0)+v;
const grouped=()=>Object.create(null) as Record<string,Totals>;
export function foodExpenseNetCents(e:FoodExpense){return (e.refundOf?-1:1)*(e.paidCents-e.nonFoodCents)}
export type ActualFoodRow={id:string;date:string;kind:FoodSpendingKind;merchant:string;description:string;currency:string;amount:number|null;source:'purchase-log'|'expense';refundOf?:string;receipt?:string};
export function finance(logs:Log[],start:string,end:string,expenses:readonly FoodExpense[]=[]){
 const within=(date:string)=>(!start||date>=start)&&(!end||date<=end);
 const rows=logs.filter(l=>within(l.date)),expenseRows=expenses.filter(e=>within(e.date));
 const purchases:Totals={},discounts:Totals={},waste:Totals={},cooking:Totals={},spending:Totals={},refunds:Totals={};
 const stores=grouped(),categories=grouped(),foodStores=grouped(),foodKinds=grouped();
 let unknownPurchase=0,unknownWaste=0,unknownCook=0;const actualRows:ActualFoodRow[]=[];
 for(const l of rows){
  if(l.type==='Purchase'){
   const cat=l.food?.category&&l.food.category!=='Unclassified'?l.food.category:category(l.name),store=l.store||'Store not recorded';
   actualRows.push({id:l.id,date:l.date,kind:'groceries',merchant:store,description:l.name,currency:l.currency,amount:l.amount,source:'purchase-log',receipt:l.receipt});
   if(l.amount===null)unknownPurchase++;else{add(purchases,l.currency,l.amount);add(spending,l.currency,l.amount);add(stores[store]??={},l.currency,l.amount);add(foodStores[store]??={},l.currency,l.amount);add(foodKinds.groceries??={},l.currency,l.amount);add(categories[cat]??={},l.currency,l.amount)}
   if(l.savings!==undefined)add(discounts,l.currency,l.savings);
  }
  if(l.type==='Waste'){if(l.amount===null)unknownWaste++;else add(waste,l.currency,l.amount)}
  if(l.type==='Cook'){if(l.costs)Object.entries(l.costs).forEach(([c,v])=>add(cooking,c,v));else if(l.amount!==null)add(cooking,l.currency,l.amount);if(l.costUnknown||!l.costs&&l.amount===null)unknownCook++;}
 }
 // New actual food events share the same journal aggregation; refunds are
 // signed net reductions, not inventory adjustments or a second purchase.
 for(const e of expenseRows){
  const amount=foodExpenseNetCents(e)/100,merchant=e.merchant||'Store not recorded';
  actualRows.push({id:e.id,date:e.date,kind:e.kind,merchant,description:e.description,currency:'AUD',amount,source:'expense',refundOf:e.refundOf,receipt:e.receipt});
  add(spending,'AUD',amount);add(foodStores[merchant]??={},'AUD',amount);add(foodKinds[e.kind]??={},'AUD',amount);
  if(e.kind==='groceries'){
   add(purchases,'AUD',amount);add(stores[merchant]??={},'AUD',amount);
   const original=e.refundOf?logs.find(l=>l.id===e.refundOf):undefined;
   const cat=original?.food?.category&&original.food.category!=='Unclassified'?original.food.category:original?category(original.name):'Unclassified';
   // Expense-only purchases and their refunds have no invented ingredient mix.
   add(categories[cat]??={},'AUD',amount);
  }
  if(e.refundOf)add(refunds,'AUD',e.paidCents/100);
  if(e.discountCents!==undefined)add(discounts,'AUD',e.discountCents/100);
 }
 return {rows,expenseRows,actualRows,purchases,discounts,waste,cooking,stores,categories,unknownPurchase,unknownWaste,unknownCook,spending,foodKinds,foodStores,refunds};
}
/** Same financial ledger for all month/week summaries, no exchange-rate guesses. */
export function scopedFoodActual(logs:Log[],expenses:readonly FoodExpense[],start:string,end:string,scope:FoodBudgetScope){
 const report=finance(logs,start,end,expenses),actual=report.actualRows.filter(x=>scope==='all-food'||x.kind==='groceries');
 const aud=actual.filter(r=>r.currency==='AUD');
 return {cents:aud.reduce((n,r)=>n+(r.amount===null?0:Math.round(r.amount*100)),0),unknown:aud.filter(r=>r.amount===null).length,foreign:actual.filter(r=>r.currency!=='AUD').length,count:aud.length,report};
}
