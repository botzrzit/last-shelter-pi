import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=p=>fs.readFileSync(new URL('../web/client/'+p,import.meta.url),'utf8');
const game=read('js/game.js');
const slice=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)+a.length));
const env={window:{},Image:class{}};
vm.runInNewContext(read('js/vehicle.js'),env);
const CAR=env.window.LastShelterVehicle;
const retired={retired:true,owned:false,can:false,fuel:0,started:true,inspected:true,cargo:{wood:0,scrap:0,stone:0},parts:['vehicle-part-motor']};
const fixture={wood:27,scrap:37,stone:27,coins:83,energy:80,totalKills:12,marketStock:{day:1,camp:{wood:1}},base:{player:{x:1099,y:956,dirX:1,dirY:0}},vehicle:retired,waypoint:'vehicle-part-motor',receivedPiPurchases:['previous-pi-payment']};
function load(raw){
 const c={CAR,WW:45000,HH:29000,localStorage:{getItem:()=>JSON.stringify(raw)},SAVEKEY:'save',LEGACY:null,defaults:{wood:80,scrap:55,stone:0},SKILLS:null,CREW:null,HUNT:null,
  readTotalKills:n=>n,readArmory:x=>x.armory,readForage:x=>x,readUpgrades:x=>x,preservedFireLevel:x=>x,structuredClone};
 vm.runInNewContext(slice('function retireVehicleSave(','const accountNeed'),c);
 return JSON.parse(JSON.stringify(c.load()));
}
test('v167 retirement is idempotent and leaves recovered resources and Pi purchase receipts untouched',()=>{
 const after=load(fixture);
 const {vehicle,waypoint,...untouched}=fixture;
 for(const [field,data] of Object.entries(untouched))assert.deepEqual(after[field],data);
 assert.deepEqual(after.vehicle.cargo,{wood:0,scrap:0,stone:0});
 assert.equal(after.vehicle.owned,false);assert.equal(after.vehicle.can,false);assert.equal(after.vehicle.fuel,0);
 assert(!Object.hasOwn(after,'waypoint')); assert.deepEqual(load(after),after);
});
test('untouched pre-retirement truck keeps cargo in the truck, while other map pins and resources survive',()=>{
 const legacy={...fixture,waypoint:'fuel-stop',vehicle:{owned:true,fuel:88,can:true,x:1310,y:1366,cargo:{wood:12,scrap:16,stone:22}}};
 const after=load(legacy);
 assert.equal(after.vehicle.owned,true);assert.equal(after.vehicle.fuel,88);assert.equal(after.vehicle.can,true);
 assert.deepEqual(after.vehicle.cargo,legacy.vehicle.cargo);
 assert.deepEqual([after.wood,after.scrap,after.stone],[27,37,27]);assert.equal(after.waypoint,'fuel-stop');
 assert.deepEqual(load(after),after);
});
test('level-5 repair respects scrap, battery, motor and wheels; truck cargo and fuel are simulation-only',()=>{
 const c={save:{},account:()=>4,VEHICLE_REPAIR_ACCOUNT_LEVEL:5};
 vm.runInNewContext(slice('function vehicleMissionAvailable(','function setupVehicle'),c);
 assert(!c.vehicleMissionAvailable()); c.account=()=>5;assert(c.vehicleMissionAvailable());
 const s=CAR.read({inspected:true}),stock={scrap:21,wood:14,stone:11};assert(!CAR.repair(s,stock,CAR.WRECK));
 for(const p of CAR.PARTS)assert(CAR.find(s,p.id));assert(CAR.repair(s,stock,CAR.WRECK));assert.equal(stock.scrap,13);
 assert.equal(CAR.store(s,stock,'wood',true),5);assert.equal(s.cargo.wood,5);assert.equal(stock.wood,9);
 assert.equal(CAR.takeFuel(s,1),true);assert.equal(CAR.fill(s),true);assert.equal(s.fuel,100);
 assert(CAR.spend(s,180)<100);assert.equal(CAR.takeFuel(s,1),false);
});
test('vehicle fuel uses shelter coins only, needs a repaired car and preserves the existing bow product',()=>{
 const env={window:{}}; vm.runInNewContext(read('js/fort-market.js'),env);const m=env.window.LastShelterFort;
 for(const venue of ['fort','camp']){
  assert.equal(m.order({},1,venue,'fuel',120,{car:false,can:false}).error,'vehicle');
  assert.equal(m.order({},1,venue,'fuel',120,{car:true,can:true}).error,'carry');
  assert.equal(m.order({},1,venue,'fuel',120,{car:true,can:false}).p.id,'fuel');
  assert.equal(m.quote({},1,venue,'bow').p.starterArrows,8);
 }
});
test('driving test and campaign assets load through the existing Pi sign-in gate without modifying Pi checkout',()=>{
 const html=read('index.html');
 for(const s of ['homeVehicleTest','vehicleInteract','vehicleFuel','vehicleLabSpeedLimit','/vehicle.js'])assert(html.includes(s),s);
 assert.match(game,/function startVehicleLab[\s\S]{0,260}!playerMayEnter\(\)/);
 assert.match(game,/if\(game\?\.lab\|\|arenaSave\|\|constructionSave\)return;/);
 assert.doesNotMatch(html,/src="js\/(?:fog-rescue|horde-cinema|behind-door)\.js/);
});
