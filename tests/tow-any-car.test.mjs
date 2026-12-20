import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const file=(f)=>fs.readFileSync(new URL("../web/client/"+f,import.meta.url),"utf8");
const accountRef="pi_"+"1".repeat(48);
const key="lastShelterWorldV1:pi:"+accountRef,initial={wood:74,accountXP:85,med:3,energy:64,energyDay:Date.now(),upgrades:{hq:1}};
function boot(seed=initial,clear=false,original=false){
 let blockWrites=false;const els=new Map(),storage=new Map([[key,JSON.stringify(seed)]]);
 const el=id=>{
  if(!els.has(id))els.set(id,{textContent:"",style:{removeProperty(){},setProperty(){}},setAttribute(){},dataset:{},addEventListener(){},classList:{add(){},remove(){},toggle(){},contains(){return false}}});
  return els.get(id);
 };
 if(original)el("body").dataset.originalAudit="2";
 const canvas=el("arena");canvas.clientWidth=922;canvas.clientHeight=475;
 canvas.getContext=()=>new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get(t,k){return t[k]??(()=>{})}});
 class Image{set src(v){this.complete=true;this.naturalWidth=220;this.naturalHeight=190;this.onload?.()}}
 const c={window:{LastShelterPiLogin:{identity:{accountRef},isVerified:()=>true},addEventListener(){}},Image,document:{getElementById:el,querySelectorAll:()=>[],body:el("body"),addEventListener(){}},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>{if(blockWrites)throw Error("storage blocked");storage.set(k,v)}},structuredClone,ResizeObserver:class{observe(){}},
  performance:{now:()=>1000},devicePixelRatio:1,requestAnimationFrame:()=>7,cancelAnimationFrame(){},
  matchMedia:()=>({matches:false,addEventListener(){}}),addEventListener(){},setTimeout(){},clearTimeout(){}};
 const files=['loot-catalog','farm-art','farm','restaurant','zombie-roster','shelter-coins','facility-perks','facility-visuals','world-encounters','world-art','frontier','world-expansion','frontier-landmarks','shelter-cycle','missions','crew','defense-prep','fog-rescue','house-floor','shelter-logistics','vehicle','tow-truck','fort-market'];
 for(const id of files)vm.runInNewContext(file("js/"+id+".js"),c);
 if(clear)vm.runInNewContext(file("js/clear-gate.js"),c);
 const src=file("js/game.js");
 const tail='globalThis.qa={update,enterWorld,homeAccess,toggleHomeAccess,refreshHomeAccess,facilities,persist,solids,drawOpenHouse,remainingHouseSupply,nearbyHouseSupply,towTruck,towDestinations,towAction,towLandmarkSolids,towLandmarksVisible,vehicleMarker,startDriving,showTowShop,showGemShop,buyGemOffer,showFortMarket,useTow,boardTow,parkTow,driveTow,gatherFromNode,nearbyScrapWreck,collectWreckScrap,wreckScrapRemaining,towWrecks,openingBuildingPaths,get save(){return save},get game(){return game}};})();';
 vm.runInNewContext(src.trimEnd().slice(0,-5)+tail,c);
 return {q:c.qa,storage,el,env:c,failWrites:()=>{blockWrites=true},land:c.window.LastShelterLandmarks,F:c.window.LastShelterHouseFloor,T:c.window.LastShelterTowTruck};
}
function boardFor(f, target){
 const {q,T}=f,g=q.game,p=g.player;
 q.save.towTruck=T.purchase(null,1000,g.towYard).truck;
 const s=q.towTruck();
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8;
  Object.assign(s,{x:target.x+83*Math.cos(a),y:target.y+83*Math.sin(a)});
  Object.assign(p,{x:s.x+4,y:s.y+4});
  if(q.boardTow(g)){
   if(q.towAction(g)?.w?.id===target.id && q.useTow() && s.attached===target.id)return s;
   q.parkTow(g,true);
  }
 }
 assert.fail("could not approach and hook "+target.id);
}
function pullOutwards(f,target){
 const {q,T}=f,g=q.game,s=q.towTruck(),from={...s.moved[target.id]};
 const span=Math.hypot(s.x-from.x,s.y-from.y),dx=(s.x-from.x)/span,dy=(s.y-from.y)/span;
 for(const [x,y] of [[dx,dy],[dx,0],[0,dy],[0,-dy],[-dx,0]]){
  for(let i=0;i<12;i++)q.driveTow(g,x,y,1,.09);
  if(Math.hypot(s.moved[target.id].x-from.x,s.moved[target.id].y-from.y)>2)break;
 }
 const at=s.moved[target.id];
 assert(Math.hypot(at.x-from.x,at.y-from.y)>2,"towed car follows, not just the truck");
 assert(Math.hypot(s.x-at.x,s.y-at.y)<=T.MAX_GAP);
 return {...at};
}
test("owned scout pickup can be towed with an empty tank and retains its cargo, fuel and ownership",()=>{
 const f=boot({...initial,vehicle:{owned:true,x:1250,y:1360,heading:.4,fuel:0,can:true,cargo:{wood:9,scrap:2}},coins:1000},true,true);
 const {q,T,storage}=f;q.enterWorld();const g=q.game;
 Object.assign(q.save.vehicle,{x:g.carWreck.x,y:g.carWreck.y});const target=q.vehicleMarker(g);
 const s=boardFor(f,target);const at=pullOutwards(f,target);
 assert.equal(q.save.vehicle.x,at.x);assert.equal(q.save.vehicle.y,at.y);
 assert.equal(q.save.vehicle.fuel,0);assert.deepEqual({...q.save.vehicle.cargo},{wood:9,scrap:2,stone:0});
 assert.equal(T.deliver(s,true),0,"the owned car cannot be scrapped");
 assert.equal(q.towAction(g)?.op,"release");
 const linked=boot(JSON.parse(storage.get(key)),true,true).q;linked.enterWorld();
 assert.equal(linked.towTruck().attached,target.id);assert.equal(linked.save.vehicle.owned,true);
 const scrap=q.save.scrap;assert(q.useTow());assert.equal(q.save.scrap,scrap);assert.equal(s.attached,null);
 assert.equal(s.moved[target.id],undefined);
 const again=boot(JSON.parse(storage.get(key)),true,true).q;again.enterWorld();
 assert.equal(again.vehicleMarker(again.game).x,at.x);assert.equal(again.vehicleMarker(again.game).y,at.y);
 assert.equal(again.save.vehicle.owned,true);
 again.game.paused=true;Object.assign(again.game.player,{x:at.x+48,y:at.y});
 assert.equal(again.startDriving(),true,"the detached pickup is still drivable");
});
test("roadside, town, and ruined-city artwork cars are towable, retain the original sprite and save their new collision location",()=>{
 const f=boot({...initial,coins:1000},true,true),{q,T,storage,land}=f;q.enterWorld();const g=q.game;
 const cars=T.landmarkCars();assert(cars.length>=20);
 assert(cars.some(c=>c.id.startsWith("market-town-static-car-")));
 assert(cars.some(c=>c.id.startsWith("ruined-city-wreck-")));
 assert(cars.some(c=>c.id.startsWith("road-wreck-")));
 for(const car of cars){
  const b=car.bounds[0],s=T.purchase(null,1000,{x:b.x+90,y:b.y}).truck;
  assert(T.hook(s,{id:car.id,x:b.x,y:b.y,heading:car.angle}),car.id);
  assert.equal(T.deliver(s,true),0);
  assert.equal(T.read(s,50000,50000).attached,car.id);
 }
 const car=cars.find(c=>c.id==="abandoned-wreck-grey"),b=car.bounds[0];
 assert.equal(T.landmarkObstacleId(b),car.id);
 const target={id:car.id,x:b.x,y:b.y},s=boardFor(f,target),at=pullOutwards(f,target);
 assert.equal(T.deliver(s,true),0);
 const scr=q.save.scrap;assert(q.useTow());assert.equal(q.save.scrap,scr);
 const reloaded=boot(JSON.parse(storage.get(key)),true,true),again=reloaded.q;again.enterWorld();
 const camera={x:Math.min(car.x,at.x)-240,y:Math.min(car.y,at.y)-240};
 const shown=again.towLandmarksVisible(again.game,camera,800,800).filter(o=>o.id===car.id);
 assert.equal(shown.length,1);assert.equal(shown[0].file,car.file);
 assert.equal(shown[0].x,car.x+at.x-b.x);
 const collision=again.towLandmarkSolids(again.game,at).filter(o=>o.towId===car.id||reloaded.T.landmarkObstacleId(o)===car.id);
 assert.equal(collision.length,1);assert(Math.abs(collision[0].x-at.x)<1e-6);assert(Math.abs(collision[0].y-at.y)<1e-6);
 assert.equal(s.delivered.includes(car.id),false);
});
test("repairable mission pickup remains available after being towed and reloaded",()=>{
 const f=boot({...initial,coins:1000},true,true),{q,storage}=f;q.enterWorld();
 const target=q.vehicleMarker(q.game),s=boardFor(f,target),at=pullOutwards(f,target);
 assert(q.useTow());assert.equal(s.attached,null);assert.equal(q.save.vehicle.owned,false);
 const again=boot(JSON.parse(storage.get(key)),true,true).q;again.enterWorld();
 assert.deepEqual([again.vehicleMarker(again.game).x,again.vehicleMarker(again.game).y],[at.x,at.y]);
});

