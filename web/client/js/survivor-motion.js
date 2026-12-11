/* Painted survivor motion. Facing and animation are visual only; gameplay collision stays independent. */
(()=>{
"use strict";
const W=96,H=112,ANCHOR_X=48,ANCHOR_Y=102,SCALE=.54,STEPS=16,COLS=36,TAU=Math.PI*2,SLICE=TAU/8;
const art=new Image();art.decoding="async";art.src="assets/sprites/survivor-movement-v112.webp";
const actors=new WeakMap();
const wrap=n=>((n%1)+1)%1;
const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const direction=(x,y)=>((Math.round(Math.atan2(y,x)/SLICE)%8)+8)%8;
const valid=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.hypot(x,y)>.001;
const smooth=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
function resident(p){
 let a=actors.get(p);
 if(!a){
  a={dir:valid(p.dirX,p.dirY)?direction(p.dirX,p.dirY):2,phase:0,gait:"idle",relax:0,settle:0,fromPhase:0,landing:0,sway:0,breath:0,clock:0};
  actors.set(p,a);
 }
 return a;
}
function step(p,{x=0,y=0,travel=0,gait="idle",dt=0}={}){
 if(!p||typeof p!=="object")return;
 const a=resident(p);
 dt=Math.max(0,Math.min(.07,dt||0));a.clock+=dt;
 if(travel>.035&&(gait==="walk"||gait==="run")&&valid(x,y)){
  const angle=Math.atan2(y,x),offset=angleDelta(angle,a.dir*SLICE);
  const switching=Math.abs(offset)>SLICE*.64;
  if(switching)a.dir=direction(x,y);
  const target=Math.max(-.044,Math.min(.044,-offset*.025))*(gait==="run"?1:.64);
  a.sway=smooth(a.sway,target,17,dt);
  if(a.gait==="idle"&&!a.settle)a.phase=a.landing;
  a.phase=wrap(a.phase+Math.min(travel,22)/(gait==="run"?110:94));
  a.gait=gait;a.relax=0;a.settle=0;
 }else{
  if(valid(p.dirX,p.dirY)&&Math.abs(angleDelta(Math.atan2(p.dirY,p.dirX),a.dir*SLICE))>SLICE*.64)a.dir=direction(p.dirX,p.dirY);
  if(a.gait!=="idle"){
   a.fromPhase=a.phase;
   a.landing=wrap(Math.round((a.phase-.11)*2)/2+.11);
   a.relax=0;a.settle=.115;
  }
  a.gait="idle";a.relax+=dt;a.breath=(a.breath+dt/2.8)%1;
  a.sway=smooth(a.sway,0,19,dt);
  if(a.relax<a.settle){
   const r=Math.min(1,a.relax/a.settle),ease=r*r*(3-2*r);
   a.phase=wrap(a.fromPhase+angleDelta(a.landing*TAU,a.fromPhase*TAU)/TAU*ease);
  }else{a.settle=0;a.phase=a.landing;}
 }
}
function sample(p,options={}){
 const a=resident(p),stationary=options.stationary;
 const physical=valid(p.dirX,p.dirY)?direction(p.dirX,p.dirY):a.dir;
 const dir=stationary||options.look||(!a.clock&&!a.settle)?physical:a.dir;
 const gait=stationary?"idle":a.gait;
 // Make the final frames between decelerating strides and the idle stance visible.
 const settling=!stationary&&gait==="idle"&&a.settle>0&&a.relax<a.settle*.88;
 const index=Math.min(STEPS-1,Math.floor(wrap(a.phase)*STEPS));
 const col=gait==="run"?4+STEPS+index:gait==="walk"||settling?4+index:Math.min(3,Math.floor(a.breath*4));
 return {dir,col,gait,phase:a.phase,sway:stationary?0:a.sway};
}
function ready(){return !!art.complete&&art.naturalWidth===W*COLS&&art.naturalHeight===H*8;}
function draw(ctx,p,options={}){
 if(!ready()||!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false;
 // Old save positions and photo-mode callers can still request a fixed pose.
 const q=sample(p,options),s=SCALE;
 ctx.save();ctx.translate(p.x,p.y+5);if(q.sway&&ctx.transform)ctx.transform(1,0,q.sway,1,0,0);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(art,q.col*W,q.dir*H,W,H,-ANCHOR_X*s,-ANCHOR_Y*s,W*s,H*s);ctx.restore();
 return true;
}
window.LastShelterSurvivorMotion=Object.freeze({step,sample,draw,ready,direction});
})();
