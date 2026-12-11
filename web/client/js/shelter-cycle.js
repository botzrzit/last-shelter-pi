// All time is played simulation time; the game never advances a siege while closed.
(()=>{
"use strict";
const DAY_SECONDS=360,NIGHT_SECONDS=300,OPEN_MINUTE=360,DUSK_MINUTE=1200;
const clamp=(n,min,max)=>Math.min(max,Math.max(min,Number.isFinite(n)?n:min));
const read=raw=>({day:Math.floor(clamp(raw?.day,1,99999)),elapsed:clamp(raw?.elapsed,0,DAY_SECONDS),total:clamp(raw?.total,0,60_000_000)});
function tick(c,dt){
 const before=c.elapsed,n=Math.min(DAY_SECONDS,c.elapsed+clamp(dt,0,1));
 c.elapsed=n;c.total=clamp(c.total+n-before,0,60_000_000);
 const remains=DAY_SECONDS-n,last=DAY_SECONDS-before;
 return {remains,warning:remains>0?(last>20&&remains<=20?20:last>60&&remains<=60?60:0):0,night:n>=DAY_SECONDS};
}
function dawn(c){c.day=Math.min(99999,c.day+1);c.elapsed=0;return c;}
function clock(c,phase,nElapsed=0,nDuration=1){
 const fraction=phase==="night"?clamp(nElapsed/Math.max(1,nDuration),0,1):clamp(c.elapsed/DAY_SECONDS,0,1);
 const m=Math.floor(phase==="night"?(DUSK_MINUTE+600*fraction)%1440:OPEN_MINUTE+(DUSK_MINUTE-OPEN_MINUTE)*fraction);
 return String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0");
}
const safeKey=/^[a-z0-9:-]{1,36}$/i;
const uniqueIds=(value,cap=90)=>Array.isArray(value)?[...new Set(value.filter(x=>typeof x==="string"&&safeKey.test(x)))].slice(0,cap):[];
function report(value){return {walls:uniqueIds(value?.walls),broken:uniqueIds(value?.broken),plots:uniqueIds(value?.plots,12),buildings:uniqueIds(value?.buildings,24)}}
function tag(r,kind,id){
 if(!r||!Array.isArray(r[kind])||typeof id!=="string"||!safeKey.test(id))return false;
 const row=r[kind];if(row.length>90||row.includes(id))return false;
 row.push(id);return true;
}
function readCondition(raw){
 return Object.fromEntries(Object.entries(raw&&typeof raw==="object"?raw:{}).filter(([k,v])=>safeKey.test(k)&&Number.isFinite(v)&&v<100).slice(0,40).map(([k,v])=>[k,clamp(v,0,100)]));
}
function damageRate(z,night){
 const heavy=["warden","tank","armored"].includes(z?.type);
 const early=clamp(night,1,60);
 return {wall:(heavy?1.1:.77)+Math.min(.48,early*.045),structure:(heavy?.74:.52)+Math.min(.22,early*.023)};
}
function objective(z,p,choices){
 if(Math.hypot(z.x-p.x,z.y-p.y)<48)return null;
 let best=null,rank=Infinity;
 for(const q of choices){
  const distance=Math.hypot(q.x-z.x,q.y-z.y);
  const score=distance*(q.kind==="crop"?.83:q.kind==="structure"?.96:1);
  if(score<rank){best=q;rank=score;}
 }
 return best;
}
// Give players repair windows instead of stretching the old nonstop burst over five minutes.
function raidCanSpawn(elapsed){return elapsed>=0&&elapsed<NIGHT_SECONDS-10&&elapsed%60<48;}
function raidInterval(base){return Math.max(3,base*4);}
window.LastShelterCycle=Object.freeze({DAY_SECONDS,NIGHT_SECONDS,raidCanSpawn,raidInterval,read,tick,dawn,clock,report,tag,readCondition,damageRate,objective});
})();
