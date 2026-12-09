const CACHE="shashki-0.6.2";
const CORE=["./","./index.html","./race-ui.css","./garage-ui.css","./assets/oswald.ttf","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png"];
self.addEventListener("install",e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("shashki-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==self.location.origin||!u.href.startsWith(self.registration.scope))return;
  if(r.mode==="navigate"){e.respondWith(fetch(r).then(async response=>{if(!response.ok)throw Error("Navigation unavailable");const c=await caches.open(CACHE);await c.put("./index.html",response.clone());return response}).catch(async()=>await caches.match("./index.html")||Response.error()));return}
  if(!CORE.some(p=>new URL(p,self.registration.scope).href===u.href))return;
  e.respondWith(caches.match(r).then(cached=>cached||fetch(r)));
});
