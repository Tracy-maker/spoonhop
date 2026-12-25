import type {Unit} from './model.ts';

export type ReceiptLine={name:string;price:string;qty:string;unit:Unit};
const ignored=/total|balance|change|visa|mastercard|gst|tax|subtotal|discount|savings|合计|总计/i;
const amount=(x:string)=>Number(x.replace(',','.'));
const countRate=/^(\d+(?:[.,]\d+)?)\s*[x×]\s*(?:[$¥€£]\s*)?(\d+(?:[.,]\d{2}))\s*$/i;
const weightRate=/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\s*@\s*(?:[$¥€£]\s*)?(\d+(?:[.,]\d{2}))\s*\/\s*(kg|g|ml|l)\s*$/i;

// Quantities on separate receipt lines are not purchases. Only attach an
// explicit count or weight if its unit rate reconciles with the preceding
// item's paid total to within one cent. Otherwise require manual quantity.
export function parseReceipt(raw:string):ReceiptLine[]{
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
    previous.qty=sameUnit&&Number.isFinite(qty)&&qty>0&&Math.abs(qty*rate-amount(previous.price))<=.010001?String(qty):'';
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
  const m=line.match(/^(.+?)\s+(?:\$|¥|€|£)?([0-9]+[.,][0-9]{2})\s*$/);
  if(!m||ignored.test(m[1])){previous=undefined;continue;}
  previous={name:m[1].trim(),price:m[2].replace(',','.'),qty:'1',unit:'pcs'};
  rows.push(previous);
 }
 return rows;
}
