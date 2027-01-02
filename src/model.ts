import {validFoodSketch} from './foodSketch.ts';
import {catalogueCanonical} from './auCatalogue.ts';
import {validFridgeProfile,type FridgeProfile} from './fridgeProfile.ts';
export type Unit='g'|'kg'|'ml'|'L'|'pcs'|'portion'|'pack';
export type Processing='Unknown'|'Fresh / raw'|'Frozen / unprepared'|'Semi-prepared'|'Heat and eat'|'Ready to eat'|'Shelf-stable';
export type PrepMethod='Direct'|'Reheat'|'Steam'|'Boil'|'Microwave'|'Air fryer'|'Oven'|'Pan / other';
export type PackageInfo={kind:'pack'|'bag'|'box'|'bottle'|'can'|'jar'|'tray';count:number;perPack?:number;unit?:Unit};
export type PriceReference={low:number;high:number;count:number;currency:string;country:string;checkedAt:string;newest:string;source:'Purchase history'|'Open Prices';basis:'pack';spec:string;productKey?:string};
export type FoodProfile={category:string;tags:string[];processing:Processing;source?:'manual'|'receipt'|'barcode'|'photo';priceSource?:'receipt'|'user-confirmed';barcode?:string;brand?:string;packLabel?:string;package?:PackageInfo;country?:string;storageNote?:string;stockLevel?:'Enough'|'Low';preparation?:{method:PrepMethod;instructions:string;confirmed:true};reference?:PriceReference};
export type ProductEntry={key:string;name:string;food:FoodProfile;storage:Batch['storage'];unit:Unit;confirmedAt:string};
export type Batch={id:string;name:string;qty:number;unit:Unit;storage:'Fridge'|'Freezer'|'Pantry';date:string;label:'Use by'|'Best before'|'Unknown';paid:number|null;original:number|null;currency:string;store:string;purchaseDate:string;receipt?:string;reminder?:string;openedDate?:string;frozenDate?:string;preparedDate?:string;sketch?:string;food?:FoodProfile;};
export type Need={name:string;qty:number;unit:Unit;productKey?:string};
export type Recipe={id:string;name:string;region:string;time:number;servings:number;ingredients:Need[];steps:string[];emoji:string;quick?:{method:PrepMethod;instructions:string;source:'Confirmed package'|'Confirmed ready-to-eat'};};
export type CookingFeedback={like:'like'|'dislike'|'neutral';again?:boolean;difficulty?:'easy'|'right'|'hard';minutes?:number};
export type Log={id:string;date:string;type:'Purchase'|'Cook'|'Waste'|'Use'|'Adjust';name:string;amount:number|null;currency:string;items?:Need[];savings?:number;receipt?:string;store?:string;reason?:string;costs?:Record<string,number>;costUnknown?:boolean;servings?:number;mealId?:string;cookId?:string;recipeId?:string;feedback?:CookingFeedback;food?:FoodProfile;quickMeal?:boolean;};
export type Meal={id:string;date:string;slot:'Breakfast'|'Lunch'|'Dinner';recipeId:string;servings:number;completedAt?:string;cookId?:string;locked?:boolean;intent?:'skip'|'dine-out'};
export type Shop={id:string;name:string;qty:number;unit:Unit;bought:boolean;source?:'manual'|'plan';purchasedQty?:number;productKey?:string};
// Personal observations are not Purchase logs or pricing evidence. The
// optional field keeps existing v1 kitchens readable without a migration.
export type ShoppingOffer={id:string;name:string;store:string;observedOn:string;expiresOn?:string;currency:'AUD';amount?:number;quantity?:number;unit?:Unit;source?:string;notes?:string;region?:string;confirmedPack?:true};
export const maxShoppingOffers=100;

