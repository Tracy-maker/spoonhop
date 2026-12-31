// Direct user-initiated public-data requests. Bounded cache, in-flight
// coalescing and per-browser rate guard; no paid proxy or API-key rotation.
type Entry<T>={until:number;value:T};
export function lookupGate<T>(ttl=15*60_000,cap=10){
 const cache=new Map<string,Entry<T>>(),pending=new Map<string,Promise<T>>();let hits:number[]=[],cooldown=0;
 return async (key:string,load:()=>Promise<T>):Promise<T>=>{
  const now=Date.now();const cached=cache.get(key);if(cached&&cached.until>now)return cached.value;
  const active=pending.get(key);if(active)return active;
  hits=hits.filter(t=>now-t<60_000);
  if(now<cooldown||hits.length>=cap||pending.size>=2)throw Error('Lookup temporarily limited. Try later or enter it manually.');
  hits.push(now);
  const task=Promise.resolve().then(load).then(value=>{if(cache.size>=80)cache.delete(cache.keys().next().value!);cache.set(key,{value,until:Date.now()+ttl});return value}).catch(e=>{if(e instanceof RateLimitError)cooldown=Date.now()+60_000;throw e}).finally(()=>pending.delete(key));
  pending.set(key,task);return task;
 };
}
export class RateLimitError extends Error{}
export type Product={name:string;pack:string;brand?:string;categories?:string[]};
const productGate=lookupGate<Product>(60*60_000);
export function lookupBarcode(code:string,fetcher=fetch){if(fetcher===fetch)return Promise.reject(Error("Live lookup is disabled in this public site. Enter the product manually."));if(!/^\d{8,14}$/.test(code))return Promise.reject(Error('Enter a valid barcode.'));
 return productGate(code,async()=>{const r=await fetcher('https://world.openfoodfacts.org/api/v2/product/'+code+'.json?fields=product_name,product_name_en,quantity,brands,categories_tags',{signal:AbortSignal.timeout(8500)});if(r.status===429)throw new RateLimitError('Product source rate limited. Try later.');if(!r.ok)throw Error('Product not available.');const x=await r.json();const n=x?.product?.product_name||x?.product?.product_name_en;if(x?.status!==1||typeof n!=='string'||!n.trim())throw Error('No verified match.');return {name:n.slice(0,200),pack:typeof x.product.quantity==='string'?x.product.quantity.slice(0,100):'',brand:typeof x.product.brands==='string'?x.product.brands.slice(0,120):undefined,categories:Array.isArray(x.product.categories_tags)?x.product.categories_tags.filter((t:unknown)=>typeof t==='string').slice(0,15).map((t:string)=>t.slice(0,80)):undefined};});
}
