import type {Unit} from './model.ts';

export type ReceiptLine={name:string;price:string;qty:string;unit:Unit;reviewReason?:'non-food'};
const ignored=/^(?:sub\s*total|grand\s*total|total|amount\s+(?:paid|due|tendered)|balance|change|visa|mastercard|gst|tax|discount|savings|cash|eftpos|card|payment|tender|rounding|refund|cashout|cash\s*out|ABN|ACN|terminal|merchant|transaction|receipt|invoice|date|time|register|operator|cashier|store|loyalty|rewards|flybuys|points|you\s+saved|multi[- ]?buy|offer|promo(?:tion)?|合计|总计)(?:\b|\s|[：:]|$)/i;
const knownRetailer=/^\s*(WOOLWORTHS|COLES|ALDI|IGA|COSTCO)(?:\s+(?:SUPERMARKET[S]?|STORE))?(?:\s+#?\d{1,5})?\s*$/i;
const likelyNonFood=/^(?:toilet (?:paper|tissue)|laundry (?:detergent|powder|liquid)|dishwashing (?:liquid|tablets)|dishwasher tablets|garbage bags|bin liners|shopping bags?|carry bags?|paper towels?|facial tissues?|toothpaste|shampoo|conditioner|hand soap|pet food|cat litter)\b/i;
const adjustment=/^.{1,150}\s+(?:(?:\$\s*)?-\s*\$?\s*\d+[.,]\d{2}|\$?\s*\d+[.,]\d{2}\s*-)\s*$/i;
const localSummary=/^(?:SUMME|ZWISCHENSUMME|GESAMT|GESAMTBETRAG|RABATT|MWST|UST|BAR|RÜCKGELD|小計|合計|お釣り|現金|消費税|値引|お預り|税込合計|税抜合計)(?:[\s:：]|$)/i;
const amount=(x:string)=>Number(x.replace(',','.'));
const countRate=/^(\d+(?:[.,]\d+)?)\s*[x×]\s*(?:[$¥￥€£]\s*)?(\d+(?:[.,]\d{1,3})?)\s*$/i;
const weightRate=/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\s*@\s*(?:[$¥￥€£]\s*)?(\d+(?:[.,]\d{1,3})?)\s*\/\s*(kg|g|ml|l)\s*$/i;

// Quantities on separate receipt lines are not purchases. Only attach an
// explicit count or weight if its unit rate reconciles with the preceding
// item's paid total to within one cent. Otherwise require manual quantity.
export function receiptTotal(raw:string,currency='AUD'):number|null{
 const places=new Intl.NumberFormat('en',{style:'currency',currency}).resolvedOptions().maximumFractionDigits??2;
 const pattern=new RegExp('^(?:GRAND\\s+TOTAL|TOTAL|AMOUNT\\s+(?:PAID|DUE)|GESAMT(?:BETRAG)?|SUMME|合计|总计|合計|税込合計)\\s*[:：]?\\s*(?:[$¥￥€£]\\s*)?(\\d+'+(places?'[.,]\\d{'+places+'}':'')+')\\s*(?:円|€)?\\s*$','i');
 const totals=raw.split(/\r?\n/).flatMap(l=>{const m=pattern.exec(l.trim());return m?[amount(m[1])]:[]});
 return totals.length&&totals.every(v=>v===totals[0])?totals[0]:null;
}
export function receiptMetadata(raw:string){
 // Confirm metadata in the review. AU receipts use day/month/year. Never
 // interpret an unlabelled number or payment-card identifier as a receipt ID.
 const explicitStore=raw.match(/^\s*(?:STORE|MERCHANT|商店)\s*[:：]\s*(.{1,100})$/im)?.[1]?.trim();
 const header=raw.split(/\r?\n/).slice(0,8).map(l=>knownRetailer.exec(l)?.[1]).find(Boolean);
 const store=explicitStore||header&&(['IGA','ALDI'].includes(header.toUpperCase())?header.toUpperCase():header[0].toUpperCase()+header.slice(1).toLowerCase());
 const match=raw.match(/^\s*(?:PURCHASE DATE|DATE|日期)\s*[:：]?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[/.\-]\d{1,2}[/.\-]\d{4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?)?\s*$/im);
 const printed=match?.[1];let iso=printed;
 if(printed&&!/^\d{4}-/.test(printed)){const [d,m,y]=printed.split(/[/.\-]/);iso=`${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`;}
 const date=iso&&!Number.isNaN(Date.parse(iso))&&new Date(iso).toISOString().slice(0,10)===iso?iso:undefined;
 const currency=raw.match(/^\s*(?:CURRENCY|币种)\s*[:：]\s*([A-Z]{3})\s*$/im)?.[1]?.toUpperCase();
 return {store,date,currency};
}
/** Receipt numbers are optional; only an explicitly printed receipt/invoice
 * identifier is used, and only as an ephemeral input to the fingerprint. */
export function printedReceiptReference(raw:string){
 const refs=[...raw.matchAll(/^\s*(?:receipt|tax invoice|invoice)\s*(?:no\.?|number|#)\s*[:#]?\s*([A-Z0-9][A-Z0-9-]{2,39})\s*$/gim)].map(m=>m[1].toUpperCase());
 return refs.length&&refs.every(v=>v===refs[0])?refs[0]:undefined;
}
export function receiptAdjustmentCount(raw:string){return raw.split(/\r?\n/).filter(l=>adjustment.test(l.trim())||/^(?:discount|savings|multi[- ]?buy|promo(?:tion)?|rounding)\b.*\d+[.,]\d{2}\s*$/i.test(l.trim())).length;}
/** Explicit foreign currency is incompatible with a NEW AU/AUD purchase. Do
 * not silently reparse a foreign receipt as AUD; a plain dollar sign alone
 * does not identify a currency and remains for the user's AUD confirmation. */
export function hasForeignReceiptCurrency(raw:string){
 const codes=raw.matchAll(/^\s*(?:CURRENCY|币种)\s*[:：]\s*([A-Z]{3})\s*$/gim);
 if([...codes].some(code=>code[1].toUpperCase()!=='AUD'))return true;
 return /(?:[¥￥€£]\s*\d|\d\s*(?:円|€|£|¥|￥)|(?<![A-Za-z])(?:US|NZ|CA|HK|SG|C|S)\s*\$\s*\d)/i.test(raw);
}
export function parseReceipt(raw:string,currency='AUD'):ReceiptLine[]{
 const places=new Intl.NumberFormat('en',{style:'currency',currency}).resolvedOptions().maximumFractionDigits??2;
 const itemPrice=new RegExp('^(.+?)\\s+(?:[$¥￥€£“”]\\s*)?(\\d+'+(places?'[.,]\\d{'+places+'}':'')+')\\s*(?:円|€)?\\s*$');
 const rows:ReceiptLine[]=[];
 let previous:ReceiptLine|undefined;
 for(const source of raw.split(/\r?\n/)){
  const line=source.trim();
  if(!line)continue;
  // Retailer headers, tax/check-out metadata and negative adjustments never become inventory.
  if(knownRetailer.test(line)||adjustment.test(line)||/^(?:TAX INVOICE|CUSTOMER COPY|MERCHANT COPY|CARD NUMBER|AUTH(?:ORISATION)? CODE)\b/i.test(line)){previous=undefined;continue;}
  const weight=weightRate.exec(line),count=countRate.exec(line);
  if(weight||count){
   if(previous){
    const qty=amount((weight||count)![1]);
    const kind=(v:string)=>/^(kg|g)$/i.test(v)?'mass':'volume';const scale=(v:string)=>/^(kg|l)$/i.test(v)?1000:1;
    const sameUnit=!weight||kind(weight[2])===kind(weight[4]);
    const rate=amount(weight?weight[3]:count![2]);
    const unit:Unit=weight?(weight[2].toLowerCase()==='l'?'L':weight[2].toLowerCase() as Unit):'pcs';
    previous.unit=unit;
    previous.qty=sameUnit&&Number.isFinite(qty)&&qty>0&&Math.abs(qty*rate*(weight?scale(weight[2])/scale(weight[4]):1)-amount(previous.price))<=(places===0?.500001:Math.pow(10,-places)+.000001)?String(qty):'';
   }
   previous=undefined;
   continue;
  }
  // Do not turn unrecognized quantity/rate detail into a grocery row.
  if(/^\d+(?:[.,]\d+)?\s*(?:[x×]\s*[$¥€£\d]|(?:kg|g|ml|l)\s*@)/i.test(line)){
   if(previous)previous.qty='';
   previous=undefined;
   continue;
  }
  const m=itemPrice.exec(line);
  if(!m||ignored.test(m[1])||localSummary.test(m[1])){previous=undefined;continue;}
  const name=m[1].trim();
  previous={name,price:m[2].replace(',','.'),qty:'1',unit:'pcs',...(likelyNonFood.test(name)?{reviewReason:'non-food' as const}:{})};
  rows.push(previous);
 }
 return rows;
}
