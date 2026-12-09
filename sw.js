const CACHE="shashki-0.6.3";
const VERSION=CACHE.slice("shashki-".length);
const scope=self.registration.scope;
const cacheName=CACHE+"@"+scope;
const url=path=>new URL(path,scope).href;
const shell=url("./index.html");
const root=url("./");
const INTEGRITY={
  "index.html": "sha256-zL+xM4e/BgDqEEUMCCNdmdmUWyvxUske46axPvesAT4=",
  "base.css": "sha256-ROD6AFk6y1WzatpgRynth+XzHe6JbjGe/ZnLAo4b43k=",
  "race-ui.css": "sha256-7DMJxSbWFksZZ2ocMgZURyp96p6yrJapGRrc05A6C6Q=",
  "garage-ui.css": "sha256-rz4ngbIH4ZgLubVke9SLNgCkeAS7tptc2s9d0ZVhAao=",
  "engine.js": "sha256-sMINUGxJXos3qtw3HyU20UyzcppkOnecZ4IGNHQ9gxE=",
  "progress.js": "sha256-p3pGql7PIVn/MJdH3wDKRN0N3kABSA5NqL3G8XDZM2w=",
  "app.js": "sha256-mSlr9N167yaUBr9VmKoAucQ2prQhnyDjlkuMYJS5LpE=",
  "assets/oswald.ttf": "sha256-WzjCRuJVoS9XEtZA1WvM7QRyRm/GiYPS0EEOwEV8KBc=",
  "manifest.webmanifest": "sha256-ZDwqc2aiK3BI+Mt2OwEe3XNcfPRF78fx/uR7ejahs2E=",
  "icon-180.png": "sha256-19V5jCKHXa5I3nWtwxKFnsjOMuGz9zxZWyPvQZ8BBc4=",
  "icon-192.png": "sha256-TRJzD0cJj9Q8LGIwfQkEvmbYCMVXLshhIN+WSePUQik=",
  "icon-512.png": "sha256-UKRgV1dbawZlMme7ktsI25icyDeB0d0vgBrVdw/xiac="
};
const CORE=new Map(Object.entries(INTEGRITY).map(([path,integrity])=>[url("./"+path+(/\.(css|js)$/.test(path)?"?v="+VERSION:"")),integrity]));
const requestFor=path=>new Request(path,{cache:"reload",integrity:CORE.get(path)});
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const existed=await caches.has(cacheName);
  try{
    const cache=await caches.open(cacheName);
    await cache.addAll([...CORE.keys()].map(requestFor));
    const document=await cache.match(shell);
    if(!document||!(await document.text()).includes('<p class="version">'+VERSION+'</p>'))throw new Error("Unexpected game version");
  }catch(error){if(!existed)await caches.delete(cacheName);throw error}
})()));
// The waiting worker activates only after the previous version's clients close.
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key!==cacheName&&key.startsWith("shashki-")&&key.endsWith("@"+scope)).map(key=>caches.delete(key)));
})()));
self.addEventListener("fetch",event=>{
  const request=event.request,u=new URL(request.url);
  if(request.method!=="GET"||u.origin!==self.location.origin||!u.href.startsWith(scope))return;
  const navigation=request.mode==="navigate"&&(u.origin+u.pathname===root||u.origin+u.pathname===shell);
  const target=navigation?shell:CORE.has(u.href)?u.href:null;
  if(!target)return;
  // All controlled shell requests belong to one installed version, including navigations.
  event.respondWith((async()=>{
    let cache;
    try{
      cache=await caches.open(cacheName);
      const cached=await cache.match(target);
      if(cached)return cached;
    }catch(error){console.warn("SHASHKI: cache unavailable",error)}
    try{
      const response=await fetch(requestFor(target));
      if(!response.ok)return Response.error();
      if(cache)try{await cache.put(target,response.clone())}catch(error){console.warn("SHASHKI: cache repair failed",error)}
      return response;
    }catch{return Response.error()}
  })());
});
