(()=>{
"use strict";
// World-space mist lives only along the current outer frontier. It follows active map
// dimensions, not sector coordinates, so moving the frontier never leaves fog behind.
const fade=[
 [0,.996],[.10,.982],[.17,.958],[.23,.865],[.37,.615],[.53,.355],
 [.68,.172],[.82,.070],[.94,.014],[1,0]
].map(([p,a])=>[p,`rgba(183,191,173,${a})`]);
const puffColor=[
 [0,"rgba(218,222,201,.155)"],[.28,"rgba(218,222,201,.12)"],
 [.62,"rgba(208,217,197,.052)"],[1,"rgba(204,214,192,0)"]
];
const step=338, span=425;
const saturate=(value,min,max)=>Math.min(max,Math.max(min,value));
function noise(a,b){
 let h=Math.imul(a+11,1597334677)^Math.imul(b+63,3812015801);
 h=Math.imul(h^(h>>>16),73244475);return ((h^(h>>>15))>>>0)/4294967296;
}
function drawWaves(ctx,edge,band,u0,u1,d0,d1){
 const id=edge.id,first=Math.floor((u0-span)/step),last=Math.ceil((u1+span)/step);
 for(let i=first;i<=last;i++){
  const along=i*step+step*(noise(i,id)-.5)*.8;
  const near=band*(.53+.25*noise(i,id+1)),depthRadius=Math.min(band-near,band*(.15+.09*noise(i,id+2)));
  const long=139+115*noise(i,id+3);
  if(along+long<u0||along-long>u1||near+depthRadius<d0||near-depthRadius>d1)continue;
  const normal=edge.at+edge.sign*near;
  ctx.save();
  ctx.translate(edge.vertical?normal:along,edge.vertical?along:normal);
  ctx.scale(edge.vertical?depthRadius:long,edge.vertical?long:depthRadius);
  const wisp=ctx.createRadialGradient(0,0,0,0,0,1);
  for(const [p,c] of puffColor)wisp.addColorStop(p,c);
  ctx.fillStyle=wisp;ctx.fillRect(-1,-1,2,2);
  ctx.restore();
 }
}
function draw(ctx,cam,vw,vh,w,h){
 if(!ctx||!cam||![cam.x,cam.y,vw,vh,w,h].every(Number.isFinite)||vw<=0||vh<=0||w<=0||h<=0)return 0;
 const x0=saturate(cam.x,0,w),x1=saturate(cam.x+vw,0,w);
 const y0=saturate(cam.y,0,h),y1=saturate(cam.y+vh,0,h);
 if(x0>=x1||y0>=y1)return 0;
 const bx=Math.min(426,w*.18),by=Math.min(390,h*.18);
 if(x0>=bx&&x1<=w-bx&&y0>=by&&y1<=h-by)return 0;
 const edges=[
  {id:0,at:0,sign:1,vertical:true,band:bx},
  {id:1,at:w,sign:-1,vertical:true,band:bx},
  {id:2,at:0,sign:1,vertical:false,band:by},
  {id:3,at:h,sign:-1,vertical:false,band:by}
 ];
 ctx.save();
 if(cam.x<0||cam.y<0||cam.x+vw>w||cam.y+vh>h){
  ctx.beginPath();ctx.rect(x0,y0,x1-x0,y1-y0);ctx.clip();
 }
 let painted=0;
 for(const edge of edges){
  const {at,sign,vertical,band}=edge;
  const near=vertical?(sign>0?x0:w-x1):(sign>0?y0:h-y1);
  if(near>=band)continue;
  const far=vertical?(sign>0?x1:w-x0):(sign>0?y1:h-y0);
  const u0=vertical?y0:x0,u1=vertical?y1:x1;
  const inner=at+sign*band, start=at+sign*near,end=at+sign*Math.min(far,band);
  const fog=vertical?ctx.createLinearGradient(at,0,inner,0):ctx.createLinearGradient(0,at,0,inner);
  for(const [p,c] of fade)fog.addColorStop(p,c);
  ctx.fillStyle=fog;
  const a=Math.min(start,end),d=Math.abs(end-start);
  if(vertical)ctx.fillRect(a,u0,d,u1-u0);else ctx.fillRect(u0,a,u1-u0,d);
  drawWaves(ctx,edge,band,u0,u1,near,Math.min(far,band));
  painted++;
 }
 ctx.restore();
 return painted;
}
window.LastShelterFrontierFog=Object.freeze({draw});
})();
