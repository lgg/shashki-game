const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const html=read("index.html");
const engine=new Function(read("engine.js")+"\nreturn ShashkiEngine;")();
test("scripts compile and runtime versions match",()=>{
  for(const name of ["engine.js","progress.js","app.js","sw.js"])assert.doesNotThrow(()=>new Function(read(name)));
  const version=html.match(/<p class="version">([\d.]+)<\/p>/)[1];
  assert.ok(read("README.md").includes("version-v"+version+"-"));
  assert.ok(read("sw.js").includes('CACHE="shashki-'+version+'"'));
  assert.ok(read("CHANGELOG.md").includes("## "+version+" "));
  assert.equal(html,require("../scripts/build-shell.cjs").build(),"generated shell must match its source modules");
  for(const name of ["base.css","race-ui.css","garage-ui.css","engine.js","progress.js","app.js"]){
    const tag=name.endsWith(".css")?"style":"script";
    assert.ok(html.includes("<"+tag+' data-source="'+name+'">\n'+read(name)+"</"+tag+">"),name);
    assert.ok(read(name).length>0);
  }
  assert.doesNotMatch(html,/<script\b[^>]*\bsrc\s*=/i);
  assert.doesNotMatch(html,/<link\b[^>]*\brel=["']stylesheet["']/i);
  assert.equal(JSON.parse(read("manifest.webmanifest")).start_url,"./");
  const ids=[...read("src/index.template.html").matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
  assert.equal(new Set(ids).size,ids.length);
});
test("deterministic generation, safe paths and gameplay regression suite",()=>{
  const result=engine.tests();
  console.log(result);
  assert.equal(result.chunks,1920);
  assert.equal(result.simulatedRuns,150);
  assert.ok(result.merges>0);
  assert.equal(result.mechanics,"OK");
  assert.ok(result.density.hard>result.density.normal&&result.density.normal>result.density.easy);
});
function slowEncounter(inv=0,hp=4){
  const m=engine.createRun({lanes:4,car:"van",difficulty:"easy",seed:1});
  m.nextAt=999999;m.pickupsList=[];m.hp=hp;m.inv=inv;
  m.vehicles=[{type:"bike",width:.29,length:38,rate:.48,at:300,lane:m.x,offset:0,visualLane:m.x,yieldLane:null,weave:0,near:Infinity,hit:false,shielded:false,done:false}];
  return m;
}
test("a single slow encounter cannot remove multiple health points",()=>{
  const m=slowEncounter();
  for(let i=0;i<600;i++)engine.tick(m,1/120);
  assert.equal(m.hits,1);assert.equal(m.hp,3);
  assert.equal(m.passes,0);assert.equal(m.close,0);
});
test("an encounter during invulnerability cannot damage after it expires",()=>{
  const m=slowEncounter(1.5);
  for(let i=0;i<600;i++)engine.tick(m,1/120);
  assert.equal(m.hits,0);assert.equal(m.hp,4);
});
test("fatal collision cannot collect a later pickup or advance scoring",()=>{
  const m=slowEncounter(0,1);
  m.vehicles[0].at=0;
  m.pickupsList=[{at:0,lane:m.x,type:"shield",taken:false}];
  engine.tick(m,1/120);
  assert.equal(m.hp,0);assert.ok(m.ended);assert.equal(m.hits,1);
  assert.equal(m.pickups,0);assert.equal(m.shieldCharges,1);assert.equal(m.score,0);
});
test("separate encounters can still deal damage after the immunity interval",()=>{
  const m=slowEncounter();
  for(let i=0;i<600;i++)engine.tick(m,1/120);
  assert.equal(m.hp,3);
  const next=slowEncounter().vehicles[0];
  next.at=m.distance+300;next.lane=m.x;next.visualLane=m.x;
  m.vehicles=[next];
  for(let i=0;i<600;i++)engine.tick(m,1/120);
  assert.equal(m.hits,2);assert.equal(m.hp,2);
});
test("extended routes across 90 additional car, lane and difficulty combinations",()=>{
  for(const difficulty of ["easy","normal","hard"])for(let lanes=3;lanes<=12;lanes++)for(let seed=41;seed<44;seed++){
    const car=engine.cars[(seed+lanes)%engine.cars.length].id;
    const run=engine.createRun({lanes,seed,car,difficulty});
    let lastChunk=-1,index=0,lane=run.target;
    for(let frame=0;frame<7200;frame++){
      const chunk=run.chunks.find(c=>run.distance>=c.start&&run.distance<c.start+2400);
      if(chunk&&lastChunk!==chunk.id){lastChunk=chunk.id;index=0;lane=run.target}
      if(chunk&&!run.move&&index<80&&run.distance>=chunk.start+index*30){
        const to=chunk.paths[index][lane];assert.ok(to>=0,"route action");
        if(to===lane)index++;else{assert.ok(engine.change(run,Math.sign(to-lane)));lane=to;index+=5}
      }
      if(frame%600===0)engine.nitro(run);
      engine.tick(run,1/60);run.events.length=0;
      assert.ok(!run.ended&&run.hp===run.maxHp,`route ${difficulty}/${lanes}/${seed}/${car}/${frame}`);
    }
  }
});
test("sprint completion and reward settlement across every lane count and difficulty",()=>{
  let completed=0;
  for(const difficulty of ["easy","normal","hard"])for(let lanes=3;lanes<=12;lanes++){
    const car=engine.cars[(lanes+completed)%engine.cars.length].id;
    const run=engine.createRun({lanes,car,difficulty,seed:8000+lanes,mode:"sprint"});
    let lastChunk=-1,index=0,lane=run.target;
    for(let frame=0;frame<3650&&!run.ended;frame++){
      const chunk=run.chunks.find(c=>run.distance>=c.start&&run.distance<c.start+2400);
      if(chunk&&lastChunk!==chunk.id){lastChunk=chunk.id;index=0;lane=run.target}
      if(chunk&&!run.move&&index<80&&run.distance>=chunk.start+index*30){
        const to=chunk.paths[index][lane];assert.ok(to>=0);
        if(to===lane)index++;else{assert.ok(engine.change(run,Math.sign(to-lane)));lane=to;index+=5}
      }
      if(frame%600===0)engine.nitro(run);
      engine.tick(run,1/60);run.events.length=0;
    }
    assert.ok(run.won&&run.ended&&run.hp===run.maxHp,`sprint ${difficulty}/${lanes}`);
    assert.ok(run.time>=60&&run.time<60.04);assert.ok(engine.settle(run)>0);assert.equal(engine.settle(run),0);completed++;
  }
  assert.equal(completed,30);
});
