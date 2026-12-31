const BUILD='__SPOONHOP_BUILD_ID__';
const CACHE='spoonhop-pages-shell-'+BUILD;
const REMOTE=/*__SPOONHOP_CATALOGUE_ART__*/null;
const ART_CACHE='spoonhop-pages-catalogue-art-'+BUILD;
let artWrites=Promise.resolve();
const remoteKey=u=>REMOTE?.origin===u.origin&&!u.search&&!u.hash&&Object.hasOwn(REMOTE.keys,u.pathname.slice(1))?u.pathname.slice(1):null;
async function remoteArtwork(request,key){
 const cache=await caches.open(ART_CACHE).catch(()=>null),cached=await cache?.match(request).catch(()=>undefined);
 if(cached)return cached;
 const asset=REMOTE.keys[key];
 const r=await fetch(request.url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
 if(!r.ok||r.redirected||r.type==='opaque'||r.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='image/webp')return Response.error();
 const reader=r.body?.getReader();if(!reader)return Response.error();
 const data=new Uint8Array(asset.bytes);let offset=0;
 for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.byteLength>data.byteLength){await reader.cancel();return Response.error()}data.set(value,offset);offset+=value.byteLength;}
 if(offset!==asset.bytes)return Response.error();
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(x=>x.toString(16).padStart(2,'0')).join('');
 if(hash!==asset.sha256)return Response.error();
 const verified=new Response(data,{headers:{'Content-Type':'image/webp','Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
 if(cache){
  artWrites=artWrites.catch(()=>{}).then(async()=>{await cache.put(request,verified.clone());const items=await cache.keys();if(items.length>96)await Promise.all(items.slice(0,items.length-96).map(k=>cache.delete(k)))});
  await artWrites.catch(()=>{});
 }
 return verified;
}
const currentMatch=async request=>{try{return await (await caches.open(CACHE)).match(request)}catch{return undefined}};
const shell=['/spoonhop/spoon.svg','/spoonhop/spoon-192.png','/spoonhop/spoon-512.png','/spoonhop/manifest.webmanifest','/spoonhop/art/scenes/food-passport-cover.webp','/spoonhop/art/scenes/freezer-door.webp','/spoonhop/art/scenes/freezer-interior.webp','/spoonhop/art/scenes/fridge-door.webp','/spoonhop/art/scenes/fridge-interior.webp','/spoonhop/art/scenes/kitchen-counter.webp','/spoonhop/art/scenes/pantry-cabinet.webp','/spoonhop/art/scenes/pantry-door.webp'];
const assetPath=p=>p.startsWith('/spoonhop/assets/')||p.startsWith('/spoonhop/art/')||p.startsWith('/spoonhop/catalogue-art/')||p.startsWith('/spoonhop/vision/')||p.startsWith('/spoonhop/ocr/')||['/spoonhop/spoon.svg','/spoonhop/spoon-192.png','/spoonhop/spoon-512.png','/spoonhop/manifest.webmanifest','/spoonhop/photo-credits.html'].includes(p);
const appAssets=html=>html.includes('<title>SpoonHop | Little kitchen, big world</title>')&&html.includes('id="root"')?[...new Set([...html.matchAll(/(?:src|href)="(\/spoonhop\/assets\/index-[A-Za-z0-9_-]+\.(?:js|css))"/g)].map(m=>m[1]))]:[];
async function installShell(){
 const r=await fetch('/spoonhop/',{cache:'no-store',credentials:'same-origin'});
 if(!r.ok||r.redirected||!r.headers.get('content-type')?.includes('text/html'))throw Error('App shell not available');
 const html=await r.clone().text(),assets=appAssets(html);
 if(!assets.some(p=>p.endsWith('.js'))||!assets.some(p=>p.endsWith('.css')))throw Error('App shell not verified');
 // A failed update never activates and never removes the previous working shell.
 const c=await caches.open(CACHE);await c.addAll([...shell,...assets].map(p=>new Request(p.startsWith('/spoonhop/art/')?p+'?v='+BUILD:p,{cache:'reload'})));await c.put('/spoonhop/',r);await self.skipWaiting()
}
self.addEventListener('install',e=>e.waitUntil(installShell()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(xs=>Promise.all(xs.filter(x=>(x.startsWith('spoonhop-pages-shell-')&&x!==CACHE)||(x.startsWith('spoonhop-pages-catalogue-art-')&&x!==ART_CACHE)).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET')return;
 const key=e.request.destination==='image'&&remoteKey(u);
 if(key){e.respondWith(remoteArtwork(e.request,key).catch(()=>Response.error()));return;}
 if(u.origin!==location.origin||u.pathname.startsWith('/spoonhop/api/'))return;
 // Only verified app HTML and static assets. Never cache authentication pages,
 // private API responses, unapproved cross-origin requests, or arbitrary same-origin data.
 if(e.request.mode==='navigate'&&u.pathname==='/spoonhop/'){
  e.respondWith(fetch(e.request,{cache:'no-store'}).then(async r=>{if(r.ok&&!r.redirected&&r.headers.get('content-type')?.includes('text/html')){const html=await r.clone().text(),assets=appAssets(html);if(assets.length>=2){const cache=await caches.open(CACHE);try{await cache.addAll(assets);await cache.put('/spoonhop/',r.clone())}catch{}}}return r}).catch(async()=>await currentMatch('/spoonhop/')||Response.error()));return;
 }
 if(!assetPath(u.pathname))return;
 e.respondWith(currentMatch(e.request).then(c=>c||fetch(e.request).then(r=>{if(r.ok&&!r.redirected&&r.type!=='opaque'&&!r.headers.get('content-type')?.includes('text/html'))caches.open(CACHE).then(async cache=>{await cache.put(e.request,r.clone());if(u.pathname.startsWith('/spoonhop/art/')||u.pathname.startsWith('/spoonhop/catalogue-art/')){const optional=(await cache.keys()).filter(k=>{const p=new URL(k.url).pathname;return (p.startsWith('/spoonhop/art/')||p.startsWith('/spoonhop/catalogue-art/'))&&!shell.includes(p)});if(optional.length>96)await Promise.all(optional.slice(0,optional.length-96).map(k=>cache.delete(k)))}}).catch(()=>{});return r})));
});
