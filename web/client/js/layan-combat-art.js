/* Painted full-body poses for Layan; the bow/axe, grip and limbs belong to each frame. */
(()=>{
"use strict";
const W=144,H=136,AX=72,SCALE=.52,BOW_TIME=.72,RELEASE=.34;
const sheet=Object.freeze({
 bow:Object.freeze({url:"assets/crew/layan-bow-v123.webp",anchorY:119}),
 axe:Object.freeze({url:"assets/crew/layan-axe-v123.webp",anchorY:120})
});
const assets=new Map();
// Local sprite coordinates of the visible arrow head when the pose is fully drawn.
// Measured in the painted release cells, with a small forward visual lead.
const launch=Object.freeze([[77,55],[72,36],[106,51],[38,53]].map(Object.freeze));
function preload(tool){
 const info=sheet[tool];if(!info)return null;
 if(!assets.has(tool)){
  const im=new Image();im.decoding="async";im.src=info.url;assets.set(tool,im);
 }
 return assets.get(tool);
}
function ready(tool){const a=preload(tool);return !!a?.complete&&a.naturalWidth===W*5&&a.naturalHeight===H*4;}
function row(dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<1e-5)return null;
 return Math.abs(dx)>Math.abs(dy)?(dx>0?2:3):(dy>0?0:1);
}
function bowCell(elapsed,carry){
 if(carry)return 0;
 if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=BOW_TIME)return -1;
 if(elapsed<.058)return 0;
 if(elapsed<.17)return 1;
 if(elapsed<RELEASE)return 2;
 return elapsed<.50?3:4;
}
function axeCell(elapsed,impact=.43,total=.78){
 if(![elapsed,impact,total].every(Number.isFinite)||elapsed<0||elapsed>=total||impact<=0||impact>=total)return -1;
 if(elapsed<impact*.13)return 0;
 if(elapsed<impact*.63)return 1;
 if(elapsed<impact)return 2;
 return elapsed<impact+(total-impact)*.32?3:4;
}
function scaleIsValid(scale){return Number.isFinite(scale)&&scale>0;}
function bowTip(dx,dy,scale=SCALE){
 const r=row(dx,dy);if(r==null||!scaleIsValid(scale))return null;
 const [x,y]=launch[r];
 return {x:(x-AX)*scale,y:5*scale/SCALE+(y-sheet.bow.anchorY)*scale};
}
function paint(ctx,tool,p,r,c,scale){
 if(!ctx?.drawImage||r==null||c<0||!scaleIsValid(scale)||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!ready(tool))return false;
 const ay=sheet[tool].anchorY;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(assets.get(tool),c*W,r*H,W,H,p.x-AX*scale,p.y+5*scale/SCALE-ay*scale,W*scale,H*scale);
 ctx.restore();return true;
}
function drawBow(ctx,p,{dx=0,dy=1,elapsed=0,scale=SCALE,carry=false,projectile}={}){
 const r=row(dx,dy),c=bowCell(elapsed,carry);
 if(!paint(ctx,"bow",p,r,c,scale))return false;
 // Only the arrow is an overlay; do not synthesize shoulders, hands or the bow.
 // The north-facing shaft is foreshortened and occluded behind her head.
 if(c===2&&r!==1&&typeof projectile==="function"){
  const tip=bowTip(dx,dy,scale),angle=Math.atan2(dy*.46,dx);
  projectile(ctx,p.x+tip.x,p.y+tip.y,angle,{length:(r<2?8.9:18)*scale/SCALE});
 }
 return true;
}
function drawAxe(ctx,p,{dx=0,dy=1,elapsed=0,scale=SCALE,impact=.43,total=.78}={}){
 return paint(ctx,"axe",p,row(dx,dy),axeCell(elapsed,impact,total),scale);
}
window.LastShelterLayanCombatArt=Object.freeze({preload,ready,drawBow,drawAxe,bowTip,row,bowCell,axeCell,scale:SCALE,paths:sheet});
})();
