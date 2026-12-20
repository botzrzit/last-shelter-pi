/* Separate roaming population: no mission, map marker, alert, or raid dependency. */
(()=>{
"use strict";
const cols=7, rows=5, size=226, west=1900, north=1450, count=1000;
const east=west+cols*size, south=north+rows*size, tau=2*Math.PI;
const types=["drifter","crawler","lurker","sprinter","armored","spore","scavenger","medic","miner","watchman","herder","straggler"];
const inside=(x,y,q,pad=0)=>x>=q.x-pad&&x<=q.x+q.w+pad&&y>=q.y-pad&&y<=q.y+q.h+pad;
const bounds=Object.freeze({x:west,y:north,w:east-west,h:south-north});
function create(){
 return {time:0,next:0,buckets:[],near:[],contactAt:0};
}
function fill(s,roster,solids,budget=3){
 let n=0;
 while(s.next<cols*rows&&n++<budget){
  const k=s.next,x=west+k%cols*size,y=north+Math.floor(k/cols)*size;
  const b={x,y,w:size,h:size,members:[]};
  const all=solids({x:x+size/2,y:y+size/2}).filter(o=>Math.abs(o.x-x-size/2)<o.hw+size/2+30&&Math.abs(o.y-y-size/2)<o.hh+size/2+30);
  let seed=Math.imul(k+1,1651753079)>>>0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const m=Math.floor(count*(k+1)/(cols*rows))-Math.floor(count*k/(cols*rows));
  const free=[];
  for(let i=0;i<420;i++){
   const px=x+16+random()*(size-32),py=y+16+random()*(size-32);
   let room=Math.min(57,px-x,x+size-px,py-y,y+size-py);
   for(const o of all){
    room=Math.min(room,Math.hypot(Math.max(Math.abs(px-o.x)-o.hw,0),Math.max(Math.abs(py-o.y)-o.hh,0)));
    if(room<27)break;
   }
   if(room>=27)free.push({x:px,y:py,room});
  }
  // Extremely obstructed cells hand their quota to the next open cell.
  const take=m+(s.carry||0);s.carry=0;
  if(!free.length){s.carry=take;s.next++;continue;}
  b.free=free;s.buckets.push(b);s.next++;
  populate(b,take,k,roster,random);
 }
 if(s.next===cols*rows&&s.carry&&s.buckets.length){
  populate(s.buckets.at(-1),s.carry,61,roster,()=>.2);s.carry=0;
 }
 return s.next===cols*rows;
}
function populate(b,m,k,roster,random){
 for(let j=0;j<m;j++){
  // Pick separated centers from a short candidate sample; the trails can cross.
  let best=null,score=-1;
  for(let i=0;i<9;i++){
   const q=b.free[(Math.floor(b.free.length*random())+j*37+i*13)%b.free.length];
   let d=2500;
   for(const z of b.members)d=Math.min(d,(q.x-z.roamX)**2+(q.y-z.roamY)**2);
   d+=q.room*10;
   if(d>score){score=d;best=q;}
  }
  const phase=random()*tau,t=types[(k*11+j*7)%types.length];
  const z=roster.make(t,best.x,best.y,1,phase);
  if(!z)continue;
  const radius=Math.max(8,best.room-z.r-2);
  Object.assign(z,{roamX:best.x,roamY:best.y,roamAngle:random()*tau,roamRadius:radius,
   roamBend:.57+random()*.31,roamRate:Math.min(2.45,(25+random()*19)/radius),roamPhase:phase,
   day:true,isWalking:true,damage:Math.min(13,z.damage),contactAt:0});
  b.members.push(z);
 }
}
function pose(z,time){
 const a=z.roamPhase+z.roamRate*time,c=Math.cos(a),s=Math.sin(a),xc=Math.cos(z.roamAngle),ys=Math.sin(z.roamAngle);
 z.x=z.roamX+z.roamRadius*(c*xc-s*z.roamBend*ys);
 z.y=z.roamY+z.roamRadius*(c*ys+s*z.roamBend*xc);
 z.lookX=-s*xc-c*z.roamBend*ys;z.lookY=-s*ys+c*z.roamBend*xc;
}
function query(s,q){
 const found=[];
 if(q.x>east||q.y>south||q.x+q.w<west||q.y+q.h<north)return found;
 for(const b of s.buckets){
  if(q.x>b.x+b.w||q.y>b.y+b.h||q.x+q.w<b.x||q.y+q.h<b.y)continue;
  for(const z of b.members){
   if(z.dead||!inside(z.roamX,z.roamY,q,z.roamRadius))continue;
   pose(z,s.time);
   if(inside(z.x,z.y,q))found.push(z);
  }
 }
 return found;
}
function tick(s,dt,p,roster,solids,hit){
 s.time+=dt;
 if(!inside(p.x,p.y,bounds,1400)){s.near=[];return;}
 if(s.next<cols*rows)fill(s,roster,solids);
 if(!inside(p.x,p.y,bounds,700)){s.near=[];return;}
 s.near=query(s,{x:p.x-700,y:p.y-700,w:1400,h:1400});
 let contact=null,distance=Infinity;
 for(const z of s.near){
  const d=Math.hypot(z.x-p.x,z.y-p.y);
  z.isStriking=d<z.r+18;
  if(z.isStriking&&d<distance&&z.contactAt<=s.time){contact=z;distance=d;}
 }
 if(contact&&s.contactAt<=s.time&&hit(contact)!==false){s.contactAt=s.time+.75;contact.contactAt=s.time+1.3;}
}
// One shared train along a seeded, terrain-checked course, with no camp spawn.
const patrolKinds=["crawler","drifter","lurker","sprinter","armored","scavenger","warden"];
const seeded=k=>{let s=k>>>0;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);};
const WALK=29, CHASE=49, SIGHT=270, TOWLINE=18, TRAIL_STEP=7;
const gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function nightCreate(w,h,night){return {w,h,night,time:0,random:seeded(Math.imul(night+31,0x41c64e6d)),group:null,near:[],killed:new Set(),contactAt:0,retryAt:0};}
function allowed(s,q,r,solids,clear,chasing){
 if(q.x<r||q.y<r||q.x>s.w-r||q.y>s.h-r||!clear(q.x,q.y,r,chasing))return false;
 return !solids(q).some(o=>Math.abs(q.x-o.x)<o.hw+r&&Math.abs(q.y-o.y)<o.hh+r);
}
function openLine(s,a,b,solids,clear,chasing,dynamic=true){
 const n=Math.ceil(gap(a,b)/(dynamic?12:31));
 for(let i=1;i<=n;i++){
  const f=i/n,q={x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};
  if(!allowed(s,q,24,solids,clear,chasing))return false;
 }
 return true;
}
function chooseLeg(s,a,solids,clear,prior){
 const random=s.random;
 for(let i=0;i<20;i++){
  const angle=random()*tau,d=(i<12?180:65)+random()*(i<12?330:100);
  const b={x:a.x+Math.cos(angle)*d,y:a.y+Math.sin(angle)*d};
  if(prior&&i<12&&gap(b,prior)<145)continue;
  if(openLine(s,a,b,solids,clear,false,false))return b;
 }
 return null;
}
function makeTrain(s,p,roster,solids,clear){
 const random=s.random,count=14+Math.min(8,Math.floor((s.night-1)/2));
 for(let i=0;i<48;i++){
  const origin={x:1950+random()*1700,y:1600+random()*1540};
  if(gap(origin,p)<600||!allowed(s,origin,29,solids,clear,false))continue;
  const lead=chooseLeg(s,origin,solids,clear);if(!lead)continue;
  const first=chooseLeg(s,lead,solids,clear,origin);if(!first)continue;
  const leg=gap(lead,origin),sum=leg+gap(first,lead);
  if(sum<(count-1)*TOWLINE+28)continue;
  const trail=[{...origin,d:0},{...lead,d:leg},{...first,d:sum}],members=[];
  for(let i=0;i<count;i++){
   const id="999:999:"+i,z=roster.make(patrolKinds[(i+Math.floor(random()*patrolKinds.length))%patrolKinds.length],first.x,first.y,1,random()*2.1);
   if(!z||s.killed.has(id))continue;
   Object.assign(z,{patrolId:id,lag:i*TOWLINE,day:false,isWalking:true,damage:Math.min(13,z.damage),contactAt:0});members.push(z);
  }
  return {x:first.x,y:first.y,d:sum,trail,members,prev:lead,goal:null,seenUntil:0,scanAt:0,steerAt:0};
 }
 return null;
}
// The campaign horde has one lead and one continuous line. A fixed, seeded
// tour of all map sectors makes dawn and a reload continue the same trip.
const routeCellSize=6,routeRows=4,HORDE_BUFFER=24;
function campaignRoute(s){
 const out=[],random=seeded(Math.imul(s.night+13,1399841)),margin=82;
 for(let col=0;col<routeCellSize;col++)for(let row=0;row<routeRows;row++){
  const ry=col%2?routeRows-1-row:row;
  const x=(col+.5+(random()-.5)*.32)*s.w/routeCellSize;
  const y=(ry+.5+(random()-.5)*.32)*s.h/routeRows;
  const q={x:Math.max(margin,Math.min(s.w-margin,x)),y:Math.max(margin,Math.min(s.h-margin,y))};
  if(s.playable(q.x,q.y,HORDE_BUFFER))out.push(q);
 }
 // The expanded east coast is an outcrop, not the full bounding rectangle.
 for(const f of [.5,.4,.6,.3,.7]){
  const q={x:s.w-Math.min(320,s.w*.08),y:s.h*f};
  if(s.playable(q.x,q.y,HORDE_BUFFER)){out.push(q);break;}
 }
 return out;
}
function campaignCreate(w,h,night,{playable=()=>true,checkpoint=null}={}){
 const s=nightCreate(w,h,night);s.campaign=true;s.playable=playable;
 if(Number.isSafeInteger(checkpoint?.night)&&checkpoint.night<night&&
    Number.isSafeInteger(checkpoint.count)&&checkpoint.count>=14&&checkpoint.count<=22&&
    Array.isArray(checkpoint.killed)&&Array.from({length:checkpoint.count},(_,i)=>i).every(i=>checkpoint.killed.includes(i)))checkpoint=null;
 s.routeSeed=Number.isSafeInteger(checkpoint?.seed)&&checkpoint.seed>0?checkpoint.seed:night;
 s.itinerary=campaignRoute({...s,night:s.routeSeed});
 s.checkpoint=checkpoint;
 if(checkpoint?.seed===s.routeSeed&&Array.isArray(checkpoint.killed))
  for(const i of checkpoint.killed.slice(0,22))if(Number.isSafeInteger(i)&&i>=0&&i<22)s.killed.add("999:999:"+i);
 return s;
}
function campaignRecord(s){
 const g=s?.group;if(!s?.campaign||!g)return s?.checkpoint??null;
 return {seed:s.routeSeed,night:s.night,cursor:g.cursor,count:g.count,trail:g.trail.map(({x,y})=>[x,y]),
  killed:[...s.killed].map(id=>Number(id.split(":").at(-1))),
  ...(g.pursuing&&g.members.some(z=>!z.dead)?{pursuing:true,lastSeen:g.lastSeen}:{} )};
}
function campaignTrail(s,c,solids,clear){
 if(!Array.isArray(c?.trail)||c.trail.length<2||c.trail.length>128)return null;
 const trail=[];let d=0;
 for(const a of c.trail){
  if(!Array.isArray(a)||a.length!==2||!Number.isFinite(a[0])||!Number.isFinite(a[1]))return null;
  const q={x:a[0],y:a[1]},prev=trail.at(-1),len=prev?gap(prev,q):0;
  if(prev&&(len<=.01||len>560)||!s.playable(q.x,q.y,HORDE_BUFFER)||!clear(q.x,q.y,HORDE_BUFFER,true))return null;
  d+=len;trail.push({...q,d});
 }
 if(d<(c.count-1)*TOWLINE||d>1800||!allowed(s,trail.at(-1),HORDE_BUFFER,solids,clear,true))return null;
 return trail;
}
function campaignMembers(s,trail,n,roster){
 const head=trail.at(-1),random=seeded(Math.imul(s.routeSeed+93,94921)),members=[];
 for(let i=0;i<n;i++){
  const id="999:999:"+i,type=patrolKinds[(i+Math.floor(random()*patrolKinds.length))%patrolKinds.length],phase=random()*2.1;
  if(s.killed.has(id))continue;
  const z=roster.make(type,head.x,head.y,1,phase);if(!z)continue;
  Object.assign(z,{patrolId:id,lag:i*TOWLINE,day:false,isWalking:true,damage:Math.min(13,z.damage),contactAt:0});members.push(z);
 }
 return {...head,trail,count:n,members,goal:null,seenUntil:0,scanAt:0,steerAt:0};
}
function campaignTrain(s,p,roster,solids,clear){
 const c=s.checkpoint,n=Number.isSafeInteger(c?.count)&&c.count>=14&&c.count<=22?c.count:14+Math.min(8,Math.floor((s.night-1)/2));
 const restored=campaignTrail(s,{...c,count:n},solids,clear);
 if(restored){
  const g=campaignMembers(s,restored,n,roster);
  g.cursor=Number.isSafeInteger(c?.cursor)&&c.cursor>=0&&c.cursor<s.itinerary.length?c.cursor:0;
  const last=c?.lastSeen;
  if(c?.pursuing===true&&g.members.length&&last&&Number.isFinite(last.x)&&Number.isFinite(last.y)&&last.x>=0&&last.x<=s.w&&last.y>=0&&last.y<=s.h){
   g.pursuing=true;g.lastSeen={x:last.x,y:last.y};
  }
  return g;
 }
 // Form the pack at an offscreen point with room for its complete trail.
 // The initial journey starts near the settled world, outside the camp buffer.
 for(let i=0;i<36;i++){
  const baseX=Math.min(s.w*.65,2150),baseY=Math.min(s.h*.64,1600);
  const q={x:baseX+s.random()*Math.min(1900,s.w*.28),y:baseY+s.random()*Math.min(1600,s.h*.29)};
  if(i>=18&&s.itinerary.length)Object.assign(q,s.itinerary[Math.floor(s.random()*s.itinerary.length)]);
  if(gap(q,p)<640||!allowed(s,q,HORDE_BUFFER,solids,clear,false))continue;
  const d=(n-1)*TOWLINE+22,first=s.random()*tau;
  for(let off=0;off<8;off++){
   const angle=first+off*tau/8,tail={x:q.x-Math.cos(angle)*d,y:q.y-Math.sin(angle)*d};
   if(gap(tail,p)<640||!allowed(s,tail,HORDE_BUFFER,solids,clear,false)||!campaignLine(s,tail,q,solids,clear,false))continue;
   const g=campaignMembers(s,[{...tail,d:0},{...q,d}],n,roster);
   g.cursor=s.itinerary.reduce((best,v,j)=>gap(q,v)<gap(q,s.itinerary[best])?j:best,0);
   return g;
  }
 }
 return null;
}
// The largest segment is < 500 units. Local obstacle queries already cover
// at least 390 units around their focus; a single midpoint query is enough.
function campaignLine(s,a,b,solids,clear,chase){
 const d=gap(a,b);if(d<.01)return true;
 const n=Math.max(1,Math.ceil(d/12)),r=HORDE_BUFFER;
 const ox=(a.x+b.x)/2,oy=(a.y+b.y)/2;
 const obs=solids({x:ox,y:oy}).filter(o=>Math.abs(o.x-ox)<o.hw+Math.abs(b.x-a.x)/2+r&&Math.abs(o.y-oy)<o.hh+Math.abs(b.y-a.y)/2+r);
 for(let i=1;i<=n;i++){
  const t=i/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
  if(x<r||y<r||x>s.w-r||y>s.h-r||!s.playable(x,y,r)||!clear(x,y,r,chase)||
     obs.some(o=>Math.abs(x-o.x)<o.hw+r&&Math.abs(y-o.y)<o.hh+r))return false;
 }
 return true;
}
function sectorGoal(s,g,solids,clear){
 // Each blocked checkpoint is adjusted to the nearest traversable spot in
 // its own sector, rather than dropping the sector out of the itinerary.
 for(let i=0;i<s.itinerary.length;i++){
  const q=s.itinerary[g.cursor];
  for(const radius of [0,170,360,640]){
   for(let n=0;n<(radius?8:1);n++){
    const a=n*tau/8+.17,b={x:q.x+Math.cos(a)*radius,y:q.y+Math.sin(a)*radius};
    if(s.playable(b.x,b.y,HORDE_BUFFER)&&allowed(s,b,HORDE_BUFFER,solids,clear,false))return b;
   }
  }
  g.cursor=(g.cursor+1)%s.itinerary.length;
 }
 return null;
}
const travelStep=(a,b,limit)=>{
 const d=gap(a,b),n=d?Math.min(1,limit/d):0;
 return {x:a.x+(b.x-a.x)*n,y:a.y+(b.y-a.y)*n};
};
const detourDirs=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
function* campaignDetour(s,start,target,solids,clear,chase){
 const stride=chase?62:108,limit=chase?62:138,k=(x,y)=>x+":"+y,h=q=>gap(q,target);
 const first={ix:0,iy:0,...start,cost:0,prev:null};first.rank=h(first);
 const open=[first],costs=new Map([[k(0,0),0]]);
 let best=first,score=h(first),effort=0;
 while(open.length&&effort++<limit){
  open.sort((a,b)=>b.rank-a.rank);
  const a=open.pop();if(a.cost!==costs.get(k(a.ix,a.iy)))continue;
  if(a!==first&&gap(a,target)<=390&&campaignLine(s,a,target,solids,clear,chase)){
   best={...target,prev:a};break;
  }
  for(const [dx,dy] of detourDirs){
   const ix=a.ix+dx,iy=a.iy+dy;
   const cost=a.cost+(dx&&dy?1.414:1)*stride,key=k(ix,iy);
   if(Math.abs(ix)>11||Math.abs(iy)>11||cost>=(costs.get(key)??Infinity))continue;
   const b={x:start.x+ix*stride,y:start.y+iy*stride,ix,iy,cost,prev:a};
   if(!campaignLine(s,a,b,solids,clear,chase))continue;
   const distance=h(b);b.rank=cost+1.16*distance;
   costs.set(key,cost);open.push(b);
   if(distance<score){best=b;score=distance;}
  }
  // Two generator iterations at most per update; don't block the game loop.
  yield null;
 }
 const route=[];for(let p=best;p?.prev;p=p.prev)route.unshift({x:p.x,y:p.y});
 return route;
}
function campaignMove(s,g,target,dt,solids,clear,chasing,walkSpeed){
 const escaping=!chasing&&!clear(g.x,g.y,HORDE_BUFFER,false),bypass=escaping||chasing;
 if(!chasing){
  g.sectorGoal??=s.itinerary.length?sectorGoal(s,g,solids,clear):null;
  if(g.sectorGoal&&gap(g,g.sectorGoal)<65){
   g.cursor=(g.cursor+1)%s.itinerary.length;g.sectorGoal=sectorGoal(s,g,solids,clear);
   g.route=null;g.planner=null;
  }
  target=g.sectorGoal;
 }
 if(!target)return;
 if(chasing&&gap(g,target)<22){
  g.lookX=(target.x-g.x);g.lookY=(target.y-g.y);return;
 }
 if(g.planner&&chasing&&gap(g.planningTarget,target)>240){g.planner=null;g.route=null;}
 if(chasing&&s.time>=g.steerAt){
  g.steerAt=s.time+.31;
  const q=travelStep(g,target,310);
  if(campaignLine(s,g,q,solids,clear,bypass)){g.route=[q];g.planner=null;}
  else if(g.route&&gap(g.planningTarget??target,target)>86)g.route=null;
 }
 while(g.route?.length&&gap(g,g.route[0])<1)g.route.shift();
 if(!g.route?.length&&s.time>=(g.retryAt||0)){
  if(!g.planner){
   const q=travelStep(g,target,440);
   if(campaignLine(s,g,q,solids,clear,bypass))g.route=[q];
   else{
    g.planningTarget={...target};g.planner=campaignDetour(s,{x:g.x,y:g.y},q,solids,clear,bypass);g.route=null;
   }
  }
  if(g.planner){
   for(let i=0;i<2;i++){
    const r=g.planner.next();if(!r.done)continue;
    g.planner=null;g.route=r.value;
    if(!g.route.length)g.retryAt=s.time+.8;
    break;
   }
  }
 }
 const next=g.route?.[0];if(!next)return;
 if(s.time>=(g.validateAt||0)){
  g.validateAt=s.time+.65;
  if(!campaignLine(s,g,next,solids,clear,bypass)){g.route=null;return;}
 }
 const pace=chasing?(Number.isFinite(walkSpeed)&&walkSpeed>0?walkSpeed:CHASE):WALK;
 const q=travelStep(g,next,dt*pace);
 if(gap(g,q)>.01)advanceTrail(g,q,gap(q,next)<1);
}
function clearPursuit(s){
 const g=s?.group;
 if(!g)return;
 g.pursuing=false;g.chasing=false;g.seenUntil=0;g.lastSeen=null;
 g.goal=null;g.steerAt=0;g.scanAt=0;g.route=null;g.planner=null;g.retryAt=0;
}
function campaignTick(s,dt,p,roster,solids,clear,hit,visible,night,exposed=true,walkSpeed){
 if(s.group&&s.night!==night&&!s.group.members.some(z=>!z.dead)){
  // A defeated pack comes back only on a new day, not in front of the player.
  s.routeSeed=night;s.group=null;s.checkpoint=null;s.killed.clear();s.retryAt=s.time+2;
  s.itinerary=campaignRoute({...s,night});
 }
 s.night=night;
 nightTick(s,dt,p,roster,solids,clear,hit,visible,exposed,walkSpeed);
}
function placeFollowers(g){
 const path=g.trail;
 for(const z of g.members){
  if(z.dead)continue;
  const d=g.d-z.lag;let i=path.length-1;while(i>1&&path[i-1].d>d)i--;
  const a=path[i-1],b=path[i],n=b.d-a.d,dx=(b.x-a.x)/n,dy=(b.y-a.y)/n;
  const t=Math.max(0,Math.min(n,d-a.d)),x=a.x+dx*t,y=a.y+dy*t;
  z.isWalking=Math.hypot(z.x-x,z.y-y)>.07;Object.assign(z,{x,y,lookX:dx,lookY:dy});
 }
}
function nightQuery(s,q){return s.group?s.group.members.filter(z=>!z.dead&&inside(z.x,z.y,q)):[];}
function moveTrain(s,g,p,dt,solids,clear,chasing){
 if(chasing){
  if(s.time>=g.steerAt||!g.goal||gap(g,g.goal)<10){
   g.steerAt=s.time+.32;const angle=Math.atan2(p.y-g.y,p.x-g.x),dist=Math.min(106,gap(g,p));g.goal=null;
   for(const offset of [0,.45,-.45,.85,-.85,1.32,-1.32,1.86,-1.86]){
    const b={x:g.x+Math.cos(angle+offset)*dist,y:g.y+Math.sin(angle+offset)*dist};
    if(openLine(s,g,b,solids,clear,true)){g.goal=b;break;}
   }
  }
 }else if(!g.goal||gap(g,g.goal)<7){
  if(s.time<g.steerAt)return;
  g.goal=chooseLeg(s,g,solids,clear,g.prev);g.prev={x:g.x,y:g.y};g.steerAt=s.time+(g.goal?0:1.2);
 }
 const q=g.goal;if(!q)return;
 const distance=gap(g,q),step=Math.min(distance,dt*(chasing?CHASE:WALK));
 if(step<=.01||chasing&&gap(g,p)<20)return;
 const x=g.x+(q.x-g.x)*step/distance,y=g.y+(q.y-g.y)*step/distance;
 advanceTrail(g,{x,y},distance<=step+.01);
}
function advanceTrail(g,{x,y},end){
 g.x=x;g.y=y;
 const path=g.trail;if(g.headTransient)path.pop();
 const last=path[path.length-1],n=gap(last,g);
 if(n>.01){const next={x,y,d:last.d+n};path.push(next);g.d=next.d;g.headTransient=n<TRAIL_STEP&&!end;}
 while(path.length>3&&path[1].d<g.d-32*TOWLINE)path.shift();
}
function nightTick(s,dt,p,roster,solids,clear,hit,visible=()=>true,exposed=true,walkSpeed){
 s.time+=dt;
 if(!s.group){
  if(s.time<s.retryAt)return;
  s.group=s.campaign?campaignTrain(s,p,roster,solids,clear):makeTrain(s,p,roster,solids,clear);s.retryAt=s.time+2;
  if(!s.group)return;
  placeFollowers(s.group);
 }
 const g=s.group,live=g.members.filter(z=>!z.dead);
 if(!live.length){s.near=[];if(s.campaign)clearPursuit(s);return;}
 if(s.time>=g.scanAt){
  g.scanAt=s.time+.24;
  if((!s.campaign||exposed)&&live.some(z=>gap(z,p)<=SIGHT&&visible(z,p))){
   if(s.campaign)g.pursuing=true;
   else g.seenUntil=s.time+7.5;
   g.lastSeen={x:p.x,y:p.y};
  }
 }
 // Only acquisition needs visual contact. Keep following an exposed survivor
 // outside sight range, and wait at the last outside point while they hide.
 if(s.campaign&&g.pursuing&&exposed)g.lastSeen={x:p.x,y:p.y};
 const chasing=s.campaign?g.pursuing===true:g.seenUntil>s.time;
 if(g.chasing!==chasing){g.goal=null;g.steerAt=0;g.route=null;g.planner=null;g.retryAt=0;g.chasing=chasing;}
 for(let i=0;i<live.length;i++)live[i].lag=Math.max(i*TOWLINE,live[i].lag-dt*13);
 // On disengage, allow the train to move back out without getting stranded
 // between the wider patrol boundary and the closer pursuit boundary.
 const escaping=!chasing&&!clear(g.x,g.y,24,false);
 if(s.campaign)campaignMove(s,g,g.lastSeen,dt,solids,clear,chasing,walkSpeed);
 else moveTrain(s,g,chasing?g.lastSeen:p,dt,solids,escaping?(x,y,r)=>clear(x,y,r,true):clear,chasing);
 placeFollowers(g);
 s.near=nightQuery(s,{x:p.x-720,y:p.y-720,w:1440,h:1440});
 let contact=null,distance=Infinity;
 for(const z of s.near){
  const d=gap(z,p);z.isStriking=chasing&&(!s.campaign||exposed)&&d<z.r+18&&visible(z,p);
  if(z.isStriking&&s.campaign){z.lookX=p.x-z.x;z.lookY=p.y-z.y;}
  if(z.isStriking&&d<distance&&z.contactAt<=s.time){contact=z;distance=d;}
 }
 if(contact&&s.contactAt<=s.time&&hit(contact)!==false){s.contactAt=s.time+.75;contact.contactAt=s.time+1.25;}
}
window.LastShelterRemoteRoamers=Object.freeze({create,fill,query,tick,bounds,count,nightCreate,nightQuery,nightTick,campaignCreate,campaignTick,campaignRecord,clearPursuit});
})();
