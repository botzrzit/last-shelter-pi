import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import vm from "node:vm";
const read=name=>readFileSync(new URL("../web/client/"+name,import.meta.url),"utf8");
function load(){
 const calls=[], draw=()=>new Proxy({globalAlpha:1,drawImage(...args){calls.push(args);},createRadialGradient(){return {addColorStop(){}};}},{get:(t,k)=>t[k]??(()=>{})});
 const document={createElement:()=>({getContext:draw})},window={LastShelterLivingWorld:{strength:x=>x>=5000&&x<=5500?0:1}};
 vm.runInNewContext(read("js/place-art.js"),{window,document});
 return {art:window.LastShelterPlaceArt,ctx:draw(),calls};
}
const item=(file,x=970,id="house",vehicle=false)=>Object.freeze({file,id,x,y:1030,w:144,vehicle,bounds:[Object.freeze({x,y:1010,hw:24,hh:14})]});
test("existing style and silhouette remain; only true architecture earns an apron",()=>{
 const {art}=load();
 assert.equal(art.kindFor(item("ironworks-steel")),"iron");
 assert.equal(art.kindFor(item("willow-detail-grocer")),"town");
 assert.equal(art.kindFor(item("village-cottage-timber",970,"fishing-village-lookout")),"shore");
 assert.equal(art.kindFor(item("lastlight-gate")),null);
 assert.equal(art.kindFor(item("ashcross-deadwood-oak")),null);
 assert.equal(art.kindFor(item("car-14",970,"vehicle",true)),null);
});
test("landmark polish is camera-culled, leaves reserves alone and does not mutate the map",()=>{
 const {art,calls,ctx}=load(),b=item("village-cottage-amber"),before=JSON.stringify(b);
 art.landmarkGround(ctx,{x:700,y:800},600,600,[b,item("village-barn",2000)]);
 assert.equal(calls.length,2);
 assert.equal(JSON.stringify(b),before);
 calls.length=0;
 art.landmarkGround(ctx,{x:4910,y:800},600,600,[item("village-barn",5100)]);
 assert.equal(calls.length,0);
 assert.equal(art.landmark(item("village-barn",5100),{width:20,height:20}),null);
});
test("shelter respect clearance checks for decorative stones and planters",()=>{
 const {art,ctx,calls}=load(),rows=[{id:"hq",x:900,y:520,hw:90,hh:42,built:true},{id:"health",x:1145,y:585,hw:63,hh:28,built:false}];
 const cam={x:650,y:380};let spots=0;
 art.shelter(ctx,cam,650,460,rows,{homeX:900,night:false,reserveSpot(){spots++;return false;}});
 assert.ok(spots>=7);
 assert.equal(calls.length,2);
 calls.length=0;
 art.shelter(ctx,cam,650,460,rows,{homeX:900,night:false,reserveSpot:()=>true});
 assert.ok(calls.length>=11);
});
test("Pi loads decor before its gated game without replacing map pins",()=>{
 const html=read("index.html"),game=read("js/game.js"),gate=read("js/pi-login-gate.js");
 assert.ok(html.indexOf("js/living-world.js")<html.indexOf("js/place-art.js"));
 assert.ok(html.indexOf("js/place-art.js")<html.indexOf("js/pi-login-gate.js"));
 assert.match(gate,/await script\("js\/game\.js\?v=\d+"\)/);
 assert.match(game,/const PLACE_ART=window\.LastShelterPlaceArt;/);
 assert.match(game,/PLACE_ART\.shelter\(ctx,cam,vw,vh,plots/);
 assert.match(game,/LAND\.draw\(ctx,z\.s,g\.player,WORLD_LIFE,PLACE_ART\)/);
 const window={};
 for(const path of ["js/frontier.js","js/world-expansion.js"]){
  vm.runInNewContext(read(path),{window,Image:class{}});
  const src=read(path);assert.match(src,/atlas-paper/);assert.match(src,/map-player/);assert.match(src,/map-target/);
 }
 for(const svg of [
  window.LastShelterFrontier.worldMap({x:900,y:550},[],{x:1060,y:555},[],[]),
  window.LastShelterWorld.mapView({x:900,y:550},[],{x:1060,y:555})
 ]) for(const name of ["map-player","map-target","atlas-north","atlas-scale"])assert.ok(svg.includes(name),name);
});