export const australianStates=['NSW','VIC','QLD','WA','SA','TAS','NT','ACT'] as const;
export type AustralianState=typeof australianStates[number];
export type Settings={country:string;city:string;stateOrTerritory?:AustralianState;currency:string;language:string;household:number;cuisine:string;customCuisine:string;allergens:string;groceryBudget?:{currency:string;amount:number};weeklyGroceryBudget?:{currency:'AUD';amount:number};fridgeProfile?:FridgeProfile;};
// Version 2 is opt-in on the first monthly goal/food expense. Existing v1
// kitchens remain readable and writable. Old strict v1 cloud readers reject
// v2 instead of replacing richer records with an older snapshot.
export const foodSpendingKinds=['groceries','restaurant','takeaway','cafe','other'] as const;
export type FoodSpendingKind=typeof foodSpendingKinds[number];
export type FoodBudgetScope='groceries'|'all-food';
export type MonthlyFoodGoal={month:string;amountCents:number|null;household:number;cuisine:string;scope:FoodBudgetScope;decision:'saved'|'skipped';updatedOn:string};
export type WeeklyFoodOverride={start:string;amountCents:number|null};
export type FoodExpense={id:string;date:string;kind:FoodSpendingKind;merchant:string;description:string;paidCents:number;nonFoodCents:number;discountCents?:number;receipt?:string;refundOf?:string};
export type State={version:1|2;batches:Batch[];logs:Log[];meals:Meal[];shopping:Shop[];favorites:string[];customRecipes:Recipe[];settings:Settings;demo:boolean;products?:ProductEntry[];offers?:ShoppingOffer[];monthlyGoals?:MonthlyFoodGoal[];weeklyFoodOverrides?:WeeklyFoodOverride[];foodExpenses?:FoodExpense[]};
export const uid=()=>crypto.randomUUID();
export const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const dayOffset=(n:number)=>{const d=new Date();d.setDate(d.getDate()+n);return localDate(d)};
export const normalize=(s:string)=>s.trim().toLocaleLowerCase().replace(/\s+/g,' ');
const synonyms:Record<string,string>={'tomatoes':'tomato','番茄':'tomato','西红柿':'tomato','eggs':'egg','鸡蛋':'egg','potatoes':'potato','土豆':'potato','马铃薯':'potato','洋葱':'onion','onions':'onion','胡萝卜':'carrot','carrots':'carrot','大米':'rice','米饭':'rice','鸡肉':'chicken','豆腐':'tofu','菠菜':'spinach','西兰花':'broccoli','大蒜':'garlic','面条':'noodles','姜':'ginger','蘑菇':'mushroom','mushrooms':'mushroom'};
export function ownValue<T>(record:Record<string,T>,name:string):T|undefined{return Object.hasOwn(record,name)?record[name]:undefined;}
export const key=(s:string)=>{const n=normalize(s);return catalogueCanonical(ownValue(synonyms,n)||n)};
// Separate generic matching, exact product/specification identity and physical batch IDs.
// Existing non-GTIN keys (three fields) remain readable; package count is a
// purchase amount, not identity. A missing/ambiguous legacy spec is never guessed.
export const base=(qty:number,unit:Unit)=>unit==='kg'||unit==='L'?qty*1000:qty;
export const dimension=(u:Unit)=>u==='g'||u==='kg'?'mass':u==='ml'||u==='L'?'volume':u;
export const compatible=(a:Unit,b:Unit)=>dimension(a)===dimension(b);
export const fromBase=(qty:number,unit:Unit)=>unit==='kg'||unit==='L'?qty/1000:qty;
const productParts=(b:{name:string;food?:FoodProfile})=>b.food?[b.name.trim().toLowerCase().replace(/\s+/g,' '),(b.food.brand||'').trim().toLowerCase().replace(/\s+/g,' '),b.food.processing]:undefined;
export function foodProductKey(b:{name:string;food?:FoodProfile}):string|undefined{
 const f=b.food,parts=productParts(b);if(!f||!parts)return undefined;
 if(f.barcode&&/^\d{8,14}$/.test(f.barcode))return 'gtin:'+f.barcode;
 const p=f.package,label=(f.packLabel||'').trim().toLowerCase().replace(/\s+/g,'');
 const spec=p||label?[p?.kind||'',p?.unit&&p.perPack!==undefined?base(p.perPack,p.unit):null,p?.unit?dimension(p.unit):'',label]:undefined;
 return 'food:'+JSON.stringify([...parts,spec??null]);
}
export function legacyProductKey(b:{name:string;food?:FoodProfile}):string|undefined{
 const parts=productParts(b);return parts&&!(b.food?.barcode&&/^\d{8,14}$/.test(b.food.barcode))?'food:'+JSON.stringify(parts):foodProductKey(b);
}
export function isLegacyProductKey(k:string){if(!k.startsWith('food:'))return false;try{const p=JSON.parse(k.slice(5));return Array.isArray(p)&&p.length===3&&p.every(v=>typeof v==='string')}catch{return false}}
export function needIdentity(n:Need){return JSON.stringify([n.productKey?'product':'name',n.productKey||key(n.name),dimension(n.unit)])}
// Resolve an old name/brand/processing key only when its physical stock
// universe presents a single compatible specification. Do not substitute
// modern exact keys, a brand barcode, or infer a spec from an illustration.
export function resolveProductNeed(n:Need,batches:readonly Batch[]):Need|undefined{
 if(!n.productKey||!isLegacyProductKey(n.productKey))return n;
 const keys=new Set(batches.filter(b=>b.qty>0&&compatible(b.unit,n.unit)&&legacyProductKey(b)===n.productKey).map(foodProductKey));
 return keys.size===1?{...n,productKey:[...keys][0]}:keys.size===0?n:undefined;
}
export function matchesNeed(b:Batch,n:Need,universe:readonly Batch[]=[b]){
 if(!compatible(b.unit,n.unit))return false;
 if(n.productKey){const resolved=resolveProductNeed(n,universe);return !!resolved&&foodProductKey(b)===resolved.productKey;}
 return key(b.name)===key(n.name)&&!['Heat and eat','Semi-prepared'].includes(b.food?.processing||'');
}
export const money=(v:number,c:string)=>{try{return new Intl.NumberFormat(undefined,{style:'currency',currency:c,currencyDisplay:'narrowSymbol'}).format(v)+' '+c}catch{return v.toFixed(2)+' '+c}};
export const expired=(b:Batch,today=localDate())=>b.label==='Use by'&&!!b.date&&b.date<today;
export const soon=(b:Batch,today=localDate(),end=(()=>{const d=new Date(today+'T12:00:00');d.setDate(d.getDate()+3);return localDate(d)})())=>!expired(b,today)&&[b.date,b.reminder].some(d=>!!d&&d<=end);
export const overdue=(b:Batch,today=localDate())=>!expired(b,today)&&[b.label==='Best before'?b.date:'',b.reminder].some(d=>!!d&&d<today);
export const stock=(batches:Batch[],need:Need)=>{const resolved=resolveProductNeed(need,batches);return resolved?batches.filter(b=>b.qty>0&&matchesNeed(b,resolved,batches)&&!expired(b)).reduce((s,b)=>s+base(b.qty,b.unit),0):0};
export const scaled=(r:Recipe,servings:number)=>r.ingredients.map(n=>({...n,qty:Math.round(n.qty*servings/r.servings*1000)/1000}));
export function combinedNeeds(needs:Need[]):Need[]{const grouped=new Map<string,Need>();for(const n of needs){if(!Number.isFinite(n.qty)||n.qty<=0)continue;const id=needIdentity(n),same=grouped.get(id);if(same)same.qty=fromBase(base(same.qty,same.unit)+base(n.qty,n.unit),same.unit);else grouped.set(id,{...n})}return [...grouped.values()];}
type DatedNeed=Need&{date?:string};
export type StockAllocation={batchId:string;need:Need;quantity:number;unit:Unit;cost:number|null;currency:string};
const stockEps=.00001;
const orderedBatch=(a:Batch,b:Batch)=>(a.date||a.reminder||'9999').localeCompare(b.date||b.reminder||'9999')||(a.purchaseDate||'9999').localeCompare(b.purchaseDate||'9999')||a.id.localeCompare(b.id);
// One immutable reservation ledger serves availability, costs, cooking and
// shopping. Exact identities reserve first; chronological expiry is evaluated
// at each need's date. Generic needs may use only what remains. Shared keys
// can never allocate the same physical volume twice.
export function allocateInventory(batches:readonly Batch[],needs:readonly DatedNeed[],today=localDate(),policy:'actual'|'plan'='actual'){
 const next=batches.map(b=>({...b})),remaining=new Map(batches.map(b=>[b.id,Math.max(0,base(b.qty,b.unit))]));
 const grouped=new Map<string,DatedNeed>();
 for(const n of needs){if(!Number.isFinite(n.qty)||n.qty<=0||!n.name.trim())continue;const k=JSON.stringify([n.date||today,needIdentity(n)]),previous=grouped.get(k);if(previous)previous.qty=fromBase(base(previous.qty,previous.unit)+base(n.qty,n.unit),previous.unit);else grouped.set(k,{...n});}
 const requests=[...grouped.values()].map(n=>({n,resolved:resolveProductNeed(n,batches)}));
 // A modern exact key has greater specificity than a legacy compatible key.
 const rank=(r:typeof requests[number])=>r.n.productKey?(r.resolved?0:1):2;
 requests.sort((a,b)=>rank(a)-rank(b)||(a.n.date||today).localeCompare(b.n.date||today)||needIdentity(a.n).localeCompare(needIdentity(b.n)));
 // Index the same sorted physical batches by exact/generic identity once.
 // Matching order and legacy-spec resolution are unchanged, but a planner
 // does not repeatedly scan unrelated stock for every ingredient.
 const candidates=new Map<string,Batch[]>();
 const index=(id:string,b:Batch)=>{const rows=candidates.get(id);if(rows)rows.push(b);else candidates.set(id,[b]);};
 for(const b of [...batches].sort(orderedBatch)){
  const productKey=foodProductKey(b);
  if(productKey)index(needIdentity({...b,productKey}),b);
  if(!['Heat and eat','Semi-prepared'].includes(b.food?.processing||''))index(needIdentity({...b,productKey:undefined}),b);
 }
 const allocations:StockAllocation[]=[],missing:Need[]=[],datedMissing:{date:string;need:Need}[]=[],totals:Record<string,number>={};
 let unknown=false;const urgent=new Set<string>();
 for(const {n,resolved} of requests){
   let left=base(n.qty,n.unit);const {date,...plain}=n;
   if(resolved)for(const b of candidates.get(needIdentity(resolved))||[]){
      if(left<=stockEps)break;
      const free=remaining.get(b.id)||0;if(free<=stockEps||expired(b,date||today)||policy==='plan'&&b.label==='Best before'&&!!b.date&&b.date<(date||today)||!compatible(b.unit,resolved.unit))continue;
      // The index uses the resolved identity against the original universe;
      // never re-resolve a legacy key after another demand empties a batch.
      const used=Math.min(left,free),cost=b.paid===null?null:b.paid*used/base(b.qty,b.unit);
      remaining.set(b.id,Math.max(0,free-used));left-=used;
      allocations.push({batchId:b.id,need:plain,quantity:fromBase(used,b.unit),unit:b.unit,cost,currency:b.currency});
      if(cost===null)unknown=true;else totals[b.currency]=(totals[b.currency]||0)+cost;
      if(soon(b,date||today))urgent.add(needIdentity(plain));
   }
   if(left>stockEps){const need={...plain,qty:fromBase(left,n.unit)};missing.push(need);datedMissing.push({date:date||today,need});unknown=true;}
 }
 for(const b of next){const before=base(b.qty,b.unit),after=remaining.get(b.id)||0;if(after===before)continue;
   const ratio=before>0?after/before:0;b.qty=Math.max(0,Math.round(fromBase(after,b.unit)*100000)/100000);
   if(b.paid!==null)b.paid*=ratio;if(b.original!==null)b.original*=ratio;}
 return {batches:next.filter(b=>b.qty>0),missing:combinedNeeds(missing),datedMissing,costs:{totals,unknown},allocations,urgency:urgent.size};
}
export function match(batches:Batch[],r:Recipe,servings:number){const needs=combinedNeeds(scaled(r,servings)),allocated=allocateInventory(batches,needs,localDate(),'plan');return {missing:allocated.missing,available:needs.length-allocated.missing.length,total:needs.length,urgency:allocated.urgency};}
export function assertAllocated(result:{missing:Need[]}){if(result.missing.length)throw Error('Not enough usable '+result.missing[0].name+' in your kitchen. Review the actual amount.');}
export function deduct(batches:Batch[],needs:Need[]){const result=allocateInventory(batches,needs);assertAllocated(result);return result.batches;}
export function estimatedCost(batches:Batch[],needs:Need[]){return allocateInventory(batches,needs).costs;}
export const regions=[['Australia','AUD','English']] as const;
export const initial=():State=>({version:1,batches:[],logs:[],meals:[],shopping:[],favorites:[],customRecipes:[],demo:false,settings:{country:'',city:'',currency:'',language:'English',household:2,cuisine:'Any cuisine',customCuisine:'',allergens:''}});
/** History keeps the purchase evidence, not a duplicated instruction manual. */
export function purchaseFoodSnapshot(f?:FoodProfile):FoodProfile|undefined{
 if(!f)return undefined;const {preparation,storageNote,stockLevel,...rest}=f;return {...rest,tags:[]};
}
export function addBatch(state:State,batch:Batch):State{if(!batch.name.trim()||!Number.isFinite(batch.qty)||batch.qty<=0||!batch.currency||batch.paid!==null&&(!Number.isFinite(batch.paid)||batch.paid<0))throw Error('Check the name, amount, currency and price.');if(state.batches.some(b=>b.id===batch.id)||state.logs.some(l=>l.id===batch.id)||state.foodExpenses?.some(e=>e.id===batch.id))return state;return {...state,batches:[...state.batches,batch],logs:[...state.logs,{id:batch.id,date:batch.purchaseDate,type:'Purchase',name:batch.name,amount:batch.paid,currency:batch.currency,receipt:batch.receipt,store:batch.store,items:[{name:batch.name,qty:batch.qty,unit:batch.unit,productKey:foodProductKey(batch)}],food:purchaseFoodSnapshot(batch.food),savings:batch.paid!==null&&batch.original!==null?Math.max(0,batch.original-batch.paid):undefined}]}}
export async function openDB(){return await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('spoonhop-pages-demo',1);req.onupgradeneeded=()=>req.result.createObjectStore('kitchen');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
// Keep v2 device data on a separate key. An installed old v1 client only
// knows "state", so it cannot accidentally replace newer monthly records.
export async function loadState():Promise<State>{const db=await openDB();return await new Promise((resolve,reject)=>{const tx=db.transaction('kitchen'),store=tx.objectStore('kitchen'),r=store.get('state-v2');r.onsuccess=()=>{if(r.result!==undefined){db.close();if(r.result.version!==2||!validState(r.result)){reject(Error('Monthly kitchen requires recovery; export a backup before editing.'));return;}resolve(r.result);return;}const old=store.get('state');old.onsuccess=()=>{db.close();resolve(old.result||initial())};old.onerror=()=>{db.close();reject(old.error)}};r.onerror=()=>{db.close();reject(r.error)}})}
export async function saveState(state:State){const db=await openDB();await new Promise<void>((resolve,reject)=>{const tx=db.transaction('kitchen','readwrite'),store=tx.objectStore('kitchen');if(state.version===2)store.put(state,'state-v2');else{const check=store.get('state-v2');check.onsuccess=()=>{if(check.result!==undefined){tx.abort();reject(Error('Update to the current kitchen version before saving.'));return;}store.put(state,'state')};check.onerror=()=>{tx.abort();reject(check.error)}}tx.oncomplete=()=>{db.close();resolve()};tx.onabort=()=>{db.close();reject(tx.error||Error('Kitchen save refused.'))};tx.onerror=()=>{db.close();reject(tx.error)}})}
const text=(v:unknown,max=200):v is string=>typeof v==='string'&&v.length<=max;
const finite=(v:unknown,min=0,max=1e9):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const date=(v:unknown)=>typeof v==='string'&&(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))||v==='');
const currency=(v:unknown)=>typeof v==='string'&&/^[A-Z]{3}$/.test(v);
const unit=(v:unknown)=>typeof v==='string'&&['g','kg','ml','L','pcs','portion','pack'].includes(v);
const moneyValue=(v:unknown)=>v===null||finite(v);
const obj=(v:unknown):v is Record<string,unknown>=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const need=(v:unknown)=>obj(v)&&text(v.name)&&!!v.name.trim()&&finite(v.qty,0.00001)&&unit(v.unit)&&(v.productKey===undefined||text(v.productKey,600));
const list=(v:unknown,max:number,validate:(x:unknown)=>boolean)=>Array.isArray(v)&&v.length<=max&&v.every(validate);
const id=(v:unknown)=>text(v,128)&&v.length>0;
const enumValue=(values:readonly string[],value:unknown)=>typeof value==='string'&&values.includes(value);
const processing=(v:unknown)=>enumValue(['Unknown','Fresh / raw','Frozen / unprepared','Semi-prepared','Heat and eat','Ready to eat','Shelf-stable'],v);
const method=(v:unknown)=>enumValue(['Direct','Reheat','Steam','Boil','Microwave','Air fryer','Oven','Pan / other'],v);
function foodValid(f:unknown):boolean{
 if(!obj(f)||!text(f.category,100)||!list(f.tags,25,x=>text(x,80))||!processing(f.processing)||f.source!==undefined&&!enumValue(['manual','receipt','barcode','photo'],f.source)||f.priceSource!==undefined&&!enumValue(['receipt','user-confirmed'],f.priceSource))return false;
 if(f.barcode!==undefined&&(typeof f.barcode!=='string'||!/^\d{8,14}$/.test(f.barcode)))return false;
 if(f.brand!==undefined&&!text(f.brand,120)||f.packLabel!==undefined&&!text(f.packLabel,120)||f.storageNote!==undefined&&!text(f.storageNote,1000)||f.country!==undefined&&(typeof f.country!=='string'||!(/^[A-Z]{2}$/.test(f.country)))||f.stockLevel!==undefined&&!enumValue(['Enough','Low'],f.stockLevel))return false;
 if(f.package!==undefined){const p=f.package;if(!obj(p)||!enumValue(['pack','bag','box','bottle','can','jar','tray'],p.kind)||!finite(p.count,.00001,100000)||p.perPack!==undefined&&(!finite(p.perPack,.00001)||!unit(p.unit))||p.perPack===undefined&&p.unit!==undefined)return false}
 if(f.preparation!==undefined){const p=f.preparation;if(!obj(p)||!method(p.method)||p.confirmed!==true||!text(p.instructions,2000)||!p.instructions.trim())return false}
 if(f.reference!==undefined){const r=f.reference;if(!obj(r)||!finite(r.low)||!finite(r.high)||r.low>r.high||!finite(r.count,2,1000)||!currency(r.currency)||!text(r.country,2)||!date(r.checkedAt)||!date(r.newest)||!enumValue(['Purchase history','Open Prices'],r.source)||r.basis!=='pack'||!text(r.spec,200)||r.productKey!==undefined&&!text(r.productKey,600))return false}
 return true;
}
const distinct=(v:unknown[])=>new Set(v.map(x=>(x as {id:string}).id)).size===v.length;
export function validShoppingOffer(v:unknown):v is ShoppingOffer{
 if(!obj(v)||!only(v,'id name store observedOn expiresOn currency amount quantity unit source notes region confirmedPack')||!id(v.id)||!text(v.name,160)||!v.name.trim()||!text(v.store,120)||!v.store.trim()||v.currency!=='AUD'||!validCalendarDate(v.observedOn)||!v.observedOn)return false;
 if(v.expiresOn!==undefined&&(!validCalendarDate(v.expiresOn)||!v.expiresOn||v.expiresOn<v.observedOn))return false;
 if(v.source!==undefined&&!text(v.source,250)||v.notes!==undefined&&!text(v.notes,500)||v.region!==undefined&&(!text(v.region,120)||!v.region.trim())||v.confirmedPack!==undefined&&v.confirmedPack!==true)return false;
 if(v.confirmedPack===true&&(!v.expiresOn||!v.region||!v.source||!v.source.trim()||v.amount===undefined||v.quantity===undefined||v.unit===undefined))return false;
 // An observed amount must name its quantity and unit. No price = unknown;
 // do not fabricate a unit price from incomplete note evidence.
 const noPrice=v.amount===undefined&&v.quantity===undefined&&v.unit===undefined;
 return noPrice||finite(v.amount,0,100000)&&finite(v.quantity,.00001,1000000)&&unit(v.unit);
}

