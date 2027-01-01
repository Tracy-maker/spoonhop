import {base,compatible,fromBase,key,needIdentity,validCalendarDate,validShoppingOffer,type Need,type State,type Settings} from './model.ts';
import {createShoppingPurchaseEvidence} from './business.ts';
import {finance} from './finance.ts';
const cents=(n:number)=>Math.round(n*100)/100;
const zones:Record<string,string>={melbourne:'Australia/Melbourne',sydney:'Australia/Sydney',canberra:'Australia/Sydney',hobart:'Australia/Hobart',brisbane:'Australia/Brisbane',adelaide:'Australia/Adelaide',perth:'Australia/Perth',darwin:'Australia/Darwin','broken hill':'Australia/Broken_Hill','lord howe island':'Australia/Lord_Howe','lord howe':'Australia/Lord_Howe',eucla:'Australia/Eucla'};
const ordinaryStateZones={WA:'Australia/Perth',NSW:'Australia/Sydney',VIC:'Australia/Melbourne',QLD:'Australia/Brisbane',SA:'Australia/Adelaide',TAS:'Australia/Hobart',NT:'Australia/Darwin',ACT:'Australia/Sydney'} as const;
/** A single Australian region mapping. Existing calendar/budget callers omit
 * deviceZone and retain their established fallback; visual local-time callers
 * can explicitly use a valid Australian device zone when no profile is set. */
