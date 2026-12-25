export type Unit='g'|'kg'|'ml'|'L'|'pcs'|'portion'|'pack';
export type Batch={id:string;name:string;qty:number;unit:Unit;storage:'Fridge'|'Freezer'|'Pantry';date:string;label:'Use by'|'Best before'|'Unknown';paid:number|null;original:number|null;currency:string;store:string;purchaseDate:string;receipt?:string;reminder?:string;};
export type Need={name:string;qty:number;unit:Unit};
export type Recipe={id:string;name:string;region:string;time:number;servings:number;ingredients:Need[];steps:string[];emoji:string;};
export type Log={id:string;date:string;type:'Purchase'|'Cook'|'Waste';name:string;amount:number|null;currency:string;items?:Need[];savings?:number;receipt?:string;};
export type Meal={id:string;date:string;slot:'Breakfast'|'Lunch'|'Dinner';recipeId:string;servings:number};
export type Shop={id:string;name:string;qty:number;unit:Unit;bought:boolean};
export type Settings={country:string;city:string;currency:string;language:string;household:number;cuisine:string;customCuisine:string;allergens:string;};
export type State={version:1;batches:Batch[];logs:Log[];meals:Meal[];shopping:Shop[];favorites:string[];customRecipes:Recipe[];settings:Settings;demo:boolean};
export const uid=()=>crypto.randomUUID();
export const localDate=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const dayOffset=(n:number)=>{const d=new Date();d.setDate(d.getDate()+n);return localDate(d)};
export const normalize=(s:string)=>s.trim().toLocaleLowerCase().replace(/\s+/g,' ');
const synonyms:Record<string,string>={'tomatoes':'tomato','番茄':'tomato','西红柿':'tomato','eggs':'egg','鸡蛋':'egg','potatoes':'potato','土豆':'potato','马铃薯':'potato','洋葱':'onion','onions':'onion','胡萝卜':'carrot','carrots':'carrot','大米':'rice','米饭':'rice','鸡肉':'chicken','豆腐':'tofu','菠菜':'spinach','西兰花':'broccoli','大蒜':'garlic','面条':'noodles','姜':'ginger','蘑菇':'mushroom','mushrooms':'mushroom'};
export const key=(s:string)=>synonyms[normalize(s)]||normalize(s);
export const base=(qty:number,unit:Unit)=>unit==='kg'||unit==='L'?qty*1000:qty;
export const dimension=(u:Unit)=>u==='g'||u==='kg'?'mass':u==='ml'||u==='L'?'volume':u;
export const compatible=(a:Unit,b:Unit)=>dimension(a)===dimension(b);
export const fromBase=(qty:number,unit:Unit)=>unit==='kg'||unit==='L'?qty/1000:qty;
export const money=(v:number,c:string)=>{try{return new Intl.NumberFormat(undefined,{style:'currency',currency:c,currencyDisplay:'narrowSymbol'}).format(v)+' '+c}catch{return v.toFixed(2)+' '+c}};
export const expired=(b:Batch,today=localDate())=>b.label==='Use by'&&!!b.date&&b.date<today;
export const soon=(b:Batch,today=localDate(),end=(()=>{const d=new Date(today+'T12:00:00');d.setDate(d.getDate()+3);return localDate(d)})())=>!expired(b,today)&&[b.date,b.reminder].some(d=>!!d&&d<=end);
export const overdue=(b:Batch,today=localDate())=>!expired(b,today)&&[b.label==='Best before'?b.date:'',b.reminder].some(d=>!!d&&d<today);
export const stock=(batches:Batch[],need:Need)=>batches.filter(b=>key(b.name)===key(need.name)&&compatible(b.unit,need.unit)&&!expired(b)).reduce((s,b)=>s+base(b.qty,b.unit),0);
export const scaled=(r:Recipe,servings:number)=>r.ingredients.map(n=>({...n,qty:Math.round(n.qty*servings/r.servings*1000)/1000}));
export function match(batches:Batch[],r:Recipe,servings:number){const needs=scaled(r,servings);const missing=needs.map(n=>({...n,qty:Math.max(0,fromBase(base(n.qty,n.unit)-stock(batches,n),n.unit))})).filter(n=>n.qty>0.0001);const urgency=needs.filter(n=>batches.some(b=>key(b.name)===key(n.name)&&compatible(b.unit,n.unit)&&soon(b)&&!expired(b))).length;return {missing,available:needs.length-missing.length,total:needs.length,urgency};}
export function deduct(batches:Batch[],needs:Need[]){const next=batches.map(b=>({...b}));for(const n of needs){let remaining=base(n.qty,n.unit);const candidates=next.filter(b=>key(b.name)===key(n.name)&&compatible(b.unit,n.unit)&&!expired(b)).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));for(const b of candidates){const used=Math.min(remaining,base(b.qty,b.unit));const fraction=(base(b.qty,b.unit)-used)/base(b.qty,b.unit);if(b.paid!==null)b.paid*=fraction;if(b.original!==null)b.original*=fraction;b.qty=Math.max(0,Math.round(fromBase(base(b.qty,b.unit)-used,b.unit)*100000)/100000);remaining-=used;if(remaining<0.00001)break}if(remaining>0.00001)throw Error('Not enough usable '+n.name+' in your kitchen. Review the actual amount.');}return next.filter(b=>b.qty>0)}
export function estimatedCost(batches:Batch[],needs:Need[]){let unknown=false;const totals:Record<string,number>={};for(const n of needs){let left=base(n.qty,n.unit);const candidates=batches.filter(b=>key(b.name)===key(n.name)&&compatible(b.unit,n.unit)&&!expired(b)).sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));for(const b of candidates){const qty=Math.min(left,base(b.qty,b.unit));if(b.paid===null)unknown=true;else totals[b.currency]=(totals[b.currency]||0)+b.paid*qty/base(b.qty,b.unit);left-=qty;if(left<0.00001)break}if(left>0.00001)unknown=true}return {totals,unknown}}
export const regions=[['Australia','AUD','English'],['China','CNY','中文'],['Japan','JPY','日本語'],['Germany','EUR','Deutsch'],['United States','USD','English'],['United Kingdom','GBP','English'],['South Korea','KRW','한국어'],['Singapore','SGD','English'],['India','INR','English'],['Thailand','THB','ไทย'],['France','EUR','Français'],['Italy','EUR','Italiano'],['Egypt','EGP','العربية'],['Brazil','BRL','Português'],['Mexico','MXN','Español'],['South Africa','ZAR','English'],['Malaysia','MYR','English'],['Indonesia','IDR','Bahasa Indonesia'],['Canada','CAD','English'],['New Zealand','NZD','English'],['Other','','English']] as const;
export const initial=():State=>({version:1,batches:[],logs:[],meals:[],shopping:[],favorites:[],customRecipes:[],demo:false,settings:{country:'',city:'',currency:'',language:'English',household:2,cuisine:'Any cuisine',customCuisine:'',allergens:''}});
export function addBatch(state:State,batch:Batch):State{if(!batch.name.trim()||!Number.isFinite(batch.qty)||batch.qty<=0||!batch.currency||batch.paid!==null&&(!Number.isFinite(batch.paid)||batch.paid<0))throw Error('Check the name, amount, currency and price.');if(state.batches.some(b=>b.id===batch.id)||state.logs.some(l=>l.id===batch.id))return state;return {...state,batches:[...state.batches,batch],logs:[...state.logs,{id:batch.id,date:batch.purchaseDate,type:'Purchase',name:batch.name,amount:batch.paid,currency:batch.currency,receipt:batch.receipt,savings:batch.paid!==null&&batch.original!==null?Math.max(0,batch.original-batch.paid):undefined}]}}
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
const need=(v:unknown)=>obj(v)&&text(v.name)&&!!v.name.trim()&&finite(v.qty,0.00001)&&unit(v.unit);
const list=(v:unknown,max:number,validate:(x:unknown)=>boolean)=>Array.isArray(v)&&v.length<=max&&v.every(validate);
const id=(v:unknown)=>text(v,128)&&v.length>0;
const distinct=(v:unknown[])=>new Set(v.map(x=>(x as {id:string}).id)).size===v.length;
export function validState(v:unknown):v is State{
 if(!obj(v)||v.version!==1||typeof v.demo!=='boolean'||!obj(v.settings))return false;
 const q=v.settings;
 if(!text(q.country)||!text(q.city)||!(currency(q.currency)||q.currency==='')||!text(q.language)||!finite(q.household,1,20)||!Number.isInteger(q.household)||!text(q.cuisine)||!text(q.customCuisine)||!text(q.allergens,1000))return false;
 if(!list(v.batches,3000,b=>obj(b)&&id(b.id)&&need(b)&&['Fridge','Freezer','Pantry'].includes(String(b.storage))&&date(b.date)&&['Use by','Best before','Unknown'].includes(String(b.label))&&(b.label==='Unknown'||!!b.date)&&moneyValue(b.paid)&&moneyValue(b.original)&&currency(b.currency)&&text(b.store)&&date(b.purchaseDate)&&(b.reminder===undefined||date(b.reminder))&&(b.receipt===undefined||text(b.receipt,200))))return false;
 if(!list(v.logs,4000,l=>obj(l)&&id(l.id)&&date(l.date)&&['Purchase','Cook','Waste'].includes(String(l.type))&&text(l.name,500)&&moneyValue(l.amount)&&currency(l.currency)&&(l.savings===undefined||finite(l.savings))&&(l.receipt===undefined||text(l.receipt,200))&&(l.items===undefined||list(l.items,100,need))))return false;
 if(!list(v.meals,1500,m=>obj(m)&&id(m.id)&&date(m.date)&&['Breakfast','Lunch','Dinner'].includes(String(m.slot))&&id(m.recipeId)&&finite(m.servings,1,20)))return false;
 if(!list(v.shopping,2000,m=>obj(m)&&id(m.id)&&need(m)&&typeof m.bought==='boolean'))return false;
 if(!list(v.favorites,1000,x=>id(x)))return false;
 if(!list(v.customRecipes,500,r=>obj(r)&&id(r.id)&&text(r.name)&&text(r.region)&&finite(r.time,1,1440)&&finite(r.servings,1,20)&&text(r.emoji,40)&&list(r.ingredients,100,need)&&list(r.steps,100,x=>text(x,2000))))return false;
 const s=v as unknown as State;
 return [s.batches,s.logs,s.meals,s.shopping,s.customRecipes].every(distinct);
}
