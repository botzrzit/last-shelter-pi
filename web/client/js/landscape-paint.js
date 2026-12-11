(()=>{
"use strict";
const ART=window.LastShelterWorldArt;
const terrainArt={forest:"surface-forest",tower:"surface-quarry",depot:"surface-pavement",bridge:"surface-forest",quarry:"surface-quarry",relay:"surface-forest"};
const palette={
 forest:{bed:"#5c6242",field:["#353c28","#405436","#736a40","#828653","#77613e"],bits:["#aa915e","#343823","#687a45","#4b3b29"],marks:"leaf"},
 tower:{bed:"#827455",field:["#544931","#9a855a","#857951","#706d50","#b29763"],bits:["#b69c69","#544836","#a58e63","#d2b37e"],marks:"gravel"},
 depot:{bed:"#746e5a",field:["#504b39","#87816e","#6b6654","#938a75","#a4977a"],bits:["#ad9b7a","#454538","#807351","#dad2a7"],marks:"crack"},
 bridge:{bed:"#60664a",field:["#444835","#747549","#4c6243","#857144","#534b35"],bits:["#898a53","#3e4a30","#6e764b","#ad9860"],marks:"grass"},
 quarry:{bed:"#8b7b62",field:["#5a5145","#a28b6f","#736650","#ab8a62","#c1a17a"],bits:["#c5a981","#544b42","#b2987a","#b5aa90"],marks:"slate"},
 relay:{bed:"#797150",field:["#55533a","#8e8258","#6b6847","#a68c5c","#b09761"],bits:["#a89668","#4e5239","#86754f","#c4ac75"],marks:"grass"}
};
const raster=typeof OffscreenCanvas==="function"?((w,h)=>new OffscreenCanvas(w,h)):typeof document!=="undefined"&&document.createElement?((w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h})):null;
const seed=n=>()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const pick=(a,r)=>a[Math.floor(r()*a.length)];
function gradient(ctx,x,y,r,color,alpha="a0"){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color+alpha);g.addColorStop(.4,color+alpha);g.addColorStop(1,color+"00");return g;
}
function fleck(c,x,y,rx,ry,angle,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,angle,0,TAU);c.fill();
}
function drawMark(c,x,y,k,p,r){
 const v=r(),color=pick(p.bits,r),a=r()*TAU;
 if(p.marks==="leaf"){
  fleck(c,x,y,1+r()*k,.8+k*.24,a,color);
  if(v<.23){
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+k*.5,y-3,x+k*2,y+2);
   c.strokeStyle="#342a206e";c.lineWidth=1;c.stroke();
  }
 }else if(p.marks==="crack"&&v<.08){
  c.beginPath();c.moveTo(x,y);
  c.lineTo(x+k+7,y-4);c.lineTo(x+k*2+9,y+2);c.lineTo(x+k*3+9,y-7);
  c.moveTo(x+k*2+9,y+2);c.lineTo(x+k*2+15,y+12);
  c.strokeStyle="#3c372c88";c.lineWidth=.9;c.stroke();
 }else if(p.marks==="slate"&&v<.66){
  c.fillStyle=color;c.beginPath();c.moveTo(x-k,y+2);c.lineTo(x-k*.48,y-k*.48);c.lineTo(x+k*.58,y-k*.7);c.lineTo(x+k,y);c.lineTo(x+k*.32,y+k*.31);c.fill();
  if(v<.18){c.strokeStyle="#d0bb9470";c.lineWidth=1;c.beginPath();c.moveTo(x-k,y+2);c.lineTo(x-k*.48,y-k*.48);c.lineTo(x+k*.58,y-k*.7);c.stroke();}
 }else if(p.marks==="grass"&&v<.28){
  c.strokeStyle=color;c.lineWidth=.8;c.beginPath();
  for(let n=0;n<3;n++){c.moveTo(x+n-1,y);c.quadraticCurveTo(x+n-4+v*15,y-k,x+(n-1)*3,y-k*1.1);}
  c.stroke();
 }else fleck(c,x,y,.7+r()*k*.85,.6+r()*k*.36,a,color);
}
const biomeCache=new Map();
function makeBiome(z,art){
 const p=palette[z.kind],R=1.48*z.r,F=.66,S=Math.ceil(2*R*F);
 const sheet=raster(S,S),c=sheet.getContext("2d");c.scale(F,F);c.translate(R,R);
 const rnd=seed(z.x*156431^z.y*17091);
 c.fillStyle=p.bed;c.fillRect(-R,-R,2*R,2*R);
 if(art)ART.tile(c,terrainArt[z.kind],-R,-R,R,R,307);
 for(let i=0;i<(art?13:118);i++){
  const a=rnd()*TAU,d=Math.sqrt(rnd())*R,x=Math.cos(a)*d,y=Math.sin(a)*d,r=18+rnd()*z.r*.47;
  c.fillStyle=gradient(c,x,y,r,pick(p.field,rnd),["29","65","84"][i%3]);c.fillRect(x-r,y-r,2*r,2*r);
 }
 c.globalAlpha=.37;
 for(let i=0;i<(art?0:Math.floor(z.r*z.r*.024));i++){
  const a=rnd()*TAU,d=Math.sqrt(rnd())*R;
  drawMark(c,Math.cos(a)*d,Math.sin(a)*d,1+rnd()*4,p,rnd);
 }
 c.globalAlpha=1;c.globalCompositeOperation="destination-in";
 const fade=c.createRadialGradient(0,0,R*.15,0,0,R);
 fade.addColorStop(0,"#000");fade.addColorStop(.44,"#000e");fade.addColorStop(.77,"#0008");fade.addColorStop(1,"#0000");
 c.fillStyle=fade;c.fillRect(-R,-R,2*R,2*R);return {sheet,R,art};
}
function biome(ctx,z){
 if(!raster||!palette[z.kind])return false;
 const art=!!ART?.asset(terrainArt[z.kind]);
 let entry=biomeCache.get(z.id);
 if(!entry||art!==entry.art)entry=makeBiome(z,art);else biomeCache.delete(z.id);
 biomeCache.set(z.id,entry);
 if(biomeCache.size>4)biomeCache.delete(biomeCache.keys().next().value);
 ctx.drawImage(entry.sheet,z.x-entry.R,z.y-entry.R,2*entry.R,2*entry.R);return true;
}
const wetCache=new WeakMap();
function outline(points,index){
 const r=seed(index*256789+337),out=[];
 for(let i=0;i<points.length;i++){
  const [x,y]=points[i],b=points[(i+1)%points.length],dx=b[0]-x,dy=b[1]-y,d=Math.hypot(dx,dy),extra=Math.max(2,Math.ceil(d/30));
  for(let j=0;j<extra;j++){
   const t=j/extra,rough=(r()-.5)*(j?25:10);
   out.push([mix(x,b[0],t)+dy/d*rough,mix(y,b[1],t)-dx/d*rough]);
  }
 }
 return out;
}
function shape(points,dx=0,dy=0,scaleX=1,scaleY=1){
 const n=points.length,cx=points.reduce((s,p)=>s+p[0],0)/n,cy=points.reduce((s,p)=>s+p[1],0)/n;
 return points.map(([x,y])=>[cx+(x-cx)*scaleX+dx,cy+(y-cy)*scaleY+dy]);
}
function trace(c,p){
 const n=p.length,a=p[n-1],b=p[0];c.beginPath();c.moveTo((a[0]+b[0])/2,(a[1]+b[1])/2);
 for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];c.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2);}
 c.closePath();
}
function fill(c,points,color){trace(c,points);c.fillStyle=color;c.fill();}
function reeds(c,x,y,n,r){
 fleck(c,x,y,4+n*1.4,2.1,0,"#252d235e");
 for(let j=0;j<n;j++){
  const k=5+r()*15,lean=(r()-.52)*10,spread=(j-n/2)*1.6;
  c.beginPath();c.moveTo(x+spread,y);c.quadraticCurveTo(x+spread+lean*.2,y-k*.68,x+spread+lean,y-k);
  c.lineWidth=.75+r()*.72;c.strokeStyle=pick(["#46523b","#777b4c","#99935a","#545a3e","#6e6445"],r);c.stroke();
  if(j%4===0)fleck(c,x+spread+lean,y-k,1,2.8,lean*.06,"#6b583c");
 }
}
function makeWet(pts,index,art){
 const poly=outline(pts,index),r=seed(436570+index*86807);
 const x=Math.floor(Math.min(...poly.map(p=>p[0]))-76),y=Math.floor(Math.min(...poly.map(p=>p[1]))-67);
 const w=Math.ceil(Math.max(...poly.map(p=>p[0]))-x+76),h=Math.ceil(Math.max(...poly.map(p=>p[1]))-y+67);
 const F=.78,sheet=raster(Math.ceil(w*F),Math.ceil(h*F)),c=sheet.getContext("2d");c.scale(F,F);c.translate(-x,-y);
 const safeDeck=(px,py)=>index===0&&Math.abs(px-1490)<52&&py>2560&&py<2894;
 // Muck and damp dirt are irregular splats, not a rim around the water.
 for(let i=0;i<poly.length;i++){
  const [px,py]=poly[i],sz=12+r()*32,xx=px+(r()-.5)*26,yy=py+(r()-.5)*34;
  c.fillStyle=gradient(c,xx,yy,sz,pick(["#423e2c","#83704e","#4b5134","#59442e","#786748"],r),"cc");
  c.fillRect(xx-sz,yy-sz,2*sz,2*sz);
 }
 const mud=shape(poly,0,0,1.036,1.13),water=shape(poly,0,-1,.998,.954);
 c.save();c.filter="blur(3px)";fill(c,mud,"#5a513d90");c.restore();
 fill(c,water,"#536447");
 c.save();trace(c,water);c.clip();
 if(art){c.globalAlpha=.93;ART.tile(c,"surface-marsh",x,y,x+w,y+h,255);c.globalAlpha=1;}
 const deep=shape(poly,r()*21-9,1,.946,.58);
 c.save();c.filter="blur(12px)";fill(c,deep,art?"#2f5f3b62":"#2f493fe5");c.restore();
 for(let i=0;i<76;i++){
  const xx=x+w*r(),yy=y+h*r(),sz=18+r()*53;
  c.fillStyle=gradient(c,xx,yy,sz,pick(["#314a3e","#758055","#3b5248","#858058","#506b58"],r),"75");
  c.fillRect(xx-sz,yy-sz,2*sz,2*sz);
 }
 for(let i=0;i<(art?120:300);i++){
  const xx=x+w*r(),yy=y+h*r(),s=4+r()*26;
  if(safeDeck(xx,yy))continue;
  if(i%4===0){
   fleck(c,xx,yy,s,.8+r()*.7,r()*.12-0.06,"#a4a17a3e");
   fleck(c,xx+9,yy+3,s*.48,.6,0,"#242e2470");
  }else if(i%7===0){
   for(let j=0;j<6;j++)fleck(c,xx+(r()-.5)*21,yy+(r()-.5)*13,1+r()*2.5,1.4,r()*.3,"#89974980");
  }else fleck(c,xx,yy,1+r()*4,1+r(),0,"#26352c41");
 }
 c.restore();
 for(let i=0;i<poly.length;i++){
  const [px,py]=poly[i];
  for(let k=0;k<8;k++){
   const xx=px+(r()-.5)*43,yy=py+(r()-.5)*36;
   if(safeDeck(xx,yy))continue;
   fleck(c,xx,yy,1+r()*3,1+r()*1.8,r()*1.2,pick(["#8b7b55a2","#403c2abc","#94835888","#545745ab"],r));
  }
  if(i%3!==0||safeDeck(px,py))continue;
  reeds(c,px,py,4+Math.floor(r()*6),r);
  if(i%9===0&&!safeDeck(px+13,py+12))reeds(c,px+13,py+12,4,r);
 }
 return {sheet,x,y,w,h,art};
}
function wetland(ctx,list,cam,vw,vh){
 if(!raster)return false;
 list.forEach((pts,index)=>{
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const [x,y] of pts){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  if(maxX+100<cam.x||maxY+100<cam.y||minX-100>cam.x+vw||minY-100>cam.y+vh)return;
  const art=!!ART?.asset("surface-marsh");
  let e=wetCache.get(pts);if(!e||e.art!==art){e=makeWet(pts,index,art);wetCache.set(pts,e);}
  ctx.drawImage(e.sheet,e.x,e.y,e.w,e.h);
 });
 return true;
}
window.LastShelterLandscape=Object.freeze({biome,wetland});
})();
