/* Detuned daytime roamers and density bands for the uninterrupted world. */
(()=>{
"use strict";
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const level=value=>{
 const n=typeof value==="number"||typeof value==="string"?Number(value):NaN;
 return Number.isFinite(n)?clamp(Math.trunc(n),1,100):1;
};
const pt=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const margin=c=>Number.isFinite(c)?Math.max(0,c):0;
const shared={retry:2,grace:5,spawnMin:240,spawnMax:410,despawnRange:710,aggroRange:142,leashRange:252,wanderSpeed:.43};
const dayBands=[
 Object.freeze({...shared,cap:1,interval:15}),
 Object.freeze({...shared,cap:2,interval:12.5}),
 Object.freeze({...shared,cap:3,interval:10})
];
function day(nightNumber){
 const n=level(nightNumber);
 return dayBands[n>=7?2:n>=3?1:0];
}
const normalBase=n=>Math.max(.58,1.78-.052*(n-1));
const storyBase=n=>1.9-.045*(n-1);
const nightProfiles=Array.from({length:100},(_,i)=>{
 const n=i+1,cap=Math.min(14,6+Math.floor(n/2)),oldCap=Math.min(11,5+Math.floor(n/2));
 return Object.freeze([
  Object.freeze({cap,interval:normalBase(n)}),
  Object.freeze({cap,interval:Math.max(.58,normalBase(n)*.72)}),
  Object.freeze({cap:oldCap,interval:Math.max(.60,storyBase(n))}),
  Object.freeze({cap:oldCap,interval:Math.max(.60,storyBase(n)*.72)})
 ]);
});
function night(nightNumber,{story=false,earlyBeacon=false}={}){
 return nightProfiles[level(nightNumber)-1][(story?2:0)+(earlyBeacon?1:0)];
}
function protectedRect(homeX,homeY){
 return Object.freeze({x:Number.isFinite(homeX)?homeX:0,y:Number.isFinite(homeY)?homeY:0,hw:560,hh:465});
}
function isProtected(point,camp,pad=0){
 return !!(pt(point)&&pt(camp)&&Number.isFinite(camp.hw)&&Number.isFinite(camp.hh)&&
  Math.abs(point.x-camp.x)<=camp.hw+margin(pad)&&Math.abs(point.y-camp.y)<=camp.hh+margin(pad));
}
function crossesCamp(a,b,camp,pad=0){
 if(!pt(camp)||!Number.isFinite(camp.hw)||!Number.isFinite(camp.hh))return false;
 let start=0,end=1;
 for(const [key,r] of [["x",camp.hw+pad],["y",camp.hh+pad]]){
  const from=a[key]-camp[key],d=b[key]-a[key];
  if(Math.abs(d)<1e-8){if(Math.abs(from)>r)return false;continue;}
  const q=(-r-from)/d,s=(r-from)/d;
  start=Math.max(start,Math.min(q,s));end=Math.min(end,Math.max(q,s));
  if(start>end)return false;
 }
 return true;
}
const directions=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6].map(n=>n*Math.PI/6);
function spawnCandidates(player,width,height,camp,nightNumber,rng=Math.random){
 if(!pt(player)||!Number.isFinite(width)||!Number.isFinite(height)||width<55||height<55||isProtected(player,camp,14))return [];
 if(typeof rng!=="function")rng=Math.random;
 const roll=()=>{const n=rng();return Number.isFinite(n)?clamp(n,0,1):.5;};
 const cfg=day(nightNumber),march=Number.isFinite(player.dirX)&&Number.isFinite(player.dirY)&&Math.hypot(player.dirX,player.dirY)>.05;
 const start=march?Math.atan2(player.dirY,player.dirX)+(roll()-.5)*.58:roll()*Math.PI*2;
 const out=[];
 for(const far of [true,false])for(const delta of directions){
  const angle=start+delta+(roll()-.5)*.15,amount=far?.65+.35*roll():.5*roll();
  const r=cfg.spawnMin+(cfg.spawnMax-cfg.spawnMin)*amount;
  const q={x:player.x+Math.cos(angle)*r,y:player.y+Math.sin(angle)*r};
  if(q.x>=26&&q.x<=width-26&&q.y>=26&&q.y<=height-26&&!isProtected(q,camp,32))out.push(q);
 }
 return out;
}
function makeDayZombie(site,nightNumber,serial=0){
 if(!pt(site))return null;
 const n=level(nightNumber),i=Number.isSafeInteger(serial)?Math.max(0,serial):0,body=Math.min(n-1,9);
 const crawler=n>=4&&i%4===3,type=crawler?"crawler":"walker";
 const hp=(crawler?17:22)+Math.floor(body*.6);
 return {x:site.x,y:site.y,type,hp,maxHp:hp,speed:(crawler?29:36)+Math.floor(body*.65),
  damage:(crawler?6:7)+Math.floor(body*.4),r:crawler?9:12,attack:.40,
  homeX:site.x,homeY:site.y,tempo:(i*1.61803399)%6.2831853,day:true,dayAggro:false};
}
function shouldDespawn(z,player,camp,nightNumber){
 if(!z?.day)return false;
 if(z.dead||!pt(z)||!pt(player))return true;
 if(z.pack)return false;
 if(isProtected(z,camp,margin(z.r)))return true;
 return dist(z,player)>day(nightNumber).despawnRange;
}
// A running step is a brief point of interest, not a lock on the player.
function hearRunStep(z,point,camp,nightNumber,elapsed){
 if(!z?.day||z.dead||z.pack||z.dayAggro||!pt(z)||!pt(point)||!Number.isFinite(elapsed))return false;
 const cfg=day(nightNumber),pad=margin(z.r)+4,home=Number.isFinite(z.homeX)&&Number.isFinite(z.homeY)?{x:z.homeX,y:z.homeY}:z;
 const gap=dist(z,point);
 if(gap<=cfg.aggroRange||gap>216||dist(point,home)>cfg.leashRange||
    isProtected(z,camp,pad)||isProtected(point,camp,pad)||crossesCamp(z,point,camp,pad))return false;
 z.heardStep={x:point.x,y:point.y,until:elapsed+3.4};
 return true;
}
function dayIntent(z,player,camp,nightNumber,elapsed){
 if(!pt(z))return {x:0,y:0,chasing:false,speedScale:0};
 const cfg=day(nightNumber),home=Number.isFinite(z.homeX)&&Number.isFinite(z.homeY)?{x:z.homeX,y:z.homeY}:z,pad=margin(z.r)+4;
 const leash=cfg.leashRange,range=cfg.aggroRange+(z.dayAggro?27:0);
 if(pt(player)&&dist(z,player)<=range&&dist(player,home)<=leash&&dist(z,home)<=leash+25&&
    !isProtected(player,camp,pad)&&!crossesCamp(z,player,camp,pad)){
  delete z.heardStep;
  return {x:player.x,y:player.y,chasing:true,speedScale:1};
 }
 if(isProtected(z,camp,pad))return {x:z.x,y:z.y,chasing:false,speedScale:0};
 const tempo=Number.isFinite(z.tempo)?z.tempo:0,time=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 const heard=z.heardStep;
 if(heard){
  if(time<heard.until&&dist(z,heard)>10&&!crossesCamp(z,heard,camp,pad))
   return {x:heard.x,y:heard.y,chasing:false,investigating:true,speedScale:.76};
  delete z.heardStep;
 }
 const angle=tempo+time*.15,span=55+18*Math.sin(tempo+time*.20),other=dist(z,home);
 // Stop briefly between slow wander sweeps. A remote roamer always returns to its anchor.
 const speedScale=other>145?.69:Math.cos(tempo+time*.52)>.42?0:cfg.wanderSpeed;
 for(const tilt of [0,Math.PI*.7,-Math.PI*.7,Math.PI]){
  const target=other>145?home:{x:home.x+Math.cos(angle+tilt)*span,y:home.y+Math.sin(angle+tilt)*span};
  if(!isProtected(target,camp,pad)&&!crossesCamp(z,target,camp,pad))return {...target,chasing:false,speedScale};
 }
 return {x:z.x,y:z.y,chasing:false,speedScale:0};
}
// A pack is tied to the player, not a spawn point, and never ages out.
const chaseBand=(seconds,n)=>({
 cap:Math.min(12,6+Math.floor(level(n)/5),2+Math.floor((Math.max(0,seconds)+5)/6)),
 interval:Math.max(4.2,6.3-Math.max(0,seconds)*.042)
});
function packIntent(z,p){
 // Engaged packs pursue wherever the real terrain and walls allow them.
 const dx=p.x-z.x,dy=p.y-z.y,d=Math.hypot(dx,dy);
 const spread=d>115?Math.min(28,(d-115)*.25)*Math.sin((z.tempo||0)*2.8):0;
 const n=Math.max(d,1);
 return {x:p.x-dy/n*spread,y:p.y+dx/n*spread,chasing:true,speedScale:1};
}
function packPace(z,d,speed){
 // Crawlers and brutes feel heavy; runners can gain ground on a sprinting survivor.
 const runner=["runner","sprinter","climber","medic","scavenger"].includes(z.type);
 const heavy=["crawler","tank","armored","warden","miner","welder","watchman","straggler"].includes(z.type);
 const base=runner?189:heavy?118:155,catchup=Math.min(70,Math.max(0,(d-145)*.18));
 return Math.max(speed,base+catchup+(runner&&d<74?12:0));
}
function packTypes(n){
 return [...new Set(["runner","crawler","lurker","tank","sprinter","walker",...(n>=4?["spore","armored"]:[]),...(window.LastShelterZombieRoster?.nightTypes(n)||[])])];
}
window.LastShelterEncounters=Object.freeze({day,night,protectedRect,isProtected,spawnCandidates,makeDayZombie,shouldDespawn,hearRunStep,dayIntent,chaseBand,packIntent,packPace,packTypes});
})();
