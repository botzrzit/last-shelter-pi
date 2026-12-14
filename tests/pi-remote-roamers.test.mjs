import fs from "node:fs";
import vm from "node:vm";
import test from "node:test";
import assert from "node:assert/strict";
const env=vm.createContext({Image:class{},window:{}});
for(const p of ["world-expansion","zombie-roster","remote-roamers"])vm.runInContext(fs.readFileSync("web/client/js/"+p+".js","utf8"),env);
const {LastShelterRemoteRoamers:H,LastShelterZombieRoster:R,LastShelterWorld:W}=env.window;
const clearance=(x,y,o)=>Math.hypot(Math.max(0,Math.abs(x-o.x)-o.hw),Math.max(0,Math.abs(y-o.y)-o.hh));
const obstacles=[...W.solids,...W.props.map(([,x,y,,,hh])=>({x,y,hw:9,hh:hh||12}))];
const all=()=>obstacles;
test("a thousand distinct moving entities, clear of authored obstacles, and absent at shelter",()=>{
 const s=H.create();
 for(let i=0;i<15;i++)H.fill(s,R,all);
 const a=H.query(s,H.bounds);
 assert.equal(a.length,1000);assert.equal(new Set(a).size,1000);
 assert.equal(new Set(a.map(z=>z.type)).size,12);
 const initial=a.map(z=>({x:z.x,y:z.y}));
 for(const t of [1.2,12,86,234]){
  s.time=t;
  for(const [i,z] of H.query(s,H.bounds).entries()){
   assert(Math.hypot(initial[i].x-z.x,initial[i].y-z.y)>1e-4);
   assert(obstacles.every(o=>clearance(z.x,z.y,o)>=z.r));
  }
 }
 assert.equal(H.query(s,{x:200,y:150,w:1380,h:1010}).length,0);
 const target=a[500], small=H.query(s,{x:target.x-140,y:target.y-95,w:280,h:190});
 assert(small.includes(target));assert(small.length<180);
 target.dead=true;assert.equal(H.query(s,H.bounds).length,999);
});
test("offscreen time advances without filling or querying; contact is capped and day/night share the state",()=>{
 const s=H.create();let impacts=0;
 H.tick(s,.016,{x:900,y:600},R,all,()=>impacts++);
 const early=s.time;
 for(let i=0;i<13;i++)H.tick(s,.016,{x:1520,y:1350},R,all,()=>impacts++);
 assert(s.time>early);assert.equal(impacts,0);
 const p={...H.query(s,H.bounds)[381]};
 for(let i=0;i<6;i++)H.tick(s,.016,p,R,all,()=>impacts++);
 assert.equal(impacts,1);
});

test("Pi production entry loads roamers before the authenticated game bundle",()=>{
 for(const path of ["index.html","web/client/index.html"]){
  const html=fs.readFileSync(path,"utf8");
  assert.match(html,/remote-roamers\.js\?v=1[^]*pi-login-gate\.js/);
 }
 const gate=fs.readFileSync("web/client/js/pi-login-gate.js","utf8");
 assert.match(gate,/await script\("js\/game\.js\?v=\d+"\)/);
});

test("Pi campaign attaches one remote state across day and night, not to trial or raid lists",()=>{
 const source=fs.readFileSync("web/client/js/game.js","utf8");
 const hook=source.slice(source.indexOf("const REMOTE_ROAMERS="),source.indexOf("function bowWildlife"));
 assert.match(source,/tickRemoteRoamers\(g,dt\);\s+updateHunt/);
 assert.match(source,/REMOTE_ROAMERS\.query\(g\.remoteRoamers,\{x:cam\.x/);
 assert.doesNotMatch(source,/remoteRoamers[^\n]*(?:save|persist)/);
 const c={window:{LastShelterRemoteRoamers:H},ROSTER:R,WORLD:W,solids:all,
  visibleBear:()=>null,zombieTrace:()=>false,zombieSound:()=>{}};
 vm.runInNewContext(hook,c);
 const player={x:900,y:664};
 const g={player,zombies:[],phase:"day",health:100,maxHealth:100};
 c.tickRemoteRoamers(g,.016);
 const state=g.remoteRoamers;
 assert.equal(state.buckets.length,0,"do not initialize the population around the shelter");
 assert.equal(c.combatTargets(g),g.zombies);
 Object.assign(player,{x:2460,y:1710});
 for(let i=0;i<12;i++)c.tickRemoteRoamers(g,.016);
 assert.equal(H.query(state,H.bounds).length,1000);
 assert(g.remoteRoamers.near.length>0);
 assert(c.combatTargets(g).includes(g.remoteRoamers.near[0]));
 assert.equal(g.zombies.length,0,"must not consume regular night spawn quota");
 const before=state.time; g.phase="night";c.tickRemoteRoamers(g,.016);
 assert.equal(g.remoteRoamers,state);assert(state.time>before);
 for(const bit of ["lab","buildTrial","photoStudio","fogRescue","doorTrial","vehicleLab","horde"]){
  const time=state.time;g[bit]=true;c.tickRemoteRoamers(g,.016);assert.equal(state.time,time,bit);delete g[bit];
 }
});
