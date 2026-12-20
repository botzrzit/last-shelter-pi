import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const read=m=>readFileSync(new URL('../web/client/js/'+m+'.js',import.meta.url),'utf8');
const base=(mods=[])=>{
 const c=vm.createContext({window:{},Image:class{}});
 for(const m of [...mods,'zombie-roster','remote-roamers'])vm.runInContext(read(m),c);
 return [c.window.LastShelterRemoteRoamers,c.window.LastShelterZombieRoster,c.window.LastShelterFrontier];
};
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const camp={x:900,y:600},clear=(x,y,r)=>Math.abs(x-900)>558+r+380||Math.abs(y-600)>385+r+380;
const near=(q,o)=>(Math.abs(q.x-o.x)<o.hw+q.r&&Math.abs(q.y-o.y)<o.hh+q.r);
test('one continuous cohesive pack crosses different sectors, chooses alternate detours and remains out of the shelter',()=>{
 const [H,R]=base(),s=H.campaignCreate(7600,6100,8),p={...camp};
 const obstacles=[{x:2450,y:2140,hw:180,hh:140},{x:3875,y:3100,hw:220,hh:430},{x:5760,y:4750,hw:240,hh:340}];
 let calls=0,largest=0,hit=0;
 const solids=()=>{calls++;return obstacles;};
 const step=(dt=.1,day=8,seen=false)=>{
  calls=0;H.campaignTick(s,dt,p,R,solids,clear,()=>hit++,()=>seen,day);largest=Math.max(largest,calls);
 };
 step();
 const g=s.group,leader=g.members[0],route=new Set(),xl=[],yl=[];
 for(let i=0;i<16000;i++){
  step(.1,i<4000?8:9);assert.equal(s.group,g);
  if(i%41!==0)continue;
  route.add(g.cursor);xl.push(leader.x);yl.push(leader.y);
  for(const z of g.members){
   assert(clear(z.x,z.y,z.r));assert(!obstacles.some(o=>near(z,o)));
   assert(gap(z,leader)<=z.lag+1);
  }
  for(let j=1;j<g.members.length;j++)assert(gap(g.members[j-1],g.members[j])<=19);
 }
 assert.ok(route.size>=14,'hit '+route.size+' sectors, at point '+Math.round(leader.x)+':'+Math.round(leader.y));
 assert.ok(Math.max(...xl)-Math.min(...xl)>5100);
 assert.ok(Math.max(...yl)-Math.min(...yl)>3400);
 assert.ok(largest<=70,'worst solids-query burst '+largest);
 assert.equal(hit,0);
});
test('restored pack continues its route and only a visible survivor triggers pursuit',()=>{
 const [H,R]=base(),s=H.campaignCreate(7600,6100,7),p={...camp},none=()=>[];
 const tick=(state,seen=false,now=7,hit=()=>{})=>H.campaignTick(state,.08,p,R,none,clear,hit,()=>seen,now);
 for(let i=0;i<200;i++)tick(s);
 const g=s.group;g.members[4].dead=true;s.killed.add(g.members[4].patrolId);
 const snapshot=JSON.parse(JSON.stringify(H.campaignRecord(s)));
 const restore=H.campaignCreate(7600,6100,8,{checkpoint:snapshot});
 tick(restore);
 const pack=restore.group,lead=pack.members[0];
 assert.equal(pack.members.length,g.members.length-1);
 assert.ok(gap(lead,g)<4);assert.equal(pack.cursor,g.cursor);
 // Step into our pack's current direction with an offscreen NPC remaining
 // at the same coordinates, first behind a wall then with clear sight.
 Object.assign(p,{x:lead.x+lead.lookX*152,y:lead.y+lead.lookY*152});
 for(let i=0;i<8;i++)tick(restore,false,8);
 assert.equal(pack.chasing,false);
 let contact=0;
 for(let i=0;i<125;i++)tick(restore,true,8,()=>contact++);
 assert.equal(pack.chasing,true);assert.ok(contact>0);
 Object.assign(p,camp);
 for(let i=0;i<200;i++)tick(restore,false,8);
 assert.equal(pack.chasing,true,'losing vision never sends an alerted horde back to its patrol');
 assert(pack.members.every(z=>clear(z.x,z.y,z.r)),'keeps the camp exclusion buffer');
 const deep={x:Math.min(7200,pack.x+960),y:Math.min(5700,pack.y+790)};
 Object.assign(p,deep);
 const farDistance=gap(pack,deep);
 for(let i=0;i<220;i++)tick(restore,false,8);
 assert(gap(pack,deep)<farDistance-160,"the cohort advances toward the distant target");
 assert.deepEqual([pack.lastSeen.x,pack.lastSeen.y],[p.x,p.y]);
 const checkpoint=JSON.parse(JSON.stringify(H.campaignRecord(restore)));
 assert.equal(checkpoint.pursuing,true);
 const reopened=H.campaignCreate(7600,6100,8,{checkpoint});
 tick(reopened,false,8);
 assert.equal(reopened.group.chasing,true,'continues across reload without reacquiring sight');
 const last=[reopened.group.lastSeen.x,reopened.group.lastSeen.y];
 p.x+=131;p.y+=110;
 H.campaignTick(reopened,.1,p,R,none,clear,()=>assert.fail('cannot attack inside'),()=>false,8,false);
 assert.deepEqual([reopened.group.lastSeen.x,reopened.group.lastSeen.y],last);
 for(const z of reopened.group.members)z.dead=true;
 tick(reopened,false,8);
 assert.equal(reopened.group.chasing,false,'a dead pack stops pursuing');
});
test('the real map itinerary reaches the far headland and all itinerary points lie on playable terrain',()=>{
 const [H,R,F]=base(['rail-expansion','east-villages','frontier']);
 assert.equal(F.width,86200);assert.equal(F.height,27500);
 const s=H.campaignCreate(F.width,F.height,7,{playable:F.insidePlayable});
 assert.equal(s.itinerary.length,25);
 assert(s.itinerary.every(q=>F.insidePlayable(q.x,q.y,24)));
 assert(s.itinerary.some(q=>q.x>84000&&q.y>10950&&q.y<16550));
 const bands=new Set(s.itinerary.map(q=>Math.floor(q.x/15000)));
 assert(bands.size>=6);assert(Math.max(...s.itinerary.map(q=>q.y))>23000);
 // Cross the mouth of the actual eastern headland with the whole pack.
 const d=300,seed={seed:7,cursor:24,count:14,trail:[[82000-d,13750],[82000,13750]],killed:[]};
 const restored=H.campaignCreate(F.width,F.height,7,{playable:F.insidePlayable,checkpoint:seed});
 for(let i=0;i<2300;i++){
  H.campaignTick(restored,.08,camp,R,()=>[],clear,()=>{},()=>false,7);
  assert(restored.group.members.every(z=>F.insidePlayable(z.x,z.y,z.r)));
 }
 assert(restored.group.members.every(z=>z.x>83200));
});
