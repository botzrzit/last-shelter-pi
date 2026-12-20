/* Last Shelter recovery vehicle: separate ownership and persistent, finite salvage jobs. */
(()=>{
"use strict";
const PRICE=1000, GEM_PRICE=240, SPEED=202, LOADED_SPEED=.66, RADIUS=23, WRECK_R=21, GAP=88, MIN_GAP=76, MAX_GAP=116;
const DEPOT=Object.freeze({id:"tow-yard",x:1075,y:758});
const SITES=Object.freeze([
 {id:"tow-wreck-south",x:918,y:1206,reward:22},
 {id:"tow-wreck-east",x:1535,y:1054,reward:30},
 {id:"tow-wreck-west",x:295,y:1010,reward:26},
].map(Object.freeze));
const SCOUT_ID="vehicle-wreck";
let mapSource,mapCars=[],mapObstacles=new Map();
function refreshMapCars(){
 const source=window.LastShelterLandmarks;
 if(mapSource===source)return;
 mapSource=source;
 mapCars=Object.freeze((source?.items||[]).filter(s=>/^car-\d+$/.test(s.file)));
 mapObstacles=new Map(mapCars.flatMap(s=>s.bounds.map(b=>[b,s.id])));
}
function landmarkCars(){refreshMapCars();return mapCars;}
function landmarkObstacleId(obstacle){refreshMapCars();return mapObstacles.get(obstacle);}
function canTow(id){return id===SCOUT_ID||SITES.some(s=>s.id===id)||landmarkCars().some(s=>s.id===id);}
function point(p,width,height){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
 return {x:Math.min(width-28,Math.max(28,p.x)),y:Math.min(height-28,Math.max(28,p.y)),heading:Number.isFinite(p.heading)?Math.atan2(Math.sin(p.heading),Math.cos(p.heading)):0};
}
function read(raw,width=4400,height=5000){
 const parked=raw?.owned===true&&point(raw,width,height);
 if(!parked)return null;
 const delivered=SITES.filter(x=>raw?.delivered?.includes?.(x.id)).map(x=>x.id);
 const moved={};
 for(const key of [SCOUT_ID,...SITES.map(s=>s.id),...landmarkCars().map(s=>s.id)]){
  const at=!delivered.includes(key)&&point(raw?.moved?.[key],width,height);
  if(at)moved[key]=at;
 }
 const id=canTow(raw?.attached)&&moved[raw.attached]&&Math.hypot(parked.x-moved[raw.attached].x,parked.y-moved[raw.attached].y)<=MAX_GAP?raw.attached:null;
 return {...parked,owned:true,moved,delivered,attached:id};
}
function purchaseWith(current,funds,at,price,currency){
 if(current?.owned||!Number.isSafeInteger(funds)||funds<price||!at||!Number.isFinite(at.x)||!Number.isFinite(at.y))return null;
 return {[currency]:funds-price,truck:{owned:true,x:at.x,y:at.y,heading:Math.PI/2,moved:{},delivered:[],attached:null}};
}
const purchase=(current,coins,at)=>purchaseWith(current,coins,at,PRICE,"coins");
const purchaseWithGems=(current,gems,at)=>purchaseWith(current,gems,at,GEM_PRICE,"gems");
function hook(s,w){
 if(!s||s.attached||!canTow(w?.id)||!Number.isFinite(w?.x)||!Number.isFinite(w?.y)||s.delivered.includes(w.id))return false;
 const d=Math.hypot(w.x-s.x,w.y-s.y);
 if(d<MIN_GAP||d>MAX_GAP)return false;
 s.moved[w.id]={x:w.x,y:w.y,heading:w.heading??0};s.attached=w.id;return true;
}
function release(s){if(!s?.attached)return false;s.attached=null;return true;}
function deliver(s,atYard){
 const id=s?.attached,site=SITES.find(p=>p.id===id);
 if(!atYard||!site||s.delivered.includes(id)||!s.moved[id])return 0;
 s.delivered.push(id);delete s.moved[id];s.attached=null;return site.reward;
}
// Move the towed object toward the truck only once the cable is taut. If the
// wreck catches on a solid, permit slack or other angles, never teleport it.
function follow(s,next,canSweep){
 if(!s.attached)return true;
 const w=s.moved[s.attached];
 const dx=next.x-w.x,dy=next.y-w.y,d=Math.hypot(dx,dy);
 if(d>=MIN_GAP&&d<=GAP)return true;
 // Keep the truck and wreck separate even when turning back into a slack
 // cable. Old saves can start too close; recover during the first clear move.
 const oldDist=Math.hypot(s.x-w.x,s.y-w.y);
 const gap=d<MIN_GAP?MIN_GAP:GAP;
 const ux=d>.001?dx/d:Math.cos(s.heading),uy=d>.001?dy/d:Math.sin(s.heading);
 const goal={x:next.x-ux*gap,y:next.y-uy*gap,heading:Math.atan2(uy,ux)};
 if(!canSweep(w,goal))return d<=MAX_GAP&&(d>=MIN_GAP||oldDist<MIN_GAP&&d>oldDist);
 Object.assign(w,goal);return true;
}
function footprint(p,r=RADIUS,id){return {x:p.x,y:p.y,hw:r-4,hh:r-5,parkedVehicle:true,towId:id};}
// Owner-supplied Willow Tow atlas. Positive y is south, and each selected
// cell preserves the original viewpoint and the painted wheels and winch.
const atlasNames=["willow-tow-left.png","willow-tow-right.png"];
const atlasPaths=Object.freeze(atlasNames.map(n=>"assets/vehicle-trial/"+n));
const headings=[[-90,-112.5,-135,-157.5,180,157.5,112.5,90],[-90,-67.5,-45,-22.5,0,22.5,67.5,90]];
const images=[];
function atlas(side){
 if(!images[side]){
  const path=atlasPaths[side],loaded=window.LastShelterAssetLoader?.image?.(path);
  if(loaded)images[side]=loaded;
  else if(typeof Image==="function"){images[side]=new Image();images[side].decoding="async";images[side].src=path;}
 }
 return images[side];
}
function pose(heading){
 let best=Infinity,result=null;
 for(let side=0;side<2;side++)for(let index=0;index<8;index++){
  const a=headings[side][index]*Math.PI/180,d=heading-a,delta=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)));
  if(delta<best){best=delta;result={side,index,heading:a};}
 }
 return result;
}
function cell(i){
 const col=i%4,row=i>>2,atX=x=>Math.floor(1774*x/4),atY=y=>Math.floor(887*y/2);
 return [atX(col),atY(row),atX(col+1)-atX(col),atY(row+1)-atY(row)];
}
function draw(ctx,p,kind){
 if(kind!=="truck"){
  return window.LastShelterVehicleTurnArt?.paint(ctx,{...p,skin:"rust",wheelSP:0},false,0)??false;
 }
 const f=pose(Number.isFinite(p.heading)?p.heading:0),image=atlas(f.side);
 if(!image?.complete||image.naturalWidth!==1774||image.naturalHeight!==887)return false;
 const [sx,sy,sw,sh]=cell(f.index),scale=.264,anchorX=sw/2,anchorY=sh/2+34;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(image,sx,sy,sw,sh,p.x-anchorX*scale,p.y-anchorY*scale,sw*scale,sh*scale);
 ctx.restore();return true;
}
function prefetch(){atlas(0);atlas(1);}
window.LastShelterTowTruck=Object.freeze({PRICE,GEM_PRICE,SPEED,LOADED_SPEED,RADIUS,WRECK_R,GAP,MIN_GAP,MAX_GAP,DEPOT,SITES,SCOUT_ID,landmarkCars,landmarkObstacleId,read,purchase,purchaseWithGems,hook,release,deliver,follow,footprint,draw,pose,prefetch,atlasPaths});
})();
