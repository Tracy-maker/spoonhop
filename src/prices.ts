import {key,dayOffset,ownValue,validCalendarDate} from './model.ts';
import {lookupGate,RateLimitError} from './publicLookup.ts';
export const categories:Record<string,string>={tomato:'en:tomatoes',potato:'en:potatoes',egg:'en:eggs',carrot:'en:carrots',onion:'en:onions',broccoli:'en:broccoli',rice:'en:rice',chicken:'en:chicken',milk:'en:milk',pasta:'en:pasta',spinach:'en:spinach',tofu:'en:tofu',apple:'en:apples',banana:'en:bananas'};
export type Observation={id:number;name:string;price:number;currency:string;date:string;unit:string;store:string;city:string;productCode?:string;packLabel?:string;country?:string};
const gate=lookupGate<Observation[]>();
export function normalizeObservations(data:unknown,code:string,currency:string):Observation[]{
  const d=data as {items?:unknown[]};if(!Array.isArray(d?.items))throw Error('Unexpected prices response.');
  return d.items.flatMap((value)=>{const x=value as {id:number;price:number;currency:string;date:string;price_per?:string;product_name?:string;category_tag?:string;product_code?:string;product?:{product_name?:string;code?:string;quantity?:string};location?:{osm_address_country_code?:string;osm_brand?:string;osm_name?:string;osm_address_city?:string};duplicate_of?:number|null;kind?:string};
  if(!x||!Number.isFinite(x.price)||x.price<0||x.price>1e9||x.currency!==currency||x.location?.osm_address_country_code?.toUpperCase()!==code.toUpperCase()||typeof x.date!=='string'||!x.date||!validCalendarDate(x.date)||x.date>dayOffset(0)||x.date<dayOffset(-30)||x.duplicate_of)return [];
  return [{id:x.id,name:x.product_name||x.product?.product_name||x.category_tag||'Recorded product',price:x.price,currency:x.currency,date:x.date,unit:x.price_per||'Unit not specified',store:x.location.osm_brand||x.location.osm_name||'Store not named',city:x.location.osm_address_city||'',productCode:typeof x.product_code==='string'?x.product_code:typeof x.product?.code==='string'?x.product.code:undefined,packLabel:typeof x.product?.quantity==='string'?x.product.quantity:undefined,country:x.location.osm_address_country_code?.toUpperCase()}]}).slice(0,15)
}
export async function lookupPrices(ingredient:string,code:string,currency:string,fetcher=fetch){
  if(fetcher===fetch)throw Error('Live price lookup is disabled in this public demo. Use sample or manually entered prices.');
  if(code!=='AU'||currency!=='AUD')throw Error('Community price lookup supports Australia and AUD only. Historical purchases remain unchanged.');
  const tag=ownValue(categories,key(ingredient));const barcode=/^\d{8,14}$/.test(ingredient.trim())?ingredient.trim():'';
  if(!tag&&!barcode)throw Error('Search a listed fresh-food category or enter an exact product barcode.');
  const query=new URLSearchParams({location__osm_address_country_code:code.toLowerCase(),currency,date__gte:dayOffset(-30),date__lte:dayOffset(0),size:'15',order_by:'-date',kind:'COMMUNITY',duplicate_of__isnull:'true'});if(tag)query.set('category_tag',tag);else query.set('product_code',barcode);
  const id=query.toString();return gate(id,async()=>{
  const res=await fetcher('https://prices.openfoodfacts.org/api/v1/prices?'+id,{signal:AbortSignal.timeout(8000)});
  if(res.status===429)throw new RateLimitError('Price source is rate limited. Try later.');if(!res.ok)throw Error('Price source unavailable. Your own receipts still work.');
  return normalizeObservations(await res.json(),code,currency);
 });
}