export function validState(v:unknown):v is State{
 if(!obj(v)||v.version!==1&&v.version!==2||typeof v.demo!=='boolean'||!obj(v.settings))return false;
 const q=v.settings;
 if(q.fridgeProfile!==undefined&&!validFridgeProfile(q.fridgeProfile))return false;
 if(!text(q.country)||!text(q.city)||(q.stateOrTerritory!==undefined&&!enumValue(australianStates,q.stateOrTerritory))||!(currency(q.currency)||q.currency==='')||!text(q.language)||!finite(q.household,1,20)||!Number.isInteger(q.household)||!text(q.cuisine)||!text(q.customCuisine)||!text(q.allergens,1000)||(q.groceryBudget!==undefined&&(!obj(q.groceryBudget)||!currency(q.groceryBudget.currency)||!finite(q.groceryBudget.amount)))||(q.weeklyGroceryBudget!==undefined&&(!obj(q.weeklyGroceryBudget)||q.weeklyGroceryBudget.currency!=='AUD'||!finite(q.weeklyGroceryBudget.amount))))return false;
 if(!list(v.batches,3000,b=>obj(b)&&id(b.id)&&need(b)&&enumValue(['Fridge','Freezer','Pantry'],b.storage)&&date(b.date)&&enumValue(['Use by','Best before','Unknown'],b.label)&&(b.label==='Unknown'||!!b.date)&&moneyValue(b.paid)&&moneyValue(b.original)&&currency(b.currency)&&text(b.store)&&date(b.purchaseDate)&&(b.reminder===undefined||date(b.reminder))&&[b.openedDate,b.frozenDate,b.preparedDate].every(d=>d===undefined||date(d))&&(b.receipt===undefined||text(b.receipt,200))&&(b.sketch===undefined||validFoodSketch(b.sketch))&&(b.food===undefined||foodValid(b.food))))return false;
 if(!list(v.logs,4000,l=>obj(l)&&id(l.id)&&date(l.date)&&enumValue(['Purchase','Cook','Waste','Use','Adjust'],l.type)&&text(l.name,500)&&moneyValue(l.amount)&&currency(l.currency)&&(l.savings===undefined||finite(l.savings))&&(l.receipt===undefined||text(l.receipt,200))&&(l.items===undefined||list(l.items,100,need))&&(l.store===undefined||text(l.store))&&(l.reason===undefined||text(l.reason))&&(l.costs===undefined||obj(l.costs)&&Object.entries(l.costs).length<=100&&Object.entries(l.costs).every(([c,n])=>currency(c)&&finite(n)))&&(l.costUnknown===undefined||typeof l.costUnknown==='boolean')&&(l.servings===undefined||finite(l.servings,1,20))&&(l.mealId===undefined||id(l.mealId))&&(l.cookId===undefined||id(l.cookId))&&(l.recipeId===undefined||id(l.recipeId))&&(l.food===undefined||foodValid(l.food))&&(l.quickMeal===undefined||typeof l.quickMeal==='boolean')&&(l.feedback===undefined||obj(l.feedback)&&enumValue(['like','dislike','neutral'],l.feedback.like)&&(l.feedback.again===undefined||typeof l.feedback.again==='boolean')&&(l.feedback.difficulty===undefined||enumValue(['easy','right','hard'],l.feedback.difficulty))&&(l.feedback.minutes===undefined||finite(l.feedback.minutes,0,1440)))))return false;
 if(!list(v.meals,1500,m=>obj(m)&&id(m.id)&&date(m.date)&&enumValue(['Breakfast','Lunch','Dinner'],m.slot)&&(m.intent===undefined?id(m.recipeId):enumValue(['skip','dine-out'],m.intent)&&m.recipeId===''&&m.completedAt===undefined&&m.cookId===undefined)&&finite(m.servings,1,20)&&(m.completedAt===undefined||date(m.completedAt))&&(m.cookId===undefined||id(m.cookId))&&(m.locked===undefined||typeof m.locked==='boolean')))return false;
 if(!list(v.shopping,2000,m=>obj(m)&&id(m.id)&&need(m)&&typeof m.bought==='boolean'&&(m.source===undefined||m.source==='manual'||m.source==='plan')&&(m.purchasedQty===undefined||finite(m.purchasedQty))&&(m.productKey===undefined||text(m.productKey,600))))return false;
 if(v.offers!==undefined&&(!list(v.offers,maxShoppingOffers,validShoppingOffer)||!distinct(v.offers as unknown[])))return false;
 const integerCents=(x:unknown)=>finite(x,0,100_000_000_000)&&Number.isSafeInteger(x);
 const maybeCents=(x:unknown)=>x===null||integerCents(x);
 const month=(x:unknown)=>typeof x==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(x)&&validCalendarDate(x+'-01');
 const actualDay=(x:unknown)=>validCalendarDate(x)&&x!=='';
 const unique=(rows:unknown[],field:string)=>new Set(rows.map(r=>(r as Record<string,unknown>)[field])).size===rows.length;
 if(v.version===1&&(v.monthlyGoals!==undefined||v.weeklyFoodOverrides!==undefined||v.foodExpenses!==undefined))return false;
 if(v.monthlyGoals!==undefined&&(!list(v.monthlyGoals,240,m=>obj(m)&&only(m,'month amountCents household cuisine scope decision updatedOn')&&month(m.month)&&maybeCents(m.amountCents)&&Number.isInteger(m.household)&&finite(m.household,1,20)&&text(m.cuisine,200)&&enumValue(['groceries','all-food'],m.scope)&&enumValue(['saved','skipped'],m.decision)&&(m.decision!=='skipped'||m.amountCents===null)&&actualDay(m.updatedOn)&&String(m.updatedOn).slice(0,7)===m.month)||!unique(v.monthlyGoals as unknown[],'month')))return false;
 if(v.weeklyFoodOverrides!==undefined&&(!list(v.weeklyFoodOverrides,1040,w=>obj(w)&&only(w,'start amountCents')&&actualDay(w.start)&&new Date(w.start+'T12:00:00Z').getUTCDay()===1&&maybeCents(w.amountCents))||!unique(v.weeklyFoodOverrides as unknown[],'start')))return false;
 if(v.foodExpenses!==undefined&&(!list(v.foodExpenses,4000,e=>obj(e)&&only(e,'id date kind merchant description paidCents nonFoodCents discountCents receipt refundOf')&&id(e.id)&&actualDay(e.date)&&enumValue(foodSpendingKinds,e.kind)&&text(e.merchant,120)&&!!e.merchant.trim()&&text(e.description,200)&&integerCents(e.paidCents)&&integerCents(e.nonFoodCents)&&Number(e.nonFoodCents)<=Number(e.paidCents)&&(e.discountCents===undefined||integerCents(e.discountCents))&&(e.receipt===undefined||typeof e.receipt==='string'&&/^receipt-v2-[a-f0-9]{64}$/.test(e.receipt))&&(e.refundOf===undefined||id(e.refundOf)&&e.nonFoodCents===0&&e.discountCents===undefined&&Number(e.paidCents)>0&&e.receipt===undefined))||!distinct(v.foodExpenses as unknown[])))return false;
 // Link refunds to actual AUD purchase evidence, never a forecast, and cap
 // cumulative refunds at the original food-only paid amount.
 if(v.foodExpenses!==undefined){const expenses=v.foodExpenses as FoodExpense[],logs=v.logs as Log[],originals=new Map<string,{cents:number;kind:FoodSpendingKind;date:string}>(),refunded=new Map<string,number>(),refs=new Set<string>(),logIds=new Set(logs.map(l=>l.id)),logReceipts=new Set(logs.filter(l=>l.type==='Purchase'&&l.receipt).map(l=>l.receipt));
  for(const l of logs)if(l.type==='Purchase'&&l.currency==='AUD'&&l.amount!==null)originals.set(l.id,{cents:Math.round(l.amount*100),kind:'groceries',date:l.date});
  for(const e of expenses){if(logIds.has(e.id))return false;if(e.receipt){if(refs.has(e.receipt)||logReceipts.has(e.receipt))return false;refs.add(e.receipt);}if(!e.refundOf)originals.set(e.id,{cents:e.paidCents-e.nonFoodCents,kind:e.kind,date:e.date});}
  for(const e of expenses)if(e.refundOf){const prior=originals.get(e.refundOf);if(!prior||prior.kind!==e.kind||prior.date>e.date)return false;const sum=(refunded.get(e.refundOf)||0)+e.paidCents;if(sum>prior.cents)return false;refunded.set(e.refundOf,sum);}
 }

 if(!list(v.favorites,1000,x=>id(x)))return false;
 if(!list(v.customRecipes,500,r=>obj(r)&&id(r.id)&&text(r.name)&&text(r.region)&&finite(r.time,r.quick?0:1,1440)&&(r.quick===undefined||obj(r.quick)&&method(r.quick.method)&&text(r.quick.instructions,2000)&&enumValue(['Confirmed package','Confirmed ready-to-eat'],r.quick.source))&&finite(r.servings,1,20)&&text(r.emoji,40)&&list(r.ingredients,100,need)&&list(r.steps,100,x=>text(x,2000))))return false;
 if(v.products!==undefined&&(!list(v.products,1000,p=>obj(p)&&text(p.key,600)&&text(p.name)&&foodValid(p.food)&&enumValue(['Fridge','Freezer','Pantry'],p.storage)&&unit(p.unit)&&date(p.confirmedAt))||new Set((v.products as ProductEntry[]).map(p=>p.key)).size!==(v.products as ProductEntry[]).length))return false;
 const s=v as unknown as State;
 return [s.batches,s.logs,s.meals,s.shopping,s.customRecipes].every(distinct);
}

