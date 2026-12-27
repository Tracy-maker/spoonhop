const CACHE='spoonhop-shell-v15';
const currentMatch=async request=>{try{return await (await caches.open(CACHE)).match(request)}catch{return undefined}};
const shell=['/spoon.svg', '/spoon-192.png', '/spoon-512.png', '/manifest.webmanifest', '/art/dishes/ch-egg.webp', '/art/dishes/global.webp', '/art/dishes/it.webp', '/art/dishes/jp.webp', '/art/dishes/kr.webp', '/art/dishes/th.webp', '/art/ingredients/apple.webp', '/art/ingredients/banana.webp', '/art/ingredients/beef.webp', '/art/ingredients/bread.webp', '/art/ingredients/broccoli.webp', '/art/ingredients/carrot.webp', '/art/ingredients/cheese.webp', '/art/ingredients/chicken.webp', '/art/ingredients/dumplings.webp', '/art/ingredients/egg.webp', '/art/ingredients/garlic.webp', '/art/ingredients/milk.webp', '/art/ingredients/onion.webp', '/art/ingredients/pork.webp', '/art/ingredients/potato.webp', '/art/ingredients/rice.webp', '/art/ingredients/steamed-bun.webp', '/art/ingredients/tofu.webp', '/art/ingredients/tomato.webp', '/art/ingredients/yogurt.webp', '/art/processes/beat-eggs.webp', '/art/processes/boil.webp', '/art/processes/chop-vegetables.webp', '/art/processes/saute-vegetables.webp', '/art/processes/wash-produce.webp', '/art/scenes/food-passport-cover.webp', '/art/scenes/freezer-door.webp', '/art/scenes/freezer-interior.webp', '/art/scenes/fridge-door.webp', '/art/scenes/fridge-interior.webp', '/art/scenes/kitchen-counter.webp', '/art/scenes/pantry-cabinet.webp', '/art/scenes/pantry-door.webp'];
const assetPath=p=>p.startsWith('/assets/')||p.startsWith('/art/')||p.startsWith('/vision/')||p.startsWith('/ocr/')||['/spoon.svg','/spoon-192.png','/spoon-512.png','/manifest.webmanifest','/photo-credits.html'].includes(p);
const appAssets=html=>html.includes('<title>SpoonHop | Little kitchen, big world</title>')&&html.includes('id="root"')?[...new Set([...html.matchAll(/(?:src|href)="(\/assets\/index-[A-Za-z0-9_-]+\.(?:js|css))"/g)].map(m=>m[1]))]:[];
async function installShell(){
 const r=await fetch('/',{cache:'no-store',credentials:'same-origin'});
 if(!r.ok||r.redirected||!r.headers.get('content-type')?.includes('text/html'))throw Error('App shell not available');
 const html=await r.clone().text(),assets=appAssets(html);
 if(!assets.some(p=>p.endsWith('.js'))||!assets.some(p=>p.endsWith('.css')))throw Error('App shell not verified');
 // A failed update never activates and never removes the previous working shell.
 const c=await caches.open(CACHE);await c.addAll([...shell,...assets]);await c.put('/',r);await self.skipWaiting()
}
self.addEventListener('install',e=>e.waitUntil(installShell()));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(xs=>Promise.all(xs.filter(x=>x.startsWith('spoonhop-shell-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
 // Only verified app HTML and static assets. Never cache authentication pages,
 // private API responses, cross-origin requests, or arbitrary same-origin data.
 if(e.request.mode==='navigate'&&u.pathname==='/'){
  e.respondWith(fetch(e.request).then(async r=>{if(r.ok&&!r.redirected&&r.headers.get('content-type')?.includes('text/html')){const html=await r.clone().text(),assets=appAssets(html);if(assets.length>=2){const cache=await caches.open(CACHE);try{await cache.addAll(assets);await cache.put('/',r.clone())}catch{}}}return r}).catch(async()=>await currentMatch('/')||Response.error()));return;
 }
 if(!assetPath(u.pathname))return;
 e.respondWith(currentMatch(e.request).then(c=>c||fetch(e.request).then(r=>{if(r.ok&&!r.redirected&&r.type!=='opaque'&&!r.headers.get('content-type')?.includes('text/html'))caches.open(CACHE).then(cache=>cache.put(e.request,r.clone())).catch(()=>{});return r})));
});
