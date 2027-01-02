import {groceriesMatchExpense} from './foodExpenses.ts';
import {duplicateReceipt} from './receiptIdentity.ts';
import {countryCode,marketCountryCode,marketCurrency} from './locale.ts';
import {addBatch,base,compatible,fromBase,key,localDate,foodProductKey,needIdentity,resolveProductNeed,purchaseFoodSnapshot,scaled,uid,allocateInventory,assertAllocated,validCalendarDate,type Batch,type Log,type CookingFeedback,type Meal,type Need,type Recipe,type Shop,type State} from './model.ts';

const EPS=0.00001;
const round=(v:number)=>Math.round(v*100000)/100000;
const group=needIdentity;
const fitsManual=(b:Batch,n:Need,universe:readonly Batch[])=>{if(!compatible(b.unit,n.unit))return false;if(!n.productKey)return key(b.name)===key(n.name);const resolved=resolveProductNeed(n,universe);return !!resolved&&resolved.productKey===foodProductKey(b);};
function rememberProduct(s:State,b:Batch):State{const k=foodProductKey(b);if(!k||!b.food||!b.food.barcode&&b.food.processing==='Unknown'&&!b.food.package)return s;const {reference,priceSource,...profile}=b.food;const food={...profile,...(profile.package?{package:{...profile.package,count:1}}:{})};const entry={key:k,name:b.name,food,storage:b.storage,unit:b.unit,confirmedAt:localDate()};const products=[...(s.products||[]).filter(x=>x.key!==k),entry].slice(-500);while(products.length>1&&new TextEncoder().encode(JSON.stringify(products)).length>64_000)products.shift();return {...s,products}}
const sum=(needs:Need[])=>{
 const groups=new Map<string,Need>();
 for(const n of needs){if(!Number.isFinite(n.qty)||n.qty<=0||!n.name.trim())continue;const id=group(n),old=groups.get(id);if(old)old.qty=round(old.qty+fromBase(base(n.qty,n.unit),old.unit));else groups.set(id,{...n});}
 return [...groups.values()];
};
export function planAllocation(meals:Meal[],recipes:Recipe[],batches:Batch[],today=localDate()){
 // Use the same constrained reservation as cooking. All exact products
 // are reserved before generic needs, including a later exact plan; dates
 // still govern eligibility and same-specificity chronological allocation.
 const active=meals.filter(m=>!m.completedAt&&m.date>=today);
 if(!active.length)return allocateInventory(batches,[],today,'plan');
 const demand:(Need&{date:string})[]=[];
 const byId=new Map<string,Recipe>();for(const r of recipes)if(!byId.has(r.id))byId.set(r.id,r);
 const slots={Breakfast:0,Lunch:1,Dinner:2};
 for(const m of active.sort((a,b)=>a.date.localeCompare(b.date)||slots[a.slot]-slots[b.slot])){
  const r=byId.get(m.recipeId);if(r)demand.push(...sum(scaled(r,m.servings)).map(n=>({...n,date:m.date})));
 }
 return allocateInventory(batches,demand,today,'plan');
}
export function planDemand(meals:Meal[],recipes:Recipe[],batches:Batch[],today=localDate()){return sum(planAllocation(meals,recipes,batches,today).missing);}
export function reconcileShopping(s:State,recipes:Recipe[],today=localDate()):State{
 const manual=s.shopping.filter(i=>i.source!=='plan'); // legacy records are preserved as user-created
 const planned:Shop[]=[];
 for(const need of planDemand(s.meals,recipes,s.batches,today)){
  const manuallyCovered=manual.filter(i=>!i.bought&&group(i)===group(need)).reduce((v,i)=>v+base(i.qty,i.unit),0);
  const qty=round(fromBase(Math.max(0,base(need.qty,need.unit)-manuallyCovered),need.unit));
  if(qty<=EPS)continue;
  const existing=s.shopping.find(i=>i.source==='plan'&&group(i)===group(need));
  planned.push({...need,id:existing?.id||uid(),qty,bought:false,source:'plan'});
 }
 return {...s,shopping:[...manual,...planned]};
}
export function addManualShopping(s:State,n:Need,recipes:Recipe[]):State{
 if(!n.name.trim()||!Number.isFinite(n.qty)||n.qty<=0)throw Error('Enter a valid ingredient and quantity.');
 const existing=s.shopping.find(i=>i.source!=='plan'&&!i.bought&&group(i)===group(n));
 const shopping=existing?s.shopping.map(i=>i.id===existing.id?{...i,qty:round(i.qty+fromBase(base(n.qty,n.unit),i.unit)),source:'manual' as const}:i):[...s.shopping,{...n,id:uid(),bought:false,source:'manual' as const}];
 return reconcileShopping({...s,shopping},recipes);
}
/** Change only outstanding manual demand; a purchased quantity and its receipt are immutable here. */
export function updateManualShoppingQuantity(s:State,id:string,qty:number,recipes:Recipe[]):State{
 const item=s.shopping.find(i=>i.id===id);
 if(!item||item.source==='plan'||item.bought)throw Error('Only outstanding manual shopping items can be edited.');
 if(!Number.isFinite(qty)||qty<=0||qty>1e9)throw Error('Enter a valid ingredient and quantity.');
 return reconcileShopping({...s,shopping:s.shopping.map(i=>i.id===id?{...i,qty}:i)},recipes);
}
export function purchaseGroceries(s:State,rows:Batch[],recipes:Recipe[],linkedShopId?:string,allowDuplicateReceipt=false):State{
 // Domain-level duplicate protection also covers callers outside the receipt
 // UI. Retrying the exact same operation IDs stays idempotent.
 const fresh=rows.filter(row=>!s.logs.some(l=>l.id===row.id)&&!s.batches.some(b=>b.id===row.id));
 if(fresh.length&&groceriesMatchExpense(s,fresh))throw Error('This grocery spending is already recorded as a food expense. Remove that expense before adding inventory from the same purchase.');
 const receipts=new Map<string,Batch[]>();for(const row of fresh)if(row.receipt){const group=receipts.get(row.receipt)||[];group.push(row);receipts.set(row.receipt,group);}
 if(!allowDuplicateReceipt&&[...receipts.values()].some(group=>duplicateReceipt(s.logs,group)))throw Error('This receipt may already be recorded. Confirm a separate purchase before adding it again.');
 let next=s;
 for(const row of rows){
  const saved=addBatch(next,row);
  if(saved===next)continue;
  // Purchase events reduce manual shopping quantities once. Plan quantities
  // are recomputed against newly available stock, never decremented twice.
  let remaining=base(row.qty,row.unit);
  const candidates=saved.shopping.filter(i=>!i.bought&&i.source!=='plan'&&fitsManual(row,i,[...saved.batches,...rows])).sort((a,b)=>Number(b.id===linkedShopId)-Number(a.id===linkedShopId)||Number(!!b.productKey)-Number(!!a.productKey));
  const updates=new Map<string,Shop>();
  for(const i of candidates){if(remaining<=EPS)break;const take=Math.min(remaining,base(i.qty,i.unit)),left=round(fromBase(base(i.qty,i.unit)-take,i.unit));updates.set(i.id,{...i,source:'manual',bought:left<=EPS,qty:left>EPS?left:i.qty,purchasedQty:round((i.purchasedQty||0)+fromBase(take,i.unit))});remaining-=take;}
  next=rememberProduct({...saved,shopping:saved.shopping.map(i=>updates.get(i.id)||i)},row);
 }
 return reconcileShopping(next,recipes);
}
export function putMeal(s:State,meal:Meal,recipes:Recipe[]):State{
 const old=s.meals.find(m=>m.date===meal.date&&m.slot===meal.slot);if(old?.locked)throw Error('Unlock this meal before changing it.');
 return reconcileShopping({...s,meals:[...s.meals.filter(m=>m.date!==meal.date||m.slot!==meal.slot),meal]},recipes);
}
export function removeMeal(s:State,id:string,recipes:Recipe[]):State{
 if(s.meals.find(m=>m.id===id)?.locked)throw Error('Unlock this meal before removing it.');
 return reconcileShopping({...s,meals:s.meals.filter(m=>m.id!==id)},recipes);
}
export function editPurchaseForm(s:State,b:Batch):Batch{
 const l=s.logs.find(l=>l.type==='Purchase'&&l.id===b.id);
 return l?{...b,paid:l.amount,original:l.amount===null?null:l.savings===undefined?null:l.amount+l.savings}:b;
}
// Revalue only the remaining recorded purchase, never reconstruct already
// consumed value from a larger corrected quantity. A stock count increase
// cannot create new paid value; a deliberate purchase price correction may
// change the remaining basis without rewriting earlier use/waste/cook logs.
function remainingValue(oldValue:number|null,oldTotal:number|null,newTotal:number|null,old:Batch,b:Batch,purchased?:Need){
 if(newTotal===null||!compatible(old.unit,b.unit))return null;
 const oldQty=base(old.qty,old.unit),nextQty=base(b.qty,b.unit);
 // Extra stock from a count correction has no verified unit cost. A single
 // Batch has no separate partial-cost field, so mark its remaining value
 // unknown instead of averaging paid value over the newly found quantity.
 if(nextQty>oldQty+EPS)return null;
 if(oldTotal===newTotal)return oldValue===null?null:Math.min(oldValue,oldValue*nextQty/oldQty);
 const ratio=purchased&&compatible(purchased.unit,b.unit)?Math.min(1,nextQty/base(purchased.qty,purchased.unit)):null;
 if(oldTotal!==null&&oldValue===null)return null; // an unproven old basis must not become known
 if(oldTotal!==null&&oldValue!==null){
  const alreadyAllocated=Math.max(0,oldTotal-oldValue),available=newTotal-alreadyAllocated;
  if(available<0)return null;
  return ratio===null?Math.min(available,oldValue*nextQty/oldQty):Math.min(available,newTotal*ratio);
 }
 // Entering a previously unknown purchase price: only a recorded original
 // quantity permits apportionment; prior unknown use is not silently edited.
 return ratio===null?null:newTotal*ratio;
}
const snapshotEqual=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
function quantityCorrection(old:Batch,b:Batch):Log|undefined{
 if(!compatible(old.unit,b.unit))return {id:uid(),date:localDate(),type:'Adjust',name:b.name,amount:null,currency:b.currency,items:[{name:b.name,qty:b.qty,unit:b.unit,productKey:foodProductKey(b)}],reason:'Inventory unit corrected; previous quantity not converted.'};
 const delta=fromBase(base(b.qty,b.unit)-base(old.qty,old.unit),b.unit);
 if(Math.abs(delta)<EPS)return undefined;
 return {id:uid(),date:localDate(),type:'Adjust',name:b.name,amount:null,currency:b.currency,items:[{name:b.name,qty:round(Math.abs(delta)),unit:b.unit,productKey:foodProductKey(b)}],reason:delta>0?'Inventory count increased; no additional purchase recorded.':'Inventory count decreased; no additional purchase recorded.'};
}
export function updateBatch(s:State,b:Batch,recipes:Recipe[]):State{
 if(!b.name.trim()||!Number.isFinite(b.qty)||b.qty<=0||!b.currency||b.paid!==null&&(!Number.isFinite(b.paid)||b.paid<0))throw Error('Check ingredient quantity and purchase price.');
 const old=s.batches.find(x=>x.id===b.id);if(!old)throw Error('This batch was removed on another device.');
 const purchase=s.logs.find(l=>l.id===b.id&&l.type==='Purchase'),correction=quantityCorrection(old,b);
 const frozenDate=b.frozenDate||(b.storage==='Freezer'&&old.storage!=='Freezer'?localDate():undefined);
 // Leftover batches have no purchase: alter only physical stock without
 // manufacturing a purchase or changing prior consumption records.
 if(!purchase){
  const cap=(v:number|null)=>v===null||!compatible(old.unit,b.unit)||base(b.qty,b.unit)>base(old.qty,old.unit)+EPS?null:Math.min(v,v*base(b.qty,b.unit)/base(old.qty,old.unit));
  const next={...b,paid:cap(old.paid),original:cap(old.original),frozenDate};
  return reconcileShopping(rememberProduct({...s,batches:s.batches.map(x=>x.id===b.id?next:x),logs:correction?[...s.logs,correction]:s.logs},next),recipes);
 }
 const linkedRefunds=(s.foodExpenses||[]).filter(e=>e.refundOf===purchase.id);
 if(linkedRefunds.length&&(b.currency!=='AUD'||b.paid===null||Math.round(b.paid*100)<linkedRefunds.reduce((n,e)=>n+e.paidCents,0)||linkedRefunds.some(e=>e.date<b.purchaseDate)))throw Error('This purchase has a linked refund. Review the refund before changing its paid price, currency or date.');
 const purchasedOriginal=purchase.amount===null||purchase.savings===undefined?null:purchase.amount+purchase.savings;
 const currencyChanged=purchase.currency!==b.currency, basis=purchase.items?.[0];
 // Different currencies are not comparable without an explicit, trustworthy
 // conversion. A historical currency correction cannot revalue consumed stock.
 const value=currencyChanged?null:remainingValue(old.paid,purchase.amount,b.paid,old,b,basis);
 const original=currencyChanged?null:remainingValue(old.original,purchasedOriginal,b.original,old,b,basis);
 const next={...b,paid:value,original,frozenDate};
 const identityChanged=foodProductKey(old)!==foodProductKey(b),foodChanged=!snapshotEqual(purchaseFoodSnapshot(old.food),purchaseFoodSnapshot(b.food));
 const edited=purchase.name!==b.name||purchase.date!==b.purchaseDate||purchase.currency!==b.currency||purchase.amount!==b.paid||(purchase.store||'')!==b.store||purchasedOriginal!==b.original||foodChanged;
 // Pure movement / opening / count correction retains the purchase snapshot,
 // including legacy product keys. Explicit purchase-field edits retain its ID
 // and previously purchased quantity, and never rewrite a use or cook event.
 const log:Log=edited?{...purchase,name:b.name,date:b.purchaseDate,currency:b.currency,amount:b.paid,store:b.store,items:purchase.items?.map(n=>({...n,name:b.name,...(identityChanged?{productKey:foodProductKey(b)}:{})})),food:foodChanged?purchaseFoodSnapshot(b.food):purchase.food,savings:b.paid!==null&&b.original!==null?Math.max(0,b.original-b.paid):undefined}:purchase;
 const logs=s.logs.map(l=>l.id===log.id?log:l);
 return reconcileShopping(rememberProduct({...s,batches:s.batches.map(x=>x.id===b.id?next:x),logs:correction?[...logs,correction]:logs},next),recipes);
}
export function adjustBatch(s:State,id:string,qty:number,reason:string,recipes:Recipe[],type:'Waste'|'Use'|'Adjust'):State{
 const b=s.batches.find(x=>x.id===id);if(!b||!Number.isFinite(qty)||qty<=0||qty>b.qty+EPS)throw Error('Check the amount discarded.');
 const share=Math.min(1,qty/b.qty),left=round(b.qty-qty);
 const log:Log={id:uid(),date:localDate(),type,name:b.name,amount:b.paid===null?null:b.paid*share,currency:b.currency,items:[{name:b.name,qty,unit:b.unit,productKey:foodProductKey(b)}],food:purchaseFoodSnapshot(b.food),reason};
 const batches=s.batches.flatMap(x=>x.id===id?(left>EPS?[{...x,qty:left,paid:x.paid===null?null:x.paid*(1-share),original:x.original===null?null:x.original*(1-share)}]:[]):[x]);
 return reconcileShopping({...s,batches,logs:[...s.logs,log]},recipes);
}
export function discardBatch(s:State,id:string,qty:number,reason:string,recipes:Recipe[]):State{return adjustBatch(s,id,qty,reason,recipes,'Waste');}
export function finishMeal(s:State,recipe:Recipe,used:Need[],leftovers:number,cookId:string,servings:number,recipes:Recipe[],mealId?:string,feedback?:CookingFeedback):State{
 if(s.logs.some(l=>l.cookId===cookId))return s;
 if(!Number.isInteger(leftovers)||leftovers<0||leftovers>100)throw Error('Enter a whole number of leftover portions.');
 const meal=mealId?s.meals.find(m=>m.id===mealId):undefined;
 if(mealId&&(!meal||meal.completedAt||meal.recipeId!==recipe.id))throw Error('This meal has already been completed or changed.');
 const quantities=sum(used);
 if(!quantities.length)throw Error('Confirm at least one ingredient used.');
 const allocation=allocateInventory(s.batches,quantities);assertAllocated(allocation);
 const {costs,batches}=allocation;
 const totals=Object.entries(costs.totals);
 const log:Log={id:cookId,cookId,date:localDate(),type:'Cook',name:recipe.name,amount:totals.length===1&&!costs.unknown?totals[0][1]:null,currency:totals.length===1?totals[0][0]:s.settings.currency,items:quantities,costs:costs.totals,costUnknown:costs.unknown,servings,mealId,recipeId:recipe.id,feedback,quickMeal:recipe.quick?true:undefined};
 if(leftovers)batches.push({id:uid(),name:recipe.name,qty:leftovers,unit:'portion',storage:'Fridge',date:'',label:'Unknown',paid:null,original:null,currency:s.settings.currency,store:'',purchaseDate:localDate(),preparedDate:localDate()});
 return reconcileShopping({...s,batches,logs:[...s.logs,log],meals:s.meals.map(m=>m.id===mealId?{...m,completedAt:localDate(),cookId}:m)},recipes);
}
/** One indexed resolver for a decision session. Quantity does not affect
 * which historic observation is comparable; exact identity, dimension,
 * market, recorded date and the manual/recipe context do. */
