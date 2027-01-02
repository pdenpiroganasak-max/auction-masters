/* Lets the game open without a connection: the newest files from the network when there is one, the last ones seen when there is not.
   Accounts, matches and purchases are never answered from here. */
const V='rb-7';
const own=u=>u.origin===location.origin&&u.pathname.startsWith(new URL(registration.scope).pathname);
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(V),r=await fetch('index.html',{cache:'no-cache'}),t=await r.clone().text();await c.put('index.html',r);await c.addAll([...t.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m=>m[1]));self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('rb-')&&k!==V)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!own(u))return;const nav=e.request.mode==='navigate';e.respondWith((async()=>{const c=await caches.open(V);try{const r=await fetch(e.request);if(r.ok&&!/check/.test(u.pathname))c.put(nav?'index.html':e.request,r.clone());return r}catch(x){const r=await c.match(nav?'index.html':e.request)||await c.match(e.request,{ignoreSearch:true});if(r)return r;throw x}})())});
