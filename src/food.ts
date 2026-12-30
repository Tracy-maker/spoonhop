import {catalogueEntry} from './auCatalogue.ts';
import {base,compatible,expired,soon,foodProductKey,key,localDate,dayOffset,stock,uid,type Batch,type FoodProfile,type Need,type PackageInfo,type PriceReference,type PrepMethod,type ProductEntry,type Recipe,type State,type Unit} from './model.ts';
import {lookupPrices,type Observation} from './prices.ts';
import {avoidedNames,avoidsName} from './recommendationPolicy.ts';
/** Catalogue is data, not per-country business rules. Custom names and tags are
 * per-kitchen records and are never automatically submitted to public APIs. */
export const foodCategories=['Unclassified','Fresh meat & seafood','Vegetables & fruit','Dairy & Eggs','Frozen foods','Prepared foods','Convenience meals','Ready-to-eat foods','Snacks & Sweets','Canned Food','Pickled & Preserved Food','Bakery','Beverages','Cooking Oils & Seasonings','Grains & Dry Goods','Plant-based Foods','Baking Supplies'] as const;
export const processingOptions=['Unknown','Fresh / raw','Frozen / unprepared','Semi-prepared','Heat and eat','Ready to eat','Shelf-stable'] as const;
export const prepMethods=['Direct','Reheat','Steam','Boil','Microwave','Air fryer','Oven','Pan / other'] as const;
export const packKinds=['pack','bag','box','bottle','can','jar','tray'] as const;
export function emptyFood(country?:string,source:FoodProfile['source']='manual'):FoodProfile{return {category:'Unclassified',tags:[],processing:'Unknown',...(country?{country}:{}),source}}
export function allFoodCategories(s:State){return [...new Set([...foodCategories,...s.batches.flatMap(b=>b.food?.category?[b.food.category]:[]),...(s.products||[]).map(p=>p.food.category)])]}
export function foodSearch(b:Batch,q:string){const search=key(q);return !search||[b.name,b.food?.brand,b.food?.barcode,b.food?.category,b.food?.processing,catalogueEntry(b.name)?.zh,...(catalogueEntry(b.name)?.aliases||[]),...(b.food?.tags||[])].some(x=>typeof x==='string'&&key(x).includes(search))}
export function packageQuantity(p:PackageInfo):{qty:number;unit:Unit}{
 if(!Number.isFinite(p.count)||p.count<=0||p.count>100000)throw Error('Enter a positive package count.');
 if(p.perPack===undefined&&p.unit===undefined)return {qty:p.count,unit:'pack'};
 if(!p.unit||!Number.isFinite(p.perPack)||!p.perPack||p.perPack<=0||p.count*p.perPack>1e9)throw Error('Enter the confirmed contents of one package.');
 return {qty:Math.round(p.count*p.perPack*100000)/100000,unit:p.unit};
}
export function cachedProduct(s:State,barcode:string){
 const cached=[...(s.products||[])].reverse().find(p=>p.food.barcode===barcode);if(cached)return cached;
 const batch=s.batches.find(b=>b.food?.barcode===barcode);if(batch?.food)return {key:foodProductKey(batch)!,name:batch.name,food:batch.food,storage:batch.storage,unit:batch.unit,confirmedAt:batch.purchaseDate};
 const log=[...s.logs].reverse().find(l=>l.type==='Purchase'&&l.food?.barcode===barcode);
 // Do not invent storage when only a historical purchase survives. Use the
 // current manual form's explicit storage selection on re-entry.
 if(log?.food&&log.items?.[0])return {key:foodProductKey({name:log.name,food:log.food})!,name:log.name,food:log.food,storage:undefined,unit:log.items[0].unit,confirmedAt:log.date};
}
export function cachePrefill(p:Omit<ProductEntry,'storage'>&{storage?:Batch['storage']},country?:string):Partial<Batch>{
 return {name:p.name,...(p.storage?{storage:p.storage}:{}),unit:p.unit,food:{...p.food,source:'barcode',priceSource:undefined,country,reference:undefined,stockLevel:undefined,package:p.food.package?{...p.food.package,count:1}:undefined},...(p.food.package?packageQuantity({...p.food.package,count:1}):{})}
}
/** Start a purchase with previously confirmed product metadata. A shortage of
 * part of a known package suggests a whole package, never an invented size.
 * User still confirms quantity, storage, price and label before any write. */
