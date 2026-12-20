const V='ramzyar-v2.3',
SHELL=['./','index.html','styles.css','app.js','manifest.json'],
EXTRA=['theme.js','icons/logo.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png','icons/icon-512-maskable.png','fonts/Vazirmatn.woff2','fonts/Dana.woff2'],
rq=u=>new Request(u,{cache:'reload'});
self.addEventListener('install',e=>e.waitUntil((async()=>{const c=await caches.open(V);await c.addAll(SHELL.map(rq));await Promise.allSettled(EXTRA.map(u=>c.add(rq(u))));self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k!==V)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
e.respondWith(caches.match(r,{ignoreSearch:true}).then(m=>m||fetch(r).then(x=>{if(x.ok){const y=x.clone();caches.open(V).then(c=>c.put(r,y))}return x})).catch(()=>r.mode==='navigate'?caches.match('./'):Response.error()))});
