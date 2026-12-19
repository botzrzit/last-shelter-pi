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

test("organized beds retain saved IDs, crops, and unlocks",()=>{
 const window={},context={window};for(const m of ["farm-art","farm"])vm.runInNewContext(read("js/"+m+".js"),context);
 const farm=window.LastShelterFarm,d=farm.read({beds:{"plot-3":{crop:"carrot"}},builtPlots:["plot-2"]});
 const fields=farm.activePlots(d,"organized");
 assert.deepEqual(Array.from(fields,p=>[p.id,p.x,p.y,p.w,p.h]),[["plot-1",542,828,70,38],["plot-2",625,828,70,38],["plot-3",708,828,70,38]]);
 assert.equal(farm.activePlots(d,true)[0].y,715);
 assert.equal(farm.nextPlot(d).plot.id,"plot-4");
 assert.equal(d.beds["plot-3"].crop,"carrot");
});

test("harvest preloads and consumes once, and tilling finishes after three stops",()=>{
 const window={},moves=[],actions=[],FARM={near:()=>true,view:()=>({state:"prep"})};
 const c={window,moves,actions,FIELD_ACTIONS:{clips:{harvest:{contact:1.04,duration:2.08},prepare:{contact:1.06,duration:1.64}}},FARM,keys:{},movementIntent:()=>({pace:0}),moveBody:(p,x,y)=>{p.x+=x;p.y+=y;moves.push(p.x)},playSfx:()=>{},applyFarmAction:(...a)=>{actions.push(a);return true},farmerData:()=>({})};
 const s=read("js/game.js");
 vm.runInNewContext(s.slice(s.indexOf("function tickFarmGesture("),s.indexOf("function applyFarmAction(")),c);
 const p={x:0,y:0},plot={x:0,y:0,w:70,id:"plot-1"},g={player:p,phase:"day",farmGesture:{plot,id:"harvest",route:[],elapsed:0,facing:1}};
 for(let i=0;i<50;i++)c.tickFarmGesture(g,.05);
 assert.equal(g.farmGesture,null);assert.deepEqual(actions,[["plot-1","harvest",undefined]]);
 actions.length=0;
 const passes=[0,10,20].map(x=>({route:[{x,y:0}],stance:{facing:1},mark:{x,y:0}}));
 g.farmGesture={id:"prepare",plot,tilling:true,passes,pass:0,worked:[],route:[],elapsed:0,walkTime:0,facing:1};
 for(let i=0;i<160;i++)c.tickFarmGesture(g,.05);
 assert.equal(g.farmGesture,null);assert.deepEqual(actions,[["plot-1","prepare",null]]);assert(moves.includes(20));
 const manifest=JSON.parse(read("assets/pi-entry-files-v"+read("js/game.js").match(/BUILD_REV="(\d+)"/)[1]+".json"));
 assert(manifest.includes("assets/farm-actions/harvest.webp"));
 for(const q of manifest)assert(fs.existsSync(new URL(q,root)),q);
});

test("first aid uses the original heal action from the weapon dock",()=>{
 const g=read("js/game.js"),css=read("css/resource-art-hud.css");
 assert.match(g,/lower\.appendChild\(healButton\)/);
 assert.match(g,/healButton\.appendChild\(medCount\);oldMedRow\.remove\(\)/);
 assert.match(g,/\$\("healBtn"\)\.onclick=heal/);
 assert.match(css,/gap:var\(--supply-clear\)/);
 assert.match(css,/padding:0;border:0;background:transparent/);
 assert.match(css,/--supply-icon:clamp\(16px,4\.85vmin,27px\)/);
 assert(!css.includes('play-hud-hidden'));
});
