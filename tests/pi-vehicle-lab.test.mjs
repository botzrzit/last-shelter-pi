import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";
const env=vm.createContext({window:{}});
for(const p of ["zombie-roster.js","vehicle-lab.js"])vm.runInContext(fs.readFileSync("web/client/js/"+p,"utf8"),env);
const {LastShelterVehicleLab:L,LastShelterZombieRoster:roster}=env.window;
const idle={dx:0,dy:0,pace:0},east={dx:1,dy:0,pace:1};
const seen=[],motor=[];
const fakeAudio={event:name=>seen.push(name),engine:(speed,on)=>{if(on){assert(speed>=0&&speed<=1);motor.push(speed);}},stop:()=>seen.push("stop")};
const hits=(x,y,r,b)=>Math.hypot(Math.max(Math.abs(x-b.x)-b.hw,0),Math.max(Math.abs(y-b.y)-b.hh,0))<r;
function move(p,dx,dy,obs=L.obstacles){
 const {left,right,top,bottom}=L.bounds, qx=Math.max(left+p.r,Math.min(right-p.r,p.x+dx)),qy=Math.max(top+p.r,Math.min(bottom-p.r,p.y+dy));
 if(!obs.some(b=>hits(qx,p.y,p.r,b)))p.x=qx;
 if(!obs.some(b=>hits(p.x,qy,p.r,b)))p.y=qy;
}
const collision=(x,y,r)=>x<L.bounds.left+r||x>L.bounds.right-r||y<L.bounds.top+r||y>L.bounds.bottom-r||L.obstacles.some(o=>hits(x,y,r,o));
const tick=(s,k=idle,n=1)=>{for(let i=0;i<n;i++)L.update(s,k,.02,move,collision)};
function launch(role){const s=L.make(roster,role);s.sfx=fakeAudio;assert.equal(L.interact(s,collision),true);tick(s,idle,195);assert.equal(s.stage,"driving");return s;}
test("all six original crew members board before the engine starts, with a single slam and ignition",()=>{
 for(const role of L.roles){seen.length=0;motor.length=0;const s=launch(role);assert.equal(s.role,role);assert.deepEqual(seen,["door-close","ignition"]);assert(motor.length>0);assert.equal(s.zombies.length,8);}
});
test("a normal pass leaves visible impacts and rollovers without extra sound clips",()=>{
 const s=launch("survivor");seen.length=0;
 tick(s,east,104);assert(s.kills>0&&s.kills<=8);assert(!("tracks" in s));assert(seen.length===0,seen.join());assert(s.zombies.some(z=>z.vehicleImpact?.rolled));
 assert.equal(s.kills,s.zombies.filter(z=>z.vehicleImpact).length);
 for(const z of s.zombies.filter(z=>z.vehicleImpact?.rolled))assert(z.vehicleImpact.rollAt>z.vehicleImpact.since);
});
test("getting out requires slowing and leaves the player beside the parked truck",()=>{
 const s=launch("medic");
 tick(s,east,40);assert.equal(L.interact(s,collision),false);
 tick(s,idle,50);seen.length=0;assert.equal(L.interact(s,collision),true);tick(s,idle,70);assert.deepEqual(seen,["door-close"]);
 assert.equal(s.stage,"walk");assert.equal(s.player.r,12);assert(s.player.y>s.car.y+24);
 assert.equal(L.interact(s,collision),true);
});
test("reset creates a fresh trial with independent characters, dust, health, and contact flags",()=>{
 const s=launch("gardener");tick(s,east,140);
 const next=L.make(roster,"scout");assert.notEqual(next.zombies[0],s.zombies[0]);assert.equal(next.stage,"walk");assert.equal(next.kills,0);assert.equal(next.dustTrail.length,0);
 assert(next.zombies.every(z=>!z.vehicleImpact));
});
test("one broad body-centered plume emits on dirt and fades without leaving tracks",()=>{
 const s=launch("survivor");
 assert.equal(s.dustTrail.length,0);
 tick(s,east,52);
 const dust=s.dustTrail;
 assert(dust.length>10&&dust.length<=68);
 assert(dust.every(p=>Math.abs(p.side)<=5&&p.width>=28));
 assert(!("tracks" in s)&&!("trackOrigin" in s));
 assert(dust.every(p=>p.x<s.car.x&&p.vx<0));
 tick(s,idle,160);
 assert.equal(s.dustTrail.length,0);
 s.car.y=s.player.y=2440;s.car.x=s.player.x=2600;
 tick(s,east,38);
 assert.equal(s.dustTrail.length,0);
});
test("boarding from the other side walks around the oriented truck, and blocked doors do not teleport",()=>{
 const pt=(car,x,y)=>({x:car.x+x*Math.cos(car.heading)-y*Math.sin(car.heading),y:car.y+(x*Math.sin(car.heading)+y*Math.cos(car.heading))*.84});
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,car={x:2800,y:2700,heading:a,skin:"rust"};
  const side=Math.cos(a)>=0?-1:1,from=pt(car,0,side*57);
  const plan=L.boardingPlan(car,from);
  assert(plan,"no path at heading "+a);
  const actor={...from};let before={...actor};
  while(plan.path.length){L.followBoarding(actor,plan.path,2);assert(!L.crossesBody(car,before,actor),"crossed truck at heading "+a);before={...actor};}
  assert(Math.hypot(actor.x-plan.spot.x,actor.y-plan.spot.y)<.001);
 }
 const car={x:2800,y:2700,heading:0,skin:"rust"},from=pt(car,0,-57);
 assert(L.boardingPlan(car,from).path.length>=3);
 const rearOnly=L.boardingPlan(car,from,(a,b)=>a.x>car.x+20||b.x>car.x+20);
 assert(rearOnly&&rearOnly.path.some(q=>q.x<car.x-50));
 assert.equal(L.boardingPlan(car,from,()=>true),null);
});
test("the selectable top speed applies to real travel, including when steering",()=>{
 for(const [mode,factor] of [["slow",.35],["normal",.65],["full",1]]){
  const s=launch("survivor");s.zombies=[];s.speedCap=mode;s.car.heading=0;
  tick(s,east,42);
  assert(Math.abs(s.speed-factor*L.speedLimit)<1e-6);
  assert(Math.abs(s.car.wheelSP-factor)<1e-6);
 }
});
