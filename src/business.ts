import {countryCode} from './locale.ts';
import {addBatch,base,compatible,dimension,expired,fromBase,key,localDate,foodProductKey,matchesNeed,purchaseFoodSnapshot,scaled,uid,deduct,estimatedCost,type Batch,type Log,type CookingFeedback,type Meal,type Need,type Recipe,type Shop,type State} from './model.ts';

const EPS=0.00001;
const round=(v:number)=>Math.round(v*100000)/100000;
const group=(n:Need)=>(n.productKey||'name:'+key(n.name))+'|'+dimension(n.unit);
const fitsManual=(b:Batch,n:Need)=>compatible(b.unit,n.unit)&&(n.productKey?foodProductKey(b)===n.productKey:key(b.name)===key(n.name));
function rememberProduct(s:State,b:Batch):State{const k=foodProductKey(b);if(!k||!b.food||!b.food.barcode&&b.food.processing==='Unknown'&&!b.food.package)return s;const {reference,priceSource,...profile}=b.food;const food={...profile,...(profile.package?{package:{...profile.package,count:1}}:{})};const entry={key:k,name:b.name,food,storage:b.storage,unit:b.unit,confirmedAt:localDate()};const products=[...(s.products||[]).filter(x=>x.key!==k),entry].slice(-500);while(products.length>1&&new TextEncoder().encode(JSON.stringify(products)).length>64_000)products.shift();return {...s,products}}
const sum=(needs:Need[])=>{
 const groups=new Map<string,Need>();
 for(const n of needs){if(!Number.isFinite(n.qty)||n.qty<=0||!n.name.trim())continue;const id=group(n),old=groups.get(id);if(old)old.qty=round(old.qty+fromBase(base(n.qty,n.unit),old.unit));else groups.set(id,{...n});}
 return [...groups.values()];
};
export function planDemand(meals:Meal[],recipes:Recipe[],batches:Batch[],today=localDate()){
 // Allocate the same real batch at most once, in chronological meal order.
 const available=batches.map(b=>({...b}));
 const demand:Need[]=[];
 const slots={Breakfast:0,Lunch:1,Dinner:2};
 for(const m of [...meals].filter(m=>!m.completedAt&&m.date>=today).sort((a,b)=>a.date.localeCompare(b.date)||slots[a.slot]-slots[b.slot])){
  const r=recipes.find(r=>r.id===m.recipeId);if(!r)continue;
  for(const n of sum(scaled(r,m.servings))){
   let need=base(n.qty,n.unit);
   for(const b of available.filter(b=>matchesNeed(b,n)&&!expired(b,m.date)&&b.qty>EPS).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||(a.purchaseDate||'9999').localeCompare(b.purchaseDate||'9999'))){
    const used=Math.min(need,base(b.qty,b.unit));b.qty=round(fromBase(base(b.qty,b.unit)-used,b.unit));need-=used;if(need<EPS)break;
   }
   demand.push({...n,qty:round(fromBase(Math.max(0,need),n.unit))});
  }
 }
 return sum(demand);
}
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
export function purchaseGroceries(s:State,rows:Batch[],recipes:Recipe[],linkedShopId?:string):State{
 let next=s;
 for(const row of rows){
  const saved=addBatch(next,row);
  if(saved===next)continue;
  // Purchase events reduce manual shopping quantities once. Plan quantities
  // are recomputed against newly available stock, never decremented twice.
  let remaining=base(row.qty,row.unit);
  const candidates=saved.shopping.filter(i=>!i.bought&&i.source!=='plan'&&fitsManual(row,i)).sort((a,b)=>Number(b.id===linkedShopId)-Number(a.id===linkedShopId));
  const updates=new Map<string,Shop>();
  for(const i of candidates){if(remaining<=EPS)break;const take=Math.min(remaining,base(i.qty,i.unit)),left=round(fromBase(base(i.qty,i.unit)-take,i.unit));updates.set(i.id,{...i,source:'manual',bought:left<=EPS,qty:left>EPS?left:i.qty,purchasedQty:round((i.purchasedQty||0)+fromBase(take,i.unit))});remaining-=take;}
  next=rememberProduct({...saved,shopping:saved.shopping.map(i=>updates.get(i.id)||i)},row);
 }
 return reconcileShopping(next,recipes);
}
export function putMeal(s:State,meal:Meal,recipes:Recipe[]):State{
 return reconcileShopping({...s,meals:[...s.meals.filter(m=>m.date!==meal.date||m.slot!==meal.slot),meal]},recipes);
}
export function removeMeal(s:State,id:string,recipes:Recipe[]):State{
 return reconcileShopping({...s,meals:s.meals.filter(m=>m.id!==id)},recipes);
}
export function editPurchaseForm(s:State,b:Batch):Batch{
 const l=s.logs.find(l=>l.type==='Purchase'&&l.id===b.id);
 return l?{...b,paid:l.amount,original:l.amount===null?null:l.savings===undefined?null:l.amount+l.savings}:b;
}
export function updateBatch(s:State,b:Batch,recipes:Recipe[]):State{
 if(!b.name.trim()||!Number.isFinite(b.qty)||b.qty<=0||!b.currency||b.paid!==null&&(!Number.isFinite(b.paid)||b.paid<0))throw Error('Check ingredient quantity and purchase price.');
 const old=s.batches.find(x=>x.id===b.id);if(!old)throw Error('This batch was removed on another device.');
 const purchase=s.logs.find(l=>l.id===b.id&&l.type==='Purchase');
 // Leftover batches have no purchase: alter the physical quantity without
 // manufacturing a new purchase or changing the original diary.
 if(!purchase)return reconcileShopping(rememberProduct({...s,batches:s.batches.map(x=>x.id===b.id?b:x)},b),recipes);
 const basis=purchase.items?.[0];
 const priorRatio=purchase.amount!==null&&purchase.amount>0&&old.paid!==null?old.paid/purchase.amount:null;
 const compatibleUnit=compatible(old.unit,b.unit);
 const ratio=basis&&compatible(basis.unit,b.unit)?Math.min(1,base(b.qty,b.unit)/base(basis.qty,basis.unit)):priorRatio!==null&&compatibleUnit?Math.min(1,priorRatio*base(b.qty,b.unit)/base(old.qty,old.unit)):null;
 // Legacy records have no purchased quantity. If proportional value is not
 // provable, retain unchanged remaining value or flag it as unknown.
 const actualRatio=ratio===null&&compatibleUnit&&old.qty===b.qty&&purchase.amount===b.paid?null:ratio;
 const value=actualRatio!==null&&b.paid!==null?b.paid*actualRatio:purchase.amount===b.paid&&old.qty===b.qty&&compatibleUnit?old.paid:null;
 const original=actualRatio!==null&&b.original!==null?b.original*actualRatio:purchase.amount===b.paid&&old.qty===b.qty&&compatibleUnit?old.original:null;
 const next={...b,paid:value,original,frozenDate:b.frozenDate||(b.storage==='Freezer'&&old.storage!=='Freezer'?localDate():undefined)};
 const log:Log={...purchase,name:b.name,date:b.purchaseDate,currency:b.currency,amount:b.paid,store:b.store,items:purchase.items?.map(n=>({...n,name:b.name,productKey:foodProductKey(b)})),food:purchaseFoodSnapshot(b.food),savings:b.paid!==null&&b.original!==null?Math.max(0,b.original-b.paid):undefined};
 return reconcileShopping(rememberProduct({...s,batches:s.batches.map(x=>x.id===b.id?next:x),logs:s.logs.map(l=>l.id===log.id?log:l)},next),recipes);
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
 const costs=estimatedCost(s.batches,quantities);
 const batches=deduct(s.batches,quantities);
 const totals=Object.entries(costs.totals);
 const log:Log={id:cookId,cookId,date:localDate(),type:'Cook',name:recipe.name,amount:totals.length===1&&!costs.unknown?totals[0][1]:null,currency:totals.length===1?totals[0][0]:s.settings.currency,items:quantities,costs:costs.totals,costUnknown:costs.unknown,servings,mealId,recipeId:recipe.id,feedback,quickMeal:recipe.quick?true:undefined};
 if(leftovers)batches.push({id:uid(),name:recipe.name,qty:leftovers,unit:'portion',storage:'Fridge',date:'',label:'Unknown',paid:null,original:null,currency:s.settings.currency,store:'',purchaseDate:localDate(),preparedDate:localDate()});
 return reconcileShopping({...s,batches,logs:[...s.logs,log],meals:s.meals.map(m=>m.id===mealId?{...m,completedAt:localDate(),cookId}:m)},recipes);
}
export function estimateShoppingItem(s:State,item:Shop){
 const last=[...s.logs].reverse().sort((a,b)=>b.date.localeCompare(a.date)).find(l=>l.type==='Purchase'&&l.amount!==null&&l.items?.length===1&&(item.productKey?group(l.items[0])===group(item)&&l.currency===s.settings.currency&&l.food?.country===countryCode(s.settings.country):key(l.items[0].name)===key(item.name)&&compatible(l.items[0].unit,item.unit)&&(!l.food?.country||l.food.country===countryCode(s.settings.country))));
 if(!last||last.amount===null||!last.items?.[0]||!last.items[0].qty)return null;
 return {amount:last.amount*base(item.qty,item.unit)/base(last.items[0].qty,last.items[0].unit),currency:last.currency,store:last.store||'',date:last.date};
}
