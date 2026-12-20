import {test} from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import vm from "node:vm";
const root=fs.existsSync("dist/js/game.js")?"dist":"web/client",src=fs.readFileSync(root+"/js/game.js","utf8");
function slice(start,end){const a=src.indexOf(start),b=src.indexOf(end,a+start.length);assert(a>=0&&b>a,start);return src.slice(a,b);}
function rig(trees=[{x:500,y:500,id:"tree",kind:"tree",cut:false}],extras={}){
 const game={trees,rocks:[],barricades:[],player:{x:450,y:500,r:12}},none=()=>[];
 const ctx={game,WW:1000,HH:1000,CAR:null,FRONT:null,FORT:null,HUNT:null,RIVER:null,PONDS:null,MARSH:null,REGIONS:null,CHOP_DX:24,CHOP_DY:-14,landmarkSolids:[],
 facilities:none,shelterWallSolids:none,frontierSolids:none,parkedVehicleObstacle:none,towLandmarkSolids:none,playerGateDefenseSolids:none,trenchTreeBlocked:t=>!!t.removed,...extras};
 vm.createContext(ctx);vm.runInContext(slice("function harvestTreeFootprint(","// Move an overlapping body")+
 slice("function planTreeApproach(","function originalRockImpact")+slice("function planWorkRoute(","function planTrenchWalk")+
 slice("function harvestTreeLayers(","function drawWorldCharacters"),ctx);return ctx;
}
const close=(a,b)=>Math.abs(a-b)<1e-6;
test("standing trunk stops a normal survivor from all four directions; empty canopy ground remains traversable",()=>{
 const q=rig();for(const [x,y,dx,dy,axis,val] of [
 [450,500,1,0,"x",474],[550,500,-1,0,"x",526],[500,450,0,1,"y",467],[500,550,0,-1,"y",521]]){
  const p=q.game.player={x,y,r:12};for(let i=0;i<100;i++)q.moveBody(p,dx,dy);
  assert(close(p[axis],val),JSON.stringify(p));
 }
 const p=q.game.player={x:450,y:447,r:12};for(let i=0;i<100;i++)q.moveBody(p,1,0);
 assert.equal(p.x,550);
});
test("cut and cleared trees no longer block feet, and a standing tree cannot regrow through a person",()=>{
 const q=rig(),t=q.game.trees[0],p=q.game.player={x:450,y:500,r:12};
 t.cut=true;for(let i=0;i<50;i++)q.moveBody(p,1,0);assert.equal(p.x,500);
 assert.equal(q.harvestTreeRegrowClear(t,[p]),false);
 assert.equal(q.harvestTreeRegrowClear(t,[{x:500,y:474,r:12}]),false);
 p.x=560;assert.equal(q.harvestTreeRegrowClear(t,[p]),true);
 t.cut=false;t.removed=true;p.x=450;
 for(let i=0;i<80;i++)q.moveBody(p,1,0);assert.equal(p.x,530);
});
test("previous saves overlapping the expanded root can walk out but cannot push farther into it",()=>{
 const q=rig(),p=q.game.player={x:481,y:500,r:12};
 q.moveBody(p,1,0);assert.equal(p.x,481);
 for(let i=0;i<20;i++)q.moveBody(p,-1,0);assert.equal(p.x,461);
});
test("cutting stance remains reachable on both sides and depth puts canopy in front of a survivor behind the trunk",()=>{
 const q=rig(),t=q.game.trees[0],cam={x:400,y:400};
 const [layer]=q.harvestTreeLayers(q.game,cam,200,200);
 assert(layer.y>470&&layer.y<535);
 for(const x of [440,560]){const p=q.game.player={x,y:500,r:12};
  const route=q.planTreeApproach(t,p);assert(route);assert.equal(Math.abs(route.goal.x-t.x),24);
  assert(!q.solids(p).some(b=>q.hits(route.goal.x,route.goal.y,p.r,b)));
 }
 q.game.work={target:t,walk:false};q.game.player.y=486;
 assert(q.harvestTreeLayers(q.game,cam,200,200)[0].y<q.game.player.y);
 t.cut=true;assert.equal(q.harvestTreeLayers(q.game,cam,200,200).length,0);
});
test("the normal night clock stays at 300 active seconds",()=>{
 assert.match(fs.readFileSync(root+"/js/shelter-cycle.js","utf8"),/NIGHT_SECONDS=300\b/);
 assert.match(src,/nightDuration=.*MAIN_NIGHT_SECONDS/);
});
