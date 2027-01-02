// The Sites dispatcher injects the authenticated visitor identity; never accept it from JSON.
import {approvedCatalogueObject} from '../src/catalogueArt.ts';
import { validState, validWritableState } from '../src/model.ts';
const MAX_BYTES = 600_000;
type Row = { revision:number; state:string; updated_at:number };
type Statement = {bind(...args:unknown[]):Statement; first<T>():Promise<T|null>; run():Promise<{meta:{changes:number}}>};
type CatalogueBucket={get(key:string):Promise<{body:ReadableStream;size:number}|null>};
type Env = {BUCKET?:CatalogueBucket;DB: {prepare(sql:string):Statement}; ASSETS?: {fetch(request:Request):Promise<Response>}};
const safe = (data:unknown,status=200) => Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'}});
async function readBody(request:Request) {
 const reader=request.body?.getReader(); if(!reader)throw new Error('No body');
 const chunks:Uint8Array[]=[]; let length=0;
 for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;if(length>MAX_BYTES){await reader.cancel();throw new Error('Too large')}chunks.push(value)}
 const all=new Uint8Array(length);let i=0;for(const c of chunks){all.set(c,i);i+=c.length}
 return JSON.parse(new TextDecoder().decode(all));
}
// Per-isolate burst guard: protects against accidental/abusive repeats before
// D1 access. The host's Free plan is the account-level hard limit; this memory
// guard is deliberately not described as a global distributed quota ledger.
const bursts=new Map<string,{start:number;reads:number;writes:number}>();
function admit(user:string,write:boolean){
 const now=Date.now();for(const [id,v] of bursts)if(now-v.start>=60_000)bursts.delete(id);
 let row=bursts.get(user);if(!row){if(bursts.size>=1024)return false;row={start:now,reads:0,writes:0};bursts.set(user,row)}
 if(write){if(row.writes>=20)return false;row.writes++;}else{if(row.reads>=40)return false;row.reads++;}return true;
}
export async function kitchenApi(request:Request,env:Env):Promise<Response>{
 const url=new URL(request.url);
 if(url.pathname!='/api/kitchen')return safe({error:'Not found'},404);
 const user=request.headers.get('oai-authenticated-user-id');
 if(!user||user.length>200)return safe({error:'Sign in required'},401);
 if(!env.DB)return safe({error:'Cloud sync not available'},503);
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('spoonhop-offline-v1:'+user));
 const scope=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
 if(request.method==='GET'){
  if(!admit(user,false))return safe({error:'Sync requests temporarily limited. Try again in a minute.'},429);
  try{const row=await env.DB.prepare('SELECT revision, state, updated_at FROM kitchens WHERE user_id = ?').bind(user).first<Row>();
  if(!row)return safe({revision:0,state:null,scope});
  const state=JSON.parse(row.state);if(!validState(state))return safe({error:'Saved kitchen requires recovery; no changes made'},409);
  return safe({revision:row.revision,state,updatedAt:row.updated_at,scope})}catch{return safe({error:'Cloud sync temporarily unavailable'},503)}
 }
 if(request.method!=='PUT')return safe({error:'Method not allowed'},405);
 if(request.headers.get('origin')!==url.origin||request.headers.get('sec-fetch-site')==='cross-site')return safe({error:'Cross-site request rejected'},403);
 if(request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json')return safe({error:'Expected JSON'},415);
 const size=Number(request.headers.get('content-length')||0);if(size>MAX_BYTES)return safe({error:'Kitchen is too large; export a backup'},413);
 if(!admit(user,true))return safe({error:'Sync writes temporarily limited. Keep your edits and retry later.'},429);
 let data;try{data=await readBody(request)}catch{return safe({error:'Invalid or oversize request'},400)}
 if(!data||!Number.isSafeInteger(data.expectedRevision)||data.expectedRevision<0||!validWritableState(data.state))return safe({error:'Invalid or unsupported kitchen data; keep your original backup and correct the dates or fields'},400);
 if(typeof data.expectedScope!=='string'||data.expectedScope!==scope)return safe({error:'Account identity changed or could not be verified; no kitchen records were modified',code:'account_changed'},409);
 try{
  const raw=JSON.stringify(data.state),now=Date.now(),expected=data.expectedRevision;
  // An atomic compare-and-swap prevents simultaneous browsers from silently overwriting data.
  const result=expected===0?
   await env.DB.prepare('INSERT INTO kitchens(user_id,revision,state,updated_at) VALUES(?,1,?,?) ON CONFLICT(user_id) DO NOTHING').bind(user,raw,now).run():
   await env.DB.prepare("UPDATE kitchens SET state=?, revision=revision+1, updated_at=? WHERE user_id=? AND revision=? AND CAST(json_extract(state, '$.version') AS INTEGER)<=?").bind(raw,now,user,expected,data.state.version).run();
  if(!result.meta.changes)return safe({error:'This kitchen changed on another device. Review both copies before replacing anything.'},409);
  return safe({revision:expected+1,updatedAt:now,scope});
 }catch{return safe({error:'Cloud sync temporarily unavailable; keep or export your unsaved changes'},503)}
}
export async function catalogueArtResponse(request:Request,env:Pick<Env,'BUCKET'>):Promise<Response>{
 const path=new URL(request.url).pathname, key=path.slice('/catalogue-art/'.length);
 // The same versioned allowlist is shared by the client and server. No listing,
 // writes, arbitrary storage keys, personal uploads, redirects or fallback photos.
 if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405,headers:{'Cache-Control':'no-store','Allow':'GET, HEAD'}});
 if(!approvedCatalogueObject(key)||!env.BUCKET)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
 try{const object=await env.BUCKET.get(key);if(!object||object.size<12||object.size>1000000)return new Response(null,{status:404,headers:{'Cache-Control':'no-store'}});
 return new Response(request.method==='HEAD'?null:object.body,{headers:{'Content-Type':'image/webp','Content-Length':String(object.size),'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response(null,{status:503,headers:{'Cache-Control':'no-store'}})}
}
export default {async fetch(request:Request,env:Env){
 const url=new URL(request.url);
 if(url.pathname.startsWith('/api/'))return kitchenApi(request,env);
 if(url.pathname.startsWith('/catalogue-art/'))return catalogueArtResponse(request,env);
 if(!env.ASSETS)return new Response('Site assets unavailable',{status:503});
 const response=await env.ASSETS.fetch(request);
 const headers=new Headers(response.headers);
 if(['/', '/index.html','/sw.js','/build-info.json'].includes(url.pathname))headers.set('Cache-Control','no-store');
 else if(url.pathname.startsWith('/art/')&&!url.searchParams.has('v'))headers.set('Cache-Control','no-cache');
 if(!headers.has('Content-Security-Policy'))headers.set('Content-Security-Policy',"base-uri 'self'; object-src 'none'");
 headers.set('X-Content-Type-Options','nosniff');headers.set('Referrer-Policy','strict-origin-when-cross-origin');headers.set('Permissions-Policy','camera=(self), microphone=(), geolocation=()');
 return new Response(response.body,{status:response.status,headers});
}};
