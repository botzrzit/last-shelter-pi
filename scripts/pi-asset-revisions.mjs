// Refresh the content revisions after editing any shipped manifest file.
import fs from "node:fs";
import {createHash} from "node:crypto";
const version=process.argv[2]||"251";
if(!/^\d+$/.test(version))throw Error("Invalid build");
const root=new URL("../web/client/",import.meta.url);
const read=p=>fs.readFileSync(new URL(p,root));
const paths=JSON.parse(read("assets/pi-entry-files-v"+version+".json"));
const revisions=Object.fromEntries(paths.map(path=>{
 const bytes=read(path.split("?")[0]);
 return [path,[createHash("sha256").update(bytes).digest("hex"),bytes.length]];
}));
fs.writeFileSync(new URL("assets/pi-asset-revisions-v"+version+".json",root),JSON.stringify(revisions));