// Keep the legacy reader tolerant so existing saved kitchens can be opened and
// exported. New imports and cloud writes must meet the explicit v1 schema.
// No unknown fields or invalid dates are silently dropped from historical data.
export const validCalendarDate=(v:unknown):v is string=>typeof v==='string'&&(v===''||(/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v));
const only=(v:object,keys:string)=>Object.keys(v).every(k=>keys.split(' ').includes(k));
const needFields=(n:Need)=>only(n,'name qty unit productKey');
const foodFields=(f:FoodProfile)=>only(f,'category tags processing source priceSource barcode brand packLabel package country storageNote stockLevel preparation reference')&&
 (!f.package||only(f.package,'kind count perPack unit'))&&
 (!f.preparation||only(f.preparation,'method instructions confirmed'))&&
 (!f.reference||only(f.reference,'low high count currency country checkedAt newest source basis spec productKey')&&validCalendarDate(f.reference.checkedAt)&&validCalendarDate(f.reference.newest));
export function validWritableState(v:unknown):v is State{
 if(!validState(v)||!only(v,'version batches logs meals shopping favorites customRecipes settings demo products offers monthlyGoals weeklyFoodOverrides foodExpenses')||
 !only(v.settings,'country city stateOrTerritory currency language household cuisine customCuisine allergens groceryBudget weeklyGroceryBudget fridgeProfile')||
 (v.settings.groceryBudget&&!only(v.settings.groceryBudget,'currency amount'))||(v.settings.weeklyGroceryBudget&&!only(v.settings.weeklyGroceryBudget,'currency amount')))return false;
 const dates=(...values:(string|undefined)[])=>values.every(x=>x===undefined||validCalendarDate(x));
 return v.batches.every(b=>only(b,'id name qty unit storage date label paid original currency store purchaseDate receipt reminder openedDate frozenDate preparedDate sketch food')&&dates(b.date,b.purchaseDate,b.reminder,b.openedDate,b.frozenDate,b.preparedDate)&&(!b.food||foodFields(b.food)))&&
 v.logs.every(l=>only(l,'id date type name amount currency items savings receipt store reason costs costUnknown servings mealId cookId recipeId feedback food quickMeal')&&dates(l.date)&&(!l.items||l.items.every(needFields))&&(!l.food||foodFields(l.food))&&(!l.feedback||only(l.feedback,'like again difficulty minutes')))&&
 v.meals.every(m=>only(m,'id date slot recipeId servings completedAt cookId locked intent')&&dates(m.date,m.completedAt))&&
 v.shopping.every(m=>only(m,'id name qty unit bought source purchasedQty productKey'))&&
 v.customRecipes.every(r=>only(r,'id name region time servings ingredients steps emoji quick')&&r.ingredients.every(needFields)&&(!r.quick||only(r.quick,'method instructions source')))&&
 (!v.products||v.products.every(p=>only(p,'key name food storage unit confirmedAt')&&dates(p.confirmedAt)&&foodFields(p.food)));
}
