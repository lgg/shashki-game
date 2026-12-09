const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const root=path.join(__dirname,".."),file=path.join(root,"sw.js");
const source=fs.readFileSync(file,"utf8"),pattern=/const INTEGRITY=(\{[\s\S]*?\});/;
const manifest=JSON.parse(source.match(pattern)[1]);
for(const name of Object.keys(manifest)){
  manifest[name]="sha256-"+crypto.createHash("sha256").update(fs.readFileSync(path.join(root,name))).digest("base64");
}
const updated=source.replace(pattern,"const INTEGRITY="+JSON.stringify(manifest,null,2)+";");
if(process.argv.includes("--write"))fs.writeFileSync(file,updated);
else if(updated!==source){console.error("Cache integrity is stale. Run node scripts/update-cache-integrity.cjs --write");process.exitCode=1}
