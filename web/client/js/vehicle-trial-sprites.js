/* Owner-selected car and wheel sheets. Loaded only by the isolated vehicle trial. */
(()=>{
"use strict";
const root="assets/vehicle-trial/",T=Math.PI*2,S=.38,CAR_CELL=152,WHEEL_CELL=120;
const carFrames=[
 [65,21,230,339,-90],[296,24,497,329,-71],[536,28,773,322,-62],[793,41,1068,310,-46],
 [1080,57,1375,302,-34],[1377,60,1661,307,-29],[1659,52,1937,307,140],[1905,50,2165,315,134],
 [36,382,203,674,90],[258,381,500,660,58],[510,402,781,659,42],[776,410,1065,643,29],
 [1080,407,1368,633,-163],[1370,389,1643,640,-138],[1642,378,1904,660,-125],[1939,361,2125,675,-102]
];
// Only paint a rolling hub over an existing near wheel. Front/rear views do not
// expose enough of the wheel face to replace it with the separate wheel art.
const visibleWheel={9:[[365,607,18,12,.8]],10:[[687,633,19,12,.56]],11:[[816,546,20,13,.53],[959,615,20,13,.53]]};
const lookup=new Map();
const width=122;
const rad=a=>a*Math.PI/180;
const diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
function load(file){
 if(!lookup.has(file))lookup.set(file,Object.assign(new Image(),{src:file}));
 return lookup.get(file);
}
const ready=im=>!!(im?.complete&&im.naturalWidth);
function prefetch(skin){
 const classic=load("assets/frontier/car-11.webp");
 if(skin!=="classic"){
  for(const f of ["truck-isolated-a","truck-isolated-b","wheel-isolated-a","wheel-isolated-b"])load(root+f+".webp");
  window.LastShelterRustDoor?.prefetch();
 }
 return classic;
}
function pose(heading){
 const a=Number.isFinite(heading)?heading:0;
 let idx=0,mirror=false,best=Infinity,d=0;
 for(let k=0;k<carFrames.length;k++){
  const base=rad(carFrames[k][4]);
  for(const flip of [false,true]){
   const delta=diff(a,flip?Math.PI-base:base),score=Math.abs(delta)+(flip?.055:0);
   if(score<best){best=score;idx=k;mirror=flip;d=delta;}
  }
 }
 const [x,y,r,b]=carFrames[idx];
 return {idx,mirror,rot:d,row:idx<8?0:350,x,y,r,b,cx:(x+r)/2,cy:(y+b)/2};
}
function map(car,f,x,y){
 const dx=(x-f.cx)*S*(f.mirror?-1:1),dy=(y-f.cy)*S;
 return {x:car.x+dx*Math.cos(f.rot)-dy*Math.sin(f.rot),y:car.y+dx*Math.sin(f.rot)+dy*Math.cos(f.rot)-11};
}
function rustGeo(car){
 const f=pose(car.heading);
 if(f.idx===11){
  const from=coords=>{
   const q=map(car,f,...coords);
   return [q.x,q.y];
  };
  return {shape:[[932,543],[916,592],[845,554],[866,511]].map(from), seat:map(car,f,891,533), f};
 }
 const a=car.heading,c=Math.cos(a),s=Math.sin(a),sign=c>=0?1:-1;
 const pt=(k,j,h)=>[car.x+k*c-sign*j*s,car.y+k*s*.76+sign*j*c*.76-h];
 return {shape:[pt(19,17,21),pt(20,21,3),pt(-10,21,3),pt(-12,18,20)],seat:{x:car.x+4*c,y:car.y-17},f};
}
function doorShape(car,t){
 const g=rustGeo(car),[a,b,c,d]=g.shape,v=Math.cos(car.heading)>=0?1:-1,n=ease(t);
 const k={x:-Math.sin(car.heading)*v,y:Math.cos(car.heading)*v};
 return {...g,opened:[a,b,[c[0]+k.x*20*n,c[1]+k.y*16*n+5*n],[d[0]+k.x*24*n,d[1]+k.y*17*n+6*n]]};
}
function getHand(car,t=0){
 if(car.skin==="rust"){
  const {opened:[,,c,d]}=doorShape(car,t);return {x:d[0]*.68+c[0]*.32,y:d[1]*.68+c[1]*.32};
 }
 const f=window.LastShelterVehicleFrames,q={x:car.x,y:car.y,heading:car.heading,t};
 return (t>0?f?.openHandlePoint(q):f?.handlePoint(q))||{x:car.x-(Math.cos(car.heading)>=0?18:-18),y:car.y-21};
}
function station(car){
 const h=getHand(car),side=Math.cos(car.heading)>0?-1:1;
 if(car.skin==="rust"){
  const {seat}=rustGeo(car);
  return {x:h.x+side*9,y:car.y+36,face:-side,seatX:seat.x,seatY:seat.y+12,handleX:h.x,handleY:h.y};
 }
 return {x:h.x+side*12,y:car.y+30,face:-side,seatX:car.x+side*10,seatY:car.y-8,handleX:h.x,handleY:h.y};
}
function poly(ctx,p){
 ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();
}
function door(ctx,car,t,layer){
 if(t<=.004)return false;
 const geometry=doorShape(car,t);
 if(window.LastShelterRustDoor?.paint(ctx,geometry,t,layer))return true;
 const {shape,opened}=geometry;
 ctx.save();
 if(layer!=="flap"){
  poly(ctx,shape);ctx.fillStyle="#20201beb";ctx.fill();ctx.lineWidth=1.25;ctx.strokeStyle="#847662";ctx.stroke();
 }
 if(layer!=="cabin"){
  poly(ctx,opened);ctx.fillStyle="#8e7e62";ctx.fill();ctx.strokeStyle="#d2baa0";ctx.lineWidth=1.2;ctx.stroke();
  const [a,b,c,d]=opened, inset=(p,q,v)=>[p[0]+(q[0]-p[0])*v,p[1]+(q[1]-p[1])*v];
  poly(ctx,[inset(a,d,.12),inset(a,b,.46),inset(d,c,.47),inset(d,a,.12)]);ctx.fillStyle="#352f28";ctx.fill();
  const h=getHand(car,t);ctx.fillStyle="#e0c9a4";ctx.fillRect(h.x-2,h.y-1,4,1.6);
 }
 ctx.restore();return true;
}
function clipActor(ctx,car,t){
 if(t<.63)return;
 const edge=car.y-45+ease((t-.63)/.29)*92;
 ctx.beginPath();ctx.rect(car.x-160,edge,320,210);ctx.clip();
}
function paintClassic(ctx,car,im){
 if(!ready(im))return false;
 ctx.save();ctx.translate(car.x,car.y);
 const h=car.heading, flip=Math.cos(h)>0;if(flip)ctx.scale(-1,1);
 ctx.rotate(Math.sin(h)*(flip?.22:-.22));
 const height=width*im.naturalHeight/im.naturalWidth;ctx.drawImage(im,-width/2,-height+22,width,height);
 ctx.restore();return true;
}
function paintWheel(ctx,f,car,rolling,clock){
 if(!rolling||!visibleWheel[f.idx])return;
 const speed=car.wheelSP??.5;
 const turn=(clock*clamp(speed,.18,1)/47)|0,sequence=speed>.66?[4,5,6,7,8,9,10,11]:[1,2,3,12,13,14,15];
 const k=sequence[turn%sequence.length],offset=k>=8?350:0;
 const j=k%8,sx=(j%4)*WHEEL_CELL,sy=(j>>2)*WHEEL_CELL,im=load(root+(offset?"wheel-isolated-b":"wheel-isolated-a")+".webp");
 if(!ready(im))return;
 for(const [x,y,w,h,a] of visibleWheel[f.idx]){
  const p=map(car,f,x,y);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a*(f.mirror?-1:1)+f.rot);
  ctx.beginPath();ctx.ellipse(0,0,w/2,h/2,0,0,T);ctx.clip();
  ctx.globalAlpha=.72;ctx.drawImage(im,sx,sy,WHEEL_CELL,WHEEL_CELL,-w*.65,-h*.64,w*1.3,h*1.28);
  ctx.restore();
 }
}
function paint(ctx,car,rolling=false,clock=0){
 const a=car.heading;ctx.save();
 ctx.fillStyle="#211b136a";ctx.beginPath();ctx.ellipse(car.x+1,car.y+8,46,16,a,0,T);ctx.fill();
 if(rolling){
  for(let j=0;j<4;j++){const t=(clock/420+j*.25)%1,side=j%2?1:-1;
   ctx.beginPath();ctx.ellipse(car.x-Math.cos(a)*(29+t*29)+Math.sin(a)*side*8,car.y-Math.sin(a)*(28+t*26)-Math.cos(a)*side*8,
    3+t*7,2+t*3,a,0,T);ctx.fillStyle=`rgba(195,164,109,${.30*(1-t)})`;ctx.fill();}
 }
 ctx.restore();
 if(car.skin!=="rust")return paintClassic(ctx,car,load("assets/frontier/car-11.webp"));
 const f=pose(a),j=f.idx%8,im=load(root+(f.row?"truck-isolated-b":"truck-isolated-a")+".webp");
 if(!ready(im))return paintClassic(ctx,car,load("assets/frontier/car-11.webp"));
 ctx.save();ctx.translate(car.x,car.y-11);ctx.rotate(f.rot);
 if(f.mirror)ctx.scale(-1,1);
 ctx.drawImage(im,(j%4)*CAR_CELL,(j>>2)*CAR_CELL,CAR_CELL,CAR_CELL,-CAR_CELL/2,-CAR_CELL/2,CAR_CELL,CAR_CELL);
 ctx.restore();paintWheel(ctx,f,car,rolling,clock);return true;
}
window.LastShelterVehicleTurnArt=Object.freeze({paint,prefetch,warmDoor(){},station,hand:getHand,door,clipActor,pose});
})();
