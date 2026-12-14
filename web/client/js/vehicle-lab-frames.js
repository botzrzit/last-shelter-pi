/* Private vehicle test: original whole-body cells, physical cabin occlusion, and impact art. */
(()=>{
"use strict";
const cap=(n,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(n)?n:a));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=cap(t);return t*t*(3-2*t);};
const length=(x,y)=>Math.hypot(x,y);
const roleAliases={builder:"samer",gardener:"layan",medic:"neda",scout:"younes",guard:"karima"};
// Source artwork is also used in normal play. Each key uses exactly one complete cell
// at the standard in-game scale. The toe anchors were measured on the painted boot soles.
const looks={
 survivor:{files:["assets/survivor-v150/east.webp","assets/survivor-v150/west.webp"],w:240,h:218,s:.5,rows:[0,0],pivot:[[[118,168],[128,168],[115,168],[132,168],[131,168],[126,168],[121,168],[118,168]],[[120,168],[111,168],[107,168],[108,168],[105,168],[116,168],[118,168],[119,168]]],sequence:[0,0,1,1,2,3,5,7]},
 samer:{pivot:[[[68,116],[49,116],[75,117],[46,117],[80,117]],[[58,116],[81,116],[69,117],[87,117],[50,116]]],sequence:[0,0,1,1,3,4,2,0]},
 layan:{pivot:[[[65,116],[56,116],[62,116],[85,116],[73,116]],[[62,116],[44,117],[58,116],[43,117],[57,116]]],sequence:[0,0,3,3,1,4,2,0]},
 neda:{pivot:[[[68,117],[49,116],[74,117],[48,116],[49,116]],[[59,116],[83,116],[63,116],[47,116],[50,116]]],sequence:[0,0,1,1,3,4,2,0]},
 younes:{pivot:[[[67,116],[81,117],[65,116],[78,116],[54,116]],[[57,117],[46,117],[58,117],[45,116],[53,116]]],sequence:[0,0,3,3,1,4,2,0]},
 karima:{pivot:[[[64,116],[82,116],[69,116],[82,116],[70,116]],[[61,116],[42,117],[58,116],[43,116],[55,116]]],sequence:[0,0,1,1,3,4,2,0]}
};
for(const [name,s] of Object.entries(looks))if(name!=="survivor"){
 const file="assets/crew/"+name+"-classic-walk.webp";
 Object.assign(s,{files:[file,file],w:128,h:128,s:.44,rows:[2,3]});
}
const images=new Map();
function art(path){
 if(!images.has(path)){
  const image=window.LastShelterAssetLoader?.image(path)??new Image();
  if(!image.src){image.decoding="async";image.src=path;}
  images.set(path,image);
 }
 return images.get(path);
}
const isReady=image=>!!(image?.complete&&image.naturalWidth&&image.naturalHeight);
const carImage=()=>art("assets/frontier/car-11.webp");
const zombieFiles=new Set(["armored","climber","crawler","drifter","drowned","ember","ferryman","herder","lurker","medic","miner","scavenger","spore","sprinter","straggler","warden","watchman","welder"]);
function zombieImage(name){
 if(name==="tank"||name==="brute")return art("assets/zombies/tank-painted-v127.webp");
 if(zombieFiles.has(name))return art("assets/zombies/"+name+"-full.webp");
 return art("assets/zombies/walker-painted-v127.webp");
}
const lookup=id=>looks[roleAliases[id]??id]??looks.survivor;
function preload(roles=Object.keys(looks),types=["walker","drifter","sprinter","tank"]){carImage();for(const id of roles)for(const file of lookup(id).files)art(file);for(const type of types)zombieImage(type);}
function poly(ctx,p){
 ctx.beginPath();ctx.moveTo(...p[0]);for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);ctx.closePath();
}
function stroke(ctx,p,color,width){
 ctx.beginPath();ctx.moveTo(...p[0]);for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);
 ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function oval(ctx,x,y,rx,ry,color,a=0){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,a,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function pose(table,t){
 let i=1;while(i<table.length-1&&t>table[i][0])i++;
 const a=table[i-1],b=table[i],f=smooth((t-a[0])/(b[0]-a[0]));return a.map((v,j)=>mix(v,b[j],f));
}
// 1–2: planted approach/settle, 3–4: hold the forward glove near the latch,
// 5–7: two steps with smaller lead-foot travel as the body passes the sill,
// 8: last whole-body cell is visible only through the cabin aperture.
const actorBeats=[0,.105,.195,.315,.48,.605,.74,.86];
const actorFrame=t=>Math.max(0,actorBeats.findLastIndex(mark=>t>=mark));
function cabinClip(ctx,{carX,carY,heading},p){
 if(![carX,carY].every(Number.isFinite)||p<.61)return;
 const b=basis(heading,1),get=s=>mapCar(carX,carY,b,s),
  aperture=[[137,83],[143,59],[161,48],[172,41],[180,68],[181,82],[171,111],[145,120]].map(get);
 // Outside stays visible below the near edge; inside, only the door/window opening
 // is visible. The edge catches the silhouette as the actor actually passes it.
 const apron=smooth((p-.61)/.29), edge=carY-59+apron*89;
 ctx.beginPath();
 ctx.moveTo(carX-160,edge);ctx.lineTo(carX+160,edge);ctx.lineTo(carX+160,carY+150);ctx.lineTo(carX-160,carY+150);ctx.closePath();
 // Same winding as the outdoor rectangle so overlapping paths form a union.
 if(b.flip)aperture.reverse();
 ctx.moveTo(aperture[0].x,aperture[0].y);for(let i=1;i<aperture.length;i++)ctx.lineTo(aperture[i].x,aperture[i].y);
 ctx.closePath();ctx.clip();
}
function actor(ctx,{role="survivor",x,y,facing=1,t=0,handleX,handleY,carX,carY,heading}={}){
 if(![x,y].every(Number.isFinite))return false;
 const s=lookup(role),dir=facing<0?1:0,a=art(s.files[dir]);
 if(!isReady(a))return false;
 const p=cap(t), stage=actorFrame(p);
 if(p>=.96)return true;
 const c=s.sequence[stage],anchor=s.pivot[dir][c],scale=s.s;
 ctx.save();
 // Keep the feet planted at the authored pivot. The small rise is the rigid
 // whole character lifting onto the running board, not a body deformation.
 const rise=3.6*smooth((p-.46)/.24)*(1-smooth((p-.75)/.21)),
  lean=(facing<0?-1:1)*.105*smooth((p-.53)/.23);
 const windowClip=Number.isFinite(carX)&&Number.isFinite(carY);
 if(!windowClip&&p>.84){ctx.restore();return true;}
 if(p<.64)oval(ctx,x,y+4,7.1,2.65,"rgba(31,29,20,.23)");
 cabinClip(ctx,{carX,carY,heading},p);
 ctx.translate(x,y+5-rise);if(lean)ctx.rotate(lean);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(a,c*s.w,s.rows[dir]*s.h,s.w,s.h,-anchor[0]*scale,-anchor[1]*scale,s.w*scale,s.h*scale);
 ctx.restore();return true;
}
// Photopainted truck source anchors. These coordinates are in car-11.webp pixels.
const hingeTop=[134,81],hingeLow=[123,132],latchLow=[188,111],latchTop=[184,56],handle=[174,81];
const units=122/270;
function carPoint([sx,sy]){return [(sx-135)*units,22+(sy-178)*units];}
function basis(heading,facing){
 const a=Number.isFinite(heading)?heading:facing<0?Math.PI:0,flip=Math.cos(a)>0;
 return {a,flip,turn:Math.sin(a)*(flip?.22:-.22)};
}
function mapCar(x,y,b,p){
 const [px,py]=carPoint(p),c=Math.cos(b.turn),s=Math.sin(b.turn);
 return {x:x+(px*c-py*s)*(b.flip?-1:1),y:y+(px*s+py*c)};
}
function handlePoint({x,y,heading,facing=1}={}){return mapCar(x,y,basis(heading,facing),handle);}
function openHandlePoint({x,y,heading,facing=1,t=0}={}){
 const p=smooth(cap(t));return mapCar(x,y,basis(heading,facing),[174-22*p,81+27*p]);
}
function triangleImage(ctx,img,S,D){
 const [a,b,c]=S,[u,v,w]=D,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 if(Math.abs(det)<.001)return;
 const xx=((v[0]-u[0])*(c[1]-a[1])-(w[0]-u[0])*(b[1]-a[1]))/det,
  xy=((w[0]-u[0])*(b[0]-a[0])-(v[0]-u[0])*(c[0]-a[0]))/det,
  yx=((v[1]-u[1])*(c[1]-a[1])-(w[1]-u[1])*(b[1]-a[1]))/det,
  yy=((w[1]-u[1])*(b[0]-a[0])-(v[1]-u[1])*(c[0]-a[0]))/det;
 ctx.save();poly(ctx,D);ctx.clip();ctx.transform(xx,yx,xy,yy,u[0]-a[0]*xx-a[1]*xy,u[1]-a[0]*yx-a[1]*yy);
 ctx.drawImage(img,0,0);ctx.restore();
}
function door(ctx,{x,y,facing=1,heading,t=0,layer="both"}={}){
 if(![x,y].every(Number.isFinite))return false;
 const p=cap(t);if(p<=.015)return true;
 const src=carImage(),b=basis(heading,facing),pull=smooth(p);
 const upper=carPoint(hingeTop),lower=carPoint(hingeLow),closedHi=carPoint(latchTop),closedLo=carPoint(latchLow);
 const newHi=carPoint([184-23*pull,56+30*pull]),newLo=carPoint([188-34*pull,111+36*pull]);
 ctx.save();ctx.translate(x,y);if(b.flip)ctx.scale(-1,1);ctx.rotate(b.turn);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 if(layer!=="flap"){
  const dark=ctx.createLinearGradient(upper[0],closedHi[1],closedLo[0],lower[1]);
  dark.addColorStop(0,"#242a2a");dark.addColorStop(.55,"#111b1f");dark.addColorStop(1,"#454038");
  ctx.save();ctx.globalAlpha*=Math.min(1,p*4);
  poly(ctx,[upper,closedHi,closedLo,lower]);ctx.fillStyle=dark;ctx.fill();ctx.clip();
  const seat=[carPoint([166,67]),carPoint([175,66]),carPoint([183,75]),carPoint([177,104]),carPoint([156,111]),carPoint([153,103]),carPoint([165,94])];
  poly(ctx,seat);ctx.fillStyle="#655b4a";ctx.fill();
  stroke(ctx,[carPoint([167,70]),carPoint([176,73]),carPoint([171,99]),carPoint([157,105])],"#83715a",.9);
  stroke(ctx,[carPoint([127,128]),carPoint([188,109])],"#b5a080",1.4);
  ctx.restore();
 }
 if(layer!=="cabin"){
  ctx.save();
  // Small occlusion shadow followed by a hinged, texture-mapped body panel.
  oval(ctx,newLo[0]+2,newLo[1]+6,11*pull,3.4*pull,"rgba(20,22,22,.30)",-.10);
  poly(ctx,[upper,newHi,newLo,lower]);ctx.fillStyle="#647070";ctx.fill();
  if(isReady(src)){
   triangleImage(ctx,src,[hingeTop,latchTop,hingeLow],[upper,newHi,lower]);
   triangleImage(ctx,src,[latchTop,latchLow,hingeLow],[newHi,newLo,lower]);
  }
  // Raised window frame swings with the flap; the original window opening stays dark.
  if(p>.055){
   const w1=carPoint([140-4*pull,49+12*pull]),w2=carPoint([172-19*pull,38+26*pull]);
   poly(ctx,[upper,w1,w2,newHi]);ctx.fillStyle="rgba(68,92,93,.25)";ctx.fill();
   stroke(ctx,[upper,w1,w2,newHi],"#242a2a",1.75);
   stroke(ctx,[w1,w2,newHi],"#85877c",.60);
  }
  stroke(ctx,[upper,newHi,newLo,lower],"#242725",1.25);
  stroke(ctx,[newHi,newLo,lower],"#807c69",.75);
  const h=[mix(upper[0],newHi[0],.81)+1,mix(upper[1],newHi[1],.81)+10.5];
  stroke(ctx,[[h[0]-1.7,h[1]+.45],[h[0]+1.9,h[1]-.25]],"#b8ad8c",1.1);
  ctx.restore();
 }
 ctx.restore();return true;
}
const fallKeys=[
 [0,0,0,.045,0],[.11,2,1,.12,0],[.24,6,4,.23,1],[.40,11,7,.37,1],
 [.56,16,8,.49,2],[.73,20,5,.39,2],[.89,22,1,.19,3],[1,23,0,.11,3]
];
function zombie(ctx,{type="walker",x,y,dx=1,dy=0,t=0,phase="impact",r=13}={}){
 if(![x,y].every(Number.isFinite))return false;
 let src=zombieImage(type);
 if(!isReady(src)||src.naturalWidth!==768||src.naturalHeight!==1120){
  src=zombieImage("walker");if(!isReady(src))return false;
 }
 const p=cap(t),fall=phase==="impact",runningWheel=phase==="roll",q=pose(fallKeys,fall?p:1),d=length(dx,dy)||1,ux=dx/d,uy=dy/d,
  sign=Math.abs(ux)>.19?(ux>=0?1:-1):(uy>=0?1:-1),
  // Source drifter/sprinter tumble backward; large stock deaths fold forward.
  flip=(["walker","tank","brute"].includes(type)?sign<0:sign>0),
  scale=.44*(type==="tank"||type==="brute"?1.13:type==="crawler"?.92:1),
  slide=fall?q[1]:23, lift=fall?q[2]:runningWheel?2.5*Math.sin(Math.PI*p):0,
  ground=fall?0:smooth(p),row=5,col=fall?Math.min(3,Math.floor(Math.min(.9999,p)*4)):3,
  press=runningWheel? .23*Math.sin(Math.PI*p):0;
 ctx.save();ctx.translate(x+ux*slide,y+uy*slide);
 const body=cap((p-.46)/.48);
 oval(ctx,0,1,mix(r*.9,r*1.43,fall?body:1),mix(4,6,fall?body:1),"rgba(25,24,19,.42)");
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.translate(0,1-lift);
 ctx.rotate(fall?sign*q[3]*(1-body*.8):sign*(.106+press*.55));
 ctx.scale(flip?-1:1,1-press);
 if(phase==="ground")ctx.globalAlpha*=1-.22*ground;
 ctx.drawImage(src,col*192,row*160,192,160,-96*scale,-145*scale,192*scale,160*scale);
 ctx.restore();
 // Contact dust, not gore. Seeded per world location, no per-paint allocation or random state.
 const dust=fall?Math.max(0,1-Math.abs(p-.86)*6):runningWheel?Math.sin(Math.PI*p):0;
 if(dust>0){
  ctx.save();ctx.translate(x+ux*slide,y+uy*slide);
  for(let i=0;i<9;i++){
   const a=i*2.39996+x*.019, reach=(4+(i%4)*2)*(1+p*.7);
   oval(ctx,Math.cos(a)*reach,Math.sin(a)*reach*.46-p*3, .76+(i%3)*.63,.52+(i%3)*.38,"rgba(197,166,115,"+(dust*(.24+(i%3)*.09))+")",a);
  }
  ctx.restore();
 }
 return true;
}
window.LastShelterVehicleFrames=Object.freeze({preload,actor,door,zombie,handlePoint,openHandlePoint,actorFrame,roles:Object.freeze(Object.keys(looks))});
})();
