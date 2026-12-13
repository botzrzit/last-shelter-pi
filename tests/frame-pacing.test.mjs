import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const js=new URL("../web/client/js/",import.meta.url);
const read=f=>readFileSync(new URL(f,js),"utf8");
const source=read("game.js");
const slice=(first,last)=>source.slice(source.indexOf(first),source.indexOf(last,source.indexOf(first)+first.length));
const body=slice("const WALK_GAIT_THRESHOLD","\n")+"\n"+
 slice("function controlledFootStep","function movementIntent")+
 slice("function zombieTravelPace","function tickZombie")+
 slice("function advanceActiveFrame","function collectSupplies");
function fixture(){
 const updates=[],audio=[];
 let hud=0,render=0,schedule=0;
 const document={hidden:false},g={player:0,zombie:0};
 const c={game:g,PI_MODE:false,window:{},document,last:0,raf:0,ENCOUNTERS:{packPace:(_z,_dist,base)=>base*1.22},
  refreshHud(){if(g.batchingHud){g.batchingHud.pending=true;return;}hud++;},
  update(dt){updates.push(dt);g.player+=c.controlledFootStep({speed:190},1,dt);g.zombie+=c.zombieTravelPace(g,{},100,46,true)*dt;c.refreshHud();},
  updateSoundscape(g,dt){audio.push(dt);},render(){render++;},requestAnimationFrame(){return ++schedule;}
 };
 vm.runInNewContext(body,c);
 return {g,c,updates,audio,counts:()=>[hud,render,schedule]};
}
test("survivor and zombie movement advance the same distance at 15, 20, 30 and 60 fps",()=>{
 for(const fps of [15,20,30,60]){
  const {g,c,updates,audio,counts}=fixture();
  for(let i=1;i<=fps;i++)c.loop(1000*i/fps);
  assert(Math.abs(g.player-190)<1e-6,fps+" fps survivor");
  assert(Math.abs(g.zombie-46*.88)<1e-6,fps+" fps zombie");
  assert(Math.abs(audio.reduce((a,b)=>a+b,0)-1)<1e-8);
  assert(updates.every(x=>x>.007&&x<=.035)); // no tiny tail that selects an idle pose
  assert.deepEqual(counts(),[fps,fps,fps]);
 }
});
test("long stalls are bounded; no simulation, audio, or paint in a hidden tab",()=>{
 const {g,c,updates,audio,counts}=fixture();
 c.document.hidden=true;c.loop(60000);
 assert.equal(g.player,0);assert.deepEqual(audio,[]);assert.deepEqual(counts(),[0,0,1]);
 c.document.hidden=false;c.loop(62000); // stand-in for an unrelated foreground stall
 assert.equal(updates.length,3);
 assert(Math.abs(updates.reduce((a,b)=>a+b,0)-.105)<1e-8);
 assert.equal(c.advanceActiveFrame(g,Infinity),0);
 assert.equal(c.advanceActiveFrame(g,NaN),0);
});
test("a modal pause stops the remaining substeps",()=>{
 const {g,c,updates,counts}=fixture();
 const update=c.update;c.update=dt=>{update(dt);g.paused=true;};
 c.loop(90);
 assert.deepEqual(updates,[.03]);
 assert.deepEqual(counts(),[1,1,0]);
});
test("four run views have the same fixed size, two matching passing-foot beats, and grounded heel strikes",()=>{
 class Image{set src(path){this.path=path;this.complete=true;this.naturalWidth=1920;this.naturalHeight=218;}}
 const window={};vm.runInNewContext(read("pi-survivor-frames.js"),{window,Image});
 const matrices=[],frames=[];
 const ctx={save(){},restore(){},translate(){},scale(){},transform(...points){matrices.push(points);},
  drawImage(img,which,y,w,h,dx,dy,dw,dh){frames.push(which/w);assert.equal(dw,120);assert.equal(dh,109);}};
 for(const heading of [0,2,4,6]){
  matrices.length=0;frames.length=0;
  for(const phase of [.0625,.3125,.4375,.5625,.8125,.9375]){
   assert(window.LastShelterPiSurvivorFrames.motion(ctx,{x:4,y:7},{heading,gait:"run",phase,now:0}));
  }
  assert.deepEqual(frames,[0,2,3,4,6,7]);
  assert.equal(matrices[1][5],-2.15);assert.equal(matrices[4][5],-2.15);
  for(const i of [0,2,3,5])assert(matrices[i][5]===0);
 }
});


test("run rate and visual stride are decoupled; walking and skill boosts keep their existing behavior",()=>{
 const {c}=fixture(),p={speed:190};
 assert(Math.abs(c.controlledFootStep(p,1,1)-190)<1e-8);
 assert(Math.abs(c.controlledFootStep(p,.59,1)-190*.59*.8)<1e-8);
 assert(Math.abs(c.controlledFootStep(p,1,1,1.10)-209)<1e-8);
 assert.equal(c.playerStrideLength("walk"),94);
 assert.equal(c.playerStrideLength("run"),65);
 assert(190/c.playerStrideLength("run")>237.5/96*1.17,"faster visual feet despite slower ground travel");
});

test("zombie travel is reduced without collapsing archetype or active-pack speed differences",()=>{
 const {g,c}=fixture(),walk=c.zombieTravelPace(g,{},100,46,true),run=c.zombieTravelPace(g,{},100,88,true);
 assert.equal(walk,46*.88);assert.equal(run,88*.88);assert(run>walk);
 assert.equal(c.zombieTravelPace(g,{pack:true},100,88,true),88*1.22*.88);

});
