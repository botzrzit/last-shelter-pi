/* Painted whole-body sprites; feet share one world anchor across all states. */
(()=>{
"use strict";
const CW=120,CH=124,AX=60,AY=110,ROWS=23,UNIT=.54,BASE=.54;
const path="assets/crew/karima-v115.webp";
const sets=Object.freeze({walk:1,run:5,watch:9,gate:10,rifle:11,pistol:15,bow:19});
const durations=Object.freeze({bow:.72,pistol:.24,rifle:.34,gate:.34});
const aimTips=Object.freeze({
 bow:[[112,83],[112,61],[178,73],[46,74]],
 pistol:[[112,77],[112,60],[177,64],[45,65]],
 rifle:[[112,71],[112,60],[207,58],[18,59]]
});
let art;
const modern=new Map(),modes=Object.freeze({walk:[5,4],run:[4,4],work:[4,2]});
function modernAsset(kind){
 if(!modes[kind])return null;
 let a=modern.get(kind);
 if(!a){const path="assets/crew/karima-classic-"+kind+".webp";
  a=window.LastShelterAssetLoader?.image(path)??Object.assign(new Image(),{decoding:"async",src:path});modern.set(kind,a);}
 return a;
}
function drawClassic(ctx,p,input){
 const {action="idle",dx=0,dy=1,elapsed=0,time=0}=input;
 const kind=action==="alert"||action==="gate"?"work":action==="run"?"run":"walk";
 const img=modernAsset(kind),[cols,rows]=modes[kind];
 if(!img?.complete||img.naturalWidth!==128*cols||img.naturalHeight!==128*rows)return false;
 let r=row(dx,dy),col=0;
 if(kind==="work"){
  r=action==="alert"&&elapsed>=.26?0:1;
  col=action==="alert"?(elapsed<.26?1:elapsed<.43?0:elapsed<1.25?1:elapsed<2.1?2:3):Math.min(3,Math.floor(Math.max(0,elapsed)/durations.gate*4));
 }else if(action==="walk"||action==="run")col=moveFrame(p,action,time)+(action==="walk"?1:0);
 const ratio=(input.scale??BASE)/BASE,s=.44*ratio,flip=kind==="work"&&dx<0;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(flip){ctx.translate(p.x,p.y);ctx.scale(-1,1);}
 ctx.drawImage(img,col*128,r*128,128,128,(flip?0:p.x)-64*s,(flip?0:p.y)+5*ratio-117*s,128*s,128*s);
 ctx.restore();
 return true;
}
const phases=new WeakMap();
function preload(){
 for(const key of Object.keys(modes))modernAsset(key);
 if(!art){art=new Image();art.decoding="async";art.src=path;}
 return art;
}
function ready(){
 const a=preload();
 return !!a.complete&&a.naturalWidth===CW*4&&a.naturalHeight===CH*ROWS;
}
function row(dx,dy){
 return Math.abs(dx)>Math.abs(dy)?(dx<0?3:2):(dy<0?1:0);
}
function moveFrame(p,action,time){
 const interval=action==="run"?118:192;
 const old=phases.get(p);
 const step=old&&old.action===action&&time>=old.at&&time-old.at<=330?old.step+(time-old.at)/interval:0;
 phases.set(p,{action,at:time,step:step%4});return Math.floor(step+1e-7)%4;
}
function pose(p,{action="idle",dx=0,dy=1,elapsed=0,time=0,carry=false}={}){
 const d=row(dx,dy);
 if(action==="idle"||action==="rest")return [0,d];
 if(action==="watch")return [0,d];
 if(action==="alert")return [sets.watch,elapsed<.35?0:elapsed<1.25?1:elapsed<2.1?2:3];
 if(action==="gate")return [sets.gate,Math.min(3,Math.floor(Math.max(0,elapsed)/durations.gate*4))];
 if(action==="walk"||action==="run")return [sets[action]+d,moveFrame(p,action,time)];
 if(!(action==="bow"||action==="rifle"||action==="pistol"))return null;
 const duration=durations[action];
 if(!carry&&(elapsed<0||elapsed>=duration))return null;
 let f=0;
 if(!carry){
  if(action==="bow")f=elapsed<.058?0:elapsed<.17?1:elapsed<.34?2:elapsed<.53?3:0;
  else{
   const t=elapsed/duration;
   f=t<.12?0:t<.32?1:t<.66?2:3;
  }
 }
 return [sets[action]+d,f];
}
function tip(action,dx,dy,scale=BASE){
 const a=aimTips[action]?.[row(dx,dy)];
 if(!a||!Number.isFinite(scale)||scale<=0||!ready())return null;
 const s=UNIT*(scale/BASE)/2;
 return {x:(a[0]-112)*s,y:5*scale/BASE+(a[1]-222)*s};
}
function draw(ctx,p,input={}){
 const ratio=(input.scale??BASE)/BASE;
 if(!ctx?.drawImage||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!(ratio>0))return false;
 if(!["bow","pistol","rifle"].includes(input.action)&&drawClassic(ctx,p,input))return true;
 if(!ready())return false;
 const cell=pose(p,input);if(!cell)return false;
 const [r,i]=cell,s=UNIT*ratio;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(input.action==="alert"&&input.dx<0){
  ctx.translate(p.x,p.y);ctx.scale(-1,1);
  ctx.drawImage(art,i*CW,r*CH,CW,CH,-AX*s,5*ratio-AY*s,CW*s,CH*s);
 }else ctx.drawImage(art,i*CW,r*CH,CW,CH,p.x-AX*s,p.y+5*ratio-AY*s,CW*s,CH*s);
 ctx.restore();return true;
}
window.LastShelterKarimaArt=Object.freeze({draw,tip,row,ready,preload,path,scale:UNIT});
})();
