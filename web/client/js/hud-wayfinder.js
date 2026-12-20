/* Lightweight, fixed-size bearing drawn in screen coordinates. */
(()=>{
"use strict";
function remainingSteps(player,target){
 if(!player||!target||![player.x,player.y,target.x,target.y].every(Number.isFinite))return null;
 const distance=Math.hypot(target.x-player.x,target.y-player.y);
 if(!Number.isFinite(distance)||distance<=Math.max(29,Math.min(46,Number(target.r)||29)))return null;
 return Math.round(distance);
}
let numberLanguage,numberFormat;
function formatSteps(steps,language){
 if(numberLanguage!==language||!numberFormat){
  try{numberFormat=new Intl.NumberFormat(language==="ar"?"ar-u-nu-arab":language,{maximumFractionDigits:0});}
  catch{numberFormat=new Intl.NumberFormat("en",{maximumFractionDigits:0});}
  numberLanguage=language;
 }
 return numberFormat.format(steps);
}
function position(player,target,frame){
 if(!player||!target||!frame)return null;
 const {camera,scale,width,height}=frame;
 if(!camera||![player.x,player.y,target.x,target.y,camera.x,camera.y,scale,width,height].every(Number.isFinite)||scale<=0||width<60||height<60)return null;
 const steps=remainingSteps(player,target);
 if(steps===null)return null;
 const dx=target.x-player.x,dy=target.y-player.y;
 const angle=Math.atan2(dy,dx),margin=14;
 const radius=Math.min(44,Math.max(33,32*scale));
 const bound=(v,max)=>Math.max(margin,Math.min(max-margin,v));
 return {angle,steps,x:bound((player.x-camera.x)*scale+Math.cos(angle)*radius,width),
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

 // Upright digits stay alongside the arrow, on the inward side at the right edge.
 const label=formatSteps(p.steps,frame.language);
 ctx.save();
 ctx.font="bold 12px system-ui, sans-serif";
 ctx.textAlign="left";ctx.textBaseline="middle";ctx.direction="ltr";
 const textWidth=ctx.measureText(label).width,gap=12,margin=4;
 const x=p.x+gap+textWidth<=frame.width-margin?p.x+gap:Math.max(margin,p.x-gap-textWidth);
 ctx.strokeStyle="#211a14";ctx.lineWidth=3;ctx.lineJoin="round";
 ctx.strokeText(label,x,p.y);ctx.fillStyle="#ffe29a";ctx.fillText(label,x,p.y);
 ctx.restore();
 return true;
}
window.LastShelterHudWayfinder=Object.freeze({position,draw,remainingSteps,formatSteps});
})();