export function createShoppingPurchaseEvidence(s:State,today=localDate()){
 const generic=new Map<string,Log>(),manual=new Map<string,Log>(),exact=new Map<string,Log>();
 if(countryCode(s.settings.country)===marketCountryCode&&s.settings.currency===marketCurrency){
  const rows=[...s.logs].reverse().filter(l=>l.type==='Purchase'&&l.currency===marketCurrency&&l.amount!==null&&Number.isFinite(l.amount)&&l.amount>=0&&l.date&&validCalendarDate(l.date)&&l.date<=today&&l.items?.length===1&&Number.isFinite(l.items[0].qty)&&l.items[0].qty>0)
   .sort((a,b)=>Number(b.food?.country===marketCountryCode)-Number(a.food?.country===marketCountryCode)||b.date.localeCompare(a.date));
  for(const l of rows){
   const entry=l.items![0];
   if(!l.food?.country||l.food.country===marketCountryCode){
    const id=group({...entry,productKey:undefined});
    if(!manual.has(id))manual.set(id,l);
    if(!['Heat and eat','Semi-prepared'].includes(l.food?.processing||'')&&!generic.has(id))generic.set(id,l);
   }
   if(l.food?.country===marketCountryCode){
    const id=group({...entry,productKey:foodProductKey({name:l.name,food:l.food})});
    if(!exact.has(id))exact.set(id,l);
   }
  }
 }
 return (item:Shop)=>{
  const resolved=resolveProductNeed(item,s.batches);if(!resolved)return null;
  const id=group(resolved);
  return (item.productKey?exact:item.source==='manual'?manual:generic).get(id)||null;
 };
}
export function shoppingPurchaseEvidence(s:State,item:Shop,today=localDate()){
 return createShoppingPurchaseEvidence(s,today)(item);
}
export function estimateShoppingItem(s:State,item:Shop){
 const last=shoppingPurchaseEvidence(s,item);if(!last||last.amount===null||!last.items?.[0])return null;
 return {amount:last.amount*base(item.qty,item.unit)/base(last.items[0].qty,last.items[0].unit),currency:last.currency,store:last.store||'',date:last.date,country:last.food?.country||''};
}
