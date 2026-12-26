export type Unit='g'|'kg'|'ml'|'L'|'pcs'|'portion'|'pack';
export type Processing='Unknown'|'Fresh / raw'|'Frozen / unprepared'|'Semi-prepared'|'Heat and eat'|'Ready to eat'|'Shelf-stable';
export type PrepMethod='Direct'|'Reheat'|'Steam'|'Boil'|'Microwave'|'Air fryer'|'Oven'|'Pan / other';
export type PackageInfo={kind:'pack'|'bag'|'box'|'bottle'|'can'|'jar'|'tray';count:number;perPack?:number;unit?:Unit};
export type PriceReference={low:number;high:number;count:number;currency:string;country:string;checkedAt:string;newest:string;source:'Purchase history'|'Open Prices';basis:'pack';spec:string;productKey?:string};
export type FoodProfile={category:string;tags:string[];processing:Processing;source?:'manual'|'receipt'|'barcode'|'photo';priceSource?:'receipt'|'user-confirmed';barcode?:string;brand?:string;packLabel?:string;package?:PackageInfo;country?:string;storageNote?:string;stockLevel?:'Enough'|'Low';preparation?:{method:PrepMethod;instructions:string;confirmed:true};reference?:PriceReference};
export type ProductEntry={key:string;name:string;food:FoodProfile;storage:Batch['storage'];unit:Unit;confirmedAt:string};
export type Batch={id:string;name:string;qty:number;unit:Unit;storage:'Fridge'|'Freezer'|'Pantry';date:string;label:'Use by'|'Best before'|'Unknown';paid:number|null;original:number|null;currency:string;store:string;purchaseDate:string;receipt?:string;reminder?:string;openedDate?:string;frozenDate?:string;preparedDate?:string;food?:FoodProfile;};
export type Need={name:string;qty:number;unit:Unit;productKey?:string};
export type Recipe={id:string;name:string;region:string;time:number;servings:number;ingredients:Need[];steps:string[];emoji:string;quick?:{method:PrepMethod;instructions:string;source:'Confirmed package'|'Confirmed ready-to-eat'};};
export type CookingFeedback={like:'like'|'dislike'|'neutral';again?:boolean;difficulty?:'easy'|'right'|'hard';minutes?:number};
export type Log={id:string;date:string;type:'Purchase'|'Cook'|'Waste'|'Use'|'Adjust';name:string;amount:number|null;currency:string;items?:Need[];savings?:number;receipt?:string;store?:string;reason?:string;costs?:Record<string,number>;costUnknown?:boolean;servings?:number;mealId?:string;cookId?:string;recipeId?:string;feedback?:CookingFeedback;food?:FoodProfile;quickMeal?:boolean;};
export type Meal={id:string;date:string;slot:'Breakfast'|'Lunch'|'Dinner';recipeId:string;servings:number;completedAt?:string;cookId?:string};
export type Shop={id:string;name:string;qty:number;unit:Unit;bought:boolean;source?:'manual'|'plan';purchasedQty?:number;productKey?:string};
export type Settings={country:string;city:string;currency:string;language:string;household:number;cuisine:string;customCuisine:string;allergens:string;groceryBudget?:{currency:string;amount:number};};
export type State={version:1;batches:Batch[];logs:Log[];meals:Meal[];shopping:Shop[];favorites:string[];customRecipes:Recipe[];settings:Settings;demo:boolean;products?:ProductEntry[]};
export const uid=()=>crypto.randomUUID();
export const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const dayOffset=(n:number)=>{const d=new Date();d.setDate(d.getDate()+n);return localDate(d)};
export const normalize=(s:string)=>s.trim().toLocaleLowerCase().replace(/\s+/g,' ');
const synonyms:Record<string,string>={'tomatoes':'tomato','番茄':'tomato','西红柿':'tomato','eggs':'egg','鸡蛋':'egg','potatoes':'potato','土豆':'potato','马铃薯':'potato','洋葱':'onion','onions':'onion','胡萝卜':'carrot','carrots':'carrot','大米':'rice','米饭':'rice','鸡肉':'chicken','豆腐':'tofu','菠菜':'spinach','西兰花':'broccoli','大蒜':'garlic','面条':'noodles','姜':'ginger','蘑菇':'mushroom','mushrooms':'mushroom'};
export function ownValue<T>(record:Record<string,T>,name:string):T|undefined{return Object.hasOwn(record,name)?record[name]:undefined;}
export const key=(s:string)=>{const n=normalize(s);return ownValue(synonyms,n)||n};
// Explicit product identity for package-driven meals. Unclassified legacy stock
// continues to match ordinary recipes by name and dimensional unit.
export function foodProductKey(b:{name:string;food?:FoodProfile}):string|undefined{
 const food=b.food;if(!food)return undefined;
 if(food.barcode&&/^\d{8,14}$/.test(food.barcode))return 'gtin:'+food.barcode;
 return 'food:'+JSON.stringify([b.name.trim().toLowerCase().replace(/\s+/g,' '),(food.brand||'').trim().toLowerCase().replace(/\s+/g,' '),food.processing]);
}
export function matchesNeed(b:Batch,n:Need){if(!compatible(b.unit,n.unit))return false;if(n.productKey)return foodProductKey(b)===n.productKey;return key(b.name)===key(n.name)&&!['Heat and eat','Semi-prepared'].includes(b.food?.processing||'')}
export const base=(qty:number,unit:Unit)=>unit==='kg'||unit==='L'?qty*1000:qty;
export const dimension=(u:Unit)=>u==='g'||u==='kg'?'mass':u==='ml'||u==='L'?'volume':u;
export const compatible=(a:Unit,b:Unit)=>dimension(a)===dimension(b);
export const fromBase=(qty:number,unit:Unit)=>unit==='kg'||unit==='L'?qty/1000:qty;
export const money=(v:number,c:string)=>{try{return new Intl.NumberFormat(undefined,{style:'currency',currency:c,currencyDisplay:'narrowSymbol'}).format(v)+' '+c}catch{return v.toFixed(2)+' '+c}};
export const expired=(b:Batch,today=localDate())=>b.label==='Use by'&&!!b.date&&b.date<today;
export const soon=(b:Batch,today=localDate(),end=(()=>{const d=new Date(today+'T12:00:00');d.setDate(d.getDate()+3);return localDate(d)})())=>!expired(b,today)&&[b.date,b.reminder].some(d=>!!d&&d<=end);
export const overdue=(b:Batch,today=localDate())=>!expired(b,today)&&[b.label==='Best before'?b.date:'',b.reminder].some(d=>!!d&&d<today);
export const stock=(batches:Batch[],need:Need)=>batches.filter(b=>matchesNeed(b,need)&&!expired(b)).reduce((s,b)=>s+base(b.qty,b.unit),0);
export const scaled=(r:Recipe,servings:number)=>r.ingredients.map(n=>({...n,qty:Math.round(n.qty*servings/r.servings*1000)/1000}));
export function combinedNeeds(needs:Need[]):Need[]{const grouped:Need[]=[];for(const n of needs){if(n.qty<=0)continue;const same=grouped.find(x=>(n.productKey||x.productKey?n.productKey===x.productKey:key(x.name)===key(n.name))&&compatible(x.unit,n.unit));if(same)same.qty=fromBase(base(same.qty,same.unit)+base(n.qty,n.unit),same.unit);else grouped.push({...n})}return grouped;}
export function match(batches:Batch[],r:Recipe,servings:number){const needs=combinedNeeds(scaled(r,servings));const missing=needs.map(n=>({...n,qty:Math.max(0,fromBase(base(n.qty,n.unit)-stock(batches,n),n.unit))})).filter(n=>n.qty>0.0001);const urgency=needs.filter(n=>batches.some(b=>matchesNeed(b,n)&&soon(b)&&!expired(b))).length;return {missing,available:needs.length-missing.length,total:needs.length,urgency};}
export function deduct(batches:Batch[],needs:Need[]){const next=batches.map(b=>({...b}));for(const n of needs){let remaining=base(n.qty,n.unit);const candidates=next.filter(b=>matchesNeed(b,n)&&!expired(b)).sort((a,b)=>(a.date||a.reminder||'9999').localeCompare(b.date||b.reminder||'9999')||(a.purchaseDate||'9999').localeCompare(b.purchaseDate||'9999'));for(const b of candidates){const used=Math.min(remaining,base(b.qty,b.unit));const fraction=(base(b.qty,b.unit)-used)/base(b.qty,b.unit);if(b.paid!==null)b.paid*=fraction;if(b.original!==null)b.original*=fraction;b.qty=Math.max(0,Math.round(fromBase(base(b.qty,b.unit)-used,b.unit)*100000)/100000);remaining-=used;if(remaining<0.00001)break}if(remaining>0.00001)throw Error('Not enough usable '+n.name+' in your kitchen. Review the actual amount.');}return next.filter(b=>b.qty>0)}
export function estimatedCost(batches:Batch[],needs:Need[]){let unknown=false;const totals:Record<string,number>={};for(const n of combinedNeeds(needs)){let left=base(n.qty,n.unit);const candidates=batches.filter(b=>matchesNeed(b,n)&&!expired(b)).sort((a,b)=>(a.date||a.reminder||'9999').localeCompare(b.date||b.reminder||'9999')||(a.purchaseDate||'9999').localeCompare(b.purchaseDate||'9999'));for(const b of candidates){const qty=Math.min(left,base(b.qty,b.unit));if(b.paid===null)unknown=true;else totals[b.currency]=(totals[b.currency]||0)+b.paid*qty/base(b.qty,b.unit);left-=qty;if(left<0.00001)break}if(left>0.00001)unknown=true}return {totals,unknown}}
export const regions=[['Australia','AUD','English'],['China','CNY','中文'],['Japan','JPY','日本語'],['Germany','EUR','Deutsch'],['United States','USD','English'],['United Kingdom','GBP','English'],['South Korea','KRW','한국어'],['Singapore','SGD','English'],['India','INR','English'],['Thailand','THB','ไทย'],['France','EUR','Français'],['Italy','EUR','Italiano'],['Egypt','EGP','العربية'],['Brazil','BRL','Português'],['Mexico','MXN','Español'],['South Africa','ZAR','English'],['Malaysia','MYR','English'],['Indonesia','IDR','Bahasa Indonesia'],['Canada','CAD','English'],['New Zealand','NZD','English'],['Other','','English']] as const;
export const initial=():State=>({version:1,batches:[],logs:[],meals:[],shopping:[],favorites:[],customRecipes:[],demo:false,settings:{country:'',city:'',currency:'',language:'English',household:2,cuisine:'Any cuisine',customCuisine:'',allergens:''}});
/** History keeps the purchase evidence, not a duplicated instruction manual. */
export function purchaseFoodSnapshot(f?:FoodProfile):FoodProfile|undefined{
 if(!f)return undefined;const {preparation,storageNote,stockLevel,...rest}=f;return {...rest,tags:[]};
}
export function addBatch(state:State,batch:Batch):State{if(!batch.name.trim()||!Number.isFinite(batch.qty)||batch.qty<=0||!batch.currency||batch.paid!==null&&(!Number.isFinite(batch.paid)||batch.paid<0))throw Error('Check the name, amount, currency and price.');if(state.batches.some(b=>b.id===batch.id)||state.logs.some(l=>l.id===batch.id))return state;return {...state,batches:[...state.batches,batch],logs:[...state.logs,{id:batch.id,date:batch.purchaseDate,type:'Purchase',name:batch.name,amount:batch.paid,currency:batch.currency,receipt:batch.receipt,store:batch.store,items:[{name:batch.name,qty:batch.qty,unit:batch.unit,productKey:foodProductKey(batch)}],food:purchaseFoodSnapshot(batch.food),savings:batch.paid!==null&&batch.original!==null?Math.max(0,batch.original-batch.paid):undefined}]}}
export async function openDB(){return await new Promise<IDBDatabase>((resolve,reject)=>{const req=indexedDB.open('spoonhop',1);req.onupgradeneeded=()=>req.result.createObjectStore('kitchen');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
export async function loadState():Promise<State>{const db=await openDB();return await new Promise((resolve,reject)=>{const r=db.transaction('kitchen').objectStore('kitchen').get('state');r.onsuccess=()=>{db.close();resolve(r.result||initial())};r.onerror=()=>{db.close();reject(r.error)}})}
export async function saveState(state:State){const db=await openDB();await new Promise<void>((resolve,reject)=>{const tx=db.transaction('kitchen','readwrite');tx.objectStore('kitchen').put(state,'state');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}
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
export function validState(v:unknown):v is State{
 if(!obj(v)||v.version!==1||typeof v.demo!=='boolean'||!obj(v.settings))return false;
 const q=v.settings;
 if(!text(q.country)||!text(q.city)||!(currency(q.currency)||q.currency==='')||!text(q.language)||!finite(q.household,1,20)||!Number.isInteger(q.household)||!text(q.cuisine)||!text(q.customCuisine)||!text(q.allergens,1000)||(q.groceryBudget!==undefined&&(!obj(q.groceryBudget)||!currency(q.groceryBudget.currency)||!finite(q.groceryBudget.amount))))return false;
 if(!list(v.batches,3000,b=>obj(b)&&id(b.id)&&need(b)&&enumValue(['Fridge','Freezer','Pantry'],b.storage)&&date(b.date)&&enumValue(['Use by','Best before','Unknown'],b.label)&&(b.label==='Unknown'||!!b.date)&&moneyValue(b.paid)&&moneyValue(b.original)&&currency(b.currency)&&text(b.store)&&date(b.purchaseDate)&&(b.reminder===undefined||date(b.reminder))&&[b.openedDate,b.frozenDate,b.preparedDate].every(d=>d===undefined||date(d))&&(b.receipt===undefined||text(b.receipt,200))&&(b.food===undefined||foodValid(b.food))))return false;
 if(!list(v.logs,4000,l=>obj(l)&&id(l.id)&&date(l.date)&&enumValue(['Purchase','Cook','Waste','Use','Adjust'],l.type)&&text(l.name,500)&&moneyValue(l.amount)&&currency(l.currency)&&(l.savings===undefined||finite(l.savings))&&(l.receipt===undefined||text(l.receipt,200))&&(l.items===undefined||list(l.items,100,need))&&(l.store===undefined||text(l.store))&&(l.reason===undefined||text(l.reason))&&(l.costs===undefined||obj(l.costs)&&Object.entries(l.costs).length<=100&&Object.entries(l.costs).every(([c,n])=>currency(c)&&finite(n)))&&(l.costUnknown===undefined||typeof l.costUnknown==='boolean')&&(l.servings===undefined||finite(l.servings,1,20))&&(l.mealId===undefined||id(l.mealId))&&(l.cookId===undefined||id(l.cookId))&&(l.recipeId===undefined||id(l.recipeId))&&(l.food===undefined||foodValid(l.food))&&(l.quickMeal===undefined||typeof l.quickMeal==='boolean')&&(l.feedback===undefined||obj(l.feedback)&&enumValue(['like','dislike','neutral'],l.feedback.like)&&(l.feedback.again===undefined||typeof l.feedback.again==='boolean')&&(l.feedback.difficulty===undefined||enumValue(['easy','right','hard'],l.feedback.difficulty))&&(l.feedback.minutes===undefined||finite(l.feedback.minutes,0,1440)))))return false;
 if(!list(v.meals,1500,m=>obj(m)&&id(m.id)&&date(m.date)&&enumValue(['Breakfast','Lunch','Dinner'],m.slot)&&id(m.recipeId)&&finite(m.servings,1,20)&&(m.completedAt===undefined||date(m.completedAt))&&(m.cookId===undefined||id(m.cookId))))return false;
 if(!list(v.shopping,2000,m=>obj(m)&&id(m.id)&&need(m)&&typeof m.bought==='boolean'&&(m.source===undefined||m.source==='manual'||m.source==='plan')&&(m.purchasedQty===undefined||finite(m.purchasedQty))&&(m.productKey===undefined||text(m.productKey,600))))return false;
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
 if(!validState(v)||!only(v,'version batches logs meals shopping favorites customRecipes settings demo products')||
 !only(v.settings,'country city currency language household cuisine customCuisine allergens groceryBudget')||
 (v.settings.groceryBudget&&!only(v.settings.groceryBudget,'currency amount')))return false;
 const dates=(...values:(string|undefined)[])=>values.every(x=>x===undefined||validCalendarDate(x));
 return v.batches.every(b=>only(b,'id name qty unit storage date label paid original currency store purchaseDate receipt reminder openedDate frozenDate preparedDate food')&&dates(b.date,b.purchaseDate,b.reminder,b.openedDate,b.frozenDate,b.preparedDate)&&(!b.food||foodFields(b.food)))&&
 v.logs.every(l=>only(l,'id date type name amount currency items savings receipt store reason costs costUnknown servings mealId cookId recipeId feedback food quickMeal')&&dates(l.date)&&(!l.items||l.items.every(needFields))&&(!l.food||foodFields(l.food))&&(!l.feedback||only(l.feedback,'like again difficulty minutes')))&&
 v.meals.every(m=>only(m,'id date slot recipeId servings completedAt cookId')&&dates(m.date,m.completedAt))&&
 v.shopping.every(m=>only(m,'id name qty unit bought source purchasedQty productKey'))&&
 v.customRecipes.every(r=>only(r,'id name region time servings ingredients steps emoji quick')&&r.ingredients.every(needFields)&&(!r.quick||only(r.quick,'method instructions source')))&&
 (!v.products||v.products.every(p=>only(p,'key name food storage unit confirmedAt')&&dates(p.confirmedAt)&&foodFields(p.food)));
}
