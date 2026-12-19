import {test} from "node:test";
import {strict as assert} from "node:assert";
import {readFileSync,statSync,existsSync,readdirSync} from "node:fs";
import vm from "node:vm";
const path=name=>new URL("../web/client/"+name,import.meta.url);
const read=name=>readFileSync(path(name),"utf8");
const build=read("js/game.js").match(/BUILD_REV="(\d+)"/)[1];
const boot=JSON.parse(read("assets/pi-boot-files-v"+build+".json"));
const media=JSON.parse(read("assets/pi-entry-files-v"+build+".json"));

test("the full download includes every shipped media file and gives character and truck art priority",()=>{
 assert(boot.every(f=>media.includes(f)&&!/\.(wav|mp3|dat)$/.test(f)));
 assert(boot.length<media.length/20);
 const assets = new Set(media.map(p=>p.split("?")[0]));
 for(const name of readdirSync(path("assets"),{recursive:true})){
  if(/\.(webp|png|jpe?g|svg|wav|mp3|dat)$/i.test(name))assert(assets.has("assets/"+name),name);
 }
 assert(media.some(f=>f.startsWith("js/game.js?v=")));
 assert(media.some(f=>f.startsWith("i18n/fr.json?v=")));
 assert.doesNotMatch(read("index.html"),/piAssetRetry/);
 const bytes=xs=>xs.reduce((sum,f)=>sum+statSync(path(f.split("?")[0])).size,0);
 assert(bytes(boot)<bytes(media)*.09);
 for(const d of ["side","north","south"])assert(boot.includes("assets/survivor-v150/walk-"+d+"-v153.webp"));
 for(const role of ["builder","gardener","medic","scout","guard"])assert(boot.includes("assets/crew/"+role+"-atlas.webp"));
 assert(boot.includes("assets/zombies/walker-full.webp"));
 assert(boot.includes("assets/terrain/ground-base.webp?v=16"));
});

test("the vehicle renderer never requests obsolete body frames, including when one new atlas is missing",()=>{
 const requests=[],plots=[];
 const env={window:{},Image:class {
  set src(path){this.path=path; this.complete=!path.endsWith("truck-isolated-b.webp");this.naturalWidth=this.complete?608:0;requests.push(path);}
 }};
 vm.runInNewContext(read("js/vehicle-trial-sprites.js"),env);
 const truck=env.window.LastShelterVehicleTurnArt;
 truck.prefetch();
 assert(truck.paths.every(f=>boot.includes(f)));
 const ctx=new Proxy({}, {get(o,k){return o[k]??((im)=>{if(k==="drawImage")plots.push(im.path);});}});
 assert(!truck.paint(ctx,{x:0,y:0,heading:1.57,skin:"classic"}));
 assert.equal(plots.length,0);
 truck.paint(ctx,{x:0,y:0,heading:-1.57,skin:"classic"});
 assert(plots.every(f=>f.includes("truck-isolated-")));
 assert(requests.every(f=>f.startsWith("assets/vehicle-trial/")));
 assert(!existsSync(path("assets/frontier/car-11.webp")));
 assert.doesNotMatch(read("index.html"),/vehicleLabSkin/);
});
