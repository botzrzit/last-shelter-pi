/* Single painted whole-body cells for Samer. Work poses are one-shots, never loops. */
(()=>{
"use strict";
const W=120,H=124,AX=60,AY=110,S=.52,ROWS=11;
const path="assets/crew/samer-v117.webp";
const lengths=Object.freeze({hammer:1.12,inspect:1.46});
const strides=new WeakMap();
let image;
function preload(){
 if(!image){image=new Image();image.decoding="async";image.src=path;}
 return image;
}
function ready(){const a=preload();return !!a.complete&&a.naturalWidth===4*W&&a.naturalHeight===ROWS*H;}
function direction(dx,dy){return Math.abs(dx)>Math.abs(dy)?(dx<0?3:2):(dy<0?1:0);}
function frame(p,{action="idle",dx=0,dy=1,time=0,speed=0,elapsed=0}={}){
 const d=direction(dx,dy);
 if(action==="walk"||action==="run"){
  const a=strides.get(p),moving=a&&a.action===action&&time>=a.time&&time-a.time<400;
  const interval=(action==="run"?114:177)*Math.max(.85,Math.min(1.3,(action==="run"?78:51)/(speed||51)));
  const pos=moving?(a.pos+(time-a.time)/interval)%4:0;
  strides.set(p,{action,time,pos});return [(action==="run"?5:1)+d,Math.floor(pos),false];
 }
 strides.delete(p);
 if(lengths[action]&&elapsed>=0&&elapsed<lengths[action]){
  const phases=action==="hammer"?[0,.20,.48,.86]:[0,.22,.54,1.10];
  return [action==="hammer"?9:10,phases.findLastIndex(t=>elapsed>=t),dx<0];
 }
 return [0,d,false];
}
function draw(ctx,p,input={}){
 if(!ctx?.drawImage||!p||![p.x,p.y].every(Number.isFinite)||!ready())return false;
 const [row,col,left]=frame(p,input);
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(left&&ctx.translate&&ctx.scale){
  ctx.translate(p.x,p.y);ctx.scale(-1,1);ctx.drawImage(image,col*W,row*H,W,H,-AX*S,5-AY*S,W*S,H*S);
 }else ctx.drawImage(image,col*W,row*H,W,H,p.x-AX*S,p.y+5-AY*S,W*S,H*S);
 ctx.restore();return true;
}
window.LastShelterSamerArt=Object.freeze({draw,path,ready,preload,lengths,frame,scale:S});
})();
