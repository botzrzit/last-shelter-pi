(()=>{
"use strict";

// These are sparse woodland encounters, not part of the zombie roster.
const SPAWNS=Object.freeze([
 {id:"cedar-wolf",x:2530,y:1135,heading:"west"},
 {id:"south-wood-wolf",x:1780,y:3260,heading:"east"},
 {id:"quarry-wood-wolf",x:3130,y:3350,heading:"north"},
].map(Object.freeze));
const HEADINGS=["north","south","east","west"];
const CELL=148, DRAW_SCALE=.43, RADIUS=12, MAX_HP=46;
const APPROACH=142, HOWL_RANGE=305, LEASH=280, STALK=52, SPRINT=90, BITE=33, BITE_DMG=9;
const WINDUP=.28, ATTACK_TIME=.70, RECOVER_TIME=.52, ALERT_TIME=.50, CORPSE_TIME=5.4;
const HOWL_TIME=2.592, HOWL_CUE_AT=.12;
const HOWL_ROWS={north:0,south:1,east:2,west:3};
const RESPAWN_MS=6*60*1000;
const ROW={walk:0,run:1,attack:2,death:3};
const ANCHORS=Object.freeze({"north":{"walk":[74.06,104.19],"run":[74.14,98.25],"attack":[74.15,104.32],"death":[74.06,109.53]},"south":{"walk":[74.06,105.91],"run":[74.39,93.02],"attack":[75.52,103.94],"death":[72.53,109.1]},"east":{"walk":[74.14,92.51],"run":[73.34,101.77],"attack":[75.68,97.82],"death":[74.15,110.49]},"west":{"walk":[73.82,92.74],"run":[72.53,102.47],"attack":[76,100.43],"death":[76.4,102.67]}});
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const at=(w)=>({x:w.x,y:w.y});
function heading(dx,dy,old="south"){
 if(Math.hypot(dx,dy)<.005)return old;
 const ax=Math.abs(dx),ay=Math.abs(dy),horizontal=old==="east"||old==="west";
 if(horizontal?ax>=ay*.82:ax>ay*1.20)return dx<0?"west":"east";
 return dy<0?"north":"south";
}
const sheets=Object.create(null),retryAt=Object.create(null);
let howlSheet=null,howlRetry=0;
function loadHowl(time){
 if(howlSheet||time<howlRetry)return;
 const image=new Image();image.decoding="async";
 image.onerror=()=>{if(howlSheet===image){howlSheet=null;howlRetry=Date.now()+1800;}};
 howlSheet=image;image.src="assets/wildlife/wolf/howl-v247.webp";
}
function atlasReady(){
 const time=Date.now();loadHowl(time);
 for(const h of HEADINGS){
  if(sheets[h]?.complete&&sheets[h].naturalWidth!==CELL*8){delete sheets[h];retryAt[h]=time+1800;}
  if(!sheets[h]&&time>=(retryAt[h]||0)){
   const path="assets/wildlife/wolf/"+h+".webp";
   const image=new Image();image.decoding="async";
   image.onerror=()=>{if(sheets[h]===image){delete sheets[h];retryAt[h]=Date.now()+1800;}};
   sheets[h]=image;image.src=path;
  }
 }
 return HEADINGS.every(h=>sheets[h]?.complete&&sheets[h].naturalWidth===CELL*8&&sheets[h].naturalHeight===CELL*4);
}
function create({spawns=SPAWNS,fixedHomes=false,cooldowns={},now=Date.now,ready=atlasReady,sound=(cue,point)=>window.LastShelterWildlifeAudio?.play(cue,point)}={}){
 const entities=[];
 const waiting={};
 const recoverUntil=new Map();
 const habitats=spawns.filter(s=>!s.unavailable);
 for(const s of spawns){
  const t=Number(cooldowns?.[s.id]),present=now();
  if(Number.isFinite(t)&&t>present)waiting[s.id]=Math.min(t,present+RESPAWN_MS);
 }
 let time=0,wasDay=false;
 function begin(w,state){w.state=state;w.age=0;}
 function orient(w,p){w.heading=heading(p.x-w.x,p.y-w.y,w.heading);}
 function cue(kind,w){sound(kind,at(w));}
 function spawn(s,free){
  for(const radius of fixedHomes?[0]:[0,18,38,62,90,118])for(let i=0;i<(radius?12:1);i++){
   const a=i*Math.PI/6,x=s.x+Math.cos(a)*radius,y=s.y+Math.sin(a)*radius;
   if(!free(x,y,RADIUS,s))continue;
   entities.push({kind:"wolf",id:s.id,x,y,r:RADIUS,home:{x,y},heading:s.heading||"south",
    dead:false,corpseAge:0,hp:MAX_HP,maxHp:MAX_HP,state:"walk",age:0,stride:0,patrol:0,turn:0,
    howlAt:time,injuryAt:0,rest:0,stalled:0,fadeIn:0});
   recoverUntil.delete(s.id);return true;
  }
  recoverUntil.set(s.id,time+5);
  return false;
 }
 function advance(w,p,dt,speed,move){
  const dx=p.x-w.x,dy=p.y-w.y,d=Math.hypot(dx,dy);
  if(d<1.25)return true;
  const step=Math.min(d,speed*dt),base=Math.atan2(dy,dx),x0=w.x,y0=w.y;
  for(const a of [0,w.turn||.75,-(w.turn||.75),1.35,-1.35]){
   move(w,Math.cos(base+a)*step,Math.sin(base+a)*step);
   const moved=Math.hypot(w.x-x0,w.y-y0);
   if(moved>.05){
    w.heading=heading(w.x-x0,w.y-y0,w.heading);
    w.stride=(w.stride+moved/(speed>STALK?36:30))%1;
    return true;
   }
  }
  w.turn=w.turn===.75?-.75:.75;return false;
 }
 function patrol(w,dt,move){
  if(w.rest>0){w.rest-=dt;return;}
  // A repeating, low-speed patrol around a fixed woodland anchor.
  const angle=(w.patrol+1)*1.572,point={x:w.home.x+Math.cos(angle)*44,y:w.home.y+Math.sin(angle)*40};
  if(dist(w,point)<8||w.stalled>1.4){w.patrol++;w.rest=.60+(w.patrol%3)*.32;w.stalled=0;return;}
  if(!advance(w,point,dt,STALK*.66,move))w.stalled+=dt;
  else w.stalled=0;
 }
 function update(dt,p,{day=true,exposed=true,free=()=>true,clear=()=>true,move=(w,dx,dy)=>{w.x+=dx;w.y+=dy;},hurt=()=>{}}={}){
  if(!Number.isFinite(dt)||dt<=0||!p)return;
  dt=Math.min(.09,dt);time+=dt;
  if(!day){
   if(wasDay)entities.length=0;
   wasDay=false;return;
  }
  wasDay=true;
  if(exposed&&habitats.some(s=>dist(p,s)<560)&&ready()){
   for(const s of habitats){
    const d=dist(p,s);
    // Spawn off the player's feet, or use one of the alternate free pivots.
    if(d>560)continue;
    if(entities.some(w=>w.id===s.id)||(waiting[s.id]||0)>now()||(recoverUntil.get(s.id)||0)>time)continue;
    const safe=(x,y,r,home)=>Math.hypot(x-p.x,y-p.y)>72&&free(x,y,r,home);
    spawn(s,safe);
   }
  }
  for(let i=entities.length-1;i>=0;i--){
   const w=entities[i];
   if(w.dead){
    w.corpseAge+=dt;
    if(w.corpseAge>=CORPSE_TIME)entities.splice(i,1);
    continue;
   }
   const gap=dist(w,p);
   if(gap>720){
    // Return the off-camera encounter to its canonical anchor; wounded states need not stay simulated.
    recoverUntil.set(w.id,time+1.5);entities.splice(i,1);continue;
   }
   w.age+=dt;w.fadeIn=Math.min(1,w.fadeIn+dt*5);
   const see=exposed&&gap<HOWL_RANGE+5&&clear(w,p);
   if(see&&gap>APPROACH+18&&w.state==="walk"&&time>=w.howlAt){
    orient(w,p);w.howlAt=time+38;w.howlPlayed=false;begin(w,"howl");
   }
   if(w.state==="howl"){
    if(see&&gap<APPROACH){
     orient(w,p);cue("wolfGrowl",w);begin(w,"alert");
    }else{
     if(!w.howlPlayed&&w.age>=HOWL_CUE_AT){w.howlPlayed=true;cue("wolfHowl",w);}
     if(w.age>=HOWL_TIME+HOWL_CUE_AT)begin(w,"walk");
    }
   }else if(w.state==="walk"){
    if(see&&gap<APPROACH){orient(w,p);cue("wolfGrowl",w);begin(w,"alert");}
    else patrol(w,dt,move);
   }else if(w.state==="alert"){
    if(!exposed||gap>APPROACH+38)begin(w,"return");
    else if(w.age>=ALERT_TIME)begin(w,"run");
   }else if(w.state==="run"){
    if(!exposed||gap>245||dist(w,w.home)>LEASH||w.stalled>1.35){w.stalled=0;begin(w,"return");continue;}
    if(gap<=BITE+3&&see){
     orient(w,p);begin(w,"attack");w.biteUsed=false;cue("wolfAttack",w);
    }else if(!advance(w,p,dt,SPRINT,move))w.stalled+=dt;
    else w.stalled=0;
   }else if(w.state==="attack"){
    if(!w.biteUsed&&w.age>=WINDUP){
     w.biteUsed=true;
     const nx=p.x-w.x,ny=p.y-w.y;
     const face=w.heading==="east"?nx:w.heading==="west"?-nx:w.heading==="south"?ny:-ny;
     if(see&&gap<=BITE&&face>=Math.max(-2,gap*.48))hurt(BITE_DMG,w);
    }
    if(w.age>=ATTACK_TIME)begin(w,"recover");
   }else if(w.state==="recover"){
    if(w.age>=RECOVER_TIME)begin(w,gap<205&&exposed?"run":"return");
   }else if(w.state==="return"){
    if(dist(w,w.home)<11){w.rest=1;w.stalled=0;begin(w,"walk");}
    else if(!advance(w,w.home,dt,STALK,move)){
     w.stalled+=dt;
     if(w.stalled>3){w.rest=1;w.stalled=0;begin(w,"walk");}
    }else w.stalled=0;
   }
  }
 }
 function strike(w,damage,player){
  if(!entities.includes(w)||w.dead||!Number.isFinite(damage)||damage<=0)return null;
  w.hp=Math.max(0,w.hp-damage);
  if(time>=w.injuryAt||w.hp<=0){cue("wolfInjury",w);w.injuryAt=time+.38;}
  const killed=w.hp===0;
  if(killed){
   w.dead=true;w.corpseAge=0;waiting[w.id]=now()+RESPAWN_MS;begin(w,"death");
  }else if(w.state==="walk"||w.state==="return"||w.state==="howl"){
   if(player)orient(w,player);
   begin(w,"alert");
  }
  return {killed};
 }
 function rowAndFrame(w){
  if(w.dead)return ["death",clamp(Math.floor(w.corpseAge*10+1e-8),0,7)];
  if(w.state==="howl")return ["howl",clamp(Math.floor(w.age*8/(HOWL_TIME+HOWL_CUE_AT)),0,7)];
  if(w.state==="attack")return ["attack",clamp(Math.floor(w.age*8/ATTACK_TIME),0,7)];
  if(w.state==="run")return ["run",clamp(Math.floor(w.stride*8),0,7)];
  if(w.state==="walk"||w.state==="return")return ["walk",clamp(Math.floor(w.stride*8),0,7)];
  return ["walk",0];
 }
 function draw(ctx,w){
  let [action,frame]=rowAndFrame(w);
  const howl=action==="howl"&&howlSheet?.complete&&howlSheet.naturalWidth===CELL*8&&howlSheet.naturalHeight===CELL*4;
  if(action==="howl"&&!howl){action="walk";frame=0;}
  const sheet=howl?howlSheet:sheets[w.heading],row=howl?HOWL_ROWS[w.heading]:ROW[action];
  if(!sheet?.complete||sheet.naturalWidth!==CELL*8||w.dead&&w.corpseAge>=CORPSE_TIME)return false;
  const [px,py]=howl?[74,104]:ANCHORS[w.heading][action];
  const footprint=w.heading==="north"||w.heading==="south"?[8.2,4.3]:[13.8,4];
  ctx.save();
  ctx.globalAlpha*=Math.min(w.fadeIn,w.dead?clamp((CORPSE_TIME-w.corpseAge)/1.35,0,1):1);
  ctx.beginPath();ctx.ellipse(w.x,w.y+2,footprint[0],footprint[1],0,0,Math.PI*2);
  ctx.fillStyle="#17191055";ctx.fill();
  ctx.drawImage(sheet,frame*CELL,row*CELL,CELL,CELL,w.x-px*DRAW_SCALE,w.y-py*DRAW_SCALE,CELL*DRAW_SCALE,CELL*DRAW_SCALE);
  ctx.restore();return true;
 }
 return {entities,update,draw,strike,rowAndFrame,cooldowns:()=>({...waiting}),targets:()=>entities.filter(w=>!w.dead)};
}
window.LastShelterWolf=Object.freeze({create,heading,spawns:SPAWNS,maxHp:MAX_HP,respawnMs:RESPAWN_MS});
})();
