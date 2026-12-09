const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const crypto=require("node:crypto");
const root=path.join(__dirname,"..");
const code=fs.readFileSync(path.join(root,"sw.js"),"utf8");
const scope="https://example.test/game/";
const version=code.match(/CACHE="shashki-([\d.]+)"/)[1];
const integrity=JSON.parse(code.match(/const INTEGRITY=(\{[\s\S]*?\});/)[1]);
const assetBytes=url=>fs.readFileSync(path.join(root,new URL(url).pathname.slice("/game/".length)));
const digest=bytes=>"sha256-"+crypto.createHash("sha256").update(bytes).digest("base64");
function setup(networkVersion=version){
  const handlers={},all=new Map(),networkRequests=[];let claims=0;
  let currentVersion=networkVersion,corruptPath=null,failCacheRead=false,failCacheWrite=false;
  const fetch=async request=>{
    networkRequests.push(request);
    const bytes=currentVersion===version&&(!corruptPath||!request.url.includes(corruptPath))?assetBytes(request.url):Buffer.from("other version");
    return new Response(bytes);
  };
  const caches={
    async open(name){
      if(!all.has(name))all.set(name,new Map());
      const entries=all.get(name);
      return {
        async match(key){if(failCacheRead)throw Error("cache read failure");return entries.get(key)?.clone()},
        async put(key,response){if(failCacheWrite)throw Error("cache write failure");entries.set(key,response)}
      };
    },
    async has(name){return all.has(name)},
    async delete(name){return all.delete(name)},
    async keys(){return [...all.keys()]}
  };
  const self={registration:{scope},location:{origin:"https://example.test"},clients:{async claim(){claims++}},addEventListener:(name,fn)=>handlers[name]=fn};
  vm.runInNewContext(code,{self,caches,URL,Request,Response,fetch,console,crypto:crypto.webcrypto,btoa:value=>Buffer.from(value,"latin1").toString("base64")});
  const dispatch=async name=>{let promise;handlers[name]({waitUntil:p=>promise=p});return promise};
  const request=async(relative,mode="cors")=>{let promise;handlers.fetch({request:{method:"GET",url:new URL(relative,scope).href,mode},respondWith:p=>promise=p});return promise};
  return {all,networkRequests,dispatch,fetch:request,caches,get claims(){return claims},setVersion:value=>currentVersion=value,corruptAsset:value=>corruptPath=value,failCache:(read,write)=>{failCacheRead=read;failCacheWrite=write}};
}
test("installation verifies all runtime bytes, reloads network assets, and caches one generation",async()=>{
  for(const [name,hash] of Object.entries(integrity))assert.equal(digest(fs.readFileSync(path.join(root,name))),hash,name);
  const s=setup();await s.dispatch("install");
  assert.equal(s.networkRequests.length,6);
  assert.ok(s.networkRequests.every(r=>r.cache==="reload"&&r.mode==="same-origin"&&r.credentials==="same-origin"));
  for(const name of ["assets/oswald.ttf","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"])assert.deepEqual(Buffer.from(await (await s.fetch(name)).arrayBuffer()),fs.readFileSync(path.join(root,name)));
  for(const url of ["./","./?perf=1","index.html?test=1"])assert.equal(await (await s.fetch(url,"navigate")).text(),fs.readFileSync(path.join(root,"index.html"),"utf8"));
  assert.equal(await s.fetch("elsewhere","navigate"),undefined);
  assert.equal(await s.fetch("app.js?v=0.6.3"),undefined);
});
test("a mismatched deployment or individual asset is rejected without erasing the previous generation",async()=>{
  for(const broken of ["version","assets/oswald.ttf"]){
    const s=setup(broken==="version"?"0.0.0":version),old="shashki-0.0.1@"+scope;
    if(broken!=="version")s.corruptAsset(broken);
    await s.caches.open(old);
    await assert.rejects(s.dispatch("install"),/Integrity mismatch/);
    assert.deepEqual(await s.caches.keys(),[old]);
  }
});
test("activation cleans only obsolete caches in this scope and does not force-update live clients",async()=>{
  const s=setup();await s.dispatch("install");
  assert.equal(s.claims,0);
  const old="shashki-0.0.1@"+scope,other="shashki-0.0.1@https://example.test/other/";
  await s.caches.open(old);await s.caches.open(other);await s.caches.open("other-app");
  await s.dispatch("activate");
  assert.deepEqual((await s.caches.keys()).sort(),["shashki-"+version+"@"+scope,other,"other-app"].sort());
  assert.equal(/\bskipWaiting\(/.test(code),false);
  assert.equal(s.claims,1);
});
test("an installed shell stays unchanged when the network deploys a newer release",async()=>{
  const s=setup();await s.dispatch("install");s.setVersion("0.0.0");
  assert.equal(await (await s.fetch("./","navigate")).text(),fs.readFileSync(path.join(root,"index.html"),"utf8"));
  assert.equal(await (await s.fetch("index.html","navigate")).text(),fs.readFileSync(path.join(root,"index.html"),"utf8"));
  assert.equal(s.networkRequests.length,6);
});
test("a missing cached asset recovers only if its bytes match the installed release",async()=>{
  const s=setup();await s.dispatch("install");
  const entries=s.all.get("shashki-"+version+"@"+scope),key=scope+"index.html";
  entries.delete(key);
  assert.equal(await (await s.fetch("index.html","navigate")).text(),fs.readFileSync(path.join(root,"index.html"),"utf8"));
  assert.ok(entries.has(key));
  entries.delete(key);s.setVersion("0.0.0");
  assert.equal((await s.fetch("index.html","navigate")).type,"error");
  assert.equal(entries.has(key),false);
});
test("a cache access failure does not block a verified online asset",async()=>{
  const s=setup();await s.dispatch("install");
  s.failCache(true,true);
  const response=await s.fetch("index.html","navigate");
  assert.equal(await response.text(),fs.readFileSync(path.join(root,"index.html"),"utf8"));
  s.setVersion("0.0.0");
  assert.equal((await s.fetch("index.html","navigate")).type,"error");
});
test("a failed installation after cache writes does not destroy a previous generation",async()=>{
  const s=setup(),old="shashki-0.6.3@"+scope;
  await s.caches.open(old);s.failCache(false,true);
  await assert.rejects(s.dispatch("install"),/cache write failure/);
  assert.deepEqual(await s.caches.keys(),[old]);
});
