import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const root=new URL("../web/client/",import.meta.url),read=f=>fs.readFileSync(new URL(f,root),"utf8");
test("the Pi build brings forward one starter field, saved legacy beds, and all 28 seeds",()=>{
 const window={},context={window};for(const m of ["farm-art","farm","restaurant","fort-market"])vm.runInNewContext(read("js/"+m+".js"),context);
 const f=window.LastShelterFarm,q=window.LastShelterFort;
 const d=f.read({beds:{"plot-3":{crop:"wheat"}}}),fresh=f.read();
 assert.equal(f.activePlots(fresh,true).length,1);
 assert.deepEqual(Array.from(f.activePlots(d,true),p=>p.id),["plot-1","plot-3"]);
 const b=f.activePlots(fresh,true)[0];assert.equal(b.x,626); assert.equal(b.y,715);
 assert.equal(f.at(b.x,b.y,fresh,true),b);
 assert.equal(f.nextPlot(fresh).level,5);
 assert.equal(q.sku.filter(x=>x.inventory==="seeds").length,28);
 assert(q.order(null,1,"fort","seed-wheat",12).p.qty===4);
 assert.equal(q.order(null,1,"fort","seed-wheat",12,{"seed-wheat":996}).error,"carry");
});
test("Pi identity isolation, credits and safe-area offsets remain explicit",()=>{
 const g=read("js/game.js"),css=read("css/pi-modern-safety.css"),loader=read("js/pi-login-gate.js");
 assert.match(g,/lastShelterWorldV1[^\n]+accountRef/);
 assert.match(g,/PI_MODE&&!window.LastShelterPiLogin\?\.isVerified\(\)/);
 assert.match(css,/--edge-right:max\(30px,calc\(env\(safe-area-inset-bottom,0px\) \+ 16px\)\)/);
 assert.match(css,/--edge-bottom:max\(22px,calc\(env\(safe-area-inset-bottom,0px\) \+ 14px\)\)/);
 assert.match(loader,/readyPi\.authenticate\(\["username"\]/);
 assert.match(g,/game\?\.farmGesture\?\.onPlot&&FIELD_ACTIONS\?\.draw/);
 assert.match(g,/WORLD_LIFE\?\.grass/);
});
