import {expired,foodProductKey,key,overdue,soon,type Batch} from './model.ts';
export type FridgeGroup={id:string;batches:Batch[];quantity:number;unit:Batch['unit']};
export function groupFridgeBatches(batches:Batch[]):FridgeGroup[]{
 const groups=new Map<string,FridgeGroup>();
 for(const b of batches){
  if(!(b.qty>0))continue;
  // Group only identical product identity and recorded unit/specification; do not use the illustration or merge different SKU/packaging records.
  // Each batch retains its own identity, date, opening status, purchase and consumption history.
  const p=b.food?.package;
  const id=JSON.stringify([foodProductKey(b)||'name:'+key(b.name),b.storage,b.unit,b.food?.packLabel||'',p?.kind||'',p?.perPack??null,p?.unit||'']);
  const group=groups.get(id);if(group){group.batches.push(b);group.quantity=Math.round((group.quantity+b.qty)*100000)/100000}
  else groups.set(id,{id,batches:[b],quantity:b.qty,unit:b.unit});
 }
 return [...groups.values()].map(g=>({...g,batches:[...g.batches].sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999')||a.purchaseDate.localeCompare(b.purchaseDate)||a.id.localeCompare(b.id))}));
}
export function batchPriority(b:Batch){return expired(b)?3:overdue(b)?2:soon(b)?1:0}
