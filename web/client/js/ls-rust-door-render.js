/* Owner-supplied rust truck doors. The 8 top-row driver-side poses supply all panel paint. */
(()=>{
"use strict";
const url="assets/vehicle-trial/rust-door-frames.webp";
const anchors=Object.freeze([
 // Source order: top hinge, bottom hinge, bottom latch, top latch.
 [[78,24],[82,32],[77,72],[71,69]],
 [[77,22],[83,33],[72,74],[64,73]],
 [[75,24],[83,35],[33,97],[43,65]],
 [[72,24],[83,37],[22,94],[28,59]],
 [[72,22],[83,40],[14,84],[21,53]],
 [[74,22],[83,41],[11,80],[17,45]],
 [[73,22],[82,41],[8,76],[11,39]],
 [[71,20],[84,39],[7,65],[10,27]]
].map((a,i)=>Object.freeze(a.map(([x,y])=>Object.freeze([x+18+Math.round(i*271.5),y+108])))));
// Timing identifies the closed/minimal first two frames, then the visible swing.
const marks=[0,.083,.17,.292,.431,.568,.721,.867];
const cap=t=>Math.max(0,Math.min(1,Number.isFinite(t)?t:0));
const frame=t=>{const progress=cap(t);let i=marks.length-1;while(i>0&&progress<marks[i])i--;return i;};
let sheet;
function prefetch(){
 const warmed=window.LastShelterAssetLoader?.image(url);if(warmed)return sheet=warmed;
 if(!sheet){sheet=new Image();sheet.decoding="async";sheet.src=url;}
 return sheet;
}
const ready=()=>{const i=prefetch();return i.complete&&i.naturalWidth===2172&&i.naturalHeight===345;};
function poly(ctx,p){
 ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();
}
function line(ctx,p,color,width){
 ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);
 ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke();
}
const at=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
function point(q,u,v){
 const [a,b,c,d]=q;
 return at(at(a,d,u),at(b,c,u),v);
}
function triangle(ctx,im,a,b,c,A,B,C){
 const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],D=bx*cy-by*cx;
 if(Math.abs(D)<.0001)return;
 const Bx=B[0]-A[0],By=B[1]-A[1],Cx=C[0]-A[0],Cy=C[1]-A[1];
 const xx=(Bx*cy-Cx*by)/D,xy=(Cx*bx-Bx*cx)/D,yx=(By*cy-Cy*by)/D,yy=(Cy*bx-By*cx)/D;
 ctx.save();poly(ctx,[A,B,C]);ctx.clip();ctx.transform(xx,yx,xy,yy,A[0]-a[0]*xx-a[1]*xy,A[1]-a[0]*yx-a[1]*yy);
 const x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))-1),y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))-1);
 const w=Math.ceil(Math.max(a[0],b[0],c[0]))-x+1,h=Math.ceil(Math.max(a[1],b[1],c[1]))-y+1;
 ctx.drawImage(im,x,y,w,h,x,y,w,h);ctx.restore();
}
function cabin(ctx,shape,t){
 const top=point(shape,.18,0),bottom=point(shape,.74,1),g=ctx.createLinearGradient(...top,...bottom);
 g.addColorStop(0,"#2b2b24");g.addColorStop(.45,"#211f19");g.addColorStop(1,"#494132");
 ctx.save();ctx.globalAlpha*=Math.min(1,t*4.1);
 poly(ctx,shape);ctx.fillStyle=g;ctx.fill();ctx.clip();
 // This is just the visible sill and seat shadow; the exterior is entirely the source assets.
 const seat=[[.39,.28],[.67,.29],[.78,.51],[.73,.84],[.48,.88],[.35,.68]].map(([u,v])=>point(shape,u,v));
 poly(ctx,seat);ctx.fillStyle="#564b3a";ctx.fill();
 line(ctx,[[.40,.30],[.62,.32],[.72,.48],[.68,.63]].map(([u,v])=>point(shape,u,v)),"#746252",1);
 line(ctx,[point(shape,.1,.91),point(shape,.90,.93)],"#a08662",.9);
 line(ctx,[point(shape,.07,.14),point(shape,.05,.94)],"#574938",.8);
 ctx.restore();
}
function panel(ctx,q,index,t){
 const [a,b,c,d]=anchors[index], [A,B,C,D]=q;
 ctx.save();
 // Match the outline to the exact destination hinge and leave the owner's natural
 // transparent corners visible. The narrow weld below hides the raster triangulation seam.
 poly(ctx,q);ctx.clip();line(ctx,[A,C],"#4b402f",.65);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 triangle(ctx,sheet,a,b,c,A,B,C);triangle(ctx,sheet,a,c,d,A,C,D);
 ctx.restore();
 if(t>.19){
  // Keep the frame's own rust streaks and panel shine. A very faint contact edge
  // is the only treatment applied outside the user's individual painted cells.
  ctx.save();ctx.globalAlpha*=Math.min(.53,t*.53);line(ctx,[D,C],"#34271d",.7);ctx.restore();
 }
}
const valid=q=>Array.isArray(q)&&q.length===4&&q.every(v=>v?.length===2&&v.every(Number.isFinite));
function paint(ctx,{shape,opened}={},t=0,layer="both"){
 t=cap(t);
 if(t<=.004)return true;
 if(!valid(shape)||!valid(opened)||!ready())return false;
 ctx.save();
 if(layer!=="flap")cabin(ctx,shape,t);
 if(layer!=="cabin")panel(ctx,opened,frame(t),t);
 ctx.restore();return true;
}
window.LastShelterRustDoor=Object.freeze({paint,prefetch,ready,frame});
})();