test("Pi campaign keeps overflow at wood and rock sources and reloads the exact remaining yield",()=>{
 const f=boot({...initial,fieldCargo:{wood:9}},true,true),{q,storage}=f;
 q.enterWorld();const g=q.game,t=g.trees.find(t=>!t.cut);
 Object.assign(g.player,{x:8200,y:2000});
 const first=q.gatherFromNode(g,t,"wood",14);
 assert.deepEqual({...first},{taken:1,exhausted:false});
 assert.equal(t.harvestLeft,13);assert.equal(g.supplies.length,0);
 assert(q.persist());
 const again=boot(JSON.parse(storage.get(key)),true,true).q;again.enterWorld();
 const found=again.game.trees.find(j=>j.id===t.id);
 assert.equal(found.harvestLeft,13);
 again.save.fieldCargo={};Object.assign(again.game.player,{x:8200,y:2000});
 const second=again.gatherFromNode(again.game,found,"wood",14);
 assert.deepEqual({...second},{taken:10,exhausted:false});
});
test("Pi old cars offer salvage when approached and respect bag room and prior collection",()=>{
 const {q}=boot({...initial,fieldCargo:{wood:9}},true,true);
 q.enterWorld();
 const g=q.game, wreck=q.towWrecks(g)[0];
 for(const [dx,dy] of [[0,32],[32,0],[0,-32],[-32,0],[0,46],[46,0]]){
  Object.assign(g.player,{x:wreck.x+dx,y:wreck.y+dy});
  if(q.nearbyScrapWreck(g)?.id===wreck.id)break;
 }
 assert.equal(q.nearbyScrapWreck(g)?.id,wreck.id);
 assert(q.collectWreckScrap(g,wreck));
 const left=q.wreckScrapRemaining(wreck.id);
 assert.ok(left>=0&&left<6);
 if(left&&q.save.fieldCargo.scrap===1)assert.equal(q.collectWreckScrap(g,wreck),false);
 g.phase="night";assert.equal(q.nearbyScrapWreck(g),null);
});
test("Pi does not reveal the campaign before its actual building paints are prepared",async()=>{
 const {q,el,env}=boot({...initial,upgrades:{hq:1,wall:1}},true,true);
 let release,paths;
 const frame=new Promise(r=>{release=r});
 env.window.LastShelterAssetLoader={ready:true,image:()=>undefined,prepareOpening:p=>{paths=p;return frame;}};
 el("home").classList.contains=label=>label==="active";
 const opening=q.enterWorld("campaign",{waitForOpening:true});
 assert.equal(q.game,null);
 assert.ok(paths.some(p=>typeof p==="string"&&p.includes("hq-1")));
 for(const group of paths)assert.ok((Array.isArray(group)?group:[group]).some(p=>fs.existsSync(new URL("../web/client/"+p.split("?")[0],import.meta.url))),String(group));
 release(true);
 assert.equal(await opening,true);
 assert.ok(q.game?.player);
});
