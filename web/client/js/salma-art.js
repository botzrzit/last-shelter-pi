/* Salma's dedicated injury atlas: one world-foot pivot, eight facing rows. */
(()=>{
"use strict";
const W=112,H=124,C=12,AX=56,AY=108,SCALE=.57;
const motion=[.165,.145,.1,.085,.095,.105,.12,.185];
const cumulative=motion.map((_,i)=>motion.slice(0,i+1).reduce((sum,t)=>sum+t,0));
const clip=cumulative.at(-1);
const stride=31,angle=Math.PI/4,state=new WeakMap();
let img;
function preload(){
 if(!img&&typeof Image!=="undefined"){img=new Image();img.decoding="async";img.src="assets/crew/salma-injury-atlas.webp";}
 return img;
}
const loaded=()=>!!img?.complete&&img.naturalWidth===W*C&&img.naturalHeight===H*8;
function facing(dx,dy,previous){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<.01)return previous??2;
 const a=Math.atan2(dy,dx);
 if(Number.isInteger(previous)&&Math.abs(Math.atan2(Math.sin(a-previous*angle),Math.cos(a-previous*angle)))<angle*.63)return previous;
 return (Math.round(a/angle)+8)%8;
}
function select(p,{pose,dx,dy,time,dist,reducedMotion=false}={}){
 const t=Number.isFinite(time)?time:0;
 const prev=state.get(p),a=prev??{t,phase:0,scene:t};
 const row=facing(dx,dy,a.row);
 if(a.pose!==pose||t<a.t||t-a.t>450){a.t=t;a.phase=0;a.scene=t;}
 let col;
 if(pose==="limp"){
  // When actual travel is supplied, use distance rather than wall time:
  // the injured leg never treads in place against a collision.
  a.phase=(a.phase+(Number.isFinite(dist)?Math.min(10,Math.max(0,dist))/stride*clip:(t-a.t)/1000))%clip;
  col=4+Math.max(0,cumulative.findIndex(end=>a.phase<end));
 }else if(pose==="seated")col=reducedMotion?0:Math.floor((t-a.scene)/760)%2;
 else col=2+(reducedMotion?0:Math.floor((t-a.scene)/690)%2);
 Object.assign(a,{row,t,pose});state.set(p,a);
 return {row,col};
}
function draw(ctx,p,options={}){
 if(!ctx||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return false;
 preload();if(!loaded())return false;
 const {row,col}=select(p,{time:typeof performance==="undefined"?0:performance.now(),...options});
 const scale=Number.isFinite(options.scale)&&options.scale>0?options.scale:SCALE;
 ctx.save();
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(img,col*W,row*H,W,H,p.x-AX*scale,p.y+4-AY*scale,W*scale,H*scale);
 ctx.restore();return true;
}
window.LastShelterSalmaArt=Object.freeze({preload,loaded,draw,select,facing});
})();
