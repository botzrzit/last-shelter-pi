/* Native building-action sheet, calibrated to the survivor's locomotive scale. */
(() => {
 'use strict';
 const FRAME_W=136, FRAME_H=116;
 // The painted character (excluding tools and planks) is ~73 source px tall.
 // Locomotion's 85 px silhouette drawn at .54 yields the same ~46 world px.
 const SCALE=.628;
 const HEEL_X=[
  [55,55,56,55,54,54,54,56,55],
  [56,56,55,53,54,54,54,51],
  [55,54,55,55,54,54,54,54]
 ];
 // Track the character's soles, not the bottom of a plank or the hammer.
 const HEEL_Y=[
  [79,79,80,79,80,80,78,81,79],
  [77,75,75,81,81,81,81,83],
  [78,80,78,78,76,77,77,77]
 ];
 const image=new Image();
 let ready=false;
 image.onload=()=>{ready=image.naturalWidth===FRAME_W*9&&image.naturalHeight===FRAME_H*3};
 image.src='assets/sprites/player_build.png';
 function draw(ctx,p,{row,frame,angle,normalized=false}={}){
  if(!ready||!Number.isInteger(row)||!Number.isInteger(frame)||!HEEL_X[row]?.[frame]||!Number.isFinite(angle))return false;
  // The source is painted at a fixed elevated angle. Mirror for a job on the
  // left instead of rotating the head underground for a job to the north.
  const flip=Math.cos(angle)<-1e-6;
  ctx.save();
  ctx.translate(p.x,p.y+5);
  if(flip)ctx.scale(-1,1);
  ctx.imageSmoothingEnabled=true;
  ctx.imageSmoothingQuality='high';
  const fallback=window.LastShelterSurvivorMetrics?.size("build",SCALE,normalized)??SCALE;
  const x=HEEL_X[row][frame],y=HEEL_Y[row][frame];
  const fit=normalized&&window.LastShelterSurvivorRegistered?.fit("build",row,frame,x,y,fallback);
  const s=fit?.s??fallback;
  ctx.drawImage(image,frame*FRAME_W,row*FRAME_H,FRAME_W,FRAME_H,
   -(fit?.x??x)*s,-(fit?.y??y)*s,FRAME_W*s,FRAME_H*s);
  ctx.restore();
  return true;
 }
 window.LastShelterSurvivorBuild=Object.freeze({draw});
})();
