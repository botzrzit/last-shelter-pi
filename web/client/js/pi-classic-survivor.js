/* Pi survivor: paint complete original body cells at an anchored world position. */
(()=>{
"use strict";
const sprite=(file,w,h,cols,rows)=>{
 const path="assets/sprites/"+file;
 let image;
 const get=()=>window.LastShelterAssetLoader?.image(path)??(image??=Object.assign(new Image(),{decoding:"async",src:path}));
 return {get image(){return get();},w,h,ready:()=>{const img=get();return img.complete&&img.naturalWidth===w*cols&&img.naturalHeight===h*rows;}};
};
const idle=sprite("player_idle.png",95,114,9,2);
const front=sprite("player.png",95,129,8,1);
const rear=sprite("survivor-classic-rear-walk.webp",128,128,4,2);
const directional=sprite("player_walk_directions.webp",96,120,8,3);
const melee=sprite("survivor-classic-axe.webp",160,160,5,4);
const heelX=[[47,49,49,50,49,49,49,49],[47,49,48,46,48,49,49,48],[45,46,48,48,48,48,50,48],[47,47,47,47,47,47,47,47]];
const heelY=[[112,110,112,103,97,108,107,110],[111,107,109,112,108,100,101,111],[104,105,105,112,111,108,103,105],[119,118,112,120,117,122,115,119]];
const scale=[.46,.46,.46,.44];
const still=[0,0,0,0];
const ready=()=>idle.ready()&&front.ready()&&directional.ready();
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
function rowFor(dx,dy){return Math.abs(dx)>Math.abs(dy)?(dx>0?0:1):dy<0?2:3}
function cell(ctx,p,a,col,row,ax,ay,s,flip=false){
 ctx.save();ctx.translate(p.x,p.y+5);if(flip)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(a.image,col*a.w,row*a.h,a.w,a.h,-ax*s,-ay*s,a.w*s,a.h*s);
 ctx.restore();return true;
}
function pose(p,row,gait,phase=0){
 row=Number.isInteger(row)&&row>=0&&row<4?row:rowFor(p.dirX||0,p.dirY||1);
 if(gait==="idle")return {row,column:still[row],idle:true};
 return {row,column:Math.floor(((phase%1+1)%1)*8),idle:false};
}
function draw(ctx,p,{row,gait="idle",phase=0}={}){
 if(!ready()||!valid(p))return false;
 const q=pose(p,row,gait,phase),i=q.column,r=q.row;
 if(q.idle&&r===3)return cell(ctx,p,idle,0,0,47,107,.46);
 if(r===2&&rear.ready()){
  // The rear art matches the front's world scale. Foot point stays pinned while turning.
  const j=q.idle?3:i;
  return cell(ctx,p,rear,j%4,Math.floor(j/4),64,117,scale[3]);
 }
 return cell(ctx,p,r===3?front:directional,i,r===3?0:r,heelX[r][i],heelY[r][i],scale[r]);
}
function axeFrame(elapsed,impact,total){
 if(elapsed<impact*.40)return 0;
 if(elapsed<impact)return 1;
 if(elapsed<impact+(total-impact)*.30)return 2;
 if(elapsed<impact+(total-impact)*.72)return 3;
 return 4;
}
function drawAxe(ctx,p,{dx,dy,elapsed,impact,total,scale=.46}){
 if(!melee.ready()||!valid(p))return false;
 return cell(ctx,p,melee,axeFrame(elapsed,impact,total),rowFor(dx,dy),80,143,scale);
}
window.LastShelterClassicFrames=Object.freeze({draw,pose,ready,drawAxe,axeFrame,axeReady:melee.ready});
})();
