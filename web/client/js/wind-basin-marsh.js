/* Reed beds and two independent water lobes in the lowlands south of Wind Basin. */
(()=>{
"use strict";
const area={left:25590,top:11103,right:27065,bottom:12280};
const route=Object.freeze([[26344,11117],[26397,11250],[26404,11420],[26383,11583],[26388,11725],[26405,11853],[26382,12020],[26368,12165]].map(Object.freeze));
const shore=[
 [[25710,11738],[25745,11626],[25826,11597],[25892,11511],[26008,11468],
  [26131,11490],[26177,11568],[26292,11585],[26309,11696],[26267,11755],
  [26296,11841],[26283,11961],[26194,12036],[26097,12061],[26007,12132],
  [25886,12096],[25844,12030],[25739,11993],[25689,11868]],
 [[26499,11832],[26478,11718],[26538,11622],[26620,11612],[26713,11541],[26804,11535],
  [26910,11610],[26962,11713],[26913,11799],[26959,11901],[26880,11978],
  [26747,12034],[26664,12089],[26581,12012],[26502,11964]]
];
const midpoint=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const shapes=Object.freeze(shore.map(ring=>Object.freeze(ring.flatMap((b,i)=>{
 const a=midpoint(ring[(i+ring.length-1)%ring.length],b),c=midpoint(b,ring[(i+1)%ring.length]);
 return Array.from({length:7},(_,j)=>{const t=j/7,s=1-t;return Object.freeze([s*s*a[0]+2*s*t*b[0]+t*t*c[0],s*s*a[1]+2*s*t*b[1]+t*t*c[1]]);});
}))));
const within=(x,y,p=0)=>x>=area.left-p&&x<=area.right+p&&y>=area.top-p&&y<=area.bottom+p;
function trace(ctx,points,closed=false){
 ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(closed)ctx.closePath();
}
const water=[];
for(let n=0;n<shapes.length;n++){
 const pts=shapes[n];
 for(let y=area.top+5;y<area.bottom;y+=10){
  const at=[];
  for(let i=0,j=pts.length-1;i<pts.length;j=i++){
   const [a,b]=pts[j],[c,d]=pts[i];
   if((b>y)!==(d>y))at.push(a+(c-a)*(y-b)/(d-b));
  }
  at.sort((a,b)=>a-b);
  for(let i=0;i+1<at.length;i+=2)water.push(Object.freeze({x:(at[i]+at[i+1])/2,y,hw:(at[i+1]-at[i])/2,hh:5,marsh:n+1}));
 }
}
function solids(p,r=0){
 if(!p||!within(p.x,p.y,r))return [];
 return water.filter(b=>Math.abs(b.x-p.x)<=b.hw+r&&Math.abs(b.y-p.y)<=b.hh+r);
}
function wet(x,y,r=0){
 return within(x,y,r)&&water.some(b=>Math.abs(b.x-x)<=b.hw+r&&Math.abs(b.y-y)<=b.hh+r);
}
function trailDistance(x,y){
 let best=Infinity;
 for(let i=1;i<route.length;i++){
  const [a,b]=route[i-1],[c,d]=route[i],dx=c-a,dy=d-b;
  const u=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
  best=Math.min(best,Math.hypot(x-a-u*dx,y-b-u*dy));
 }
 return best;
}
function allowProp(row){
 const [,x,y,w]=row;
 if(!within(x,y,130))return true;
 const margin=Math.min(46,w*.29);
 return !wet(x,y-w*.28,margin)&&trailDistance(x,y-w*.28)>40+margin;
}
const vegetation=[];
for(let n=0;n<shapes.length;n++){
 const ring=shapes[n];
 for(let i=0;i<ring.length;i+=4){
  if((i+n*7)%17>12)continue;
  const [x,y]=ring[i];
  for(let j=0;j<2+(i%5===0?1:0);j++){
   const xx=x+((i*71+j*29)%69)-34,yy=y+((i*37+j*23)%51)-25;
   if(trailDistance(xx,yy)<55)continue;
   vegetation.push({x:xx,y:yy,w:29+(i*19+j*7)%32,art:(i+j+n)%4});
  }
 }
}
// Reed beds occupy the shallows rather than tracing only the visible contour.
const beds=[[25838,11678,95,54],[25945,12016,78,44],[26764,11640,92,45],[26902,11898,66,53],[26620,11949,70,46]];
for(let g=0;g<beds.length;g++){
 const [cx,cy,rx,ry]=beds[g];
 for(let i=0;i<13;i++){
  const a=i*2.39996+g*.37,k=.26+i*.052;
  const x=cx+Math.cos(a)*rx*k,y=cy+Math.sin(a)*ry*k;
  if(wet(x,y,0)&&trailDistance(x,y)>58)vegetation.push({x,y,w:34+(g*7+i*13)%23,art:(i*3+g)%4});
 }
}
vegetation.sort((a,b)=>a.y-b.y);
const names=["cattail","sedge","gold","green"],images=new Map();
function glyph(i){
 if(!images.has(i)){const im=new Image();im.decoding="async";im.src="assets/frontier/marsh-reed-"+names[i]+".webp";images.set(i,im);}
 return images.get(i);
}
const stillMotion=typeof matchMedia==="function"?matchMedia("(prefers-reduced-motion: reduce)"):null;
const mistSeeds=[
 [[25905,11730,162,38,.26],[26060,11799,182,49,.28],[25950,11865,169,33,.22],[25965,11945,143,30,.18]],
 [[26726,11704,113,33,.20],[26750,11775,158,42,.28],[26784,11856,135,38,.25],[26735,11934,141,34,.23]]
];
function mistBands(n,t,reduced=false){
 return mistSeeds[n].map(([x,y,rx,ry,a],i)=>{
  const phase=i*1.22+n*.74;
  const drift=reduced?0:Math.sin(t*.14+phase)*16;
  return {x:x+drift,y:y+(reduced?0:Math.sin(t*.105+phase)*4),rx,ry,a};
 });
}
// Draw inside the existing bank clip, below the reeds and characters.
function drawMist(ctx,c,w,h,n,t){
 for(const b of mistBands(n,t,stillMotion?.matches)){
  if(b.x+b.rx<c.x||b.x-b.rx>c.x+w||b.y+b.ry<c.y||b.y-b.ry>c.y+h)continue;
  ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.rx,b.ry);
  const plume=ctx.createRadialGradient(0,0,.05,0,0,1);
  plume.addColorStop(0,"rgba(204,217,205,"+b.a+")");
  plume.addColorStop(.45,"rgba(200,215,204,"+(b.a*.61)+")");
  plume.addColorStop(.77,"rgba(199,213,203,"+(b.a*.20)+")");
  plume.addColorStop(1,"rgba(197,212,202,0)");
  ctx.fillStyle=plume;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
}
function draw(ctx,c,w,h,t=0){
 if(c.x+w<area.left-80||c.x>area.right+80||c.y+h<area.top-80||c.y>area.bottom+80)return;
 ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
 const reeds=names.map((_,i)=>glyph(i));
 const color=[["#475d48","#536a52","#78815a"],["#375954","#58674d","#778355"]];
 const centers=[[25997,11796],[26721,11825]];
 for(let n=0;n<shapes.length;n++){
  const ring=shapes[n],[x,y]=centers[n];
  const painted=window.LastShelterLandscape?.wetland?.(ctx,[ring],c,w,h);
  trace(ctx,ring,true);ctx.lineWidth=42;ctx.strokeStyle=painted?"#756c4570":"#6a64448c";ctx.stroke();
  trace(ctx,ring,true);ctx.lineWidth=20;ctx.strokeStyle="#84815a70";ctx.stroke();
  trace(ctx,ring,true);
  const g=ctx.createRadialGradient(x,y,13,x,y,n===0?355:300);
  for(let k=0;k<3;k++)g.addColorStop([0,.6,1][k],color[n][k]);
  ctx.fillStyle=g;ctx.fill();
  ctx.save();ctx.clip();
  trace(ctx,ring,true);ctx.lineWidth=24;ctx.strokeStyle="#a1a16f3b";ctx.stroke();
  for(const [bx,by,rx,ry] of beds){
   if(Math.abs(bx-x)>400)continue;
   ctx.save();ctx.translate(bx,by);ctx.scale(rx,ry);
   const silt=ctx.createRadialGradient(0,0,.04,0,0,1);
   silt.addColorStop(0,"#a5a06a9c");silt.addColorStop(.48,"#94936272");silt.addColorStop(1,"#848b5800");
   ctx.fillStyle=silt;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  for(let i=0;i<168;i++){
   const xx=x+((39+i*227)%690)-345,yy=y+((61+i*101)%694)-347;
   const d=Math.sin(t*.55+i*.64)*3,l=7+(i*31%24);
   ctx.strokeStyle=["#d3d0a851","#bec2a53b","#2d4a4351"][i%3];ctx.lineWidth=.7+(i%5)*.17;
   ctx.beginPath();ctx.moveTo(xx+d,yy);ctx.quadraticCurveTo(xx+d+l*.55,yy-2,xx+d+l,yy+.35);ctx.stroke();
  }
  for(let i=0;i<27;i++){
   const idx=(i*19+n*11)%ring.length, [sx,sy]=ring[idx];
   const u=.11+(i%8)*.041,px=sx+(x-sx)*u,py=sy+(y-sy)*u;
   ctx.fillStyle=["#85935b62","#8f92586a","#9397654e"][i%3];
   ctx.beginPath();ctx.ellipse(px,py,6+(i*5)%19,3+(i*7)%10,i*.18,0,Math.PI*2);ctx.fill();
  }
  drawMist(ctx,c,w,h,n,t);
  ctx.restore();
 }
 for(const [width,color] of [[53,"#81715166"],[43,"#8f7d59b3"],[32,"#9a8865b0"]]){
  trace(ctx,route);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 for(const r of vegetation){
  if(r.x+r.w<c.x||r.x-r.w>c.x+w||r.y+4<c.y||r.y-r.w*1.7>c.y+h)continue;
  const img=reeds[r.art];
  if(img?.complete&&img.naturalWidth){
   const hh=r.w*img.naturalHeight/img.naturalWidth;
   ctx.drawImage(img,r.x-r.w/2,r.y-hh,r.w,hh);
  }
 }
 ctx.restore();
}
const safe=Object.freeze({x:26388,y:11725});
function onMap(scale,seen){
 if(!seen.includes("wind-basin"))return "";
 return shapes.map(r=>'<polygon class="map-water" points="'+r.map(([x,y])=>(x*scale).toFixed(2)+","+(y*scale).toFixed(2)).join(" ")+'"/>').join("");
}
window.LastShelterWindMarsh=Object.freeze({route,shapes,safe,wet,solids,allowProp,onMap,draw,mistBands,reedCount:vegetation.length});
})();
