const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const html=read("index.html");
const source=html.match(/<script>([\s\S]*?)<\/script>/)[1];
test("browser script compiles and runtime versions match",()=>{
  assert.doesNotThrow(()=>new Function(source));
  assert.doesNotThrow(()=>new Function(read("sw.js")));
  const version=html.match(/<p class="version">([\d.]+)<\/p>/)[1];
  assert.ok(read("README.md").includes("version-v"+version+"-"));
  assert.ok(read("sw.js").includes('CACHE="shashki-'+version+'"'));
  assert.ok(read("CHANGELOG.md").includes("## "+version+" "));
  assert.equal(JSON.parse(read("manifest.webmanifest")).start_url,"./");
});
test("deterministic generation, safe paths and gameplay regression suite",()=>{
  const start=source.indexOf("(function createEngine()");
  assert.ok(start>=0&&source.endsWith(");"));
  const engine=new Function("return "+source.slice(start,-2))();
  const result=engine.tests();
  console.log(result);
  assert.equal(result.chunks,1920);
  assert.equal(result.simulatedRuns,150);
  assert.ok(result.merges>0);
  assert.equal(result.mechanics,"OK");
  assert.ok(result.density.hard>result.density.normal&&result.density.normal>result.density.easy);
});
