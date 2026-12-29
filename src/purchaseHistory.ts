import {marketCountryCode,marketCurrency} from './locale.ts';
import {normalize,type Log} from './model.ts';

const commonStores=['Coles','Woolworths','ALDI','IGA','Costco','Harris Farm Markets'];
/** Suggestions only, never an inferred purchase source. The input also accepts
 * any independent grocer, local market or custom store name. */
export function purchaseStoreSuggestions(logs:readonly Log[]){
 const names=new Map<string,string>(commonStores.map(name=>[normalize(name),name]));
 for(const log of [...logs].reverse())if(log.type==='Purchase'&&log.currency===marketCurrency&&(!log.food?.country||log.food.country===marketCountryCode)){
  const name=log.store?.trim(),k=name&&normalize(name);
  if(name&&k&&!names.has(k))names.set(k,name);
  if(names.size>=30)break;
 }
 return [...names.values()];
}

/** The purchase ledger holds original paid totals and quantities. Batch value
 * is remaining stock cost after use/waste/cooking and is not a paid price. */
export function purchaseHistoryRows(logs:readonly Log[],query=''){
 const search=normalize(query);
 return [...logs].reverse().filter(log=>log.type==='Purchase'&&(!search||[log.name,log.store||'',log.food?.brand||''].some(x=>normalize(x).includes(search)))).sort((a,b)=>b.date.localeCompare(a.date));
}
