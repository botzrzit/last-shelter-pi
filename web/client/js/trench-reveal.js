/* Only recorded physical tool contacts may expose a new cut. */
(()=>{
"use strict";
const DIG_SECONDS=30, DUST_PARTICLES=21, DUST_LIFE=.78, SOIL_SETTLE=.27;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function revealed(points,completed=0,fronts=[],time){
 if(!Array.isArray(points)||points.length<2)return {fixed:[],active:[]};
 completed=Number.isInteger(completed)?clamp(completed,0,points.length-1):0;
 const fixed=completed?points.slice(0,completed+1):[];
 if(completed===points.length-1||!Array.isArray(fronts))return {fixed,active:[]};
 const a=points[completed],b=points[completed+1],active=[];
 for(const q of fronts){
  if(!q||![q.from,q.to,q.progress].every(Number.isFinite))continue;
  const start=clamp(q.from,0,1),certified=clamp(q.progress,start,clamp(q.to,start,1));
  const canSettle=Number.isFinite(time)&&Number.isFinite(q.contactAt)&&Number.isFinite(q.previous);
  const previous=canSettle?clamp(q.previous,start,certified):certified;
  const age=canSettle?time-q.contactAt:SOIL_SETTLE;
  const t=clamp(age/SOIL_SETTLE,0,1);
  // Ease only over ground a real hit already certified; the edge never
  // passes the hoe. Give the initial strike a small visible bite.
  const end=age<0?previous:previous+(certified-previous)*(1-.84*(1-t)**2);
  if(end-start>.0001){
   const line=[lerp(a,b,start),lerp(a,b,end)];
   line.tipOpen=clamp(1-(q.to-end)*Math.hypot(b.x-a.x,b.y-a.y)/18,0,1);
   active.push(line);
  }
 }
 return {fixed,active};
}
function organicCut(ctx,points,paint){
 if(!ctx||points?.length!==2||typeof paint!=="function")return false;
 const [a,b]=points,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 if(!(len>.15))return false;
 const ux=dx/len,uy=dy/len,nx=-uy,ny=ux;
 const seed=a.x*.073+a.y*.053;
 const delta=(x,k)=>Math.sin(seed+x*.197+k)*2.6+Math.sin(seed*.7+x*.41+k*1.24)*1.5;
 const endWidth=(x,k)=>{
  const start=.5+.5*clamp(x/20,0,1), taper=Math.sqrt(clamp((len-x)/19,.012,1));
  const tip=taper+(1-taper)*(points.tipOpen??0);
  const rough=30+delta(x,k);
  return Math.min(32.5,Math.max(1.1,start*tip*rough));
 };
 const coords=(x,k)=>{
  const w=endWidth(x,k)*k;
  return [a.x+ux*x+nx*w,a.y+uy*x+ny*w];
 };
 const sample=[0];for(let x=7;x<len-2;x+=7)sample.push(x);
 sample.push(len);
 const upper=sample.map(x=>coords(x,1)),lower=sample.map(x=>coords(x,-1)).reverse();
 // Centered curve controls in world space keep the old banks from wobbling
 // when the tip moves. All controls lie within the exact certified length.
 const edge=(row)=>{
  for(let i=1;i<row.length-1;i++){
   const p=row[i],q=row[i+1];ctx.quadraticCurveTo(p[0],p[1],(p[0]+q[0])/2,(p[1]+q[1])/2);
  }
  ctx.lineTo(...row.at(-1));
 };
 ctx.save();ctx.beginPath();ctx.moveTo(...upper[0]);edge(upper);ctx.lineTo(...lower[0]);edge(lower);ctx.closePath();
 ctx.fillStyle="#77583e";ctx.fill();ctx.clip();paint(points);ctx.restore();
 return true;
}
function inFrame(points,cam,w,h){
 if(!points.length)return false;
 if(!cam||!(w>0&&h>0))return true;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i];
  if(Math.max(a.x,b.x)+45>=cam.x&&Math.min(a.x,b.x)-45<=cam.x+w&&
     Math.max(a.y,b.y)+45>=cam.y&&Math.min(a.y,b.y)-45<=cam.y+h)return true;
 }
 return false;
}
function visibleImpacts(impacts,time){
 return Array.isArray(impacts)&&Number.isFinite(time)?impacts.filter(q=>{
  const age=q&&time-q.at;return q&&[q.x,q.y,q.at].every(Number.isFinite)&&age>=0&&age<DUST_LIFE;
 }):[];
}
function veil(ctx,impacts,time){
 if(!ctx)return false;
 const recent=visibleImpacts(impacts,time);
 for(const q of recent){
  const t=(time-q.at)/DUST_LIFE,a=(1-t)*(1-t);
  ctx.save();
  for(let i=0;i<3;i++){
   const rx=10+t*11+i*5,ry=6+t*6+i*2;
   ctx.globalAlpha=a*(.37-i*.07);
   ctx.fillStyle=i===1?"#b68c5d":"#c7a577";ctx.beginPath();
   ctx.ellipse(q.x+Math.sin(i*2.4)*5,q.y-t*5,rx,ry,.17,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 return recent.length>0;
}
function dust(ctx,impacts,time){
 if(!ctx)return false;
 const recent=visibleImpacts(impacts,time);
 for(const [group,q] of recent.entries()){
  const f=(time-q.at)/DUST_LIFE;
  ctx.save();
  for(let i=0;i<DUST_PARTICLES;i++){
   const theta=i*2.399+group*.77,spread=3+i%7*1.9+f*18;
   ctx.globalAlpha=(.17+i%3*.04)*(1-f);
   ctx.fillStyle=i%3===0?"#856044":"#d5ad78";ctx.beginPath();
   ctx.ellipse(q.x+Math.cos(theta)*spread,q.y+Math.sin(theta)*spread*.43-f*9,
    1.2+i%3*.65+f*1.6,1+i%3*.45+f*.9,theta*.08,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 return recent.length>0;
}
window.LastShelterTrenchReveal=Object.freeze({revealed,organicCut,inFrame,dust,veil,DIG_SECONDS,DUST_PARTICLES});
})();
