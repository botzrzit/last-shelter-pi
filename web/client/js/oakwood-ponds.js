/* Three authored woodland waters, independent of Reed Lake and North Fork. */
(()=>{
"use strict";
const id="oakwood-ponds",area={left:7090,right:8380,top:5260,bottom:6490};
const mark=Object.freeze({id,name:"برك السنديان",x:7656,y:5900,r:205});
const definitions=[
 {id:"reed",x:7430,y:5555,colors:["#465e53","#617961","#788868"],shore:[
  [7280,5528],[7333,5474],[7440,5459],[7535,5482],[7581,5542],[7558,5612],[7485,5652],[7400,5680],[7308,5635]]},
 {id:"tarn",x:8000,y:5902,colors:["#244b56","#376773","#627b69"],shore:[
  [7838,5808],[7974,5784],[8106,5814],[8205,5852],[8266,5946],[8224,6020],[8108,6097],[8055,6100],
  [7970,6131],[7862,6095],[7826,6021],[7807,5975],[7795,5928]]},
 {id:"rock",x:7404,y:6275,colors:["#365958","#527372","#7c8d6c"],shore:[
  [7259,6250],[7318,6181],[7430,6162],[7508,6201],[7546,6268],[7522,6330],[7421,6384],[7338,6348],[7268,6310]]},
];
const average=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
const ponds=Object.freeze(definitions.map(f=>{
 const outline=f.shore.flatMap((p,i)=>{
  const a=average(f.shore[(i+f.shore.length-1)%f.shore.length],p),b=average(p,f.shore[(i+1)%f.shore.length]);
  return Array.from({length:7},(_,k)=>{
   const t=k/7,u=1-t;return Object.freeze([u*u*a[0]+2*u*t*p[0]+t*t*b[0],u*u*a[1]+2*u*t*p[1]+t*t*b[1]]);
  });
 });
 return Object.freeze({...f,outline:Object.freeze(outline)});
}));
const shapes=Object.freeze(ponds.map(p=>p.outline));
const route=Object.freeze([[7820,4440],[7820,5332],[7733,5522],[7680,5720],[7656,5900],[7610,6080],[7678,6215],[7640,6308]].map(Object.freeze));
const propRows=Object.freeze([
 ["roundRock",7237,5503,67],["goldOak",7309,5411,104],["goldOak",7505,5439,119],["whiteBush",7283,5643,40],
 ["oak",7353,5733,120],["stonePair",7499,5692,78],["grassA",7532,5662,68],["goldOak",7838,5729,121],
 ["roundRock",8077,5733,68],["oak",8175,5802,115],["goldOak",8283,5937,124],["stonePair",8218,6070,70],
 ["goldOak",8087,6176,117],["roundRock",7988,6159,87],["deepOak",7760,6100,118],["whiteBush",7846,6114,39],
 ["rockLine",7257,6174,91],["roundRock",7336,6152,66],["stonePair",7455,6150,74],["flatRock",7548,6236,77],
 ["roundRock",7563,6327,89],["goldOak",7441,6473,102],["deepOak",7278,6421,117]
].map(Object.freeze));
const inArea=(x,y,pad=0)=>x>=area.left-pad&&x<=area.right+pad&&y>=area.top-pad&&y<=area.bottom+pad;
const slices=[];
function crossings(poly,y){
 const a=[];
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [x0,y0]=poly[i],[x1,y1]=poly[j];
  if((y0>y)!==(y1>y))a.push(x0+(x1-x0)*(y-y0)/(y1-y0));
 }
 return a.sort((u,v)=>u-v);
}
for(const p of ponds)for(let y=area.top+4;y<area.bottom;y+=8){
 const line=crossings(p.outline,y);
 for(let i=0;i<line.length;i+=2)if(line[i+1]>line[i])slices.push(Object.freeze({x:(line[i]+line[i+1])/2,y,hw:(line[i+1]-line[i])/2,hh:4,pond:p.id}));
}
function wet(x,y,pad=0){return inArea(x,y,pad)&&slices.some(o=>Math.abs(o.x-x)<=o.hw+pad&&Math.abs(o.y-y)<=o.hh+pad);}
function solids(p,r=0){
 if(!p||!inArea(p.x,p.y,r))return [];
 return slices.filter(o=>Math.abs(o.x-p.x)<=o.hw+r&&Math.abs(o.y-p.y)<=o.hh+r);
}
function trailRange(x,y){
 let best=1e8;
 for(let i=1;i<route.length;i++){
  const [a,b]=route[i-1],[c,d]=route[i],dx=c-a,dy=d-b,t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
  best=Math.min(best,Math.hypot(x-a-dx*t,y-b-dy*t));
 }
 return best;
}
const changed=new Map();
function margin(row){
 const [type,x,y,w]=row;
 if(x<7000||x>8410||y<4380||y>6530)return row;
 const key=type+":"+x.toFixed(3)+":"+y.toFixed(3);
 if(changed.has(key))return changed.get(key);
 const fits=(xx,yy)=>!(wet(xx,yy-.32*w,Math.min(w*.30,29))||trailRange(xx,yy-.40*w)<31+w*.33);
 if(fits(x,y))return row;
 let moved=row;
 for(let r=42;r<400&&moved===row;r+=41)for(const a of [.1,Math.PI,1.2,-1.4,.7,-2.3,-.7,2.3]){
  const xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;
  if(fits(xx,yy)&&propRows.every(p=>Math.hypot(p[1]-xx,p[2]-yy)>(p[3]+w)*.27)){
   moved=Object.freeze([type,xx,yy,w,...row.slice(4)]);break;
  }
 }
 changed.set(key,moved);return moved;
}
function trace(ctx,points,close=false){
 ctx.beginPath();
 for(let i=0;i<points.length;i++)i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i]);
 if(close)ctx.closePath();
}
const texture=new Image();texture.src="assets/terrain/frontier/dry.webp";
const textureCache=new WeakMap();
const inView=(c,w,h,pad=0)=>c.x+w>=area.left-pad&&c.x<=area.right+pad&&c.y+h>=4330&&c.y<=area.bottom+pad;
function draw(ctx,c,w,h,t=0){
 if(!inView(c,w,h,110))return;
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 for(const [l,col] of [[61,"#8f7e5448"],[49,"#aa905d7a"],[37,"#98835177"]]){
  trace(ctx,route);ctx.lineWidth=l;ctx.strokeStyle=col;ctx.stroke();
 }
 let pat=textureCache.get(ctx);
 if(!pat&&texture.complete&&texture.naturalWidth){pat=ctx.createPattern(texture,"repeat");if(pat)textureCache.set(ctx,pat);}
 if(pat){ctx.globalAlpha=.27;trace(ctx,route);ctx.lineWidth=32;ctx.strokeStyle=pat;ctx.stroke();ctx.globalAlpha=1;}
 const painted=window.LastShelterLandscape?.wetland?.(ctx,shapes,c,w,h);
 for(const p of ponds){
  const radX=p.id==="tarn"?277:p.id==="reed"?165:158,radY=p.id==="tarn"?195:135;
  if(p.x+radX+30<c.x||p.x-radX-30>c.x+w||p.y+radY+35<c.y||p.y-radY-35>c.y+h)continue;
  if(!painted){trace(ctx,p.outline,true);ctx.strokeStyle="#8a795293";ctx.lineWidth=28;ctx.stroke();}
  const g=ctx.createRadialGradient(p.x+.1*radX,p.y-16,8,p.x,p.y,radX);
  for(let i=0;i<3;i++)g.addColorStop([0,.57,1][i],p.colors[i]);
  trace(ctx,p.outline,true);ctx.fillStyle=g;ctx.fill();
  ctx.save();trace(ctx,p.outline,true);ctx.clip();
  trace(ctx,p.outline,true);ctx.lineWidth=26;ctx.strokeStyle="#81916671";ctx.stroke();
  trace(ctx,p.outline,true);ctx.lineWidth=3;ctx.strokeStyle="#acbda170";ctx.stroke();
  for(let i=0;i<83;i++){
   const x=p.x-radX+(i*71%541)/541*2*radX,y=p.y-radY+(i*47%349)/349*2*radY;
   const shift=Math.sin(t*.8+i)*4,b=8+(i*27%28);
   ctx.strokeStyle=["#b6cabc70","#92bac24e","#223e4459"][i%3];ctx.lineWidth=.75+(i%3)*.26;
   ctx.beginPath();ctx.moveTo(x+shift,y);ctx.quadraticCurveTo(x+b*.59,y-(i%3),x+b+shift,y+.7);ctx.stroke();
  }
  if(p.id==="reed")for(let i=0;i<22;i++){
   const a=i*2.39996,x=p.x+Math.cos(a)*(43+i*4.1),y=p.y+Math.sin(a)*(35+i*2.4),r=4+i%4;
   ctx.fillStyle=i%3?"#708550":"#9a995a";ctx.beginPath();ctx.moveTo(x,y);
   ctx.arc(x,y,r,a+.49,a+Math.PI*1.79);ctx.closePath();ctx.fill();
   ctx.strokeStyle="#334d3b99";ctx.lineWidth=.6;ctx.stroke();
  }
  if(p.id==="rock")for(let i=0;i<12;i++){
   const a=i*2.39996,x=p.x+Math.cos(a)*(57+i*4),y=p.y+Math.sin(a)*(49+i*3),rx=3+i%3*2;
   ctx.fillStyle=i%2?"#73786671":"#495e5460";
   ctx.beginPath();ctx.ellipse(x,y,rx,rx*.53,.18,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
  // Shore reeds are concentrated in clusters, with open overlooks elsewhere.
  for(let i=0;i<p.shore.length;i++){
   if((i+(p.id==="tarn"?2:0))%3!==0)continue;
   const [X,Y]=p.shore[i];
   for(let j=0;j<6;j++){
    const x=X+(j*5-12),y=Y+((j*7)%13)-3;
    ctx.strokeStyle=j%3?"#77815299":"#aa965fb0";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-1,y-6,x+(j%3-1)*5,y-13-j%4*3);ctx.stroke();
   }
  }
 }
 ctx.restore();
}
function onMap(scale,seen){
 if(!seen.includes(id))return "";
 return ponds.map(p=>'<polygon class="map-water" points="'+p.outline.map(([x,y])=>(x*scale).toFixed(2)+","+(y*scale).toFixed(2)).join(" ")+'"/>').join("");
}
window.LastShelterOakwoodPonds=Object.freeze({id,mark,ponds,route,props:propRows,wet,solids,margin,draw,onMap});
})();
