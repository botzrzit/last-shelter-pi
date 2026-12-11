/* Lightweight, fixed-size bearing drawn in screen coordinates. */
(()=>{
"use strict";
function position(player,target,frame){
 if(!player||!target||!frame)return null;
 const {camera,scale,width,height}=frame;
 if(!camera||![player.x,player.y,target.x,target.y,camera.x,camera.y,scale,width,height].every(Number.isFinite)||scale<=0||width<60||height<60)return null;
 const dx=target.x-player.x,dy=target.y-player.y,d=Math.hypot(dx,dy);
 if(d<=Math.max(29,Math.min(46,Number(target.r)||29)))return null;
 const angle=Math.atan2(dy,dx),margin=14;
 const radius=Math.min(44,Math.max(33,32*scale));
 const bound=(v,max)=>Math.max(margin,Math.min(max-margin,v));
 return {angle,x:bound((player.x-camera.x)*scale+Math.cos(angle)*radius,width),
  y:bound((player.y-camera.y-24)*scale+Math.sin(angle)*radius,height)};
}
function draw(ctx,player,target,frame){
 const p=position(player,target,frame);
 if(!p||!ctx)return false;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);
 ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-5.5);ctx.lineTo(-2.5,0);ctx.lineTo(-5,5.5);ctx.closePath();
 ctx.strokeStyle="#211a14";ctx.lineWidth=3.2;ctx.lineJoin="round";ctx.stroke();
 ctx.fillStyle="#ffe29a";ctx.fill();
 ctx.restore();
 return true;
}
window.LastShelterPiWayfinder=Object.freeze({position,draw});
})();
