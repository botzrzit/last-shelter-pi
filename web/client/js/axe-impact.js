/* Original 2: four painted axe directions and a cosmetic hit response. */
(()=>{
"use strict";
const W=240,H=218,X=120,Y=169,S=.5,FOOT=5;
const blades={east:[175,100],south:[105,204],west:[53,107],north:[119,49]};
const local=new Map(),reactions=new WeakMap();
function direction(dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<.001)return "south";
 return Math.abs(dx)>=Math.abs(dy)?(dx<0?"west":"east"):(dy<0?"north":"south");
}
function asset(dir){
 if(!Object.hasOwn(blades,dir))return null;
 const src=`assets/survivor-impact-v230/axe-${dir}.webp`;
 const retained=window.LastShelterAssetLoader?.image?.(src);
 if(retained)return retained;
 if(!local.has(dir)){const img=new Image();img.decoding="async";img.src=src;local.set(dir,img);}
 return local.get(dir);
}
const ready=a=>!!a?.complete&&a.naturalWidth===4*W&&a.naturalHeight===2*H;
function preload(){for(const dir of Object.keys(blades))asset(dir);}
function frame(elapsed,impact,total){
 const t=Number.isFinite(elapsed)?Math.max(0,elapsed):0;
 const follow=impact+Math.min(.108,(total-impact)*.45);
 return t<impact?Math.min(4,Math.floor(5*t/impact)):t<follow?5:t<(follow+total)/2?6:7;
}
function draw(ctx,p,{dir,elapsed,impact,total}){
 const a=asset(dir);if(!ready(a))return false;
 const f=frame(elapsed,impact,total);
 ctx.save();ctx.translate(p.x,p.y+FOOT);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(a,(f%4)*W,Math.floor(f/4)*H,W,H,-X*S,-Y*S,W*S,H*S);ctx.restore();return true;
}
function contact(p,z,torso,dir,at){
 const d=Math.hypot(z.x-p.x,z.y-p.y)||1,tip=blades[dir];
 const xTip=tip?p.x+(tip[0]-X)*S:torso.x,yTip=tip?p.y+FOOT+(tip[1]-Y)*S:torso.y;
 // Keep the accent on the registered silhouette within the unchanged hit cone.
 const limit=(n,m)=>Math.max(-m,Math.min(m,n));
 return {at,dx:(z.x-p.x)/d,dy:(z.y-p.y)/d,ox:torso.x-z.x+limit(xTip-torso.x,5),oy:torso.y-z.y+limit(yTip-torso.y,7)};
}
function mark(z,hit){reactions.set(z,hit);}
function withReaction(ctx,z,now,paint){
 const hit=reactions.get(z),t=hit?(now-hit.at)/160:Infinity;
 if(t<0||t>=1)return paint();
 const shove=2.8*Math.sin(Math.PI*Math.min(1,.24+t*.76))*(1-t);
 ctx.save();ctx.translate(hit.dx*shove,hit.dy*shove);
 const drawn=paint();
 if(drawn&&t<.43){
  const x=z.x+hit.ox,y=z.y+hit.oy,spread=2.2+3*t;
  ctx.globalAlpha*=.58*(1-t/.43);ctx.strokeStyle="#e9d3aa";ctx.lineWidth=1.4;
  ctx.beginPath();ctx.moveTo(x-hit.dy*spread,y+hit.dx*spread);ctx.lineTo(x+hit.dy*spread,y-hit.dx*spread);ctx.stroke();
 }
 ctx.restore();return drawn;
}
window.LastShelterAxeImpact=Object.freeze({direction,preload,frame,draw,contact,mark,withReaction});
})();
