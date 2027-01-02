import {foodSpendingKinds,key,validCalendarDate,validWritableState,type Batch,type FoodExpense,type FoodSpendingKind,type State} from './model.ts';
import {receiptIdentity} from './receiptIdentity.ts';
import {toCents} from './monthlyBudget.ts';
export const foodKindLabels:Record<FoodSpendingKind,[string,string]>={groceries:['Household groceries','家庭食品采购'],restaurant:['Restaurant','餐厅用餐'],takeaway:['Takeaway / delivery','外卖'],cafe:['Coffee & drinks','咖啡及饮料'],other:['Other food','其他食品消费']};
export type FoodExpenseInput={id:string;date:string;kind:FoodSpendingKind;merchant:string;description:string;paid:number;nonFood?:number;discount?:number;printedReceipt?:string};
export async function expenseReceiptFingerprint(store:string,date:string,printed:string){
 const ref=printed.trim().toUpperCase();if(!ref)return undefined;if(!/^[A-Z0-9][A-Z0-9-]{2,39}$/.test(ref))throw Error('Enter a printed receipt number (3–40 letters, digits or hyphens).');
 return receiptIdentity(store,date,'AUD',[],'Receipt no: '+ref);
}
function sameMerchant(a:string,b:string){return !!a.trim()&&!!b.trim()&&key(a)===key(b)}
/** Compare confirmed receipt fingerprint or exact known grocery receipt total
 * against expense-only records; if prices are unknown never infer equality. */
export function groceriesMatchExpense(s:State,rows:readonly Batch[]){
 const first=rows[0];if(!first)return false;
 const equal=rows.every(x=>x.currency==='AUD'&&x.purchaseDate===first.purchaseDate&&sameMerchant(x.store,first.store)&&x.paid!==null);
 const total=equal?rows.reduce((n,b)=>n+Math.round(b.paid!*100),0):null;
 return (s.foodExpenses||[]).some(e=>!e.refundOf&&e.kind==='groceries'&&(!!first.receipt&&e.receipt===first.receipt||total!==null&&e.date===first.purchaseDate&&sameMerchant(e.merchant,first.store)&&e.paidCents-e.nonFoodCents===total));
}
function existingGrocery(s:State,e:FoodExpense){
 const rows=s.logs.filter(l=>l.type==='Purchase'&&l.currency==='AUD'&&l.date===e.date&&sameMerchant(l.store||'',e.merchant));
 if(e.receipt&&s.logs.some(l=>l.type==='Purchase'&&l.receipt===e.receipt))return true;
 const groups=new Map<string,typeof rows>();for(const l of rows){const k=l.receipt||l.id;const group=groups.get(k)||[];group.push(l);groups.set(k,group)}
 const amount=e.paidCents-e.nonFoodCents;return [...groups.values()].some(g=>g.every(l=>l.amount!==null)&&g.reduce((n,l)=>n+Math.round(l.amount!*100),0)===amount);
}
export async function recordFoodExpense(s:State,input:FoodExpenseInput,today:string):Promise<State>{
 if(s.foodExpenses?.some(e=>e.id===input.id))return s;
 if(!validCalendarDate(input.date)||!input.date||input.date>today||!foodSpendingKinds.includes(input.kind))throw Error('Choose a valid actual spending date and food type.');
 const paidCents=toCents(input.paid),nonFoodCents=toCents(input.nonFood??0),discountCents=input.discount===undefined?undefined:toCents(input.discount);
 if(paidCents<nonFoodCents||paidCents===nonFoodCents)throw Error('Enter a positive food-only paid amount; non-food items are excluded.');
 const merchant=input.merchant.trim(),description=input.description.trim();
 if(!merchant||!description)throw Error('Enter the merchant and what you bought.');
 const receipt=await expenseReceiptFingerprint(merchant,input.date,input.printedReceipt||'');
 const e:FoodExpense={id:input.id,date:input.date,kind:input.kind,merchant,description,paidCents,nonFoodCents,...(discountCents!==undefined?{discountCents}:{}),...(receipt?{receipt}:{})};
 if(receipt&&(s.logs.some(l=>l.type==='Purchase'&&l.receipt===receipt)||s.foodExpenses?.some(x=>x.receipt===receipt)))throw Error('This receipt is already recorded. Do not enter it twice.');
 if(e.kind==='groceries'&&existingGrocery(s,e))throw Error('A matching grocery purchase is already in your kitchen. Record it only once.');
 if((s.foodExpenses||[]).some(x=>!x.refundOf&&x.kind===e.kind&&x.date===e.date&&sameMerchant(x.merchant,e.merchant)&&x.paidCents-x.nonFoodCents===paidCents-nonFoodCents&&key(x.description)===key(e.description)&&(!receipt||!x.receipt||receipt===x.receipt)))throw Error('A matching food expense is already recorded. Use its original record or enter a distinct printed receipt number.');
 const next:State={...s,version:2,foodExpenses:[...(s.foodExpenses||[]),e]};if(!validWritableState(next))throw Error('Check your food expense details.');return next;
}
export function refundableFoodRecords(s:State){
 const refunded=new Map<string,number>();for(const e of s.foodExpenses||[])if(e.refundOf)refunded.set(e.refundOf,(refunded.get(e.refundOf)||0)+e.paidCents);
 return [...s.logs.filter(l=>l.type==='Purchase'&&l.currency==='AUD'&&l.amount!==null&&validCalendarDate(l.date)&&l.date).map(l=>({id:l.id,date:l.date,kind:'groceries' as const,merchant:l.store||'Store not recorded',description:l.name,amountCents:Math.round(l.amount!*100)})),...(s.foodExpenses||[]).filter(e=>!e.refundOf).map(e=>({id:e.id,date:e.date,kind:e.kind,merchant:e.merchant,description:e.description,amountCents:e.paidCents-e.nonFoodCents}))].map(x=>({...x,availableCents:x.amountCents-(refunded.get(x.id)||0)})).filter(x=>x.availableCents>0).sort((a,b)=>b.date.localeCompare(a.date));
}
export function refundFoodExpense(s:State,id:string,originalId:string,amount:number,date:string,today:string):State{
 if(s.foodExpenses?.some(e=>e.id===id))return s;
 const original=refundableFoodRecords(s).find(x=>x.id===originalId),paidCents=toCents(amount);
 if(!original||!validCalendarDate(date)||!date||date>today||date<original.date||paidCents<=0||paidCents>original.availableCents)throw Error('Choose a recorded purchase and a refund no greater than its remaining food amount.');
 const next:State={...s,version:2,foodExpenses:[...(s.foodExpenses||[]),{id,date,kind:original.kind,merchant:original.merchant,description:original.description,paidCents,nonFoodCents:0,refundOf:originalId}]};
 if(!validWritableState(next))throw Error('Check refund details.');return next;
}
export function deleteFoodExpense(s:State,id:string):State{
 if((s.foodExpenses||[]).some(x=>x.refundOf===id))throw Error('Remove linked refunds before deleting the original food expense.');
 return {...s,foodExpenses:(s.foodExpenses||[]).filter(x=>x.id!==id)};
}
