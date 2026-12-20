/* Disposable house-loot challenge. No campaign save or inventory writes. */
((root)=>{
"use strict";
const HOUSES=root.LastShelterHouseFloor;
const W=HOUSES.W,H=HOUSES.H,R=11,REACH=54;
const places=[
 {id:"house",x:175,name:["Woodland House","بيت الغابة"],kind:"house",art:"hq-3"},
 {id:"cottage",x:450,name:["Caretaker’s Cottage","بيت الحارس"],kind:"cottage",art:"hq-6"},
 {id:"store",x:725,name:["Supply Warehouse","مخزن المؤن"],kind:"store",art:"warehouse-3"},
].map(b=>{
 const plan=HOUSES.design(b.kind,"trial:"+b.id);
 return {...b,plan,props:plan.furniture,loot:HOUSES.loot[b.kind].map(([id,x,y,...info])=>[id,...plan.at(x,y),...info])};
});
const total=places.reduce((n,b)=>n+b.loot.length,0);
const door={x:450,y:466}, front=b=>({x:b.x,y:293});
const wall=b=>[b.x-112,83,224,196];
const near=(p,o)=>Math.hypot(p.x-o.x,p.y-o.y)<=REACH;
const progressKey="ls-house-search-pickups-v1",valid=new Set(places.flatMap(b=>b.loot.map(x=>x[0])));
const clean=ids=>Array.isArray(ids)?ids.filter(id=>valid.has(id)):[];
let lastCollected=[];
function readProgress(){
 try{const entry=root.localStorage?.getItem(progressKey);if(entry!=null)return clean(JSON.parse(entry));}catch{}
 return lastCollected;
}
function saveProgress(ids){lastCollected=clean([...ids]);try{root.localStorage?.setItem(progressKey,JSON.stringify(lastCollected));}catch{}}
const savedCount=()=>new Set(readProgress()).size;
const create=(ids=[])=>({room:null,p:{x:175,y:380,dirX:0,dirY:-1,visualStride:0},collected:new Set(clean(ids))});
function target(s){
 if(!s.room){const b=places.find(b=>near(s.p,front(b)));return b&&{type:"enter",b};}
 if(near(s.p,door))return {type:"exit"};
 const item=s.room.loot.find(([id,x,y])=>!s.collected.has(id)&&near(s.p,{x,y}));
 return item&&{type:"loot",item};
}
function use(s){
 const a=target(s);if(!a)return null;
 if(a.type==="enter"){s.room=a.b;s.doors=HOUSES.doorStates(a.b.plan);Object.assign(s.p,{x:450,y:440,dirX:0,dirY:-1});}
 if(a.type==="exit"){const b=s.room;s.room=null;s.doors=null;Object.assign(s.p,{x:b.x,y:313,dirX:0,dirY:1});}
 if(a.type==="loot")s.collected.add(a.item[0]);
 return a;
}
function allowed(s,x,y){
 if(s.room)return HOUSES.allowed(s.room.plan,x,y,R,s.doors);
 if(x<18||y<42||x>W-18||y>H-23)return false;
 return !places.map(wall).some(([a,b,w,h])=>x>a-R&&x<a+w+R&&y>b-R&&y<b+h+R);
}
function move(s,dx,dy,dt){
 const n=Math.max(1,Math.hypot(dx,dy)),p=s.p,x=p.x,y=p.y,d=170*Math.min(.04,Math.max(0,dt));
 if(allowed(s,p.x+dx/n*d,p.y))p.x+=dx/n*d;
 if(allowed(s,p.x,p.y+dy/n*d))p.y+=dy/n*d;
 const moved=Math.hypot(p.x-x,p.y-y);
 if(moved>.01){p.dirX=dx;p.dirY=dy;p.visualStride=(p.visualStride+moved/69)%1;}
 p.visualGait=moved>.01?"walk":"idle";
}
const imgs=new Map();
function asset(path){
 let im=root.LastShelterAssetLoader?.image(path)??imgs.get(path);
 if(!im){im=new Image();im.src=path;imgs.set(path,im);}
 return im.complete&&im.naturalWidth?im:null;
}
function sprite(ctx,path,x,y,w,h){
 const a=asset(path);if(!a)return false;
 const fit=Math.min(w/a.naturalWidth,h/a.naturalHeight),iw=fit*a.naturalWidth,ih=fit*a.naturalHeight;
 ctx.drawImage(a,x+(w-iw)/2,y+h-ih,iw,ih);return true;
}
const floors=new Map();
const arKey=t=>t("en","ar");
function cachedFloor(ctx,room,t,lang){
 const key=room.id+":"+lang;
 if(typeof OffscreenCanvas!=="function"){HOUSES.floor(ctx,room.plan,t,true);return;}
 if(!floors.has(key)){
  const b=new OffscreenCanvas(W,H);HOUSES.floor(b.getContext("2d"),room.plan,t,true);floors.set(key,b);
 }
 ctx.drawImage(floors.get(key),0,0);
}
function frame(ctx,s,now,t){
 const fill=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 const rect=(color,line,x,y,w,h)=>{fill(color,x,y,w,h);ctx.strokeStyle=line;ctx.lineWidth=2;ctx.strokeRect(x,y,w,h);};
 const label=(v,x,y,size=18)=>{ctx.font="700 "+size+"px system-ui";ctx.textAlign="center";ctx.lineWidth=5;ctx.strokeStyle="#171a17";ctx.strokeText(v,x,y);ctx.fillStyle="#ffefca";ctx.fillText(v,x,y);};
 const ring=(x,y,r,active)=>{ctx.beginPath();ctx.ellipse(x,y,r,r*.46,0,0,Math.PI*2);ctx.strokeStyle=active?"#fff1b2":"#e4b65aa8";ctx.lineWidth=active?4:2;ctx.stroke();};
 if(!s.room){
  fill("#364837",0,0,W,H);
  for(let i=0;i<100;i++){const x=(i*137)%W,y=(i*203)%H;fill(i%2?"#3e503d":"#334433",x,y,38+i%34,14);}
  fill("#666054",0,332,W,148);fill("#71695b",0,340,W,4);fill("#756c5b",0,474,W,3);
  for(let x=27;x<W;x+=97)fill("#9b8970",x,405,44,3);
  for(const b of places){
   fill("#7b6d56",b.x-28,261,56,81);
   if(!sprite(ctx,"assets/buildings/"+b.art+".webp",b.x-135,51,270,225))rect("#6a5b47","#312b23",b.x-111,97,222,169);
   rect("#2b231c","#a88a57",b.x-16,242,32,39);
   fill("#be9757",b.x+8,260,4,4);
   ring(b.x,292,21,near(s.p,front(b)));
   label(t(...b.name),b.x,62);
  }
 }else{
  fill("#191d1c",0,0,W,H);
  cachedFloor(ctx,s.room,t,arKey(t));
  HOUSES.paintDoors(ctx,s.room.plan,s.doors);
  ring(door.x,door.y,24,near(s.p,door));
  for(const [id,x,y,en,ar,pack] of s.room.loot){
   if(s.collected.has(id))continue;
   ring(x,y+11,23,near(s.p,{x,y}));
   if(!sprite(ctx,"assets/loot-"+pack+"/"+id+"-icon.webp",x-23,y-31,46,44))fill("#d9ae69",x-9,y-11,18,19);
   if(near(s.p,{x,y}))label(t(en,ar),x,y-31,15);
  }
 }
 ctx.save();ctx.translate(s.p.x,s.p.y);ctx.scale(.92,.92);
 ctx.fillStyle="#14191485";ctx.beginPath();ctx.ellipse(0,3,19,8,0,0,Math.PI*2);ctx.fill();
 if(!root.LastShelterSurvivorV150?.drawOriginal(ctx,{...s.p,x:0,y:0},{now})){fill("#d1b28a",-8,-27,16,27);}
 ctx.restore();
 if(s.room){
  const art=asset("assets/buildings/"+s.room.art+".webp");
  if(art){
   ctx.save();ctx.globalAlpha*=.11;
   ctx.drawImage(art,art.naturalWidth*.1,art.naturalHeight*.12,art.naturalWidth*.8,art.naturalHeight*.44,30,29,840,465);ctx.restore();
  }
  HOUSES.roofHint(ctx,s.room.kind);
 }
}
function open({ar=false,reset=false,back,sound}){
 if(document.getElementById("interiorTrial"))return;
 if(reset)saveProgress([]);
 const t=(en,arText)=>ar?arText:en,s=create(readProgress()),keys=new Set();
 let raf=0,last=0,stick=null,ax=0,ay=0,note="";
 const app=document.getElementById("app"),previousInert=app?.inert,previousHidden=app?.getAttribute("aria-hidden");
 const el=document.createElement("section");el.id="interiorTrial";el.setAttribute("aria-label",t("House Search","تفتيش البيوت"));
 el.innerHTML=`<header class="it-head" dir="${ar?"rtl":"ltr"}"><div><h2></h2><p class="it-tip"></p></div><button class="it-back" type="button">${t("Challenges","التحديات")}</button></header>
 <div class="it-stage"><canvas width="${W}" height="${H}" tabindex="0" aria-label="${t("Walk with arrows or the joystick, interact with E.","تحرّك بالأسهم أو عصا التحكم وتفاعل بمفتاح E.")}"></canvas></div>
 <footer class="it-controls"><button class="it-stick" type="button" aria-label="${t("Movement joystick","عصا الحركة")}"><i></i></button><div class="it-status" dir="${ar?"rtl":"ltr"}"><strong></strong><span role="status"></span></div><button class="it-use" type="button"></button></footer>`;
 const $=sel=>el.querySelector(sel),canvas=$("canvas"),ctx=canvas.getContext("2d"),pad=$(".it-stick"),knob=$(".it-stick i"),action=$(".it-use");
 const portrait=matchMedia("(orientation: portrait)");
 let cameraX=null;
 function drawView(now){
  const vertical=portrait.matches,wide=vertical?650:W,high=vertical?700:H;
  if(canvas.width!==wide||canvas.height!==high){canvas.width=wide;canvas.height=high;cameraX=null;}
  if(!vertical){frame(ctx,s,now,t);return;}
  const goal=Math.max(0,Math.min(W-wide,s.p.x-wide*.5));
  cameraX=cameraX===null?goal:cameraX+(goal-cameraX)*.16;
  ctx.fillStyle="#1b211d";ctx.fillRect(0,0,wide,high);ctx.save();
  ctx.translate(-cameraX,(high-H)/2);
  frame(ctx,s,now,t);ctx.restore();
 }
 const stop=()=>{stick=null;ax=ay=0;keys.clear();knob.style.transform="";};
 const update=()=>{
  const a=target(s),done=s.collected.size===total;
  $("h2").textContent=s.room?t(...s.room.name):t("House Search","تفتيش البيوت");
  $(".it-tip").textContent=s.room?t("Search the rooms, then return to the front door.","فتّش الغرف ثم ارجع إلى باب المدخل."):t("Walk up to a door. The street has no loot.","اقترب من الباب. لا يوجد لوت في الشارع.");
  $(".it-status strong").textContent=t("Supplies","المؤن")+": "+s.collected.size+" / "+total;
  const msg=done?t("All supplies found. You can still explore.","جمعت كل المؤن. تقدر تواصل الاستكشاف."):note;
  if($(".it-status span").textContent!==msg)$(".it-status span").textContent=msg;
  const caption=a?.type==="enter"?t("Enter","دخول"):a?.type==="exit"?t("Leave house","خروج من البيت"):a?.type==="loot"?t("Collect","التقاط"):t("Approach a door or supply","اقترب من الباب أو المؤن");
  if(action.textContent!==caption)action.textContent=caption;action.disabled=!a;
  canvas.dataset.room=s.room?.id||"street";canvas.dataset.supplies=String(s.collected.size);
 };
 const interact=()=>{const a=use(s);if(!a)return;if(a.type!=="loot")cameraX=null;if(a.type==="loot")saveProgress(s.collected);note=a.type==="loot"?t("Collected: "+a.item[3],"التقطت: "+a.item[4]):"";if(a.type!=="loot")stop();sound?.(a.type);update();};
 const key=e=>{
  if(e.code==="Escape"){e.preventDefault();exit();return;}
  if(e.code==="KeyE"){e.preventDefault();if(!e.repeat)interact();return;}
  if(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)){e.preventDefault();keys.add(e.code);}
 };
 const keyUp=e=>keys.delete(e.code);
 function exit(){
  cancelAnimationFrame(raf);removeEventListener("keydown",key);removeEventListener("keyup",keyUp);removeEventListener("blur",stop);el.remove();
  if(app){if("inert" in app)app.inert=previousInert;if(previousHidden===null)app.removeAttribute("aria-hidden");else app.setAttribute("aria-hidden",previousHidden);}
  back?.();document.getElementById("startInteriorTrial")?.focus();
 }
 const drag=e=>{const b=pad.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,d=Math.max(b.width*.31,Math.hypot(x,y));ax=x/d;ay=y/d;knob.style.transform=`translate(${ax*b.width*.26}px,${ay*b.height*.26}px)`;};
 pad.onpointerdown=e=>{if(stick!==null)return;stick=e.pointerId;pad.setPointerCapture(stick);drag(e);};
 pad.onpointermove=e=>{if(stick===e.pointerId)drag(e);};
 for(const ev of ["pointerup","pointercancel","lostpointercapture"])pad.addEventListener(ev,e=>{if(stick===e.pointerId){stick=null;ax=ay=0;knob.style.transform="";}});
 const held=(a,b)=>keys.has(a)||keys.has(b)?1:0;
 function tick(now){
  const dt=last?Math.min(.06,(now-last)/1000):0;
  if(s.room&&s.doors&&HOUSES.tickDoors(s.room.plan,s.doors,s.p.x,s.p.y,dt))sound?.("innerDoor");
  move(s,ax||held("KeyD","ArrowRight")-held("KeyA","ArrowLeft"),ay||held("KeyS","ArrowDown")-held("KeyW","ArrowUp"),dt);
  last=now;drawView(now);update();raf=requestAnimationFrame(tick);
 }
 $(".it-back").onclick=exit;action.onclick=interact;
 document.body.append(el);canvas.focus();update();
 if(app){if("inert" in app)app.inert=true;app.setAttribute("aria-hidden","true");}
 addEventListener("keydown",key);addEventListener("keyup",keyUp);addEventListener("blur",stop);
 raf=requestAnimationFrame(tick);
}
root.LastShelterInteriorTrial=Object.freeze({open,create,allowed,move,target,use,total,places,savedCount,saveProgress,readProgress});
})(typeof window==="undefined"?globalThis:window);
