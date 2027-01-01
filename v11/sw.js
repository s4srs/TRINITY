const CACHE='trinity-v14-jyotish-intelligence'; // bump on every release
const FILES=['./','index.html','app.css','app.js','astro-engine.js','jyotish-engine.js','db.js','manifest.json','icon-192.png','icon-512.png'];
const OPTIONAL=['https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js'];
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE);
 // A third-party CDN outage must not prevent the core PWA from installing.
 await c.addAll(FILES);
 await Promise.all(OPTIONAL.map(async url=>{try{const r=await fetch(url);if(r.ok)await c.put(url,r)}catch{}}));
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(n=>n.startsWith('trinity-')&&n!==CACHE).map(n=>caches.delete(n)));
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
