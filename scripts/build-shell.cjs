const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=name=>fs.readFileSync(path.join(root,name),"utf8");
const styles=["base.css","race-ui.css","garage-ui.css"],scripts=["engine.js","progress.js","app.js"];
function build(){
  const template=read("src/index.template.html");
  function inline(name,tag){
    const source=read(name);
    if(new RegExp("</"+tag,"i").test(source))throw new Error("Unsafe inline closing tag in "+name);
    return "<"+tag+' data-source="'+name+'">\n'+source+"</"+tag+">";
  }
  for(const marker of ["<!-- INLINE_STYLES -->","<!-- INLINE_SCRIPTS -->"])if(template.split(marker).length!==2)throw new Error("Missing or repeated shell marker "+marker);
  return template.replace("<!-- INLINE_STYLES -->",()=>styles.map(name=>inline(name,"style")).join("\n")).replace("<!-- INLINE_SCRIPTS -->",()=>scripts.map(name=>inline(name,"script")).join("\n"));
}
if(require.main===module){
  const output=build();
  if(process.argv.includes("--write"))fs.writeFileSync(path.join(root,"index.html"),output);
  else if(output!==read("index.html")){console.error("Generated shell is stale. Run node scripts/build-shell.cjs --write");process.exitCode=1}
}
module.exports={build};
