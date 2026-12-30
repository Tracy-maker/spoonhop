import type {Unit} from './model.ts';

export type ReceiptLine={name:string;price:string;qty:string;unit:Unit};
const ignored=/^(?:sub\s*total|grand\s*total|total|balance|change|visa|mastercard|gst|tax|discount|savings|cash|eftpos|card|合计|总计)(?:\b|\s|[：:]|$)/i;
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
 // Only explicitly labelled fields and unambiguous ISO dates are suggestions.
 const store=raw.match(/^\s*(?:STORE|MERCHANT|商店)\s*[:：]\s*(.{1,100})$/im)?.[1]?.trim();
 const date=raw.match(/^\s*(?:PURCHASE DATE|DATE|日期)\s*[:：]\s*(\d{4}-\d{2}-\d{2})\s*$/im)?.[1];
 const verified=date&&!Number.isNaN(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?date:undefined;
 const currency=raw.match(/^\s*(?:CURRENCY|币种)\s*[:：]\s*([A-Z]{3})\s*$/im)?.[1]?.toUpperCase();
 return {store,date:verified,currency};
}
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
  const weight=weightRate.exec(line),count=countRate.exec(line);
  if(weight||count){
   if(previous){
    const qty=amount((weight||count)![1]);
    const sameUnit=!weight||weight[2].toLowerCase()===weight[4].toLowerCase();
    const rate=amount(weight?weight[3]:count![2]);
    const unit:Unit=weight?(weight[2].toLowerCase()==='l'?'L':weight[2].toLowerCase() as Unit):'pcs';
    previous.unit=unit;
    previous.qty=sameUnit&&Number.isFinite(qty)&&qty>0&&Math.abs(qty*rate-amount(previous.price))<=(places===0?.500001:Math.pow(10,-places)+.000001)?String(qty):'';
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
  previous={name:m[1].trim(),price:m[2].replace(',','.'),qty:'1',unit:'pcs'};
  rows.push(previous);
 }
 return rows;
}
