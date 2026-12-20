/* Main survivor: two grounded, eight-direction painted firing sequences. */
(() => {
 'use strict';
 const CELL_W=144,CELL_H=128,ANCHOR_X=72,ANCHOR_Y=112,SCALE=.54,FRAMES=7;
 const profiles={
  pistol:{
   duration:.239,beats:[.026,.058,.094,.129,.162,.202],
   tips:[[33.01,-62.01],[25.25,-47.49],[0.67,-39.77],[-25.25,-47.49],[-33.01,-62.01],[-22.3,-90.42],[1.24,-95.49],[22.3,-90.42]]
  },
  rifle:{
   duration:.282,beats:[.03,.067,.111,.151,.193,.231],
   tips:[[43.49,-63.52],[34.66,-37.92],[0.13,-28.2],[-34.66,-37.92],[-43.49,-63.52],[-27.6,-89.88],[3.51,-97.45],[27.6,-89.88]]
  }
 };
 for(const [type,p] of Object.entries(profiles)){
  const image=new Image();
  p.image=image;
  p.ready=false;
  image.decoding='async';
  image.onload=()=>{p.ready=image.naturalWidth===CELL_W*FRAMES&&image.naturalHeight===CELL_H*8};
  image.src=`assets/sprites/survivor-${type}-v40.webp`;
 }
 const profile=weapon=>Object.hasOwn(profiles,weapon??'rifle')?profiles[weapon??'rifle']:null;
 const fitted=(weapon,normalized)=>window.LastShelterSurvivorMetrics?.size(weapon,SCALE,normalized)??SCALE;
 const direction=(dx,dy)=>(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
 const goodDirection=(dx,dy)=>Number.isFinite(dx)&&Number.isFinite(dy)&&Math.hypot(dx,dy)>=1e-5;
 // Offset from the survivor's logical center. Height inherited from the
 // displayed sprite's foot (y+5), never the projectile collision origin.
 function muzzle(dx,dy,weapon='rifle',normalized=false){
  const p=profile(weapon);
  if(!p||!goodDirection(dx,dy))return null;
  const [x,y]=p.tips[direction(dx,dy)];
  const s=fitted(weapon,normalized);
  return {x:x*s,y:5+y*s};
 }
 function durationFor(weapon){return profile(weapon)?.duration??0;}
 function draw(ctx,p,{dx,dy,elapsed,weapon='rifle',normalized=false}={}){
  const art=profile(weapon);
  if(!art?.ready||!Number.isFinite(elapsed)||elapsed<0||elapsed>=art.duration||
     !goodDirection(dx,dy)||!Number.isFinite(p?.x)||!Number.isFinite(p?.y))return false;
  let col=0;
  while(col<art.beats.length&&elapsed>=art.beats[col])col++;
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  const s=fitted(weapon,normalized);
  ctx.drawImage(art.image,col*CELL_W,direction(dx,dy)*CELL_H,CELL_W,CELL_H,
    p.x-ANCHOR_X*s,p.y+5-ANCHOR_Y*s,CELL_W*s,CELL_H*s);
  return true;
 }
 window.LastShelterSurvivorFire=Object.freeze({draw,muzzle,durationFor,duration:profiles.rifle.duration});
})();
