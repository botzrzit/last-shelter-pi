/* Single painted whole-body cells for Samer. Work poses are one-shots, never loops. */
(()=>{
"use strict";
const W=120,H=124,AX=60,AY=110,S=.52,ROWS=11;
const path="assets/crew/samer-v117.webp";
const lengths=Object.freeze({hammer:1.12,inspect:1.46});
const strides=new WeakMap();
const classicArt=Object.freeze({
 walk:{file:"samer-classic-walk.webp",cols:5,rows:4},
 run:{file:"samer-classic-run.webp",cols:4,rows:4},
 work:{file:"samer-classic-work.webp",cols:4,rows:2}
});
const classicSheets=new Map(), C=128, CX=64, CY=117, CS=.44;
function classicImage(kind){
 let a=classicSheets.get(kind);
 if(!a){
  const path="assets/crew/"+classicArt[kind].file;
  a=window.LastShelterAssetLoader?.image(path)??Object.assign(new Image(),{decoding:"async",src:path});
  classicSheets.set(kind,a);
 }
 return a;
}
const useClassic=(kind,a)=>a.complete&&a.naturalWidth===classicArt[kind].cols*C&&a.naturalHeight===classicArt[kind].rows*C;

let image;
function preload(){
 for(const kind of Object.keys(classicArt))classicImage(kind);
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
 if(!ctx?.drawImage||!p||![p.x,p.y].every(Number.isFinite))return false;
 const [row,col,left]=frame(p,input);
 // The original duty schedule still chooses the frame. A stopped actor gets a
 // fixed whole-body pose, never an idle hammer or plan loop.
 const kind=row>=9?"work":row>=5?"run":"walk",a=classicImage(kind);
 if(useClassic(kind,a)){
  const r=row===0?col:row>=9?row-9:row>=5?row-5:row-1;
  const c=row===0?0:row>=5?col:col+1;
  ctx.save();ctx.translate(p.x,p.y+5);if(left)ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(a,c*C,r*C,C,C,-CX*CS,-CY*CS,C*CS,C*CS);ctx.restore();return true;
 }
 if(!ready())return false;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(left&&ctx.translate&&ctx.scale){
  ctx.translate(p.x,p.y);ctx.scale(-1,1);ctx.drawImage(image,col*W,row*H,W,H,-AX*S,5-AY*S,W*S,H*S);
 }else ctx.drawImage(image,col*W,row*H,W,H,p.x-AX*S,p.y+5-AY*S,W*S,H*S);
 ctx.restore();return true;
}
window.LastShelterSamerArt=Object.freeze({draw,path,ready,preload,lengths,frame,scale:S});
})();
