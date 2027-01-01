import manifest from './asset-manifest.json' with {type:'json'};
import catalogue from '../catalogue-art-registry.json' with {type:'json'};
import {assetUrl} from '../buildInfo.ts';
import {publicCloudEnabled} from '../publicCloudConfig.ts';

import {validateImmersiveManifest,type ImmersiveAssetName} from './assetManifest.ts';
export type {ImmersiveAssetName} from './assetManifest.ts';
const valid=validateImmersiveManifest(manifest,catalogue.origin);
export const immersiveArtRevision=manifest.revision;
// Only an explicit release build with a verified immutable CDN manifest can
// enable the normal application. Historic owner review remains separate.
export const immersiveProduction=import.meta.env?.VITE_IMMERSIVE_PUBLIC==='1'&&valid&&manifest.verified;
export const immersiveReview=import.meta.env?.VITE_IMMERSIVE_REVIEW==='1'&&import.meta.env?.VITE_EDITORIAL_REVIEW==='1'&&!publicCloudEnabled;
export const immersiveEnabled=immersiveProduction||immersiveReview;
export function immersiveAssetURL(name:ImmersiveAssetName):string|null{
 if(!valid||!Object.hasOwn(manifest.assets,name))return null;
 if(immersiveProduction)return manifest.origin+'/'+manifest.assets[name].key;
 if(immersiveReview)return assetUrl(name==='mobile-home.webp'?'/art/scenes/living-kitchen-review/home.webp':'/immersive/'+name);
 return null;
}
// Keep only the two immutable public room models and the original illustration in a dedicated cache. Chromium
// HTTP caching may evict the large GLB despite immutable headers. Never cache
// authenticated requests, user data, decoded GPU resources or unverified bytes.
const MODEL_CACHE='spoonhop-immersive-model-v1';
const modelNames=['kitchen.glb','kitchen-tablet.glb','mobile-home.webp'] as const;
async function modelCache(name:ImmersiveAssetName):Promise<Cache|undefined>{
 if(!immersiveProduction||!modelNames.some(n=>n===name)||typeof caches==='undefined')return;
 try{const c=await caches.open(MODEL_CACHE),allowed=modelNames.map(n=>immersiveAssetURL(n));await Promise.all((await c.keys()).filter(r=>!allowed.includes(r.url)).map(r=>c.delete(r)));return c}catch{return undefined}
}
async function verifyResponse(response:Response,name:ImmersiveAssetName):Promise<{bytes:ArrayBuffer;mime:string}>{
 const entry=manifest.assets[name];
 if(!response.ok||response.redirected||response.type==='opaque'||!response.body)throw Error('The verified 3D resource could not be loaded.');
 const actualType=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();if(immersiveProduction&&actualType!==entry.mime)throw Error('The 3D resource type could not be verified.');
 // Bound streamed bytes to the immutable manifest before allocating/decoding.
 const data=new Uint8Array(entry.bytes),reader=response.body.getReader();let offset=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.byteLength>data.length){await reader.cancel();throw Error('The 3D resource is larger than expected.')}data.set(value,offset);offset+=value.byteLength;}}
 finally{reader.releaseLock()}
 if(offset!==entry.bytes||!globalThis.crypto?.subtle)throw Error('The 3D resource could not be verified.');
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==entry.sha256)throw Error('The 3D resource checksum did not match.');
 return {bytes:data.buffer,mime:entry.mime};
}
export async function readImmersiveAsset(name:ImmersiveAssetName,signal?:AbortSignal):Promise<{bytes:ArrayBuffer;mime:string}>{
 const url=immersiveAssetURL(name);if(!url||!manifest.assets[name])throw Error('The verified 3D resource is unavailable.');
 const cache=await modelCache(name);signal?.throwIfAborted();
 if(cache){try{const saved=await cache.match(url);if(saved){const checked=await verifyResponse(saved,name);signal?.throwIfAborted();return checked}}catch{await cache.delete(url).catch(()=>{});signal?.throwIfAborted()}}
 const response=await fetch(url,{mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'force-cache',signal});
 const checked=await verifyResponse(response,name);signal?.throwIfAborted();
 if(cache){await cache.put(url,new Response(checked.bytes,{headers:{'Content-Type':checked.mime}})).catch(()=>{})}
 return checked;
}
export async function immersiveBlobURL(name:ImmersiveAssetName,signal?:AbortSignal):Promise<string>{const asset=await readImmersiveAsset(name,signal);return URL.createObjectURL(new Blob([asset.bytes],{type:asset.mime}));}
