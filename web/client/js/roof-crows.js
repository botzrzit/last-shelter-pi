/* Decorative rooftop crows. Physical approach tests use the building footprint;
   drawing uses the painted roof surface, not the ground collision origin. */
(()=>{
"use strict";
const TILE=144,TAU=2*Math.PI,APPROACH=56,RETURN_DISTANCE=162,QUERY=270,SORT_SPACING=224;
// The survivor's registered standing anatomy is 46 world units. Perch sheets
// show a 12–15-unit bird; the separately framed flight sheets preserve a
// similar body length with 24–25 units for the widest spread.
const SCALE={perch:20/144,fly:26.15/144};
const PIVOTS={
 perch:{east:[222,327],west:[220,327],north:[224,318],south:[222,359]},
 fly:{east:[223,237],west:[230,255],north:[224,239],south:[222,247]}
};
const HQ={
 "hq-1":[.68,.30],"hq-6":[.60,.25],"hq-11":[.40,.25],"hq-16":[.61,.24],
 "restaurant-1":[.40,.18],"restaurant-6":[.37,.29],"restaurant-11":[.64,.32],"restaurant-16":[.30,.26],
 "scavenger-1":[.68,.31],"scavenger-4":[.68,.36],"scavenger-7":[.56,.27],"scavenger-10":[.62,.28],
};
const LEGACY={
 "village-cottage-amber":[.53,.36],"village-cottage-green":[.47,.36],"village-cottage-long":[.53,.40],
 "village-cottage-porch":[.46,.38],"village-cottage-stone":[.50,.40],"village-cottage-timber":[.49,.38],
 "village-cottage-veranda":[.53,.40],"village-barn":[.46,.39],
 "fishing-cabin-blue":[.48,.41],"fishing-cabin-cedar":[.49,.42],"abandoned-ruin-12":[.24,.39],
 "abandoned-ruin-14":[.26,.36],
};
const PACKED={
 "ironworks-passenger-station":[.33,.27],"warehouse-field-4":[.68,.32],"lastlight-cinder":[.46,.22],
 "willow-detail-blue-south":[.61,.20],"stonepass-detail-moss-north":[.42,.25],"willow-detail-grocer":[.42,.20],
 "alder-market-post":[.48,.23],"willow-detail-ivory-south":[.64,.23],"ironworks-dispatch":[.48,.21],
 "alder-market-outfitter":[.40,.27],"station":[.70,.36],"mountain-cottage-quartz":[.53,.26],
 "fishing-cabin-blue":[.45,.29],"lastlight-gable":[.58,.22],"village-cottage-timber":[.48,.30],
 "fishing-cabin-cedar":[.48,.30],"lastlight-porch":[.61,.20],"village-cottage-veranda":[.49,.30],
 "stonepass-detail-lime-south":[.56,.21],"willow-detail-market":[.49,.19],"warehouse-field-3":[.60,.22],
 "ashcross-slate":[.64,.24],"stonepass-detail-terracotta-north":[.53,.25],"lastlight-kiln":[.57,.30],
 "alder-market-grocer":[.48,.19],"willow-detail-post":[.65,.22],"alder-market-stationery":[.51,.28],
};
const tracks=new Map(),selection=new WeakMap(),FIGURES=["east","west","north","south"];
const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;};
const clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y);
function profile(s){
 if(!s?.bounds?.length||s.vehicle||typeof s.id!=="string")return null;
 const f=s.file;
 return (s.artCrop?PACKED[f]:f?.startsWith("morrow-facade-")?PACKED[f.slice(14)]:LEGACY[f]||PACKED[f])??null;
}
function selected(items,layout){
 if(!Array.isArray(items))return new Set();
 const seed=layout?.seed,prev=selection.get(items);
 if(prev&&prev.seed===seed)return prev.ids;
 const eligible=items.filter(s=>profile(s)&&(!layout||layout.perch(s.id)));
 const candidates=layout?layout.order("crow-rooftops",eligible.sort((a,b)=>a.id.localeCompare(b.id))):eligible.sort((a,b)=>Number(b.id==="rural-cottage-amber")-Number(a.id==="rural-cottage-amber")||hash(a.id)-hash(b.id));
 const cells=new Map(),ids=new Set();
 for(const s of candidates){
  const cx=Math.floor(s.x/SORT_SPACING),cy=Math.floor(s.y/SORT_SPACING);
  let blocked=false;
  for(let x=cx-1;x<=cx+1&&!blocked;x++)for(let y=cy-1;y<=cy+1&&!blocked;y++)
   blocked=(cells.get(x+":"+y)??[]).some(o=>Math.hypot(s.x-o.x,s.y-o.y)<SORT_SPACING);
  if(blocked)continue;
  const key=cx+":"+cy;if(!cells.has(key))cells.set(key,[]);
  cells.get(key).push(s);ids.add(s.id);
 }
 selection.set(items,{seed,ids});return ids;
}
function mapSite(s,b){
 const p=profile(s);
 if(!p||!b||!(b.w>0&&b.h>0))return null;
 let q=s.bounds[0];for(const o of s.bounds)if(o.hw*o.hh>q.hw*q.hh)q=o;
 return {id:"land:"+s.id,x:b.x+b.w*p[0],y:b.y+b.h*p[1],ground:q};
}
function shelterSite(f,b,design){
 const p=HQ[design];
 if(!p||!b||!(b.w>0&&b.h>0))return null;
 return {id:"camp:"+f.id,x:f.x+b.w*(p[0]-.5),y:b.y+b.h*p[1],ground:{x:f.x,y:f.y,hw:f.hw,hh:f.hh}};
}
function imageFor(kind,dir){
 const key=kind+"-"+dir;
 if(!tracks.has(key)&&typeof Image==="function"){
  const im=new Image;im.decoding="async";im.src="assets/crow/"+key+".webp";
  tracks.set(key,im);
 }
 return tracks.get(key);
}
const loaded=im=>im?.complete&&im.naturalWidth===TILE*4&&im.naturalHeight===TILE*2;
function within(p,v,pad=0){return p.x>=v.x-pad&&p.x<=v.x+v.w+pad&&p.y>=v.y-pad&&p.y<=v.y+v.h+pad;}
function edgeDistance(p,b){
 return Math.hypot(Math.max(0,Math.abs(p.x-b.x)-b.hw),Math.max(0,Math.abs(p.y-b.y)-b.hh));
}
function direction(dx,dy){
 return Math.abs(dx)>Math.abs(dy)?(dx<0?"west":"east"):(dy<0?"north":"south");
}
function create({sites=()=>[],play=()=>{}}={}){
 let t=0;
 const birds=new Map(),flights=new Set(),scan={x:0,y:0,w:QUERY*2,h:QUERY*2};
 let candidates=[],nextScan=0,lastX=Infinity,lastY=Infinity;
 function track(site){
  let b=birds.get(site.id);
  if(!b){
   const seed=hash(site.id);
   b={id:site.id,seed,site,mode:"perch",dir:FIGURES[seed%4],flight:null,returnAt:0};
   birds.set(site.id,b);
  }else b.site=site;
  return b;
 }
 function takeOff(b,p){
  const q=b.site.ground,dx=q.x-p.x,dy=q.y-p.y;
  const angle=Math.hypot(dx,dy)>.25?Math.atan2(dy,dx):((b.seed%4)*Math.PI/2);
  const bend=((b.seed>>>8)%2?1:-1)*(.13+(b.seed%11)*.018);
  b.flight={x:b.site.x,y:b.site.y,age:0,at:0,angle,bend,phase:(b.seed%8)*.12,
   dir:direction(Math.cos(angle),Math.sin(angle)),life:2.04+(b.seed%43)*.01,flapped:false};
  b.mode="flight";flights.add(b);
  play("crowCall",{x:b.site.x,y:q.y,gain:.59});
  // Start loading directions in range; an unloaded sprite is not replaced by
  // a fake silhouette or an incorrectly drained roof shadow.
  imageFor("fly",b.flight.dir);
 }
 function update(dt,player,{canStart=true}={}){
  if(!(dt>0)||!Number.isFinite(dt))return;
  dt=Math.min(.12,dt);t+=dt;
  for(const b of flights){
   const q=b.flight;q.age+=dt;
   if(q.age>=q.life){
    b.mode="away";b.returnAt=t+26+(b.seed%17);
    b.flight=null;flights.delete(b);continue;
   }
   const a=q.angle+q.bend*Math.min(1,q.age*.75),speed=65+67*Math.min(1,q.age*3);
   q.x+=Math.cos(a)*speed*dt;q.y+=Math.sin(a)*speed*dt;
   q.dir=direction(Math.cos(a),Math.sin(a));q.at=46*(1-Math.exp(-q.age*2.8));
   if(q.age>=.09&&!q.flapped){
    q.flapped=true;
    if(canStart)play("crowWing",{x:q.x,y:b.site.ground.y,gain:.53});
   }
  }
  if(!valid(player)||!canStart){nextScan=0;return;}
  if(t>=nextScan||Math.hypot(player.x-lastX,player.y-lastY)>50){
   Object.assign(scan,{x:player.x-QUERY,y:player.y-QUERY});lastX=player.x;lastY=player.y;
   candidates=sites(scan).map(track);nextScan=t+.23;
  }
  for(const b of candidates){
   const d=edgeDistance(player,b.site.ground);
   if(b.mode==="away"&&t>=b.returnAt&&d>RETURN_DISTANCE){
    b.dir=FIGURES[(b.seed+Math.floor(t))%4];b.mode="perch";
   }
   if(b.mode!=="perch")continue;
   if(d<APPROACH&&loaded(imageFor("perch",b.dir)))takeOff(b,player);
   else if(d<138){
    // The approach ring has already preloaded the first plausible escape atlas.
    const p=b.site.ground;imageFor("fly",direction(p.x-player.x,p.y-player.y));
   }
  }
 }
 function draw(ctx,v){
  const pad={x:v.x-21,y:v.y-21,w:v.w+42,h:v.h+42};
  let shown=0;
  for(const site of sites(pad)){
   if(!within(site,v,22))continue;
   const b=track(site);if(b.mode!=="perch")continue;
   const k=(b.seed+Math.floor(t*(1.6+(b.seed%5)*.10)))%8;
   if(paint(ctx,"perch",b.dir,k,site.x,site.y,1))shown++;
  }
  for(const b of flights){
   const q=b.flight,x=q.x,y=q.y-q.at;
   if(!within({x,y},v,26))continue;
   const max=Math.max(0,(q.life-q.age)/.27);
   const k=Math.floor(q.age*15+q.phase)%8;
   if(paint(ctx,"fly",q.dir,k,x,y,Math.min(1,max)))shown++;
  }
  return shown;
 }
 return {update,draw};
}
function paint(ctx,kind,dir,k,x,y,opacity){
 const im=imageFor(kind,dir);
 if(!loaded(im))return false;
 const [ax,ay]=PIVOTS[kind][dir],scale=SCALE[kind],px=ax*TILE/443,py=ay*TILE/443;
 ctx.save();
 ctx.globalAlpha*=opacity;
 if(kind==="perch"){
  ctx.fillStyle="#16191459";ctx.beginPath();ctx.ellipse(x+.3,y+.65,2.7,.85,-.045,0,TAU);ctx.fill();
 }
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 const size=TILE*scale;
 ctx.drawImage(im,k%4*TILE,Math.floor(k/4)*TILE,TILE,TILE,x-px*scale,y-py*scale,size,size);
 ctx.restore();return true;
}
window.LastShelterRoofCrows=Object.freeze({create,mapSite,shelterSite,profile,selected});
})();
