/* Isolated view: never reads or changes campaign inventory or progress. */
(()=>{
"use strict";
const $=id=>document.getElementById(id),q=new URLSearchParams(location.search);
const requested=q.get("lang"),langs="ar en fr es pt de it ru tr id vi th hi bn ja ko zh sw nl pl".split(" "),lang=langs.includes(requested)?requested:"en",en=lang!=="ar";
const stage=$("stage"),ctx=stage.getContext("2d"),crew=window.LastShelterCrewFire,main=window.LastShelterSurvivorFire,bow=window.LastShelterBowArt,melee=window.LastShelterHumanAction;
const names=window.LastShelterCrewNames;
const roster=[["survivor","الناجي","Survivor"],...names.ids.map(id=>[id])];
const weapons=[["pistol","مسدس","Pistol"],["rifle","بندقية","Rifle"],["bow","قوس","Bow"],["axe","فأس","Axe"]];
const directions=[["right","يمين","Right",1,0],["left","يسار","Left",-1,0],["up","أعلى","Up",0,-1],["down","أسفل","Down",0,1]];
const diagonal=[
 ["upperRight","↗","↗",1,-1,"up","right"],["upperLeft","↖","↖",-1,-1,"up","left"],
 ["lowerRight","↘","↘",1,1,"down","right"],["lowerLeft","↙","↙",-1,1,"down","left"]
];
const labels={
 title:["اختبار فريمات الإطلاق","Firing Animation Preview"],
 sub:["اختر الشخصية والسلاح والاتجاه. هذا اختبار رسوم فقط، ولا يغيّر العتاد أو حفظ الملجأ.","Choose an actor, weapon, and direction. This is an animation preview only. It does not change your gear or save."],
 actorText:["الشخصية","Actor"],weaponText:["السلاح","Weapon"],facingText:["الاتجاه","Facing"],
 fire:["إطلاق","Fire"],loopText:["تكرار","Loop"],targetText:["إظهار هدف التدريب","Show training target"],back:["العودة إلى اللعبة","Back to Game"]
};
const canvasLabel=["معاينة حركة الشخصية","Character animation preview"];
const loading=["جارٍ تحميل الفريمات…","Loading sprites…"],failure=["تعذّر تحميل هذه الحركة.","Could not load this animation."];
const hitLabel=["أصاب السهم هدف التدريب وبقي مغروسًا فيه.","The arrow hit and stayed in the target."];
const groundLabel=["سقط السهم بعيدًا على الأرض.","The arrow landed on the ground."];
let words={};
const localized=(ar,label)=>words[ar]??(en?label:ar);
function menuLabels(){
 document.documentElement.lang=lang;
 document.documentElement.dir=en?"ltr":"rtl";
 for(const [id,[ar,en]] of Object.entries(labels))$(id).textContent=localized(ar,en);
 stage.setAttribute("aria-label",localized(...canvasLabel));
 document.title=localized(...labels.title)+" · Last Shelter";
 for(const [id,rows] of [["actor",roster],["weapon",weapons],["facing",directions]]){
  for(const [value,ar,label] of rows){
   let o=Array.from($(id).options).find(e=>e.value===value);
   if(!o){o=document.createElement("option");o.value=value;$(id).append(o);}
   o.textContent=(id==="actor"?names.name(value,lang):null)??localized(ar,label);
  }
 }
}
function updateDirections(){
 const menu=$("facing"),id=$("actor").value;
 const eightWay=id==="survivor"||$("weapon").value==="axe"||($("weapon").value==="bow"&&id!=="guard");
 if(!eightWay&&!directions.some(row=>row[0]===menu.value))menu.value="right";
 for(const [value,symbol,, , ,a,b] of diagonal){
  let opt=Array.from(menu.options).find(e=>e.value===value);
  if(!opt){opt=document.createElement("option");opt.value=value;menu.append(opt);}
  opt.hidden=!eightWay;opt.disabled=!eightWay;
  const label=id=>localized(...directions.find(r=>r[0]===id).slice(1,3));
  opt.textContent=symbol+" "+label(a)+" / "+label(b);
 }
}
menuLabels();
updateDirections();
if(lang!=="en"&&lang!=="ar"){
 fetch(`i18n/${lang}.json?v=41`,{credentials:"same-origin"}).then(r=>r.ok?r.json():{})
  .then(d=>{if(d&&typeof d==="object"){words=d;menuLabels();updateDirections();}}).catch(()=>{});
}
let start=-Infinity,wake=performance.now()+5000,frame=0,drawnBefore=false;
const fallback=window.LastShelterCrewArt;
function schedule(){if(!frame)frame=requestAnimationFrame(paint);}
const bowPosition=Object.freeze({x:200,y:170}),ratio=2.05;
function rangeLine(p,dx,dy,target,tip){
 const norm=Math.hypot(dx,dy),x=dx/norm,y=dy/norm;
 const from={x:p.x+tip.x,y:p.y+tip.y};
 const margin=target?20:17;
 const inside=(v,max)=>Math.max(margin,Math.min(max-margin,v));
 const yAim=from.y+y*(target?53:75)+(target?0:12);
 // Foreshortened downward poses must show the target beyond the boots,
 // not under the actor, while keeping the short preview in its original viewport.
 const to={x:inside(from.x+x*(target?110:163),400),
  y:inside(y>.78?Math.max(yAim,p.y+(target?41:52)):yAim,245)};
 return {from,to,arc:target?7:22,duration:target ? .36 : .58,target};
}
function followArrow(shot,t){
 if(!Number.isFinite(t)||t<0)return null;
 const land=t>=shot.duration,rest=t-shot.duration;
 const hold=.42,fade=.62;
 if(!shot.target&&land&&rest>=hold+fade)return null;
 const u=Math.min(1,t/shot.duration), {from,to,arc}=shot;
 const x=from.x+(to.x-from.x)*u,y=from.y+(to.y-from.y)*u-4*arc*u*(1-u);
 const dx=to.x-from.x,dy=to.y-from.y-4*arc*(1-2*u),n=Math.hypot(dx,dy);
 const alpha=!shot.target&&land?Math.max(0,1-Math.max(0,rest-hold)/fade):1;
 return {x,y,dx:dx/n,dy:dy/n,alpha,land};
}
function drawTarget({x,y}){
 const disk=(r,fill)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();};
 ctx.save();
 ctx.beginPath();ctx.ellipse(x,y+21,18,4,0,0,Math.PI*2);ctx.fillStyle="#20291e8f";ctx.fill();
 ctx.fillStyle="#302b20";ctx.fillRect(x-2,y+7,5,15);
 ctx.fillStyle="#9f7950";ctx.fillRect(x-1,y+8,2,12);
 disk(16,"#30271d");disk(14,"#d1ac6d");disk(10.5,"#7f4030");disk(7,"#efd6a0");disk(3.2,"#a34f36");
 ctx.restore();
}
function drawArrow(arrow,target){
 const {x,y,dx,dy,alpha,land}=arrow;
 if(land&&!target){
  ctx.save();ctx.globalAlpha*=alpha;
  ctx.beginPath();ctx.ellipse(x,y+1,6,2.1,0,2*Math.PI);ctx.fillStyle="#23271abf";ctx.fill();ctx.restore();
 }
 if(bow?.drawProjectile?.(ctx,x,y,Math.atan2(dy,dx),{alpha,stuck:land,length:land?46:49}))return;
 const length=23,bx=x-dx*length,by=y-dy*length;
 ctx.save();ctx.globalAlpha*=alpha;ctx.lineCap="round";
 const line=(sx,sy,ex,ey,width,color)=>{
  ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(ex,ey);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 };
 // The ivory triangle is the forward point; the contrasting rear vanes
 // look like fletching, never like a second arrowhead pointing backward.
 const hx=x-dx*6,hy=y-dy*6;
 ctx.beginPath();ctx.moveTo(bx-dy*2.7,by+dx*2.7);ctx.lineTo(bx+dx*5-dy*2.7,by+dy*5+dx*2.7);
 ctx.lineTo(bx+dx*10,by+dy*10);ctx.lineTo(bx+dx*5+dy*2.7,by+dy*5-dx*2.7);ctx.lineTo(bx+dy*2.7,by-dx*2.7);ctx.closePath();
 ctx.fillStyle="#a56c4b";ctx.fill();
 line(bx,by,land?x:hx,land?y:hy,2.7,"#282117");
 line(bx,by,land?x:hx,land?y:hy,1.35,"#e8c691");
 if(!land){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(hx-dy*3.1,hy+dx*3.1);ctx.lineTo(hx+dy*3.1,hy-dx*3.1);ctx.closePath();
  ctx.fillStyle="#faf0db";ctx.fill();ctx.strokeStyle="#342a20";ctx.lineWidth=.85;ctx.stroke();
 }
 ctx.restore();
}
function paint(now){
 frame=0;if(start===Infinity)start=now;
 const actor=$("actor").value,tool=$("weapon").value,[,,,dx,dy]=[...directions,...diagonal].find(r=>r[0]===$("facing").value)||directions[0];
 const withBow=tool==="bow",withAxe=tool==="axe",p=withBow?bowPosition:{x:200,y:198},spent=(now-start)/1000;
 const duration=withBow?(bow?.duration??.72):withAxe?(melee?.duration??.78):actor==="survivor"?(main?.durationFor?.(tool)??main?.duration??.26):(crew?.durationFor?.(tool)??crew?.duration??.29);
 const active=spent>=0&&spent<duration;
 // The arrow has a lifetime of its own: a short animation cannot cancel its flight.
 const artScale=(actor==="gardener"?(window.LastShelterLayanCombatArt?.scale??.54):withAxe&&actor==="survivor"?(window.LastShelterSurvivorAxeArt?.scale??.54):.54)*ratio;
 const bowReady=actor!=="gardener"||!window.LastShelterLayanCombatArt||bow?.ready(actor);
 const target=withBow&&$("target").checked,tip=withBow&&bowReady&&bow?.tip(dx,dy,artScale,actor);
 const shot=tip?rangeLine(p,dx,dy,target,tip):null;
 const flightTime=spent-(bow?.releaseAt??.34),arrow=shot?followArrow(shot,flightTime):null;
 const elapsed=active?spent:Math.max(0,duration-.008);
 ctx.clearRect(0,0,400,245);
 const gradient=ctx.createLinearGradient(0,0,0,245);gradient.addColorStop(0,"#242d23");gradient.addColorStop(1,"#59604a");ctx.fillStyle=gradient;ctx.fillRect(0,0,400,245);
 if(shot?.target)drawTarget(shot.to);
 ctx.beginPath();ctx.ellipse(p.x+2,p.y+5,42,10,0,0,Math.PI*2);ctx.fillStyle="#22261b88";ctx.fill();
 let drew=false;
 if(withBow){
  drew=!!bow?.draw(ctx,actor,p,{dx,dy,elapsed,scale:artScale,carry:!active});
  if(arrow)drawArrow(arrow,target);
 }else if(withAxe){
  const axes=active?spent:duration-.002;
  drew=!!melee?.draw(ctx,actor,p,{dx,dy,elapsed:axes,scale:artScale});
 }else if(actor==="survivor"){
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(ratio,ratio);
  drew=!!main?.draw(ctx,{x:0,y:0},{weapon:tool,tool,dx,dy,elapsed});
  ctx.restore();
 }else{
  drew=!!crew?.draw(ctx,actor,p,{tool,dx,dy,elapsed,scale:.54*ratio});
  if(!drew){ctx.save();ctx.translate(p.x,p.y);ctx.scale(ratio,ratio);fallback?.draw(ctx,actor,{x:0,y:0},{dx,dy});ctx.restore();}
 }
 const landed=!!shot&&Number.isFinite(flightTime)&&flightTime>=shot.duration;
 const screenStatus=!drew?localized(...(now>=wake?failure:loading)):landed?localized(...(target?hitLabel:groundLabel)):"";
 if(drew!==drawnBefore||$("status").textContent!==screenStatus){
  $("status").textContent=screenStatus;drawnBefore=drew;
 }
 const flightAlive=!!shot&&Number.isFinite(flightTime)&&(flightTime<shot.duration||!target&&!!arrow);
 const repeatAt=shot?(bow?.releaseAt??.34)+shot.duration+(target ? .78 : 1.22):.52;
 if($("loop").checked&&spent>Math.max(repeatAt,duration+.21)){start=now;schedule();}
 else if(active||flightAlive||$("loop").checked||!drew&&now<wake)schedule();
}
function selection(){updateDirections();$("targetControl").hidden=$("weapon").value!=="bow";start=-Infinity;wake=performance.now()+5000;const actor=$("actor").value;if($("weapon").value==="bow")bow?.preload(actor);if($("weapon").value==="axe")melee?.preload(actor);if(actor!=="survivor"){crew?.preload(actor);fallback?.preload(actor);}schedule();}
for(const id of ["actor","weapon","facing","target"])$(id).addEventListener("change",selection);
$("fire").addEventListener("click",()=>{start=Infinity;schedule();});
$("loop").addEventListener("change",()=>{if($("loop").checked)start=Infinity;schedule();});
if(roster.some(r=>r[0]===q.get("actor")))$("actor").value=q.get("actor");
if(weapons.some(r=>r[0]===q.get("weapon")))$("weapon").value=q.get("weapon");
selection();
})();
