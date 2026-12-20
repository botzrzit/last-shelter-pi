/* Complete painted combat animation; directions and timing are visual only. */
(()=>{
"use strict";
const W=144,H=136,AX=72,AY=120,SCALE=.52;
const url="assets/sprites/survivor-axe-v127.webp";
let image;
function preload(){
 if(!image){image=new Image();image.decoding="async";image.src=url;}
 return image;
}
function ready(){const a=preload();return a.complete&&a.naturalWidth===W*5&&a.naturalHeight===H*4;}
function row(dx,dy){
 if(![dx,dy].every(Number.isFinite)||Math.hypot(dx,dy)<1e-5)return -1;
 return Math.abs(dx)>Math.abs(dy)?(dx>0?2:3):(dy>0?0:1);
}
function cell(elapsed,impact=.43,total=.78){
 if(![elapsed,impact,total].every(Number.isFinite)||elapsed<0||elapsed>=total||impact<=0||impact>=total)return -1;
 if(elapsed<impact*.13)return 0;
 if(elapsed<impact*.65)return 1;
 if(elapsed<impact)return 2;
 return elapsed<impact+(total-impact)*.32?3:4;
}
function draw(ctx,p,{dx=0,dy=1,elapsed=0,scale=SCALE,impact=.43,total=.78,normalized=false}={}){
 const r=row(dx,dy),c=cell(elapsed,impact,total);
 if(!ctx?.drawImage||r<0||c<0||![p?.x,p?.y,scale].every(Number.isFinite)||scale<=0||!ready())return false;
 const s=window.LastShelterSurvivorMetrics?.size("axeFallback",scale,normalized)??scale;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(image,c*W,r*H,W,H,p.x-AX*s,p.y+(normalized?5-AY*s:(5/SCALE-AY)*s),W*s,H*s);
 ctx.restore();return true;
}
window.LastShelterSurvivorAxeArt=Object.freeze({preload,ready,row,cell,draw,scale:SCALE,url});
})();
