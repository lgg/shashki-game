const CACHE="shashki-0.6.3";
const VERSION=CACHE.slice("shashki-".length);
const scope=self.registration.scope;
const cacheName=CACHE+"@"+scope;
const url=path=>new URL(path,scope).href;
const shell=url("./index.html");
const root=url("./");
const CORE=["./index.html",...["base.css","race-ui.css","garage-ui.css","engine.js","progress.js","app.js"].map(path=>"./"+path+"?v="+VERSION),"./assets/oswald.ttf","./manifest.webmanifest","./icon-180.png","./icon-192.png","./icon-512.png"].map(url);
self.addEventListener("install",event=>event.waitUntil((async()=>{
  try{
    const cache=await caches.open(cacheName);
    await cache.addAll(CORE.map(path=>new Request(path,{cache:"reload"})));
    const document=await cache.match(shell);
    if(!document||!(await document.text()).includes('<p class="version">'+VERSION+'</p>'))throw new Error("Unexpected game version");
  }catch(error){await caches.delete(cacheName);throw error}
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
  const target=navigation?shell:CORE.includes(u.href)?u.href:null;
  if(!target)return;
  // All controlled shell requests belong to one installed version, including navigations.
  event.respondWith(caches.open(cacheName).then(cache=>cache.match(target)).then(response=>response||Response.error()));
});
