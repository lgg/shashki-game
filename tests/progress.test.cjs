const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const P=new Function(fs.readFileSync(path.join(__dirname,"../progress.js"),"utf8")+"\nreturn ShashkiProgress;")();
function fake(initial=null){let value=initial,writes=0;return {getItem:()=>value,setItem:(_,v)=>{value=v;writes++},get value(){return value},get writes(){return writes}}}
test("valid data and record keys survive consecutive saves",()=>{
  const storage=fake('{"coins":42,"records":{"v4:endless":100}}'),p=P.open(()=>storage);
  assert.equal(p.problem,null);assert.equal(p.store.coins,42);
  assert.equal(p.save({...p.store,coins:43}),null);
  assert.equal(p.save({...p.store,coins:44}),null);
  assert.equal(JSON.parse(storage.value).coins,44);
  assert.equal(P.records(p.store.records)["v4:endless"],100);
});
test("unreadable storage never overwrites unknown prior progress",()=>{
  let inaccessible=true;const storage=fake('{"coins":999}');
  const p=P.open(()=>{if(inaccessible)throw Error("read denied");return storage});
  inaccessible=false;assert.equal(p.problem,"unavailable");
  assert.equal(p.save({coins:0}),"unavailable");assert.equal(storage.writes,0);
});
test("failed writes report failure and can recover without losing the previous save",()=>{
  const storage=fake('{"coins":42}'),set=storage.setItem,p=P.open(()=>storage);
  storage.setItem=()=>{throw Error("quota")};
  assert.equal(p.save({coins:99}),"unavailable");assert.equal(JSON.parse(storage.value).coins,42);
  storage.setItem=set;assert.equal(p.save({coins:99}),null);assert.equal(JSON.parse(storage.value).coins,99);
});
test("another tab's changes are not silently overwritten",()=>{
  const storage=fake('{"coins":42}'),a=P.open(()=>storage),b=P.open(()=>storage);
  assert.equal(a.save({coins:100}),null);
  assert.equal(b.save({coins:55}),"conflict");assert.equal(JSON.parse(storage.value).coins,100);
});
test("malformed saves are reported and record values are sanitized",()=>{
  for(const value of ["{","null","[]","123"]){const storage=fake(value),p=P.open(()=>storage);assert.equal(p.problem,"corrupt");assert.deepEqual(p.store,{});assert.equal(p.save({coins:1}),null)}
  const data=P.records(JSON.parse('{"v4:test":12,"bad":-1,"string":"1","huge":9007199254740991,"__proto__":8}'));
  assert.equal(Object.getPrototypeOf(data),null);assert.equal(data["v4:test"],12);assert.equal(data.huge,1e9);assert.equal(data.bad,undefined);assert.equal(data.string,undefined);assert.equal(data.__proto__,8);assert.deepEqual(Object.keys(P.records([])),[]);
});
