const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const P=new Function(fs.readFileSync(path.join(__dirname,"../progress.js"),"utf8")+"\nreturn ShashkiProgress;")();
function fake(initial=null){let value=initial,writes=0;return {getItem:()=>value,setItem:(_,v)=>{value=v;writes++},get value(){return value},get writes(){return writes}}}
function locks(){
  let tail=Promise.resolve(),active=0;
  return {request(name,options,callback){
    assert.equal(name,P.key);assert.equal(options.mode,"exclusive");
    const result=tail.then(async()=>{assert.equal(active,0);active++;try{return await callback()}finally{active--}});
    tail=result.catch(()=>{});return result;
  }};
}
test("valid data and record keys survive consecutive saves",async()=>{
  const storage=fake('{"coins":42,"records":{"v4:endless":100}}'),l=locks(),p=P.open(()=>storage,()=>l);
  assert.equal(p.problem,null);assert.equal(p.store.coins,42);
  assert.equal(await p.save({...p.store,coins:43}),null);
  assert.equal(await p.save({...p.store,coins:44}),null);
  assert.equal(JSON.parse(storage.value).coins,44);
  assert.equal(P.records(p.store.records)["v4:endless"],100);
});
test("unreadable storage never overwrites unknown prior progress",async()=>{
  let inaccessible=true;const storage=fake('{"coins":999}'),l=locks();
  const p=P.open(()=>{if(inaccessible)throw Error("read denied");return storage},()=>l);
  inaccessible=false;assert.equal(p.problem,"unavailable");
  assert.equal(await p.save({coins:0}),"unavailable");assert.equal(storage.writes,0);
});
test("failed writes report failure and can recover without losing the previous save",async()=>{
  const storage=fake('{"coins":42}'),set=storage.setItem,l=locks(),p=P.open(()=>storage,()=>l);
  storage.setItem=()=>{throw Error("quota")};
  assert.equal(await p.save({coins:99}),"unavailable");assert.equal(JSON.parse(storage.value).coins,42);
  storage.setItem=set;assert.equal(await p.save({coins:99}),null);assert.equal(JSON.parse(storage.value).coins,99);
});
test("simultaneous writes are serialized and a stale writer cannot overwrite",async()=>{
  const storage=fake('{"coins":42}'),l=locks(),a=P.open(()=>storage,()=>l),b=P.open(()=>storage,()=>l);
  let release;const held=l.request(P.key,{mode:"exclusive"},()=>new Promise(resolve=>release=resolve));
  await Promise.resolve();
  const first=a.save({coins:100}),second=b.save({coins:55});
  assert.equal(storage.writes,0);release();await held;
  assert.deepEqual(await Promise.all([first,second]),[null,"conflict"]);assert.equal(JSON.parse(storage.value).coins,100);assert.equal(storage.writes,1);
});
test("queued writes capture snapshots at invocation and preserve their order",async()=>{
  const storage=fake(),l=locks(),p=P.open(()=>storage,()=>l),data={coins:10};
  const first=p.save(data);data.coins=20;const second=p.save(data);data.coins=30;
  assert.deepEqual(await Promise.all([first,second]),[null,null]);assert.equal(JSON.parse(storage.value).coins,20);
});
test("unavailable locks fail closed without modifying old progress",async()=>{
  const storage=fake('{"coins":42}');
  for(const getLocks of [()=>undefined,()=>{throw Error("denied")},()=>({request(){return Promise.reject(Error("denied"))}})]){
    const p=P.open(()=>storage,getLocks);
    assert.equal(await p.save({coins:99}),"unavailable");
  }
  assert.equal(storage.writes,0);assert.equal(JSON.parse(storage.value).coins,42);
});
test("malformed saves are reported and record values are sanitized",async()=>{
  const l=locks();
  for(const value of ["{","null","[]","123"]){const storage=fake(value),p=P.open(()=>storage,()=>l);assert.equal(p.problem,"corrupt");assert.deepEqual(p.store,{});assert.equal(await p.save({coins:1}),null)}
  const data=P.records(JSON.parse('{"v4:test":12,"bad":-1,"string":"1","huge":9007199254740991,"__proto__":8}'));
  assert.equal(Object.getPrototypeOf(data),null);assert.equal(data["v4:test"],12);assert.equal(data.huge,1e9);assert.equal(data.bad,undefined);assert.equal(data.string,undefined);assert.equal(data.__proto__,8);assert.deepEqual(Object.keys(P.records([])),[]);
});
