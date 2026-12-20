/* Owner-selected car and wheel sheets. Loaded only by the isolated vehicle trial. */
(()=>{
"use strict";
const root="assets/vehicle-trial/",T=Math.PI*2,CAR_CELL=152,WHEEL_CELL=120;
// Measured against the shipped 152px cells: heading, front/rear roof pillars,
// the left-side offset at the beltline, and exposed hubs (not entire tires).
const frames=[
 [-90,[76,54],[76,84],[-21,0]],[-71,[84,55],[72,82],[-19,-7]],
 [-62,[84,58],[69,84],[-18,-9]],[-46,[86,60],[66,82],[-14,-13]],
 [-34,[89,62],[63,80],[-12,-14]],[-29,[89,62],[64,79],[-11,-14]],
 [140,[66,77],[88,59],[13,13]],[134,[65,79],[87,57],[14,12]],
 [90,[76,79],[76,48],[20,0]],[58,[85,81],[66,56],[16,-11]],
 [42,[87,79],[64,58],[13,-13]],[29,[90,77],[63,61],[9,-14]],
 [-163,[65,63],[91,73],[-6,15]],[-138,[66,60],[88,80],[-12,13]],
 [-125,[65,59],[84,83],[-15,11]],[-102,[72,54],[79,85],[-19,4]]
];
const visibleWheel={
 3:[[60,115,12,8,-.65],[110,70,12,8,-.65]],
 4:[[59,116,12,8,-.46],[112,83,12,8,-.46]],
 5:[[63,117,12,8,-.44],[112,78,12,8,-.44]],
 7:[[59,117,12,8,-.73]],9:[[68,116,12,8,.91]],10:[[61,115,12,8,.63]],
 11:[[56,92,12,8,.37],[91,111,13,9,.37]],
 12:[[53,88,12,8,.35],[100,113,12,8,.35]],
 13:[[60,94,12,8,.59],[92,114,12,8,.59]],
 14:[[62,98,12,8,.73],[89,118,12,8,.73]]
};
const lookup=new Map();
const rad=a=>a*Math.PI/180;
const diff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
function load(file){
 const warmed=window.LastShelterAssetLoader?.image(file);if(warmed)return warmed;
 if(!lookup.has(file))lookup.set(file,Object.assign(new Image(),{src:file}));
 return lookup.get(file);
}
const ready=im=>!!(im?.complete&&im.naturalWidth);
const paths=Object.freeze(["truck-isolated-a","truck-isolated-b","wheel-isolated-a","wheel-isolated-b","rust-door-frames"].map(f=>root+f+".webp"));
function prefetch(){for(const path of paths)load(path);}
function readyBody(){return paths.slice(0,2).every(p=>ready(load(p)));}
function pose(heading){
 const a=Number.isFinite(heading)?heading:0;
 let idx=0,mirror=false,best=Infinity,d=0;
 for(let k=0;k<frames.length;k++){
  // Row 1, cell 7 has a second cargo bed painted where the hood belongs.
  // Never display it; adjacent correctly painted views cover this heading.
  if(k===6)continue;
  const base=rad(frames[k][0]);
  for(const flip of [false,true]){
   if(flip&&(k===0||k===8))continue;
   const delta=diff(a,flip?Math.PI-base:base),score=Math.abs(delta)+(flip?.022:0);
   if(score<best){best=score;idx=k;mirror=flip;d=delta;}
  }
 }
 return {idx,mirror,rot:d,row:idx<8?0:350};
}
const transform=(f,x,y)=>[(x*(f.mirror?-1:1))*Math.cos(f.rot)-y*Math.sin(f.rot),(x*(f.mirror?-1:1))*Math.sin(f.rot)+y*Math.cos(f.rot)];
function map(car,f,x,y){
 const [dx,dy]=transform(f,x-CAR_CELL/2,y-CAR_CELL/2);
 return {x:car.x+dx,y:car.y+dy-11};
}
const point=(car,f,x,y)=>{const p=map(car,f,x,y);return [p.x,p.y];};
function doorShape(car,t=0){
 const f=pose(car.heading),[,front,rear,left]=frames[f.idx],a0=Number.isFinite(car.heading)?car.heading:0;
 const c0=Math.cos(a0),s0=Math.sin(a0),near=c0>=0?1:-1;
 const [ox,oy]=transform(f,...left);
 // Restore the visible side from the earlier entry sequence, even when the
 // driving frame is mirrored. All door, hand and body anchors use that side.
 const sign=(ox*(-s0)*near+oy*c0*.84*near)>=0?1:-1;
 const offset=left.map(v=>v*sign);
 const l=Math.hypot(ox,oy)||1,out=[ox*sign/l,oy*sign/l];
 const side=(q,scale,dy)=>point(car,f,q[0]+offset[0]*scale,q[1]+offset[1]*scale+dy);
 const a=side(front,.76,0),b=side(front,.99,14),c=side(rear,.99,16),d=side(rear,.76,0);
 // A door is hinged: the latch moves on an arc, shortening the edge as
 // the panel rotates. The same calibrated pivots serve both body and cabin.
 const swing=ease(t),angle=swing*Math.PI*.48;
 const move=(v,hinge)=>[hinge[0]+(v[0]-hinge[0])*Math.cos(angle)+out[0]*25*Math.sin(angle),
  hinge[1]+(v[1]-hinge[1])*Math.cos(angle)+out[1]*20*Math.sin(angle)];
 const seat=map(car,f,(front[0]+rear[0])*.5,(front[1]+rear[1])*.5);
 return {shape:[a,b,c,d],opened:[a,b,move(c,b),move(d,a)],seat,out};
}
function getHand(car,t=0){
 const {opened:[,,c,d]}=doorShape(car,t);return {x:d[0]*.68+c[0]*.32,y:d[1]*.68+c[1]*.32};
}
function station(car){
 const h=getHand(car),{seat}=doorShape(car),a=Number.isFinite(car.heading)?car.heading:0;
 const c=Math.cos(a),s=Math.sin(a),dx=h.x-car.x,dy=(h.y+23-car.y)/.84;
 const along=clamp(dx*c+dy*s,-22,22),side=c>=0?39:-39;
 const x=car.x+c*along-s*side,y=car.y+(s*along+c*side)*.84;
 return {x,y,face:x>h.x?-1:1,seatX:seat.x,seatY:seat.y+12,handleX:h.x,handleY:h.y};
}
function door(ctx,car,t,layer){
 return t>.004&&!!window.LastShelterRustDoor?.paint(ctx,doorShape(car,t),t,layer);
}
function clipActor(ctx,car,t){
 if(t<.6)return;
 const {seat}=doorShape(car);
 // Cover the actor from the sill upward toward the seat without cutting
 // the entire scene at a fixed, orientation-independent ground height.
 const edge=seat.y-36+ease((t-.60)/.26)*56;
 ctx.beginPath();ctx.rect(seat.x-145,edge,290,190);ctx.clip();
}
function paintWheel(ctx,f,car,rolling,clock){
 if(!rolling||!visibleWheel[f.idx])return;
 const speed=clamp(car.wheelSP??.5),distance=car.wheelDistance??clock*speed/16;
 const turn=Math.max(0,Math.floor(distance/4))%4;
 const k=speed>.67?4+turn:speed>.37?8+turn:turn,offset=k>=8?350:0;
 const j=k%8,sx=(j%4)*WHEEL_CELL,sy=(j>>2)*WHEEL_CELL,im=load(root+(offset?"wheel-isolated-b":"wheel-isolated-a")+".webp");
 if(!ready(im))return;
 for(const [x,y,w,h,a] of visibleWheel[f.idx]){
  const p=map(car,f,x,y);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(a*(f.mirror?-1:1)+f.rot);
  ctx.beginPath();ctx.ellipse(0,0,w/2,h/2,0,0,T);ctx.clip();
  ctx.globalAlpha*=.56;const crop=44;ctx.drawImage(im,sx+38,sy+39,crop,crop,-w/2,-h/2,w,h);
  ctx.restore();
 }
}
function paint(ctx,car,rolling=false,clock=0){
 const a=Number.isFinite(car.heading)?car.heading:0;ctx.save();
 ctx.fillStyle="#211b136a";ctx.beginPath();ctx.ellipse(car.x+1,car.y+8,46,16,a,0,T);ctx.fill();
 if(rolling){
  for(let j=0;j<4;j++){const t=(clock/420+j*.25)%1,side=j%2?1:-1;
   ctx.beginPath();ctx.ellipse(car.x-Math.cos(a)*(29+t*29)+Math.sin(a)*side*8,car.y-Math.sin(a)*(28+t*26)-Math.cos(a)*side*8,
    3+t*7,2+t*3,a,0,T);ctx.fillStyle=`rgba(195,164,109,${.30*(1-t)})`;ctx.fill();}
 }
 ctx.restore();
 const f=pose(a),j=f.idx%8,im=load(root+(f.row?"truck-isolated-b":"truck-isolated-a")+".webp");
 if(!ready(im))return false;
 ctx.save();ctx.translate(car.x,car.y-11);ctx.rotate(f.rot);
 if(f.mirror)ctx.scale(-1,1);
 ctx.drawImage(im,(j%4)*CAR_CELL,(j>>2)*CAR_CELL,CAR_CELL,CAR_CELL,-CAR_CELL/2,-CAR_CELL/2,CAR_CELL,CAR_CELL);
 ctx.restore();paintWheel(ctx,f,car,rolling,clock);return true;
}
window.LastShelterVehicleTurnArt=Object.freeze({paint,prefetch,readyBody,paths,warmDoor(){window.LastShelterRustDoor?.prefetch();},station,hand:getHand,door,clipActor,pose,doorShape});
})();