export function householdTimeZone(settings:Pick<Settings,'city'|'stateOrTerritory'>,deviceZone?:string):{timeZone:string;source:'city'|'state'|'device'|'fallback'}{
 const city=settings.city.trim().split(',')[0].toLowerCase();const state=settings.stateOrTerritory;const stateZone=state&&Object.hasOwn(ordinaryStateZones,state)?ordinaryStateZones[state as keyof typeof ordinaryStateZones]:undefined;
 if(Object.hasOwn(zones,city))return {timeZone:zones[city],source:'city'};
 if(stateZone)return {timeZone:stateZone,source:'state'};
 if(deviceZone?.startsWith('Australia/'))try{new Intl.DateTimeFormat('en-AU',{timeZone:deviceZone}).format(new Date(0));return {timeZone:deviceZone,source:'device'}}catch{/* unsupported device zone */}
 return {timeZone:'Australia/Melbourne',source:'fallback'};
}
export function householdDate(settings:Pick<Settings,'city'|'stateOrTerritory'>,now=new Date()){
 const {timeZone}=householdTimeZone(settings);
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-AU',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
 return {date:`${parts.year}-${parts.month}-${parts.day}`,timeZone};
}
export function civilAdd(date:string,days:number){if(!date||!validCalendarDate(date)||!Number.isInteger(days))throw Error('Choose a valid calendar day.');const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function calendarWeek(selected:string){if(!selected||!validCalendarDate(selected))throw Error('Choose a valid week.');const day=new Date(selected+'T12:00:00Z').getUTCDay(),first=civilAdd(selected,-((day+6)%7));const days=Array.from({length:7},(_,i)=>civilAdd(first,i));return {start:days[0],end:days[6],days};}
export type PlannedPurchaseLine={need:Need;buyQty:number;amount:number|null;basis:'whole pack'|'recorded rate'|'unknown';store?:string;date?:string;sourceType?:'historical'|'user-confirmed-special';region?:string;packageQty?:number;expiresOn?:string;source?:string};
/** Only a compatible confirmed package on a recorded Australian receipt
 * justifies a whole-pack forecast. Other comparable history can support a
 * proportional estimate, not a claim about a current shelf price or pack. */
export function createPurchaseEstimator(s:State,today=householdDate(s.settings).date,useSpecials=false,validOn=today){
 const evidence=createShoppingPurchaseEvidence(s,today);
 // Opt-in only: a user explicitly confirmed the complete local offer package,
 // source and validity. Never match a generic offer to an exact SKU.
 const regions=new Set([s.settings.city,s.settings.stateOrTerritory||'', 'Australia'].filter(Boolean).map(key));
 const offers=new Map<string,NonNullable<State['offers']>[number]>();
 if(useSpecials&&s.settings.country==='Australia'&&s.settings.currency==='AUD'){for(const row of [...(s.offers||[])].sort((a,b)=>b.observedOn.localeCompare(a.observedOn)||a.id.localeCompare(b.id))){
  if(!validShoppingOffer(row)||!row.confirmedPack||!row.expiresOn||row.expiresOn<validOn||row.observedOn>today||!row.region||!regions.has(key(row.region))||row.amount===undefined||row.quantity===undefined||!row.unit)continue;
  const id=needIdentity({name:row.name,qty:row.quantity,unit:row.unit});if(!offers.has(id))offers.set(id,row);
 }}
 return (need:Need):PlannedPurchaseLine=>{
  const offer=!need.productKey?offers.get(needIdentity(need)):undefined;
  if(offer&&offer.amount!==undefined&&offer.quantity!==undefined&&offer.unit&&compatible(offer.unit,need.unit)){const packages=Math.max(1,Math.ceil(base(need.qty,need.unit)/base(offer.quantity,offer.unit)-1e-9));return {need,buyQty:fromBase(packages*base(offer.quantity,offer.unit),need.unit),amount:cents(packages*offer.amount),basis:'whole pack',sourceType:'user-confirmed-special',store:offer.store,date:offer.observedOn,expiresOn:offer.expiresOn,region:offer.region,source:offer.source,packageQty:fromBase(base(offer.quantity,offer.unit),need.unit)};}
  const row=evidence({...need,id:'weekly-estimate',source:'plan',bought:false});const item=row?.items?.[0];
  if(!row||!item||row.amount===null)return {need,buyQty:need.qty,amount:null,basis:'unknown'};
  const pkg=row.food?.package;const extra={store:row.store,date:row.date,sourceType:'historical' as const,region:row.food?.country==='AU'?'Australia':undefined};
  if(pkg?.unit&&pkg.perPack&&pkg.count>0&&Number.isInteger(pkg.count)&&compatible(pkg.unit,need.unit)&&compatible(item.unit,need.unit)&&Math.abs(base(pkg.perPack,pkg.unit)*pkg.count-base(item.qty,item.unit))<.00001){
   const packs=Math.max(1,Math.ceil(base(need.qty,need.unit)/base(pkg.perPack,pkg.unit)-1e-9));
   return {need,buyQty:fromBase(packs*base(pkg.perPack,pkg.unit),need.unit),amount:cents(packs*row.amount/pkg.count),basis:'whole pack',packageQty:fromBase(base(pkg.perPack,pkg.unit),need.unit),...extra};
  }
  return {need,buyQty:need.qty,amount:cents(row.amount*base(need.qty,need.unit)/base(item.qty,item.unit)),basis:'recorded rate',...extra};
 };
}
export function estimatePlannedPurchase(s:State,need:Need,today=householdDate(s.settings).date):PlannedPurchaseLine{
 return createPurchaseEstimator(s,today)(need);
}
/** Keep one actual-spending snapshot and compatible price index per
 * immutable decision context. Estimates never create purchase history. */
export function createWeeklyBudgetEvaluator(s:State,date:string,limit:number|null,today=householdDate(s.settings).date,useSpecials=false){
 const week=calendarWeek(date);const end=week.end<today?week.end:today;const recorded=finance(s.logs,week.start,end);
 const rows=s.logs.filter(l=>l.type==='Purchase'&&l.date>=week.start&&l.date<=end&&l.currency==='AUD');
 const actual=cents(rows.reduce((n,l)=>n+(l.amount??0),0));const unknownActual=rows.filter(l=>l.amount===null).length;
 const estimate=createPurchaseEstimator(s,today,useSpecials,week.start>today?week.start:today);
 return (planned:readonly Need[])=>{
  const lines=planned.map(estimate);const unknownPlanned=lines.filter(x=>x.amount===null).length;
  const knownPlanned=cents(lines.reduce((n,l)=>n+(l.amount??0),0));const knownTotal=cents(actual+knownPlanned);
  return {week,limit,actual,unknownActual,knownPlanned,unknownPlanned,knownTotal,remainingKnown:limit===null?null:cents(limit-actual),projectedRemainingKnown:limit===null?null:cents(limit-knownTotal),complete:unknownActual===0&&unknownPlanned===0,lines,recorded};
 };
}
export function weeklyBudgetSnapshot(s:State,date:string,planned:readonly Need[],limit:number|null,today=householdDate(s.settings).date){
 return createWeeklyBudgetEvaluator(s,date,limit,today)(planned);
}
