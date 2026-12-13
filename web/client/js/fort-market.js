/* An isolated fictional coin market. No real payments or real-world security behavior. */
(()=>{
"use strict";
const G={x:33210,y:12530},door={x:33210,y:12275},inside={x:33210,y:12238},exit={x:33210,y:12342};
const bounds=Object.freeze({l:32850,r:33570,t:11970,b:12530});
const road=[[32439,12482],[32636,12482],[32636,12623],[33210,12623],[G.x,G.y]];
const marker=Object.freeze({id:"fort-market",name:"سوق الحصن",label:"شرق مجمّع الحديد · تموين ووقود بعملات الملجأ.",x:G.x,y:G.y+56,r:96,type:"market"});
const box=(x,y,hw,hh)=>Object.freeze({x,y,hw,hh,fort:true});
const wall=[
 box(33210,11970,367,10),box(32850,12250,10,281),box(33570,12250,10,281),
 box(32994,12530,144,10),box(33426,12530,144,10)
];
const gate=box(G.x,G.y,72,10);
const hall=[box(33210,12130,257,94),box(33075,12253,117,15),box(33345,12253,117,15)];
const cargo=[box(32926,12358,31,17),box(33480,12430,49,20),box(32987,12402,38,17),box(33449,12319,24,15)];
const collision=[...wall,...hall,...cargo];
function solids(player,open,focus){
 if(!focus||focus.x<32440||focus.x>33970||focus.y<11560||focus.y>12940)return [];
 return player&&open?[...collision]:[...collision,gate];
}
function clears([id,x,y,w=0]){
 const pad=Math.min(56,w*.23);
 if(x>=bounds.l-pad&&x<=bounds.r+pad&&y>=bounds.t-pad&&y<=bounds.b+pad)return false;
 for(let i=1;i<road.length;i++){
  const [a,b]=road[i-1],[c,d]=road[i];
  if(x>=Math.min(a,c)-39-pad&&x<=Math.max(a,c)+39+pad&&y>=Math.min(b,d)-39-pad&&y<=Math.max(b,d)+39+pad)return false;
 }
 return true;
}
const nearGate=p=>!!p&&Math.abs(p.x-G.x)<108&&Math.abs(p.y-G.y)<144;
const threshold=p=>!!p&&Math.abs(p.x-door.x)<34&&p.y>=door.y&&p.y<=door.y+34;
const pathToCounter=p=>[{x:p.x,y:door.y+22},{x:door.x,y:door.y+22},inside].filter(q=>Math.hypot(q.x-p.x,q.y-p.y)>1);
const BOW_STARTER_ARROWS=8;
const baseSku=[
 ["wood","خشب",40,22,30,5,"مواد","wood.webp","أخشاب مفروزة للبناء."],
 ["scrap","خردة",24,22,31,5,"مواد","scrap.webp","قطع متينة للترقيات."],
 ["stone","حجر",23,24,33,4,"مواد","stone.svg","للأسوار والتدعيم."],
 ["cloth","قماش",8,15,22,4,"مواد","forage-cloth.svg","لفائف للورشة وصناعة الإسعاف."],
 ["parts","قطع غيار",5,18,26,4,"مواد","tools.webp","للتفكيك وإنتاج خردة."],
 ["cotton","قطن",8,12,17,3,"مواد","forage-cloth.svg","يُستخدم لصناعة القماش."],
 ["wire","أسلاك",5,14,20,3,"مواد","tools.webp","تُفكّك مع التروس في الورشة."],
 ["gear","تروس",4,14,20,3,"مواد","recycle.svg","تدخل في وصفات تفكيك المعدن."],
 ["brick","طوب",12,14,20,3,"مواد","mason.svg","يُكسّر في الورشة لإنتاج الحجر."],
 ["fuel","علبة وقود",1,20,29,4,"رحلات","vehicle.svg","تضيف حتى 55٪ إلى خزان السيارة عند استعمالها."],
 ["med","حقائب إسعاف",3,18,26,4,"رحلات","med.webp","للعودة من رحلة صعبة."],
 ["ammo","ذخيرة",35,28,39,4,"رحلات","ammo.svg","تضاف إلى ذخيرة العتاد داخل اللعبة."],
 ["bow","قوس الصيد",1,20,28,1,"رحلات","bow.svg","قوس صيد مع ٨ سهام بداية."],
 ["arrows","سهام",16,16,23,4,"رحلات","arrow.svg","تضاف إلى حقيبة القوس."],
 ["herb","أعشاب",10,11,16,4,"رحلات","forage-herb.svg","خامات لصناعة الإسعاف."]
].map(([id,name,qty,price,regular,limit,group,icon,detail])=>Object.freeze({id,name,qty,price,regular,limit,group,icon,detail,...(id==="bow"?{starterArrows:BOW_STARTER_ARROWS}:{})}));
const garden=window.LastShelterFarm;
const gardeningSku=(garden?.crops??[]).map(c=>{
 const price=4+Math.floor(c.unlock/2);
 return {id:"seed-"+c.id,key:c.id,inventory:"seeds",name:"بذور "+c.name,qty:4,price,regular:price+3,limit:3,group:"بذور",
  icon:garden.harvestArt(c),detail:c.unlock>0?"يمكن تخزينها الآن. الزراعة تتطلب مطعمًا مستوى "+c.unlock+".":"جاهزة للزراعة في حقول الملجأ."};
});
const foodSku=[
 ...["wheat","carrot","onion","potato","tomato","cucumber","corn"].map((key,i)=>{
  const c=garden?.crops.find(x=>x.id===key);if(!c)return null;
  const price=6+i%3;
  return {id:"produce-"+key,key,inventory:"produce",name:c.name+" للطهي",qty:4,price,regular:price+4,limit:3,group:"طعام",icon:garden.harvestArt(c),detail:"يُضاف للمحاصيل المخزنة ويستخدم في وصفات المطعم."};
 }),
 ...["bread","soup","wrap"].map((key,i)=>{
  const r=window.LastShelterRestaurant?.get(key);if(!r)return null;
  const price=9+i*2;
  return {id:"meal-"+key,key,inventory:"meals",name:r.name+" جاهز",qty:2,price,regular:price+5,limit:2,group:"طعام",icon:i===0?garden.harvestArt(garden.crops[0]):"assets/ui/icons/restaurant.svg",detail:"وجبة جاهزة في حقيبة الطعام. تستعيد حتى "+r.energy+" طاقة لكل وجبة."};
 })
].filter(Boolean);
const sku=Object.freeze([...baseSku,...gardeningSku.map(Object.freeze),...foodSku.map(Object.freeze)]);
const lookup=id=>sku.find(p=>p.id===id);
function stock(raw,day,source){
 const date=Number.isSafeInteger(day)&&day>0?day:1;
 const sold=raw?.day===date&&raw[source]&&typeof raw[source]==="object"?raw[source]:{};
 return {date,sold:Object.fromEntries(sku.map(p=>[p.id,Math.min(p.limit,Math.max(0,Math.trunc(Number(sold[p.id])||0)))]))};
}
function quote(raw,day,source,id){
 const p=lookup(id);if(!p||!["fort","camp"].includes(source))return null;
 const d=stock(raw,day,source);
 return {p,price:source==="fort"?p.price:p.regular,left:p.limit-d.sold[id]};
}
function order(raw,day,source,id,coins,inventory={}){
 const q=quote(raw,day,source,id);
 if(!q)return {error:"unknown"};
 if(id==="bow"&&inventory.bow===true)return {error:"owned"};
 if(id==="bow"&&Number(inventory.arrows||0)+BOW_STARTER_ARROWS>99999)return {error:"carry"};
 if(q.left<=0)return {error:"stock"};
 if(!Number.isSafeInteger(coins)||coins<q.price)return {error:"funds"};
 const {p}=q;
 if(p.id==="fuel"&&(!inventory.car||inventory.can))return {error:!inventory.car?"vehicle":"carry"};
 const cap=p.inventory?999:p.id==="ammo"||p.id==="arrows"?99999:999999;
 if(p.id!=="fuel"&&Number(inventory[p.id]||0)+p.qty>cap)return {error:"carry"};
 const d=stock(raw,day,source),other=source==="fort"?"camp":"fort";
 return {p,cost:q.price,next:{day:d.date,[source]:{...d.sold,[p.id]:d.sold[p.id]+1},[other]:stock(raw,day,other).sold}};
}
const artRoot="assets/fort-market/",load=(name)=>{const img=new Image();img.src=artRoot+name+".webp";return img;};
let art=null;
const warm=()=>art??=(Object.fromEntries(["depot-v2","approach-v2","guard-saffron","guard-blue","guard-olive"].map(id=>[id,load(id)])));
function ground(ctx,c,w,h){
 if(c.x+w<32332||c.x>33820||c.y+h<11888||c.y>12888)return;
 warm();ctx.save();
 const approach=art["approach-v2"];
 if(approach.complete&&approach.naturalWidth){
  ctx.drawImage(approach,32332,11888,1488,1000);
  ctx.restore();return;
 }
 ctx.lineJoin="round";ctx.lineCap="round";
 for(const [width,color] of [[77,"#a09472"],[65,"#84816b"],[54,"#65695e"]]){
  ctx.beginPath();road.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 const X=bounds.l,Y=bounds.t,W=bounds.r-X,H=bounds.b-Y;
 ctx.fillStyle="#7f7966";ctx.fillRect(X,Y,W,H);
 ctx.fillStyle="#696b5b";ctx.fillRect(X+18,Y+16,W-36,H-33);
 for(let i=0;i<11;i++)for(let j=0;j<8;j++){
  const x=X+20+i*62,y=Y+17+j*67;
  ctx.fillStyle=(i*17+j*13)%5===0?"#b2a08436":"#8a8b7362";ctx.fillRect(x,y,61,66);
  ctx.fillStyle="#32393273";ctx.fillRect(x,y+65,61,1);ctx.fillRect(x+60,y,1,66);
  if((i+j*5)%4===0){ctx.beginPath();ctx.moveTo(x+13,y+12);ctx.lineTo(x+21,y+26);ctx.lineTo(x+17,y+31);ctx.lineTo(x+28,y+42);ctx.lineWidth=1;ctx.strokeStyle="#41473bbb";ctx.stroke();}
 }
 ctx.fillStyle="#898777";ctx.fillRect(G.x-65,door.y+11,130,G.y-door.y+15);
 ctx.strokeStyle="#bca575";ctx.lineWidth=2;
 for(const x of [G.x-62,G.x+62]){ctx.beginPath();ctx.moveTo(x,door.y+13);ctx.lineTo(x,G.y+12);ctx.stroke();}
 ctx.strokeStyle="#b6a16e9a";ctx.lineWidth=1.5;
 ctx.strokeRect(32969,12323,112,57);ctx.strokeRect(33384,12390,154,70);
 for(let i=0;i<17;i++){
  const x=X+53+(i*193)%614,y=Y+57+(i*123)%467;
  if(Math.abs(x-G.x)<72)continue;
  ctx.fillStyle="#5c594438";ctx.fillRect(x,y,14+i%5*3,3+i%3);
 }
 ctx.restore();
}
function fill(ctx,c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function stoneTone(i){return ["#81765f","#897d63","#776b56","#93856a","#685e4d","#8f7e62","#7e7862"][Math.abs(i)%7];}
function supports(ctx,x,y){
 const grad=ctx.createLinearGradient(x-11,y,x+11,y);
 grad.addColorStop(0,"#a79a7f");grad.addColorStop(.43,"#8e7d61");grad.addColorStop(1,"#574d3d");
 fill(ctx,"#20261c70",x-9,y-31,21,37);
 fill(ctx,grad,x-9,y-40,18,39);
 fill(ctx,"#50483b",x-10,y-7,21,7);
 fill(ctx,"#a59a7c",x-10,y-8,20,1.5);
 fill(ctx,"#535748",x-10,y-38,20,4);
 fill(ctx,"#c4b394",x-11,y-43,22,6);
 fill(ctx,"#e6cfaa",x-11,y-43,22,1.4);
 fill(ctx,"#645843",x+2,y-34,1.2,24);
 for(const z of [15,29])fill(ctx,"#4037296c",x-8,y-z,16,1);
}
function horizontal(ctx,l,r,y){
 const grad=ctx.createLinearGradient(0,y-37,0,y);
 grad.addColorStop(0,"#b2a184");grad.addColorStop(.18,"#938266");grad.addColorStop(1,"#594f40");
 fill(ctx,"#171e166b",l+4,y-11,r-l,17);
 fill(ctx,grad,l,y-37,r-l,35);
 for(let row=0;row<5;row++){
  const yy=y-32+row*6;
  for(let x=l-(row%2)*9,i=0;x<r;x+=18,i++){
   const left=Math.max(x,l),right=Math.min(x+17,r);if(right<=left)continue;
   fill(ctx,stoneTone(i*31+row*13+l),left,yy,right-left,5.6);
   fill(ctx,"#d7c5a34f",left,yy,right-left,1);
   fill(ctx,"#37362999",left,yy+5,right-left,1);
   if((i+row)%5===0)fill(ctx,"#4d604a84",left+2,yy+2,Math.min(8,right-left),1.1);
  }
 }
 fill(ctx,"#d0bea1",l,y-38,r-l,3);
 fill(ctx,"#6d6250",l,y-35,r-l,2);
 fill(ctx,"#37382c",l,y-4,r-l,3);
 for(let x=l;x<=r;x+=49)supports(ctx,x,y);
}
function vertical(ctx,x,a,b){
 fill(ctx,"#1a211c58",x+2,a-6,24,b-a+11);
 fill(ctx,"#574d3e",x-10,a-9,22,b-a+8);
 for(let y=a-8,k=0;y<b-1;y+=18,k++){
  const h=Math.min(17,b-y-1);
  fill(ctx,stoneTone(k*31+x),x-9,y,18,h);
  fill(ctx,"#d8c5a492",x-9,y,4,h);
  fill(ctx,"#bbb19375",x-8,y,16,1);
  if(k%3===0)fill(ctx,"#47573d85",x+2,y+6,5,Math.min(7,h));
  if(k%5===1){fill(ctx,"#bcae93",x-12,y,24,4);fill(ctx,"#535140",x+7,y+4,5,12);}
 }
}
function crate(ctx,b,i){
 const x=b.x-b.hw,y=b.y-b.hh,w=b.hw*2,h=b.hh*2,z=i%2?24:29;
 const cold=i%2,cap=cold?"#7f9283":"#ab8c65",face=cold?"#46625c":"#856043",side=cold?"#344b46":"#5b4635";
 fill(ctx,"#20241c55",x+7,y+h-6,w+6,12);
 fill(ctx,side,x+w-10,y-z+1,10,h+z-2);
 const g=ctx.createLinearGradient(0,y-z,0,y+h);
 g.addColorStop(0,cap);g.addColorStop(.4,face);g.addColorStop(1,side);
 fill(ctx,g,x,y-z,w-9,h+z);
 fill(ctx,cap,x,y-z,w-8,Math.ceil(h*.55));
 fill(ctx,"#1f2b2559",x,y-z+h*.52,w-8,1.6);
 fill(ctx,"#cdb996b6",x,y-z,w,1.4);
 for(let a=x+3;a<x+w-9;a+=4){
  fill(ctx,"#292d2580",a,y-z+h*.58,1,h*.42+z-2);
  fill(ctx,"#e6bc7f41",a+1,y-z+h*.58,1,h*.42+z-2);
 }
 for(const a of [x+1,x+w-13]){
  fill(ctx,side,a,y-z+h*.51,6,h*.49+z);
  for(const j of [1,h*.49+z-4])fill(ctx,"#bdb193",a+1,y-z+h*.51+j,2,2);
 }
 fill(ctx,"#baaa83",x+8,y+2,13,6);
 for(let a=0;a<9;a+=2)fill(ctx,"#4b5345",x+10+a,y+3,1,3);
 if(i===0||i===3){
  for(const a of [x+8,x+20]){fill(ctx,"#6e695b",a,y+h-11,8,11);fill(ctx,"#b8a78a",a,y+h-10,1.4,8);}
 }
}
function lamp(ctx,x,y,enabled){
 const halo=ctx.createRadialGradient(x,y,1,x,y,29);
 halo.addColorStop(0,enabled?"#ffd3938c":"#d8a76e22");halo.addColorStop(1,"#f5b16a00");
 fill(ctx,halo,x-29,y-29,58,58);
 fill(ctx,"#2c3229",x-5,y-4,10,7);
 fill(ctx,enabled?"#ffda95":"#aa9c79",x-3.5,y-2,7,4);
 fill(ctx,"#625b49",x-1,y-3,1,6);
}
function gateLeaf(ctx,x,y){
 const g=ctx.createLinearGradient(0,y-35,0,y);
 g.addColorStop(0,"#9aa092");g.addColorStop(.55,"#596b62");g.addColorStop(1,"#354740");
 fill(ctx,"#282e266f",x,y-38,71,43);
 fill(ctx,g,x+1,y-34,68,31);
 for(let j=0;j<68;j+=6){
  fill(ctx,"#334841",x+2+j,y-32,1.3,26);
  fill(ctx,"#9ca592",x+3+j,y-32,1.2,26);
 }
 for(const h of [34,20,5]){
  fill(ctx,"#b7a98c",x+1,y-h,68,2);
  fill(ctx,"#534a3f",x+1,y-h+2,68,1.3);
 }
 for(const j of [4,36,63])fill(ctx,"#d9cdab",x+j,y-18.5,1.5,1.6);
}
function draw(ctx,row,g,now){
 warm();const X=bounds.l,R=bounds.r,T=bounds.t,B=bounds.b;
 if(row.fortdraw==="rear"){horizontal(ctx,X,R,T);vertical(ctx,X,T,B);vertical(ctx,R,T,B);return;}
 if(row.fortdraw==="front"){
  horizontal(ctx,X,G.x-72,B);horizontal(ctx,G.x+72,R,B);
  const t=g.fortGateSlide||0;
  for(const side of [-1,1]){
   const x=G.x+side*(36+t*72)-35;
   gateLeaf(ctx,x,B);
  }
  for(const x of [G.x-72,G.x+72]){
   supports(ctx,x,B);
   lamp(ctx,x,B-41,true);
   fill(ctx,t>.5?"#eec67b":"#b96e50",x-4,B-32,8,2.2);
  }
  return;
 }
 if(row.fortdraw==="depot"){
  const a=art["depot-v2"];if(a.complete&&a.naturalWidth)ctx.drawImage(a,32914,11912,592,403);
  else {ctx.fillStyle="#524c40";ctx.fillRect(32955,11970,510,305);}
  return;
 }
 if(row.fortdraw==="crate"){crate(ctx,cargo[row.i],row.i);return;}
 if(row.fortdraw==="guard"){
  const name=["guard-saffron","guard-blue","guard-olive"][row.i],a=art[name];
  const stamp=Number.isFinite(now)?now:0,scaled=.405;
  ctx.fillStyle="#141b156d";ctx.beginPath();ctx.ellipse(row.x,row.y+1,10,3.8,0,0,2*Math.PI);ctx.fill();
  if(a?.complete&&a.naturalWidth>=512){
   const active=row.i===0&&(g.fortGateSlide||0)>.3;
   const frame=active?2+Math.floor(stamp/1100)%2:[0,1,3][Math.floor(stamp/1150+row.i*.9)%3];
   const tile=row.speed?guardStep(a,row):null;
   const box=[row.x-64*scaled,row.y-145*scaled,128*scaled,160*scaled];
   if(tile)ctx.drawImage(tile,...box);
   else ctx.drawImage(a,frame*128,0,128,160,...box);
  }else{
   ctx.fillStyle=["#aa8847","#496574","#667745"][row.i];ctx.fillRect(row.x-7,row.y-25,14,19);
   ctx.fillStyle="#b28f72";ctx.fillRect(row.x-4,row.y-31,8,8);
  }
 }
}
const patrols=[
 null,
 [[0,0,0],[1150,0,0],[3500,102,-6],[5100,102,-6],[7400,6,1],[10100,6,1],[10700,0,0]],
 [[0,0,0],[720,0,0],[1790,88,26],[3190,88,26],[5600,1,0],[7310,1,0],[7640,0,0]]
];
function patrol(row,now,g){
 const path=patrols[row.i];
 if(!path){
  const z=Math.min(1,Math.max(0,g?.fortGateSlide||0));
  return {...row,x:row.x-z*15,y:row.y-z*6,
   speed:z>.09&&z<.91?35:0,turn:-1,vertical:-1,step:Math.floor(z*8)%8};
 }
 const total=path.at(-1)[0],phase=(((Number.isFinite(now)?now:0)+row.i*318)%total+total)%total;
 const next=path.findIndex(([t])=>t>phase);
 const [a,x,y]=path[next-1],[b,u,v]=path[next],d=Math.hypot(u-x,v-y);
 const elapsed=phase-a,t=elapsed/(b-a);
 const ease=t<.1?t*t*5/(.9):t>.9?1-((1-t)**2*5/.9):(t-.05)/.9;
 const speed=d*1000/(b-a);
 return {...row,x:row.x+(u-x)*ease,y:row.y+(v-y)*ease,
  speed:d>10?speed:0,turn:u<x?-1:1,vertical:Math.sign(v-y),step:Math.floor(elapsed/(speed>70?73:111))%8};
}
const guardSteps=new WeakMap();
// Animate the arms and boots independently without swapping the painted uniforms,
// straps or scarves. Travel and frame progression both start at the patrol key.
function guardStep(img,row){
 const run=row.speed>70,step=row.step;
 const key=[run,row.turn,row.vertical,step].join(":");
 let frames=guardSteps.get(img);
 if(!frames){frames=new Map();guardSteps.set(img,frames);}
 if(frames.has(key))return frames.get(key);
 const tile=typeof OffscreenCanvas==="function"?new OffscreenCanvas(128,160):
  typeof document!=="undefined"&&document.createElement?document.createElement("canvas"):null;
 if(!tile)return null;
 tile.width=128;tile.height=160;
 const c=tile.getContext("2d");if(!c)return null;
 const phase=step/8*Math.PI*2,swing=Math.sin(phase),flex=Math.abs(swing);
 const stride=run?10.8:7.2,lift=run?13:8;
 c.imageSmoothingEnabled=true;
 // Two legs under the torso. Their movement gets larger below the knee;
 // one boot rises while the other stays planted.
 for(let i=0;i<2;i++){
  const start=i===0?0:62,w=i===0?62:66,op=i===0?1:-1;
  for(let y=93;y<146;y++){
   const pivot=(y-93)/52,arc=op*swing;
   const dx=arc*stride*pivot*row.turn,dy=Math.max(0,arc)*lift*pivot**1.4;
   c.drawImage(img,128+start,y,w,1,start+dx,y-dy,w,1.18);
  }
 }
 for(let y=0;y<99;y++){
  const upper=Math.min(1,(99-y)/57);
  const lean=row.turn*(run?5.3:2.6)*upper;
  const bob=flex*(run?3.3:1.9)*upper;
  const side=(y>57&&y<94)?Math.sin((y-57)/37*Math.PI)*swing*(run?3.6:1.8):0;
  c.drawImage(img,128,y,63,1,lean+side,y-bob,63.7,1.22);
  c.drawImage(img,191,y,65,1,63+lean-side,y-bob,65.7,1.22);
 }
 frames.set(key,tile);return tile;
}
const cast=[
 {x:33113,y:12505},{x:33305,y:12498},{x:33277,y:12334}
].map((q,i)=>({...q,i,fortdraw:"guard"}));
const actors=[
 {x:bounds.l,y:bounds.t,fortdraw:"rear"},{x:door.x,y:door.y+38,fortdraw:"depot"},
 ...cargo.map((b,i)=>({x:b.x,y:b.y+b.hh,i,fortdraw:"crate"})),...cast,{x:G.x,y:G.y+5,fortdraw:"front"}
];
function visible(c,w,h,g,now=typeof performance==="undefined"?0:performance.now()){
 if(c.x+w<bounds.l-100||c.x>bounds.r+100||c.y+h<bounds.t-100||c.y>bounds.b+100)return [];
 return actors.map(row=>row.fortdraw==="guard"?patrol(row,now,g):row);
}
window.LastShelterFort=Object.freeze({G,door,inside,exit,bounds,marker,nearGate,threshold,pathToCounter,solids,clears,sku,quote,order,ground,visible,draw});
})();
