/* Whole-body artwork for the medic and scout; one shared foot anchor and no layered limbs. */
(()=>{
"use strict";
const W=120,H=124,AX=60,AY=110,ROWS=11,S=.52;
const specs=Object.freeze({
 medic:Object.freeze({path:"assets/crew/neda-v120.webp",actions:Object.freeze({
  treat:[9,1.44,[0,.22,.56,1.04]],kit:[10,1.36,[0,.20,.52,.99]]
 })}),
 scout:Object.freeze({path:"assets/crew/younes-v120.webp",actions:Object.freeze({
  scan:[9,1.52,[0,.24,.62,1.13]],salvage:[10,1.38,[0,.20,.49,.96]]
 })})
});
const images=new Map(),states=new WeakMap();
function preload(id){
 const spec=specs[id];if(!spec)return null;
 if(!images.has(id)){const a=new Image();a.decoding="async";a.src=spec.path;images.set(id,a);}
 return images.get(id);
}
function ready(id){const a=preload(id);return !!a?.complete&&a.naturalWidth===4*W&&a.naturalHeight===ROWS*H;}
function heading(dx,dy,old=0){
 const [x,y]=[dx,dy].map(n=>Number.isFinite(n)?n:0);
 if(Math.hypot(x,y)<.002)return old;
 const east=x<0?3:2,north=y<0?1:0;
 if(x&&y&&Math.abs(x)/Math.abs(y)>.84&&Math.abs(x)/Math.abs(y)<1.19&&(old===east||old===north))return old;
 return Math.abs(x)>Math.abs(y)?east:north;
}
function frame(id,p,{action="idle",dx=0,dy=1,time=0,speed=0,elapsed=0}={}){
 if(!specs[id]||!p)return null;
 const a=states.get(p),t=Number.isFinite(time)?time:0,d=heading(dx,dy,a?.id===id?a.dir:0);
 const s=(a?.id===id&&t>=a.t&&t-a.t<420)?a:null;
 if(action==="walk"||action==="run"){
  const running=action==="run",nominal=running?78:51;
  const pace=Math.max(.70,Math.min(1.35,(Number.isFinite(speed)&&speed>0?speed:nominal)/nominal));
  const phase=s?.moving?(s.phase+(t-s.t)*pace/(running?108:160))%4:0;
  states.set(p,{id,dir:d,t,moving:true,phase});return [(running?5:1)+d,Math.floor(phase),false];
 }
 states.set(p,{id,dir:d,t,moving:false,phase:0});
 const gesture=specs[id].actions[action];
 if(gesture&&Number.isFinite(elapsed)&&elapsed>=0&&elapsed<gesture[1]){
  let col=0;for(let i=1;i<gesture[2].length;i++)if(elapsed>=gesture[2][i])col=i;
  return [gesture[0],col,dx<0];
 }
 return [0,d,false];
}
function draw(ctx,id,p,input={}){
 if(!ctx?.drawImage||!p||![p.x,p.y].every(Number.isFinite)||!ready(id))return false;
 const [row,col,left]=frame(id,p,input),image=images.get(id);
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(left&&ctx.translate&&ctx.scale){ctx.translate(p.x,p.y);ctx.scale(-1,1);ctx.drawImage(image,col*W,row*H,W,H,-AX*S,5-AY*S,W*S,H*S);}
 else ctx.drawImage(image,col*W,row*H,W,H,p.x-AX*S,p.y+5-AY*S,W*S,H*S);
 ctx.restore();return true;
}
window.LastShelterSpecialistArt=Object.freeze({draw,ready,preload,frame,specs,scale:S});
})();
