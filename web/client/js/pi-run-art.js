/* Reuse the registered full-body sprint cels without switching the regular walk, tool or idle renderer. */
(()=>{
"use strict";
const path="assets/sprites/survivor-motion-registered.webp",width=144,height=140;
let image;
function ready(){
 if(!image){
  image=window.LastShelterAssetLoader?.image?.(path)??new Image();
  if(!image.src){image.decoding="async";image.src=path;}
 }
 return image.complete&&image.naturalWidth===17*width&&image.naturalHeight===8*height;
}
function draw(ctx,p,{heading,gait,phase}){
 if(gait!=="run"||!ready()||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||
 !Number.isInteger(heading)||heading<0||heading>7)return false;
 const step=((phase||0)%1+1)%1;
 const entry=9+Math.floor(8*step);
 ctx.save();ctx.translate(p.x,p.y+5);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(image,entry*width,heading*height,width,height,-36,-60,72,70);
 ctx.restore();return true;
}
window.LastShelterPiRunArt=Object.freeze({ready,draw});
})();
