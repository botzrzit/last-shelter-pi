import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../web/client/'+p,import.meta.url),'utf8');
const game=read('js/game.js');
const slice=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)+a.length));
const home={x:1099,y:956,dirX:1,dirY:0};
const fixture={
 wood:15,scrap:21,stone:5,coins:83,energy:80,totalKills:12,marketStock:{day:1,camp:{fuel:2,wood:1}},
 base:{player:home},vehicle:{owned:true,can:true,fuel:88,started:true,inspected:true,cargo:{wood:12,scrap:16,stone:22},parts:['vehicle-part-motor']},
 waypoint:'vehicle-part-motor',receivedPiPurchases:['previous-pi-payment']
};
function load(raw){
 const c={localStorage:{getItem:()=>JSON.stringify(raw)},SAVEKEY:'save',LEGACY:null,defaults:{wood:80,scrap:55,stone:0},SKILLS:null,CREW:null,HUNT:null,
  readTotalKills:n=>n,readArmory:x=>x.armory,readForage:x=>x,readUpgrades:x=>x,preservedFireLevel:x=>x,structuredClone};
 vm.runInNewContext(slice('function retireVehicleSave(','const accountNeed'),c);
 return JSON.parse(JSON.stringify(c.load()));
}
test('first load returns exact earned cargo, then persists a retired state with no duplicate credits on reload',()=>{
 const after=load(fixture);
 assert.deepEqual([after.wood,after.scrap,after.stone],[27,37,27]);
 assert.deepEqual(after.vehicle.cargo,{wood:0,scrap:0,stone:0});
 assert.equal(after.vehicle.owned,false);assert.equal(after.vehicle.retired,true);
 assert.equal(after.vehicle.can,false);assert.equal(after.vehicle.fuel,0);
 assert(!Object.hasOwn(after,'waypoint'));
 const {vehicle,wood,scrap,stone,waypoint,...untouched}=fixture;
 for(const [field,data] of Object.entries(untouched))assert.deepEqual(after[field],data);
 assert.deepEqual(load(after),after);
 assert.deepEqual(load(fixture),after);
});
test('legacy storage caps damaged saves at 50, preserves ordinary map pins, and never grants cargo for an unrepaired vehicle',()=>{
 const oversized=structuredClone(fixture);oversized.vehicle.cargo={wood:34.7,scrap:55,stone:1000};oversized.waypoint='fuel-stop';
 const a=load(oversized);
 assert.deepEqual([a.wood,a.scrap,a.stone],[49,37,5]);assert.equal(a.waypoint,'fuel-stop');
 oversized.vehicle.owned=false;oversized.waypoint='vehicle-depot';
 const b=load(oversized);
 assert.deepEqual([b.wood,b.scrap,b.stone],[15,21,5]);
 assert(!Object.hasOwn(b,'waypoint'));
});
test('shop fuel is unavailable directly and in both catalogs, while the known bow item retains stock and pricing',()=>{
 const env={window:{}};
 vm.runInNewContext(read('js/fort-market.js'),env);
 const m=env.window.LastShelterFort;
 assert(!m.sku.some(s=>s.id==='fuel'));
 for(const venue of ['fort','camp']){
  assert.equal(m.quote(fixture.marketStock,1,venue,'fuel'),null);
  assert.equal(m.order(fixture.marketStock,1,venue,'fuel',120,{car:true,can:false}).error,'unknown');
  assert.equal(m.quote({},1,venue,'bow').p.starterArrows,8);
 }
});
test('dedicated driving code, controls, active props, and map targets are not loaded; ordinary cars and stations stay rendered',()=>{
 const html=read('index.html');
 assert.doesNotMatch(html,/vehicleInteract|vehicleFuel|js\/vehicle\.js/);
 assert.doesNotMatch(game,/parkedVehicleObstacle|setupVehicle|vehicleDestinations|vehicleScenery|startDriving|showVehicle|driveStep|carWreck/);
 assert.match(read('js/frontier-landmarks.js'),/\["fuel-stop","station"/);
 assert.match(read('js/frontier-landmarks.js'),/["']car-0[1-9]/);
 assert.match(game,/LAND\?\.visible\(cam,vw,vh\)/);
});
