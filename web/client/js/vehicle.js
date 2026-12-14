/* The first expedition pickup. All inventory, travel and fuel are simulation only. */
(()=>{
"use strict";
const WRECK=Object.freeze({id:"vehicle-wreck",name:"السيارة المهجورة",label:"شاحنة مهجورة قرب الطريق الجنوبي.",x:1285,y:1366});
const DEPOT=Object.freeze({id:"vehicle-depot",name:"نقطة الوقود عند الملجأ",label:"علبة وقود مجانية بعد الفجر.",x:995,y:1166});
const PARTS=Object.freeze([
 {id:"motor",name:"المحرّك",place:"بستان الجنوب",x:616,y:1413},
 {id:"wheelset",name:"طقم العجلات",place:"التلال الصخرية",x:1322,y:1542},
 {id:"battery",name:"البطارية",place:"المنخفض الرطب",x:922,y:1778}
].map(v=>Object.freeze({...v,id:"vehicle-part-"+v.id,label:"قطعة غيار لإصلاح السيارة."})));
const DISPLAY_WIDTH=122;
function footprint(point){return {x:point.x,y:point.y+4,hw:42,hh:16,parkedVehicle:true};}
const CAPACITY=50, REPAIR_SCRAP=8, MAX_FUEL=100, REFUEL=55, RATE=1/53, RADIUS=23, SPEED=302;
const ITEMS=Object.freeze(["wood","scrap","stone"]);
const labels=Object.freeze({wood:"خشب",scrap:"خردة",stone:"حجر"});
const clamp=(v,n)=>Number.isFinite(v)?Math.max(0,Math.min(n,v)):0;
function read(s,width=4400,height=5000){
 const owned=s?.owned===true,inspected=owned||s?.inspected===true,started=inspected||s?.started===true;
 const parts=inspected?PARTS.filter(p=>owned||s?.parts?.includes?.(p.id)).map(p=>p.id):[];
 const cargo={wood:0,scrap:0,stone:0};
 let remain=CAPACITY;
 for(const id of ITEMS){cargo[id]=owned?Math.trunc(clamp(s?.cargo?.[id],remain)):0;remain-=cargo[id];}
 const correct=owned&&Number.isFinite(s?.x)&&Number.isFinite(s?.y);
 return {started,inspected,owned,parts,x:correct?Math.max(RADIUS,Math.min(width-RADIUS,s.x)):WRECK.x,
  y:correct?Math.max(RADIUS,Math.min(height-RADIUS,s.y)):WRECK.y,
  fuel:owned?clamp(s?.fuel,MAX_FUEL):0,cargo,can:owned&&s?.can===true,fuelDay:Math.trunc(clamp(s?.fuelDay,999_999)),
  heading:Number.isFinite(s?.heading)?Math.atan2(Math.sin(s.heading),Math.cos(s.heading)):2.4};
}
const total=s=>ITEMS.reduce((a,id)=>a+(s.cargo[id]||0),0);
const needs=s=>PARTS.filter(p=>!s.parts.includes(p.id));
function find(s,id){if(!s.inspected||s.owned||!PARTS.some(p=>p.id===id)||s.parts.includes(id))return false;s.parts.push(id);return true;}
function repair(s,stock,at){
 if(s.owned||!s.inspected||needs(s).length||!Number.isFinite(stock.scrap)||stock.scrap<REPAIR_SCRAP)return false;
 stock.scrap-=REPAIR_SCRAP;Object.assign(s,{owned:true,x:at.x,y:at.y,fuel:65});return true;
}
function store(s,stock,id,toCar){
 if(!s.owned||!ITEMS.includes(id))return 0;
 const from=toCar?stock:s.cargo,to=toCar?s.cargo:stock;
 const n=Math.max(0,Math.min(5,Math.trunc(clamp(from[id],999999)),toCar?CAPACITY-total(s):Infinity));
 if(!n)return 0;from[id]-=n;to[id]=(to[id]||0)+n;return n;
}
function takeFuel(s,day){
 if(!s.owned||s.can||!Number.isInteger(day)||day<1||s.fuelDay>=day)return false;
 s.can=true;s.fuelDay=day;return true;
}
function fill(s){if(!s.owned||!s.can||s.fuel>=MAX_FUEL-.001)return false;s.can=false;s.fuel=Math.min(MAX_FUEL,s.fuel+REFUEL);return true;}
function spend(s,d){s.fuel=Math.max(0,s.fuel-Math.max(0,Number.isFinite(d)?d:0)*RATE);return s.fuel;}
function near(a,b,r=57){return !!b&&Math.hypot(a.x-b.x,a.y-b.y)<=r;}
function freePoint(center,r,free){
 for(let d=0;d<=168;d+=14)for(let k=0;k<(d?12:1);k++){
  const a=k*Math.PI/6,x=center.x+d*Math.cos(a),y=center.y+d*Math.sin(a);
  if(free(x,y,r))return {...center,x,y};
 }
 return null;
}
const img=new Image();img.src="assets/frontier/car-11.webp";
const crate=new Image();crate.src="assets/loot-a/wood-crate-ground.webp";
function draw(ctx,s,x,y,rolling=false,clock=0){
 const heading=s.heading||0,flip=Math.cos(heading)>0;
 ctx.save();
 ctx.beginPath();ctx.ellipse(x,y+5,44,16,0,0,Math.PI*2);ctx.fillStyle="#15181266";ctx.fill();
 if(rolling){
  const px=x-Math.cos(heading)*27,py=y-Math.sin(heading)*16;
  for(let i=0;i<3;i++){const f=(clock/200+i/3)%1;ctx.beginPath();
   ctx.ellipse(px-Math.cos(heading)*17*f,py-Math.sin(heading)*11*f,3+6*f,2+3*f,0,0,Math.PI*2);
   ctx.fillStyle="rgba(195,165,102,"+(.25*(1-f))+")";ctx.fill();}
 }
 ctx.translate(x,y);
 if(flip)ctx.scale(-1,1);
 if(img.complete&&img.naturalWidth&&img.naturalHeight){
  const w=DISPLAY_WIDTH,h=w*img.naturalHeight/img.naturalWidth;
  ctx.rotate(Math.sin(heading)*(flip?.22:-.22));
  ctx.drawImage(img,-w/2,-h+22,w,h);
 }else{
  ctx.fillStyle="#546a6e";ctx.fillRect(-46,-29,92,48);
 }
 ctx.restore();
}
function drawPoint(ctx,p,depot=false){
 ctx.save();
 ctx.translate(p.x,p.y);
 ctx.fillStyle="#302b1daa";ctx.beginPath();ctx.ellipse(0,4,depot?24:18,8,0,0,Math.PI*2);ctx.fill();
 if(!depot&&crate.complete&&crate.naturalWidth){ctx.drawImage(crate,-19,-25,38,31);}
 else{
  ctx.fillStyle=depot?"#92694a":"#7b6642";ctx.fillRect(-15,-21,30,27);
  ctx.strokeStyle="#d4ab69";ctx.lineWidth=1.5;ctx.strokeRect(-15,-21,30,27);
  ctx.fillStyle="#dbbb7b";ctx.fillRect(-2,-18,4,20);
 }
 if(depot){ctx.font="bold 14px sans-serif";ctx.textAlign="center";ctx.fillStyle="#f1da9c";ctx.fillText("⛽",0,-25);}
 ctx.restore();
}
window.LastShelterVehicle=Object.freeze({WRECK,DEPOT,PARTS,CAPACITY,REPAIR_SCRAP,MAX_FUEL,REFUEL,RATE,RADIUS,SPEED,DISPLAY_WIDTH,footprint,ITEMS,labels,read,total,needs,find,repair,store,takeFuel,fill,spend,near,freePoint,draw,drawPoint});
})();