export function shoppingProductPrefill(s:State,n:Need,country?:string):Partial<Batch>{
 const product=n.productKey?s.products?.find(p=>p.key===n.productKey):undefined;
 const batch=n.productKey?s.batches.find(b=>foodProductKey(b)===n.productKey&&b.food):undefined;
 const profile=product?.food||batch?.food;
 if(!profile)return {name:n.name,qty:n.qty,unit:n.unit,food:{...emptyFood(country),category:catalogueEntry(n.name)?.category||'Unclassified'}};
 const food:FoodProfile={...profile,country,source:'manual',priceSource:undefined,reference:undefined,stockLevel:undefined};
 const storage=product?.storage||batch?.storage;
 if(food.package){
   const single={...food.package,count:1};
   const content=packageQuantity(single);
   if(compatible(n.unit,content.unit)){
     const count=Math.max(1,Math.ceil(base(n.qty,n.unit)/base(content.qty,content.unit)-1e-9));
     if(count<=100000){const pack={...single,count};return {name:n.name,...packageQuantity(pack),...(storage?{storage}:{}),food:{...food,package:pack}};}
   }
   // Incompatible/unknown demand: keep the recorded specification as a
   // single confirmed package. The user may adjust or explicitly clear it.
   return {name:n.name,...content,...(storage?{storage}:{}),food:{...food,package:single}};
 }
 return {name:n.name,qty:n.qty,unit:n.unit,...(storage?{storage}:{}),food};
}
export type QuickCandidateFilter={query?:string;freshOnly?:boolean;excludeUnconfirmed?:boolean;excludePackaged?:boolean};
export function quickCandidates(s:State,filter:QuickCandidateFilter={}){
 if(filter.excludePackaged)return [];
 const avoid=avoidedNames(s.settings.allergens);
 return s.batches.filter(b=>!expired(b)&&b.qty>0&&!!b.food&&['Ready to eat','Heat and eat','Semi-prepared','Frozen / unprepared'].includes(b.food.processing)&&!avoidsName(b.name,avoid)&&(!filter.query||foodSearch(b,filter.query))&&(!filter.freshOnly||soon(b))&&(!filter.excludeUnconfirmed||!!confirmedPrep(b))).sort((a,b)=>Number(!!confirmedPrep(b))-Number(!!confirmedPrep(a))||Number(soon(b))-Number(soon(a))||([a.date,a.reminder].filter(Boolean).sort()[0]||'9999').localeCompare([b.date,b.reminder].filter(Boolean).sort()[0]||'9999')||Number(b.food?.processing==='Ready to eat')-Number(a.food?.processing==='Ready to eat')||a.id.localeCompare(b.id))
}
export function confirmedPrep(b:Batch){
 const f=b.food;if(!f)return undefined;
 if(f.preparation?.confirmed&&f.preparation.instructions.trim())return {method:f.preparation.method,instructions:f.preparation.instructions,source:'Confirmed package' as const};
 if(f.processing==='Ready to eat')return {method:'Direct' as const,instructions:'Check the package, use-by label, allergens and actual storage before eating. Confirm the amount actually used.',source:'Confirmed ready-to-eat' as const};
}
export function quickNeed(b:Batch,qty:number):Need{
 const productKey=foodProductKey(b);if(!productKey||!Number.isFinite(qty)||qty<=0||qty>b.qty+0.00001||expired(b))throw Error('Check the available amount.');
 return {name:b.name,qty,unit:b.unit,productKey}
}
export function makeQuickRecipe(b:Batch,qty:number,side?:Need):Recipe{
 const prep=confirmedPrep(b);if(!prep)throw Error('Confirm the preparation instructions on the package first.');
 const ingredient=quickNeed(b,qty);return {id:'quick-'+uid(),name:b.name,region:'Quick meal',time:0,servings:1,ingredients:[ingredient,...(side?[side]:[])],steps:[prep.instructions],emoji:'',quick:prep}
}
export function persistQuickRecipe(s:State,r:Recipe):{state:State;recipe:Recipe}{
 const fingerprint=(x:Recipe)=>JSON.stringify([x.name,x.quick,x.ingredients,x.servings]);
 const existing=s.customRecipes.find(x=>x.quick&&fingerprint(x)===fingerprint(r));
 if(existing)return {state:s,recipe:existing};
 if(s.customRecipes.length>=500)throw Error('Recipe storage limit reached. Export a backup and review saved recipes.');
 return {state:{...s,customRecipes:[...s.customRecipes,r]},recipe:r};
}
export function quickStock(s:State,r:Recipe){return r.ingredients.map(n=>({...n,available:stock(s.batches,n)/base(1,n.unit)}))}
const spec=(s?:string)=>s?.trim().toLowerCase().replace(/\s+/g,'')||'';
function range(values:{price:number;date:string;store:string}[],b:Batch,source:PriceReference['source'],city?:string):PriceReference|undefined{
 if(values.length<2||!b.food?.country||!spec(b.food.packLabel)||!b.food.package)return undefined;
 const sameStore=b.store?values.filter(x=>key(x.store)===key(b.store)):[];const rows=sameStore.length>=2?sameStore:values;
 // Range is per package, never added to actual spending. Require two distinct observations.
 return {low:Math.min(...rows.map(x=>x.price)),high:Math.max(...rows.map(x=>x.price)),count:rows.length,currency:b.currency,country:b.food.country,checkedAt:localDate(),newest:[...rows].sort((a,b)=>b.date.localeCompare(a.date))[0].date,source,basis:'pack',spec:spec(b.food.packLabel),productKey:foodProductKey(b)}
}
export interface FoodPriceProvider {readonly name:PriceReference['source'];reference(s:State,b:Batch):Promise<PriceReference|undefined>}
export const personalPriceProvider:FoodPriceProvider={name:'Purchase history',async reference(s,b){
 const k=foodProductKey(b),f=b.food;if(!k||!f?.country||!spec(f.packLabel)||!f.package)return;
 const values=s.logs.filter(l=>l.type==='Purchase'&&l.id!==b.id&&l.amount!==null&&l.currency===b.currency&&!!l.food&&l.food.country===f.country&&spec(l.food.packLabel)===spec(f.packLabel)&&l.food.package&&l.food.package.count>0&&l.items?.length===1&&(()=>{try{const expected=packageQuantity(l.food!.package!);return compatible(expected.unit,l.items![0].unit)&&Math.abs(base(expected.qty,expected.unit)-base(l.items![0].qty,l.items![0].unit))<.0001}catch{return false}})()&&foodProductKey({name:l.name,food:l.food})===k&&l.date>=dayOffset(-90)&&l.date<=localDate()).map(l=>({price:l.amount!/l.food!.package!.count,date:l.date,store:l.store||''}));
 return range(values,b,'Purchase history')
}};
export function communityReference(rows:Observation[],b:Batch,city=''){
 const f=b.food;if(!f?.barcode||!f.country||!f.package||!spec(f.packLabel))return undefined;
 const exact=rows.filter(x=>x.productCode===f.barcode&&x.currency===b.currency&&x.country===f.country&&x.unit.toUpperCase()==='UNIT'&&spec(x.packLabel)===spec(f.packLabel));
 const cityRows=city?exact.filter(x=>key(x.city)===key(city)):[];const selected=cityRows.length>=2?cityRows:exact;
 // Avoid counting repeated row IDs or duplicate same-store/day/price observations.
 const seen=new Set<string>();const unique=selected.filter(x=>{const k=JSON.stringify([x.store,x.date,x.price]);if(seen.has(k))return false;seen.add(k);return true});
 return range(unique,b,'Open Prices')
}
export const openPricesProvider:FoodPriceProvider={name:'Open Prices',async reference(s,b){const f=b.food;if(!f?.barcode||f.country!=='AU'||b.currency!=='AUD'||!f.packLabel||!f.package)return;return communityReference(await lookupPrices(f.barcode,f.country,b.currency),b,s.settings.city)}};
export function referenceComparable(b:Batch,r:PriceReference){return !!b.food?.package&&r.productKey===foodProductKey(b)&&r.spec===spec(b.food.packLabel)&&r.currency===b.currency&&r.country===b.food.country&&r.checkedAt>=dayOffset(-30)&&r.checkedAt<=localDate()}
export function outsideReference(b:Batch,r:PriceReference){if(b.paid===null||!referenceComparable(b,r))return false;const paid=b.paid/b.food!.package!.count;return paid<r.low-.01||paid>r.high+.01}
