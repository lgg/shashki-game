const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const code=fs.readFileSync(path.join(__dirname,"../sw.js"),"utf8");
const scope="https://example.test/game/";
const version=code.match(/CACHE="shashki-([\d.]+)"/)[1];
function setup(networkVersion=version){
  const handlers={},all=new Map(),networkRequests=[];
  const caches={async open(name){if(!all.has(name))all.set(name,new Map());const entries=all.get(name);return {async addAll(requests){const next=[];for(const req of requests){networkRequests.push(req);next.push([req.url,new Response(req.url.endsWith("index.html")?'<p class="version">'+networkVersion+'</p>':networkVersion)])}for(const [key,value] of next)entries.set(key,value)},async match(key){return entries.get(key)?.clone()}}},async delete(name){return all.delete(name)},async keys(){return [...all.keys()]}};
  const self={registration:{scope},location:{origin:"https://example.test"},addEventListener:(name,fn)=>handlers[name]=fn};
  vm.runInNewContext(code,{self,caches,URL,Request,Response});
  const dispatch=async name=>{let promise;handlers[name]({waitUntil:p=>promise=p});return promise};
  const fetch=async (relative,mode="cors")=>{let promise;handlers.fetch({request:{method:"GET",url:new URL(relative,scope).href,mode},respondWith:p=>promise=p});return promise};
  return {all,networkRequests,dispatch,fetch,caches};
}
test("installation fetches one version with reload semantics and caches all runtime assets",async()=>{
  const s=setup();await s.dispatch("install");
  assert.equal(s.networkRequests.length,12);
  assert.ok(s.networkRequests.every(r=>r.cache==="reload"));
  for(const name of ["base.css","race-ui.css","garage-ui.css","engine.js","progress.js","app.js"])assert.equal(await (await s.fetch(name+"?v="+version)).text(),version);
  for(const url of ["./","./?perf=1","index.html?test=1"])assert.match(await (await s.fetch(url,"navigate")).text(),new RegExp(version.replaceAll(".","\\.")));
  assert.equal(await s.fetch("elsewhere","navigate"),undefined);
  assert.equal(await s.fetch("garage-ui.css?v=0.0.0"),undefined);
});
test("mismatched deployment is rejected and does not erase the previous generation",async()=>{
  const s=setup("0.0.0"),old="shashki-0.0.1@"+scope;await s.caches.open(old);
  await assert.rejects(s.dispatch("install"),/Unexpected game version/);
  assert.deepEqual(await s.caches.keys(),[old]);
});
test("activation cleans only obsolete caches in this scope and does not force-update live clients",async()=>{
  const s=setup();await s.dispatch("install");
  const old="shashki-0.0.1@"+scope,other="shashki-0.0.1@https://example.test/other/";
  await s.caches.open(old);await s.caches.open(other);await s.caches.open("other-app");
  await s.dispatch("activate");
  assert.deepEqual((await s.caches.keys()).sort(),["shashki-"+version+"@"+scope,other,"other-app"].sort());
  assert.equal(/\bskipWaiting\(|\bclients\.claim\(/.test(code),false);
});
test("missing cached runtime asset cannot fall back to a different deployment",async()=>{
  const s=setup();await s.dispatch("install");
  s.all.get("shashki-"+version+"@"+scope).delete(scope+"app.js?v="+version);
  assert.equal((await s.fetch("app.js?v="+version)).type,"error");
});
