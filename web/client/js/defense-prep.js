/* Fictional Last Shelter preparation checklist; cannot start or resolve a raid. */
(()=>{
"use strict";
const TRENCH_HALF=30,TRENCH_OUTSET=73,GATE_GAP=92;
const stages=Object.freeze([
 {id:"hoe",ar:"اصنع معاول الفريق",en:"Craft the team hoes",wood:12,scrap:5,energy:4,time:0},
 {id:"trench",ar:"احفر الخندق المحيط",en:"Dig the perimeter trench",wood:0,scrap:0,energy:7,time:30,dx:-144,dy:TRENCH_OUTSET,hw:53,hh:TRENCH_HALF},
 {id:"barricade",ar:"أنشئ حواجز جانبي البوابة",en:"Build the flanking gate barricades",wood:16,scrap:5,energy:5,time:10,dx:116,dy:130,hw:43,hh:15},
 {id:"trap",ar:"جهّز فخاخ البوابة العشرة",en:"Deploy ten gate traps",wood:8,scrap:4,energy:4,time:8,dx:0,dy:162,hw:38,hh:20}
].map(Object.freeze));
const byId=new Map(stages.map((s,i)=>[s.id,i]));
const TRENCH_SECTORS=5;
const n=(v,cap)=>Number.isInteger(v)?Math.min(cap,Math.max(0,v)):0;
const read=raw=>{
 const step=n(raw?.step,stages.length),ring=n(raw?.ring,2);
 return {step,ring,trenchDone:step>=2?TRENCH_SECTORS:step===1?n(raw?.trenchDone,TRENCH_SECTORS-1):0};
};
const stage=raw=>stages[read(raw).step]||null;
const advance=(raw,id,ring,sector)=>{
 const s=read(raw);if(stage(s)?.id!==id)return null;
 if(id==="trench"){
  if(sector!==s.trenchDone)return null; // Old or repeated callbacks cannot bill the next sector.
  s.trenchDone++;
  if(s.trenchDone<TRENCH_SECTORS)return s;
 }
 return {...s,step:s.step+1,ring:s.step?s.ring:n(ring,2)};
};
const label=(s,language="en")=>s?.[language==="ar"?"ar":"en"]||"";
const art=id=>"assets/defense-prep/"+id+".webp";
const sectorNames=[
 ["الجنوب الغربي","southwest"],["الغرب","west"],["الشمال","north"],
 ["الشرق","east"],["الجنوب الشرقي","southeast"]
];
function trenchSectors(raw,campX,campY,edges){
 const line=perimeter(raw,campX,campY,edges);
 return line.slice(1).map((b,index)=>{
  const a=line[index],length=Math.hypot(b.x-a.x,b.y-a.y),dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
  const [ar,en]=sectorNames[index];return {index,id:"trench-"+index,a,b,dx,dy,nx:dy,ny:-dx,length,ar,en};
 });
}
// Fictional prop locations only: unequal spacing makes two readable banks of
// ten independent tiles without obstructing the walkway or repainting the moat.
const TRAP_LAYOUT=Object.freeze([
 [-1,30,0,-.08], [1,94,9,.09], [-1,91,9,.11], [1,30,38,-.05],
 [-1,37,50,-.12], [1,151,20,.14], [-1,149,25,.07],
 [1,108,58,-.10], [-1,103,73,-.06], [1,40,88,.08]
].map(Object.freeze));
const TRAP_COUNT=TRAP_LAYOUT.length;
function trapAnchor(raw,campX,campY,edges,gate){
 const edge=edges?.[read(raw).ring];
 if(!edge||!Number.isFinite(edge.by)||!Number.isFinite(campX)||!Number.isFinite(campY))return null;
 const x=Number.isFinite(gate?.x)?gate.x:campX,y=Number.isFinite(gate?.y)?gate.y:campY+edge.by;
 const lane=Math.max(88,Math.min(112,(Number.isFinite(gate?.hw)?gate.hw:94)-12));
 const trenchY=campY+edge.by+TRENCH_OUTSET;
 return {x,y,front:Math.max(y+146,trenchY+73),lane};
}
function traps(raw,campX,campY,edges,gate){
 if(read(raw).step<3)return [];
 const a=trapAnchor(raw,campX,campY,edges,gate);
 if(!a)return [];
 return TRAP_LAYOUT.map(([side,spread,depth,angle],index)=>({
  id:"defense-trap-"+String(index+1).padStart(2,"0"),kind:"horde-trap",defenseId:"trap",index,side,angle,
  variant:index%5,x:a.x+side*(a.lane+spread),y:a.front+depth,hw:22+(index%3),hh:12+index%2
 }));
}
const BARRICADE_COUNT=20;
function barricades(raw,campX,campY,edges,gate){
 if(read(raw).step<2)return [];
 const a=trapAnchor(raw,campX,campY,edges,gate);
 if(!a)return [];
 const trenchY=campY+edges[read(raw).ring].by+TRENCH_OUTSET;
 const lane=Math.max(96,a.lane+3),parts=[];
 const protectedTiles=traps({...read(raw),step:3},campX,campY,edges,gate);
 for(let row=0;row<2;row++)for(let column=0;column<5;column++)for(const side of [-1,1]){
  const angle=side*((row?-.09:.09)+(column%3-1)*.025),c=Math.cos(angle),sn=Math.sin(angle);
  const width=25+(column+row)%3,thickness=6;
  const hw=width*Math.abs(c)+thickness*Math.abs(sn),hh=width*Math.abs(sn)+thickness*Math.abs(c);
  const x=a.x+side*(lane+30+column*59+(row?11:0));
  const styleOffset=(column%3-1)*2;
  // Both walls are south of the earth bank, far outside crew posts. Let the
  // second row step around planned plates instead of painting over them.
  const first=Math.max(a.front-27+styleOffset,trenchY+36+hh+2);
  const clearsTraps=y=>!protectedTiles.some(q=>Math.abs(x-q.x)<hw+q.hw+3&&Math.abs(y-q.y)<hh+q.hh+4);
  const choices=[25,12,39,54,71,96,127].map(offset=>a.front+offset+styleOffset);
  const y=row?choices.find(p=>p-first>=26&&clearsTraps(p))??a.front+127:first;
  parts.push({id:"defense-barricade-"+String(parts.length+1).padStart(2,"0"),kind:"horde-barricade",defenseId:"barricade",
   index:parts.length,side,row,column,x,y,hw,hh,width,thickness,angle,c,sn});
 }
 return parts;
}
function barricadeContact(b,x,y,r=0){
 if(b?.kind!=="horde-barricade"||![x,y,r].every(Number.isFinite)||r<0)return false;
 if(Math.abs(x-b.x)>b.hw+r||Math.abs(y-b.y)>b.hh+r)return false;
 const dx=x-b.x,dy=y-b.y,along=Math.abs(dx*b.c+dy*b.sn),deep=Math.abs(-dx*b.sn+dy*b.c);
 const ox=Math.max(along-b.width,0),oy=Math.max(deep-b.thickness,0);
 return ox*ox+oy*oy<=r*r;
}
function site(raw,id,campX,campY,edges,language,gate){
 const s=read(raw),index=byId.get(id),def=stages[index],edge=edges?.[s.ring]?.by;
 if(!s.step||!Number.isInteger(index)||index<1||!def||!Number.isFinite(edge))return null;
 if(id==="trench"){
  const part=trenchSectors(s,campX,campY,edges)[Math.min(s.trenchDone,TRENCH_SECTORS-1)];if(!part)return null;
  const name=language==="ar"?"حفر الخندق · "+part.ar:"Dig trench · "+part.en;
  return {...def,id:"defense-"+part.id,name,defenseId:id,kind:"horde-prep",part,sector:part.index,
   x:(part.a.x+part.b.x)/2,y:(part.a.y+part.b.y)/2,
   hw:part.dx?53:TRENCH_HALF,hh:part.dy?53:TRENCH_HALF,r:TRENCH_HALF};
 }
 if(id==="barricade"){
  const a=trapAnchor(s,campX,campY,edges,gate);
  return {...def,id:"defense-barricade",name:label(def,language),defenseId:id,kind:"horde-prep",x:a.x+a.lane+13,y:a.front-12,r:def.hw};
 }
 if(id==="trap"){
  const a=trapAnchor(s,campX,campY,edges,gate);
  return {...def,id:"defense-trap",name:label(def,language),defenseId:id,kind:"horde-prep",x:a.x+a.lane+21,y:a.front+46,r:def.hw};
 }
 return {...def,id:"defense-"+def.id,name:label(def,language),defenseId:def.id,kind:"horde-prep",x:campX+def.dx,y:campY+edge+def.dy,r:def.hw};
}
function sections(raw,campX,campY,edges){
 const e=edges?.[read(raw).ring];if(!e||!Number.isFinite(e.bx)||!Number.isFinite(e.by))return [];
 const hx=e.bx+TRENCH_OUTSET,hy=e.by+TRENCH_OUTSET,pieces=[];
 const add=(vertical,fixed,start,end)=>{
  const n=Math.max(1,Math.ceil((end-start)/95));
  for(let i=0;i<n;i++){
   const len=(end-start)/n,mid=start+(i+.5)*len;
   pieces.push({id:"defense-perimeter-"+pieces.length,defenseId:"trench",vertical,x:campX+(vertical?fixed:mid),y:campY+(vertical?mid:fixed),hw:vertical?TRENCH_HALF:len/2,hh:vertical?len/2:TRENCH_HALF});
  }
 };
 add(false,-hy,-hx,hx);add(false,hy,-hx,-GATE_GAP);add(false,hy,GATE_GAP,hx);add(true,-hx,-hy,hy);add(true,hx,-hy,hy);
 return pieces;
}
function perimeter(raw,campX,campY,edges){
 const e=edges?.[read(raw).ring];if(!e||!Number.isFinite(e.bx)||!Number.isFinite(e.by))return [];
 const x=e.bx+TRENCH_OUTSET,y=e.by+TRENCH_OUTSET;
 return [[-GATE_GAP,y],[-x,y],[-x,-y],[x,-y],[x,y],[GATE_GAP,y]].map(([a,b])=>({x:campX+a,y:campY+b}));
}
// One open path, repeatedly shaded. Its corners join rather than stacking
// disconnected rounded pits, and the two flat ends keep the entrance clear.
function renderTrench(ctx,raw,campX,campY,edges,done,clipped){
 const points=clipped??perimeter(raw,campX,campY,edges);if(points.length<2||!ctx)return false;
 ctx.save();ctx.lineJoin="miter";ctx.lineCap="butt";ctx.miterLimit=2;
 const band=(width,color,offset=0,dash=[])=>{
  ctx.beginPath();ctx.setLineDash(dash);
  points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y+offset):ctx.moveTo(p.x,p.y+offset));
  ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 };
 if(done){
  band(68,"#2d211d55",4);band(64,"#926d4a");band(59,"#6f5037");
  band(54,"#4b3727");band(48,"#372821");band(40,"#5b3f2e",3);band(32,"#231b18",2);
  band(22,"#1a1514",1);band(11,"#1f1816",2);
  const image=trenchTexture();
  if(image?.complete&&image.naturalWidth&&image.naturalHeight){
   ctx.globalAlpha=.81;
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],angle=Math.atan2(b.y-a.y,b.x-a.x),length=Math.hypot(b.x-a.x,b.y-a.y);
    const count=Math.ceil(length/101),stride=length/count;
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(angle);
    // Crop decorative tile to the continuous path's inner band. The stitched
    // ground underneath preserves the seam and the dark center at every turn.
    ctx.beginPath();ctx.rect(0,-30,length,60);ctx.clip();
    for(let j=0;j<count;j++)ctx.drawImage(image,j*stride,-30,stride+1,60);
    ctx.restore();
   }
  }
 }else{
  band(61,"#44322855");band(60,"#e8bd7440");band(3,"#ffe0a8cc",0,[10,7]);
 }
 ctx.restore();return true;
}
let strip;
function trenchTexture(){
 if(!strip&&typeof Image==="function"){strip=new Image();strip.src="assets/defense-prep/trench-strip.webp";}
 return strip;
}
const TRENCH_WORK_PERIOD=3,TRENCH_WORK_PASSES=10,TRENCH_WALK_PHASE=1.02,TRENCH_SWING_LENGTH=.58,TRENCH_SWING_GAP=.15,TRENCH_HIT_PHASE=.58,TRENCH_SWINGS=3;
function trenchWorkPose(time=0){
 time=Math.max(0,Number.isFinite(time)?time:0);
 const pass=Math.min(TRENCH_WORK_PASSES-1,Math.floor(time/TRENCH_WORK_PERIOD));
 const phase=time-pass*TRENCH_WORK_PERIOD;
 return {pass,phase,walk:phase<TRENCH_WALK_PHASE};
}
function trenchHitAt(pass,worker,swing=0){
 return pass*TRENCH_WORK_PERIOD+TRENCH_WALK_PHASE+worker*TRENCH_SWING_GAP+TRENCH_SWING_LENGTH*(swing+TRENCH_HIT_PHASE);
}
function trenchSavedTime(time,version){
 if(!Number.isFinite(time)||time<0)return 0;
 if(version===2)return time;
 if(version!==1)return 0;
 const {pass,phase}=trenchWorkPose(time);
 // A v138 pass certified the whole bite at a single lead contact. Keep that
 // excavation intact, but never reveal a bite old saves had not struck yet.
 const oldHit=1.02+.92*.58,newFirst=trenchHitAt(0,0),newLast=trenchHitAt(0,0,TRENCH_SWINGS-1);
 const mapped=phase<oldHit ? phase*newFirst/oldHit : newLast+.001+(phase-oldHit)*(TRENCH_WORK_PERIOD-newLast-.001)/(TRENCH_WORK_PERIOD-oldHit);
 return pass*TRENCH_WORK_PERIOD+mapped;
}
function trenchFronts(dig,time=0){
 const q=dig.part,{pass}=trenchWorkPose(time);
 let strikes=0;
 while(strikes<TRENCH_SWINGS&&time>=trenchHitAt(pass,0,strikes))strikes++;
 const finished=pass*TRENCH_SWINGS+strikes,total=TRENCH_WORK_PASSES*TRENCH_SWINGS;
 const contactAt=finished?trenchHitAt(Math.floor((finished-1)/TRENCH_SWINGS),0,(finished-1)%TRENCH_SWINGS):null;
 return [1,0,2].map(lane=>{
  const from=lane/3,to=(lane+1)/3,progress=from+(to-from)*finished/total,previous=from+(to-from)*Math.max(0,finished-1)/total;
  return {from,to,progress,previous,contactAt,x:q.a.x+q.dx*q.length*progress,y:q.a.y+q.dy*q.length*progress};
 });
}
function trenchWorkSpots(dig,assigned,pass=0){
 const ids=[...new Set(assigned)].filter(id=>id!=="survivor"),partner=ids.pop();
 const q=dig.part;
 const at=(id,lane,worker)=>{
  const slot=worker?1:-1,range=q.length/3;
  const cursor=(lane+(Math.max(0,Math.min(TRENCH_WORK_PASSES-1,pass))+1)/TRENCH_WORK_PASSES)*range;
  const stance=Math.max(21,Math.min(q.length-21,cursor));
  const bank=TRENCH_HALF+14,hit=TRENCH_HALF-8;
  const hitPoints=Array.from({length:TRENCH_SWINGS},(_,i)=>{
   const bite=range/TRENCH_WORK_PASSES, start=cursor-bite;
   const contact=Math.max(start,start+bite*(i+1)/TRENCH_SWINGS-worker*4);
   const bankInset=hit+(i-1)*3+worker*3;
   return {x:q.a.x+q.dx*contact-q.nx*bankInset,y:q.a.y+q.dy*contact-q.ny*bankInset};
  });
  return {id,x:q.a.x+q.dx*(stance+slot*19)-q.nx*bank,y:q.a.y+q.dy*(stance+slot*19)-q.ny*bank,
   contact:hitPoints[TRENCH_SWINGS-1],hitPoints};
 };
 const hero=at("survivor",1,0),pairs=[];
 if(partner)pairs.push([hero,at(partner,1,1)]);
 for(let j=0;j+1<ids.length&&j/2<2;j+=2){
  const lane=j===0?0:2;
  pairs.push([at(ids[j],lane,0),at(ids[j+1],lane,1)]);
 }
 return {hero,pairs};
}
const status=(raw,id)=>byId.get(id)<read(raw).step;
const imageCache=new Map(),held=new WeakMap();
function renderTrap(ctx,q,done,spent,image){
 ctx.translate(q.x,q.y);ctx.rotate(q.angle);
 const {hw,hh,side,variant}=q;
 if(!done){
  ctx.strokeStyle="#e2c280ad";ctx.fillStyle="#31271c39";ctx.lineWidth=1;
  ctx.setLineDash([4,3]);ctx.beginPath();ctx.ellipse(0,0,hw+2,hh+2,0,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);
  ctx.fillStyle="#f2d39b";ctx.font="bold 10px sans-serif";ctx.textAlign="center";ctx.fillText(String(q.index+1),0,3);
  return;
 }
 ctx.fillStyle=spent?"#241d1868":"#241c146a";
 ctx.beginPath();ctx.ellipse(1,3,hw+4,hh+3,0,0,Math.PI*2);ctx.fill();
 if(spent){ctx.globalAlpha=.65;ctx.filter="saturate(.36) brightness(.78)";}
 if(image?.complete&&image.naturalWidth){
  ctx.save();ctx.scale(side,1);
  const h=spent?hh*1.37:hh*2.14;
  ctx.drawImage(image,-hw-3,-h*.88,hw*2+6,h+3);ctx.restore();
 }else{
  ctx.fillStyle=spent?"#60574c":"#775334";ctx.fillRect(-hw,-hh,hw*2,hh*1.62);
  ctx.strokeStyle="#d3aa70";ctx.strokeRect(-hw,-hh,hw*2,hh*1.62);
 }
 ctx.globalAlpha=1;ctx.filter="none";
 ctx.fillStyle=spent?"#77706a":["#a26845","#9b8954","#668278","#af8659","#6b7361"][variant];
 ctx.fillRect(side*(hw-9)-2,-hh*.33,4,5);
 if(spent){
  ctx.strokeStyle="#33302e";ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(-hw*.5,-hh*.2);ctx.lineTo(hw*.35,hh*.42);ctx.stroke();
 }
}
function renderBarricade(ctx,q,done,image){
 ctx.translate(q.x,q.y);ctx.rotate(q.angle);
 const {width,thickness,row,side}=q;
 if(!done){
  ctx.strokeStyle="#e6c28bba";ctx.fillStyle="#62452545";ctx.lineWidth=1.5;
  ctx.setLineDash([5,4]);ctx.beginPath();ctx.ellipse(0,0,width,thickness+2,0,0,2*Math.PI);
  ctx.fill();ctx.stroke();ctx.setLineDash([]);
  return;
 }
 ctx.fillStyle="#2b231e65";ctx.beginPath();ctx.ellipse(0,3,width+4,thickness+5,0,0,2*Math.PI);ctx.fill();
 if(image?.complete&&image.naturalWidth){
  ctx.save();ctx.scale(side,1);
  const height=(row?30:36)+(q.column%3-1)*2;
  ctx.drawImage(image,-width-3,-height+8,width*2+6,height+3);ctx.restore();
 }else{
  ctx.strokeStyle="#463121";ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-width+4,-5);ctx.lineTo(width-4,-5);ctx.stroke();
  ctx.fillStyle="#805c3e";ctx.strokeStyle="#4b3424";ctx.lineWidth=1;
  for(let i=0;i<5;i++){
   const x=-width+(i+.5)*width*2/5,y=-22-i%2*5;
   ctx.beginPath();ctx.moveTo(x-5,7);ctx.lineTo(x-4,y+5);ctx.lineTo(x,y);ctx.lineTo(x+5,y+5);ctx.lineTo(x+5,7);
   ctx.closePath();ctx.fill();ctx.stroke();
  }
 }
}
function drawGateSupplyItem(ctx,id,x,y,width=25,angle=0){
 if(!ctx||!["trap","barricade"].includes(id))return false;
 let image=imageCache.get(id);
 if(!image&&typeof Image==="function"){image=new Image();image.src=art(id);imageCache.set(id,image);}
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 if(image?.complete&&image.naturalWidth)ctx.drawImage(image,-width/2,-width*.62,width,width*.75);
 else {ctx.fillStyle="#9c724a";ctx.fillRect(-width/2,-width*.43,width,width*.55);ctx.strokeStyle="#4e3728";ctx.strokeRect(-width/2,-width*.43,width,width*.55);}
 ctx.restore();return true;
}
function render(ctx,position,done,spent=false){
 if(!position||!ctx)return false;
 const {x,y,hw,hh,defenseId,vertical}=position;
 let image=imageCache.get(defenseId);
 if(!image&&typeof Image==="function"){image=new Image();image.src=art(defenseId);imageCache.set(defenseId,image);}
 ctx.save();
 if(position.kind==="horde-trap"){renderTrap(ctx,position,done,spent,image);ctx.restore();return true;}
 if(position.kind==="horde-barricade"){renderBarricade(ctx,position,done,image);ctx.restore();return true;}
 if(done&&image?.complete&&image.naturalWidth){
  if(vertical){ctx.translate(x,y);ctx.rotate(Math.PI/2);ctx.drawImage(image,-hh-5,-hw-34,hh*2+10,hw*2+40);}
  else ctx.drawImage(image,x-hw-5,y-hh-34,hw*2+10,hh*2+40);
 }else if(done){
  ctx.fillStyle=defenseId==="trench"?"#33241b":"#584132";ctx.fillRect(x-hw,y-hh,hw*2,hh*2);
  ctx.strokeStyle=defenseId==="trench"?"#937358":"#c59a62";ctx.strokeRect(x-hw,y-hh,hw*2,hh*2);
 }else{ctx.strokeStyle="#edc17a";ctx.setLineDash([5,4]);ctx.strokeRect(x-hw,y-hh,hw*2,hh*2);}
 ctx.restore();return true;
}
// Future victorious-horde hook. No slowdown before the caller enables this.
function delay(z,spots,dt,armed=false){
 if(!armed||!z||z.dead||!(dt>0))return false;
 let q=held.get(z);
 if(q?.left>0){q.left=Math.max(0,q.left-dt);return true;}
 if(!q){q={seen:new Set(),left:0};held.set(z,q);}
 const spot=spots.find(s=>!q.seen.has(s.defenseId)&&Math.abs(z.x-s.x)<=s.hw&&Math.abs(z.y-s.y)<=s.hh);
 if(!spot)return false;
 q.seen.add(spot.defenseId);q.left=spot.defenseId==="trench"?.9:spot.defenseId==="trap"?2.4:1.8;return true;
}
window.LastShelterDefensePrep=Object.freeze({stages,read,stage,advance,label,art,site,traps,TRAP_COUNT,barricades,barricadeContact,BARRICADE_COUNT,sections,perimeter,trenchSectors,trenchWorkSpots,trenchWorkPose,trenchHitAt,trenchFronts,trenchSavedTime,TRENCH_WORK_PERIOD,TRENCH_WORK_PASSES,TRENCH_WALK_PHASE,TRENCH_SWING_LENGTH,TRENCH_SWING_GAP,TRENCH_SWINGS,status,render,renderTrench,drawGateSupplyItem,delay});
})();
