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
const AUTO_GROWTH=1.65, HOE_ART="assets/defense-prep/hoe.webp";
const path=(crop,kind)=>"assets/farm/"+crop+(kind?("-"+kind):"")+".webp";
const count=(n,d=0)=>Number.isInteger(n)?Math.min(999,Math.max(0,n)):d;
// Inside the first ring, south of the workshop route, with a clear space before the older field rows.
const starterPlot=Object.freeze({...plots[0],x:626,y:715,w:76,h:40});
const originalTrialPlots=Object.freeze([starterPlot,...plots.slice(1)]);
const fieldLevels=[1,5,7,9,11,13,15,17];
function activePlots(data,progressive=false){
 if(progressive==="original-trial")return originalTrialPlots;
 if(!progressive)return plots;
 const known=new Set([plots[0].id,...(Array.isArray(data?.builtPlots)?data.builtPlots:[])]);
 for(const p of plots)if(data?.beds?.[p.id]||data?.plans?.[p.id]||data?.prepared?.[p.id]===false||data?.trampled?.[p.id])known.add(p.id);
 return plots.filter(p=>known.has(p.id)).map(p=>p.n===1?starterPlot:p);
}
function nextPlot(data){
 const built=new Set(activePlots(data,true).map(p=>p.id)),plot=plots.find(p=>!built.has(p.id));
 if(!plot)return null;
 return {plot,level:fieldLevels[plot.n-1],wood:12+4*(plot.n-2),stone:5+2*(plot.n-2),energy:3+Math.floor((plot.n-2)/2)};
}
function buildPlot(data,plotId,stock){
 const plan=nextPlot(data);
 if(!plan||plan.plot.id!==plotId||!(stock.level>=plan.level&&stock.wood>=plan.wood&&stock.stone>=plan.stone&&stock.energy>=plan.energy))return null;
 data.builtPlots=[...activePlots(data,true).map(p=>p.id),plotId];
 return plan;
}
function read(raw){
 const beds={},prepared={},plans={};
 for(const {id} of plots){
  const c=raw?.beds?.[id];
  if(c&&byId(c.crop)){
   const spec=byId(c.crop);
   const automated=c.automated===true,max=spec.ms*(automated?AUTO_GROWTH:1);
   beds[id]={crop:c.crop,wateredAt:Number.isFinite(c.wateredAt)&&c.wateredAt>0?c.wateredAt:0,
    duration:Number.isFinite(c.duration)?Math.max(max*.7,Math.min(max,c.duration)):max};
   if(automated)beds[id].automated=true;
  }
  const plan=raw?.plans?.[id];
  if(byId(plan)||beds[id])plans[id]=byId(plan)?plan:beds[id].crop;
  if(!beds[id]&&raw?.prepared?.[id]===false)prepared[id]=false;
 }
 return {beds,prepared,plans,builtPlots:activePlots({...raw,beds,prepared,plans},true).map(p=>p.id),trampled:Object.fromEntries(plots.filter(p=>raw?.trampled?.[p.id]===true).map(p=>[p.id,true])),seeds:Object.fromEntries(crops.map(c=>[c.id,count(raw?.seeds?.[c.id],2)])),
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
function view(data,id,now){
 const phase=stage(data.beds[id],now);
 return phase.state==="empty"&&data.prepared?.[id]===false?{state:"prep"}:phase;
}
function automaticTask(data,id,now,bonuses={}){
 const phase=view(data,id,now),crop=byId(data.plans?.[id]);
 if(phase.state==="dry")return {action:"water",priority:0};
 if(phase.state==="prep")return {action:"prepare",priority:1};
 if(phase.state==="ready"){
  const c=phase.crop,quantity=c.yield+Math.min(3,count(bonuses.extraYield));
  return data.produce[c.id]+quantity<=999&&data.seeds[c.id]<999?{action:"harvest",priority:2}:null;
 }
 if(phase.state==="empty"&&crop&&crop.unlock<=count(bonuses.restaurantLevel)&&data.seeds[crop.id]>0)
  return {action:"plant",value:crop.id,priority:3};
 return null;
}
function change(data,id,action,value,now,bonuses={}){
 if(!plots.some(p=>p.id===id))return null;
 const phase=view(data,id,now);
 if(action==="prepare"&&phase.state==="prep"){
  delete data.prepared[id];delete data.trampled?.[id];return {action};
 }
 if(action==="plant"&&phase.state==="empty"&&byId(value)&&count(bonuses.restaurantLevel)>=byId(value).unlock&&data.seeds[value]>0){
  data.seeds[value]--;delete data.trampled?.[id];(data.plans??={})[id]=value;data.beds[id]={crop:value,wateredAt:0};return {action};
 }
 if(action==="water"&&phase.state==="dry"){
  data.beds[id].wateredAt=now;
  if(bonuses.automated)data.beds[id].automated=true;
  data.beds[id].duration=phase.crop.ms*(10-Math.min(3,count(bonuses.speedLevel)))/10*(bonuses.automated?AUTO_GROWTH:1);return {action};
 }
 if(action==="harvest"&&phase.state==="ready"){
  const crop=phase.crop,quantity=crop.yield+Math.min(3,count(bonuses.extraYield));
  if(data.produce[crop.id]+quantity>999||data.seeds[crop.id]>=999)return null;
  data.produce[crop.id]+=quantity;data.seeds[crop.id]++;
  delete data.beds[id];(data.prepared??={})[id]=false;return {action,crop,quantity};
 }
 return null;
}
function trample(data,id){
 if(!data?.beds?.[id]||!plots.some(p=>p.id===id))return null;
 const crop=byId(data.beds[id].crop);if(!crop)return null;
 delete data.beds[id];(data.trampled??={})[id]=true;(data.prepared??={})[id]=false;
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
function drawStubble(ctx,p){
 // Seeded by plot number: the same crop remnants persist after reloading.
 ctx.save();ctx.lineCap="round";
 for(let n=0;n<18;n++){
  const x=p.x+((n*37+p.n*11)%67)-33,y=p.y+((n*19+p.n*7)%29)-13;
  ctx.strokeStyle=n%3?"#a88851":"#dfba76";ctx.lineWidth=n%4===0?1.4:.9;
  ctx.beginPath();ctx.moveTo(x-3,y+2);ctx.lineTo(x+3,y-2-(n%3));ctx.stroke();
  ctx.fillStyle=n%2?"#725c34":"#8e793e";ctx.fillRect(x+1,y+2,3,1.4);
 }
 ctx.restore();
}
function quickOffer(data,player,now,progressive=false){
 const plot=activePlots(data,progressive).reduce((best,p)=>{
  const d=Math.hypot(player.x-p.x,player.y-p.y);
  return d<=70&&(!best||d<best.d)?{plot:p,d}:best;
 },null)?.plot;
 if(!plot)return null;
 const q=view(data,plot.id,now),action={empty:"plant",prep:"prepare",dry:"water",ready:"harvest"}[q.state];
 return action?{plot,action}:null;
}
const followUp=(id,step,state)=>id==="plant"&&step==="dry"&&state===true?"water":null;
function draw(ctx,data,cam,vw,vh,now,progressive=false){
 if(!data)return;
 const soil=path("plot"),tile=img(soil);
 const rendered=new Set(),active=activePlots(data,progressive);
 for(const {x,y,w,h} of strips)if(active.filter(p=>p.y===y).length===4)if(x+w/2>=cam.x&&x-w/2<=cam.x+vw&&y+h/2>=cam.y&&y-h/2<=cam.y+vh
   &&window.LastShelterWorldArt?.rect(ctx,"farm-strip",x,y,w,h))rendered.add(y);
 for(const p of active){
  if(p.x+p.w/2<cam.x||p.x-p.w/2>cam.x+vw||p.y+p.h/2<cam.y||p.y-p.h/2-36>cam.y+vh)continue;
  const hasStrip=rendered.has(p.y);
  if(!hasStrip&&tile.complete&&tile.naturalWidth)ctx.drawImage(tile,p.x-p.w/2,p.y-p.h/2,p.w,p.h);
  else if(!hasStrip){ctx.save();ctx.fillStyle="#54422e";ctx.beginPath();ctx.ellipse(p.x,p.y,p.w*.43,p.h*.42,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  if(progressive&&p.n===1){
   ctx.save();ctx.strokeStyle="#382b20";ctx.lineWidth=5;ctx.strokeRect(p.x-p.w/2,p.y-p.h/2,p.w,p.h);
   ctx.strokeStyle="#a57d50";ctx.lineWidth=2;ctx.strokeRect(p.x-p.w/2,p.y-p.h/2,p.w,p.h);ctx.restore();
  }
  if(data.trampled?.[p.id])window.LastShelterWorldArt?.rect(ctx,"trampled-bed",p.x,p.y,76,40);
  const phase=view(data,p.id,now);
  if(phase.state==="prep"){
   if(!data.trampled?.[p.id]&&window.LastShelterFarmActions)drawStubble(ctx,p);
   const hoe=img(HOE_ART);
   if(hoe.complete&&hoe.naturalWidth)sprite(ctx,HOE_ART,p.x+17,p.y+15,25);
   else {ctx.save();ctx.strokeStyle="#dcb889";ctx.lineWidth=2;ctx.beginPath();
    ctx.moveTo(p.x+11,p.y+7);ctx.lineTo(p.x+23,p.y-9);ctx.lineTo(p.x+27,p.y-6);ctx.stroke();ctx.restore();}
  }
  if(phase.sprite){
   const f=path(phase.crop.id,phase.sprite);
   for(const [x,y] of [[-18,-4],[6,-7],[17,9],[-7,12]])sprite(ctx,f,p.x+x,p.y+y,29);
  }
  if(phase.state==="dry"||phase.state==="ready"){
   ctx.save();ctx.fillStyle=phase.state==="ready"?"#f7d27a":"#9dd2db";
   ctx.strokeStyle="#2e2b20";ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p.x,p.y-27,3.8,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore();
  }
 }
}
const clock=ms=>{const sec=Math.ceil(Math.max(0,ms)/1000);return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");};
function drawClocks(ctx,data,cam,vw,vh,now,progressive=false){
 if(!data)return;
 ctx.save();ctx.font="700 10px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="ltr";
 for(const p of activePlots(data,progressive)){
  const y=p.y-33;
  if(p.x+23<cam.x||p.x-23>cam.x+vw||y+9<cam.y||y-9>cam.y+vh)continue;
  const q=view(data,p.id,now);
  if(q.state!=="grow")continue;
  ctx.fillStyle="#24291fea";ctx.strokeStyle="#bcce8baa";ctx.lineWidth=.85;
  ctx.beginPath();ctx.roundRect(p.x-20,y-7,40,14,5);ctx.fill();ctx.stroke();
  ctx.fillStyle="#eef4cf";ctx.fillText(clock(q.remaining),p.x,y+.2);
 }
 ctx.restore();
}
const at=(x,y,data,progressive=false)=>activePlots(data,progressive).filter(p=>Math.abs(p.x-x)<=p.w/2+4&&Math.abs(p.y-y)<=p.h/2+7).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
const near=(p,b)=>Math.hypot(p.x-b.x,p.y-b.y)<=112;
const harvestArt=c=>path(c.id,c.harvest?"harvest":c.stages.at(-1));
window.LastShelterFarm=Object.freeze({plots,strips,crops,read,stage,view,automaticTask,change,trample,draw,drawClocks,quickOffer,followUp,activePlots,nextPlot,buildPlot,clock,at,near,path,harvestArt,hoeArt:HOE_ART});
})();
