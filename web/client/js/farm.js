(()=>{
"use strict";
const art=window.LastShelterFarmArt;
if(!art?.crops?.length)return;
// Same bed IDs; the plots sit in the cleared southern strip, clear of the central entrance.
const xs=[476,564,652,740],rows=[843,922],coords=rows.flatMap(y=>xs.map(x=>[x,y]));
const strips=Object.freeze(rows.map(y=>Object.freeze({x:(xs[0]+xs.at(-1))/2,y,w:365,h:50})));
const plots=Object.freeze(coords.map(([x,y],i)=>Object.freeze({id:"plot-"+(i+1),n:i+1,x,y,w:88,h:46})));
const growTimes={wheat:160,carrot:180,potato:210,tomato:240,peas:150,onion:185,cabbage:215,corn:250};
const crops=Object.freeze(art.crops.filter(c=>/^[a-z][a-z-]+$/.test(c.id)&&c.stages.length).map((c,i)=>Object.freeze({
 ...c,stages:[...c.stages],ms:(growTimes[c.id]??180+i*20)*1000,yield:3
})));
if(!crops.length)return;
const byId=id=>crops.find(c=>c.id===id);
const path=(crop,kind)=>"assets/farm/"+crop+(kind?("-"+kind):"")+".webp";
const count=(n,d=0)=>Number.isInteger(n)?Math.min(999,Math.max(0,n)):d;
function read(raw){
 const beds={};
 for(const {id} of plots){
  const c=raw?.beds?.[id];
  if(c&&byId(c.crop)){
   const spec=byId(c.crop);
   beds[id]={crop:c.crop,wateredAt:Number.isFinite(c.wateredAt)&&c.wateredAt>0?c.wateredAt:0,
    duration:Number.isFinite(c.duration)?Math.max(spec.ms*.7,Math.min(spec.ms,c.duration)):spec.ms};
  }
 }
 return {beds,trampled:Object.fromEntries(plots.filter(p=>raw?.trampled?.[p.id]===true).map(p=>[p.id,true])),seeds:Object.fromEntries(crops.map(c=>[c.id,count(raw?.seeds?.[c.id],2)])),
  produce:Object.fromEntries(crops.map(c=>[c.id,count(raw?.produce?.[c.id])]))};
}
function stage(bed,now){
 const crop=byId(bed?.crop);
 if(!crop)return {state:"empty"};
 if(!bed.wateredAt)return {state:"dry",crop};
 const duration=bed.duration||crop.ms;
 const remaining=Math.max(0,duration-Math.max(0,now-bed.wateredAt));
 if(!remaining)return {state:"ready",crop,sprite:crop.stages.at(-1),remaining};
 const developing=crop.stages.length>1?crop.stages.slice(0,-1):crop.stages;
 const part=Math.min(developing.length-1,Math.floor((1-remaining/duration)*developing.length));
 return {state:"grow",crop,sprite:developing[part],remaining};
}
function change(data,id,action,value,now,bonuses={}){
 if(!plots.some(p=>p.id===id))return null;
 const phase=stage(data.beds[id],now);
 if(action==="plant"&&phase.state==="empty"&&byId(value)&&count(bonuses.restaurantLevel)>=byId(value).unlock&&data.seeds[value]>0){
  data.seeds[value]--;delete data.trampled?.[id];data.beds[id]={crop:value,wateredAt:0};return {action};
 }
 if(action==="water"&&phase.state==="dry"){
  data.beds[id].wateredAt=now;
  data.beds[id].duration=phase.crop.ms*(10-Math.min(3,count(bonuses.speedLevel)))/10;return {action};
 }
 if(action==="harvest"&&phase.state==="ready"){
  const crop=phase.crop,quantity=crop.yield+Math.min(3,count(bonuses.extraYield));
  if(data.produce[crop.id]+quantity>999||data.seeds[crop.id]>=999)return null;
  data.produce[crop.id]+=quantity;data.seeds[crop.id]++;
  delete data.beds[id];return {action,crop,quantity};
 }
 return null;
}
function trample(data,id){
 if(!data?.beds?.[id]||!plots.some(p=>p.id===id))return null;
 const crop=byId(data.beds[id].crop);if(!crop)return null;
 delete data.beds[id];(data.trampled??={})[id]=true;
 return crop;
}
const images=new Map();
function img(file){
 if(!images.has(file)){
  const asset=new Image();asset.decoding="async";asset.src=file;images.set(file,asset);
 }
 return images.get(file);
}
function sprite(ctx,file,x,y,w){
 const i=img(file);
 if(!i.complete||!i.naturalWidth)return;
 const h=i.naturalHeight*w/i.naturalWidth;
 ctx.drawImage(i,x-w/2,y-h,w,h);
}
function draw(ctx,data,cam,vw,vh,now){
 if(!data)return;
 const soil=path("plot"),tile=img(soil);
 const rendered=new Set();
 for(const {x,y,w,h} of strips)if(x+w/2>=cam.x&&x-w/2<=cam.x+vw&&y+h/2>=cam.y&&y-h/2<=cam.y+vh
   &&window.LastShelterWorldArt?.rect(ctx,"farm-strip",x,y,w,h))rendered.add(y);
 for(const p of plots){
  if(p.x+p.w/2<cam.x||p.x-p.w/2>cam.x+vw||p.y+p.h/2<cam.y||p.y-p.h/2-36>cam.y+vh)continue;
  const hasStrip=rendered.has(p.y);
  if(!hasStrip&&tile.complete&&tile.naturalWidth)ctx.drawImage(tile,p.x-p.w/2,p.y-p.h/2,p.w,p.h);
  else if(!hasStrip){ctx.save();ctx.fillStyle="#54422e";ctx.beginPath();ctx.ellipse(p.x,p.y,p.w*.43,p.h*.42,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  if(data.trampled?.[p.id])window.LastShelterWorldArt?.rect(ctx,"trampled-bed",p.x,p.y,76,40);
  const view=stage(data.beds[p.id],now);
  if(view.sprite){
   const f=path(view.crop.id,view.sprite);
   for(const [x,y] of [[-18,-4],[6,-7],[17,9],[-7,12]])sprite(ctx,f,p.x+x,p.y+y,29);
  }
  if(view.state==="dry"||view.state==="ready"){
   ctx.save();ctx.fillStyle=view.state==="ready"?"#f7d27a":"#9dd2db";
   ctx.strokeStyle="#2e2b20";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y-27,3.8,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
 }
}
const at=(x,y)=>plots.filter(p=>Math.abs(p.x-x)<=p.w/2+4&&Math.abs(p.y-y)<=p.h/2+7).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
const near=(p,b)=>Math.hypot(p.x-b.x,p.y-b.y)<=112;
const harvestArt=c=>path(c.id,c.harvest?"harvest":c.stages.at(-1));
window.LastShelterFarm=Object.freeze({plots,strips,crops,read,stage,change,trample,draw,at,near,path,harvestArt});
})();
