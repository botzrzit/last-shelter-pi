/* Dedicated four-heading full-body sprint sheets; no reuse of walk or legacy run cells. */
(()=>{
"use strict";
const W=240,H=218;
const files=["east","south","west","north"].map(dir=>"assets/sprites/survivor-sprint-"+dir+"-v254.webp");
const images=new Map();
function sprite(i){
 const path=files[i];
 if(!images.has(i)){
  const im=window.LastShelterAssetLoader?.image?.(path)??new Image();
  if(!im.src){im.decoding="async";im.src=path;}
  images.set(i,im);
 }
 return images.get(i);
}
const loaded=im=>im.complete&&im.naturalWidth===W*4&&im.naturalHeight===H*2;
function ready(){return files.map((_,i)=>sprite(i)).every(loaded);}
function draw(ctx,p,{heading,gait,phase}){
 if(gait!=="run"||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!Number.isInteger(heading)||heading<0||heading>7)return false;
 const im=sprite(Math.round(heading/2)%4);
 if(!loaded(im))return false;
 const normalized=((Number.isFinite(phase)?phase:0)%1+1)%1;
 const frame=Math.floor(8*normalized);
 ctx.save();ctx.translate(p.x,p.y+5);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(im,(frame%4)*W,Math.floor(frame/4)*H,W,H,-60,-84.5,120,109);
 ctx.restore();return true;
}
window.LastShelterPiRunArt=Object.freeze({ready,draw});
})();
