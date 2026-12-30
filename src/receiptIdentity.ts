import {base,dimension,key,type Batch,type Log,type Need} from './model.ts';
import {printedReceiptReference,type ReceiptLine} from './receipt.ts';

/** Only confirmed structured values and (when present) an opaque digest of a
 * printed receipt reference are kept. Raw OCR text/photos are never synced. */
function line(name:string,qty:number,unit:Need['unit'],price:number|null){
 return JSON.stringify([key(name),dimension(unit),Math.round(base(qty,unit)*1e5)/1e5,price===null?null:Math.round(price*100)]);
}
function signature(store:string,date:string,currency:string,lines:string[]){return JSON.stringify([key(store),date,currency,[...lines].sort()]);}
export function incomingReceiptSignature(rows:readonly Batch[]){
 const first=rows[0];if(!first||rows.some(b=>b.store!==first.store||b.purchaseDate!==first.purchaseDate||b.currency!==first.currency))return undefined;
 return signature(first.store,first.purchaseDate,first.currency,rows.map(b=>line(b.name,b.qty,b.unit,b.paid)));
}
export async function receiptIdentity(store:string,date:string,currency:string,rows:readonly ReceiptLine[],raw:string){
 const ref=printedReceiptReference(raw);
 const contents=ref&&store.trim()&&date?JSON.stringify(['printed-reference',key(store),date,currency,ref]):signature(store,date,currency,rows.map(r=>line(r.name,Number(r.qty),r.unit,r.price===''?null:Number(r.price))));
 // Web Crypto is available on HTTPS and localhost, including offline. Fail
 // closed on unsupported contexts rather than saving an unprotected receipt.
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(contents));
 return 'receipt-v2-'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
}
/** Detect exact reference matches even if reviewed OCR rows changed. Also
 * compare original purchase rows so older receipt IDs and g/kg edits match.
 * A same-basket match can legitimately represent a separate purchase: the
 * caller must explicitly opt in. No value or record is mutated here. */
export function duplicateReceipt(logs:readonly Log[],rows:readonly Batch[]):boolean{
 const receipt=rows[0]?.receipt;if(!receipt||rows.some(b=>b.receipt!==receipt))return false;
 const purchases=logs.filter(l=>l.type==='Purchase'&&l.receipt);
 if(purchases.some(l=>l.receipt===receipt))return true;
 const incoming=incomingReceiptSignature(rows);if(!incoming)return false;
 const groups=new Map<string,Log[]>();for(const l of purchases){const group=groups.get(l.receipt!)||[];group.push(l);groups.set(l.receipt!,group);}
 for(const group of groups.values()){
  const first=group[0];if(group.some(l=>l.items?.length!==1||l.store!==first.store||l.date!==first.date||l.currency!==first.currency))continue;
  if(signature(first.store||'',first.date,first.currency,group.map(l=>line(l.items![0].name,l.items![0].qty,l.items![0].unit,l.amount)))===incoming)return true;
 }
 return false;
}
