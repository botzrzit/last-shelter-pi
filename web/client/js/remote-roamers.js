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
 // Prefill only near the frontier, never while playing at the shelter.
 if(!inside(p.x,p.y,bounds,800)){s.near=[];return;}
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
window.LastShelterRemoteRoamers=Object.freeze({create,fill,query,tick,bounds,count});
})();
