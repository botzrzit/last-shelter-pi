/* Wall-clock construction projects and separate, bounded expedition supplies. */
((root)=>{
"use strict";
const SECONDS=Object.freeze([10,30,60,300,600,1200,2400,3600,7200,14400,28800,43200,64800,86400,129600,172800,216000,259200,345600,432000]);
const duration=level=>Number.isInteger(level)?SECONDS[level-1]??0:0;
const remaining=(job,now=Date.now())=>job?Math.max(0,Math.ceil((job.endsAt-now)/1000)):0;
const price=(job,now)=>{const left=remaining(job,now);return left?Math.max(2,Math.ceil(7*(left/60)**.62)):0;};
function job(level,worker,now=Date.now()){
 const span=duration(level);if(!span||!Number.isFinite(now)||!["survivor","builder"].includes(worker))return null;
 return {level,worker,startedAt:now,endsAt:now+span*1000};
}
function jobs(record,ids){
 const result=Object.create(null);
 for(const id of ids){
  const j=record?.[id];
  if(j&&duration(j.level)&&["survivor","builder"].includes(j.worker)&&Number.isFinite(j.startedAt)&&j.startedAt>0&&j.endsAt===j.startedAt+duration(j.level)*1000)
   result[id]={level:j.level,worker:j.worker,startedAt:j.startedAt,endsAt:j.endsAt};
 }
 return result;
}
const capacity=level=>50+Math.floor((Math.max(1,Math.min(20,Math.trunc(level)||1))-1)*250/19);
// Map movement uses one game-world unit per gameplay foot.
const SPRINT_FEET=1000,SPRINT_COST=3,EPSILON=1e-8;
const sprintRemainder=n=>Number.isFinite(n)&&n>=0&&n<SPRINT_FEET?n:0;
const sprintRange=(remainder,energy)=>Math.max(0,
 (Number.isFinite(energy)?Math.floor(Math.max(0,energy)/SPRINT_COST):0)*SPRINT_FEET-sprintRemainder(remainder));
function sprintUse(remainder,travel,energy){
 const start=sprintRemainder(remainder);
 const feet=Number.isFinite(travel)?Math.max(0,Math.min(travel,sprintRange(start,energy))):0;
 if(feet===0)return {remainder:start,cost:0};
 const total=start+feet,blocks=Math.floor((total+EPSILON)/SPRINT_FEET);
 return {remainder:Math.max(0,total-blocks*SPRINT_FEET),cost:blocks*SPRINT_COST};
}
const amount=n=>Number.isFinite(n)?Math.max(0,Math.min(999999,Math.floor(n))):0;
const used=bag=>Object.values(bag??{}).reduce((n,x)=>n+amount(x),0);
function readBag(record,keys){
 const result=Object.create(null);
 for(const k of keys){const n=amount(record?.[k]);if(n)result[k]=n;}
 return result;
}
function take(bag,items,max,keys){
 const carried=readBag(bag,keys),picked=Object.create(null),left=Object.create(null);
 let free=Math.max(0,max-used(carried)),count=0;
 for(const k of keys){
  const wanted=amount(items?.[k]);if(!wanted)continue;
  const n=Math.min(wanted,free);
  if(n){carried[k]=(carried[k]||0)+n;picked[k]=n;free-=n;count+=n;}
  if(wanted-n)left[k]=wanted-n;
 }
 return {carried,picked,left,count};
}
function transfer(bag,stock,limit,keys,{direction,id,quantity}){
 const carried=readBag(bag,keys),changes=Object.create(null);
 const keysToMove=id?[id]:keys;
 let count=0,free=Math.max(0,limit-used(carried));
 if(direction!=="take"&&direction!=="deposit")return {carried,changes,count};
 for(const k of keysToMove){
  if(!keys.includes(k))continue;
  const held=carried[k]||0,stored=amount(stock?.[k]),want=quantity===undefined?999999:amount(quantity);
  const n=Math.min(want,direction==="take"?Math.min(free,stored):Math.min(held,999999-stored));
  if(!n)continue;
  const taking=direction==="take",next=held+(taking?n:-n);
  if(next)carried[k]=next;else delete carried[k];
  if(taking)free-=n;
  changes[k]=stored+(taking?-n:n);count+=n;
 }
 return {carried,changes,count};
}
function format(seconds,ar=false){
 const t=amount(seconds);
 if(t<60)return t+(ar?" ث":"s");
 if(t<3600)return Math.floor(t/60)+(ar?" د ":"m ")+(t%60)+(ar?" ث":"s");
 if(t<86400)return Math.floor(t/3600)+(ar?" س ":"h ")+Math.floor(t%3600/60)+(ar?" د":"m");
 return Math.floor(t/86400)+(ar?" يوم ":"d ")+Math.floor(t%86400/3600)+(ar?" س":"h");
}
root.LastShelterLogistics=Object.freeze({duration,remaining,price,job,jobs,capacity,sprintRange,sprintUse,readBag,take,transfer,used,format});
})(typeof window==="undefined"?globalThis:window);
