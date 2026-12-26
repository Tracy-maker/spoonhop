const CACHE='spoonhop-shell-v7';
const shell=['/','/spoon.svg','/manifest.webmanifest'];
const assetPath=p=>p.startsWith('/assets/')||p.startsWith('/fridge-food/')||p.startsWith('/dish-photos/')||p.startsWith('/dishes/')||p.startsWith('/vision/')||p.startsWith('/ocr/')||['/spoon.svg','/manifest.webmanifest','/kitchen-table-v3.jpg','/photo-credits.html'].includes(p);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(shell)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(xs=>Promise.all(xs.filter(x=>x.startsWith('spoonhop-shell-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
 // Only static app assets and the app's own HTML shell are cached, never
 // private API data, sign-in responses, or arbitrary same-origin requests.
 if(e.request.mode==='navigate'&&u.pathname==='/'){
  e.respondWith(fetch(e.request).then(async r=>{if(r.ok&&r.headers.get('content-type')?.includes('text/html')){const html=await r.clone().text();if(html.includes('SpoonHop')&&html.includes('/assets/'))await (await caches.open(CACHE)).put('/',r.clone());}return r}).catch(async()=>await caches.match('/')||Response.error()));return;
 }
 if(!assetPath(u.pathname))return;
 e.respondWith(caches.match(e.request).then(c=>c||fetch(e.request).then(r=>{if(r.ok&&!r.redirected&&r.type!=='opaque'&&!r.headers.get('content-type')?.includes('text/html'))caches.open(CACHE).then(cache=>cache.put(e.request,r.clone()));return r})));
});
