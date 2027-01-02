import {base,fromBase,needIdentity,type Need,type State} from './model.ts';
import type {PlannedPurchaseLine} from './weeklyFinance.ts';
export type DatedFoodNeed={date:string;need:Need};
type Allocation={missing:Need[];datedMissing:DatedFoodNeed[]};
/** Manual shopping covers matching planned shortage once, and any independent
 * extra quantity is attributable to today rather than duplicated. */
export function plannedDateInputs(s:State,allocated:Allocation,today:string){
 const demand:DatedFoodNeed[]=[...allocated.datedMissing];
 const needed=new Map<string,number>();for(const n of allocated.missing)needed.set(needIdentity(n),base(n.qty,n.unit));
 const manual=new Map<string,Need>();for(const item of s.shopping.filter(x=>!x.bought&&x.source!=='plan')){const id=needIdentity(item),prior=manual.get(id);if(prior)prior.qty=fromBase(base(prior.qty,prior.unit)+base(item.qty,item.unit),prior.unit);else manual.set(id,{name:item.name,qty:item.qty,unit:item.unit,productKey:item.productKey})}
 for(const [id,n] of manual){const qty=fromBase(Math.max(0,base(n.qty,n.unit)-(needed.get(id)||0)),n.unit);if(qty>1e-5)demand.push({date:today,need:{...n,qty}})}
 return demand;
}
/** Apply the established compatible-package estimator cumulatively, counting
 * each whole pack once, including across weeks and months. */
export function estimateDatedNeeds(demand:readonly DatedFoodNeed[],estimate:(n:Need)=>PlannedPurchaseLine){
 const cumulative=new Map<string,{need:Need;known:number|null;buyBase:number}>();
 const rows:{date:string;need:Need;knownCents:number;unknown:boolean;buyQty:number;evidence:PlannedPurchaseLine}[]=[];
 for(const {date,need} of [...demand].sort((a,b)=>a.date.localeCompare(b.date)||needIdentity(a.need).localeCompare(needIdentity(b.need)))){
  const id=needIdentity(need),old=cumulative.get(id),combined=old?{...old.need,qty:fromBase(base(old.need.qty,old.need.unit)+base(need.qty,need.unit),old.need.unit)}:{...need};
  const price=estimate(combined),known=price.amount===null?null:Math.round(price.amount*100),buyBase=base(price.buyQty,combined.unit);
  const added=known===null?0:Math.max(0,known-(old?.known??0)),buyQty=fromBase(Math.max(0,buyBase-(old?.buyBase??0)),need.unit);
  rows.push({date,need,knownCents:added,unknown:known===null,buyQty,evidence:price});cumulative.set(id,{need:combined,known,buyBase});
 }
 return rows;
}
export function datedWeekLines(rows:ReturnType<typeof estimateDatedNeeds>,start:string,end:string):PlannedPurchaseLine[]{
 const groups=new Map<string,PlannedPurchaseLine>();
 for(const r of rows.filter(r=>r.date>=start&&r.date<=end)){const k=needIdentity(r.need),old=groups.get(k);if(!old){groups.set(k,{...r.evidence,need:{...r.need},buyQty:r.buyQty,amount:r.unknown?null:r.knownCents/100});continue;}
  old.need.qty=fromBase(base(old.need.qty,old.need.unit)+base(r.need.qty,r.need.unit),old.need.unit);old.buyQty=fromBase(base(old.buyQty,old.need.unit)+base(r.buyQty,r.need.unit),old.need.unit);
  old.amount=old.amount===null||r.unknown?null:(Math.round(old.amount*100)+r.knownCents)/100;
 }
 return [...groups.values()];
}
