/* One daylight encounter, with save-backed rewards and the supplied bear atlas. */
(()=>{
"use strict";
const den=Object.freeze({id:"bear-den",name:"كهف الدب الشرس",label:"مهمة صيد نهارية قرب التلال الصخرية.",x:1456,y:1658});
const obstacle=Object.freeze({x:den.x,y:den.y-38,hw:41,hh:18});
const meal=Object.freeze({id:"bear-stew",name:"يخنة الصيد",energy:25,icon:"meat"});
const maxHp=82, radius=18, woodCost=12, arrowCost=4, arrowsPerBatch=8;
const count=(v,cap=999)=>Number.isInteger(v)?Math.max(0,Math.min(cap,v)):0;
function read(s){
 return {started:s?.started===true||s?.done===true,done:s?.done===true,meat:count(s?.meat),stew:count(s?.stew),
  hp:Number.isFinite(s?.hp)&&s.hp>0?Math.min(maxHp,s.hp):maxHp};
}
const image=new Image();image.src="assets/bear/hunt-sheet.png";
const FRAMES=[[[258,6,117,75],[404,7,118,74],[541,8,111,72],[666,9,111,70],[791,8,110,70],[914,8,113,69],[1040,6,114,70],[1166,7,114,70]],[[254,97,115,68],[391,97,113,70],[529,98,110,69],[659,97,110,70],[782,96,105,70],[907,96,105,69],[1034,95,107,69],[1162,95,108,71]],[[281,183,57,89],[419,183,57,89],[557,184,58,87],[688,185,56,87],[816,186,55,87],[942,188,56,84],[1069,187,55,87],[1198,188,55,87]],[[272,281,61,85],[414,281,61,85],[550,281,60,88],[682,281,60,89],[812,281,61,88],[941,282,60,89],[1071,282,61,90],[1198,281,62,85]],[[264,382,96,61],[401,382,105,61],[537,383,106,61],[664,383,108,60],[794,383,106,59],[920,383,108,57],[1044,383,112,58],[1171,381,115,55]],[[248,455,106,61],[389,455,108,61],[529,455,97,60],[657,455,94,61],[781,454,99,62],[908,454,104,60],[1034,454,111,62],[1166,455,114,62]],[[279,527,50,81],[420,527,50,81],[560,528,52,80],[691,528,51,80],[815,528,51,79],[943,529,53,81],[1076,529,52,81],[1209,529,52,81]],[[272,616,58,78],[414,616,58,78],[547,616,59,80],[678,616,58,80],[806,616,58,79],[939,616,58,80],[1071,616,59,80],[1204,616,60,78]],[[259,705,96,63],[401,705,95,63],[537,705,94,62],[667,705,93,62],[795,705,95,62],[926,706,93,61],[1056,705,94,61],[1190,705,93,62]],[[251,790,96,68],[395,788,96,70],[529,774,97,83],[658,774,103,84],[786,776,110,80],[918,780,109,76],[1048,789,103,68],[1179,789,104,69]],[[245,873,100,68],[385,873,97,69],[522,874,93,71],[654,870,89,76],[789,864,82,83],[919,873,88,74],[1051,877,88,70],[1181,879,107,68]],[[236,950,102,71],[366,952,102,68],[492,957,116,59],[625,961,118,54],[759,968,124,46],[897,947,123,68],[1034,947,125,68],[1174,947,126,68]]];
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const facing=(prior,dx,dy)=>(prior<2?Math.abs(dx)*1.17>=Math.abs(dy):Math.abs(dx)>Math.abs(dy)*1.17)?(dx>=0?0:1):(dy<0?2:3);
const clamp=(v,n)=>Math.max(0,Math.min(v,n));
function spawn(h,occupied,layout,player){
 if(!h?.started||h.done)return null;
 const choices=[[10,64],[-62,69],[62,84],[-56,113],[28,132],[114,88],[-114,90],[0,154]];
 for(const [dx,dy] of layout?layout.order("bear-den",choices):choices){
  const pos={x:den.x+dx,y:den.y+dy};
  if(occupied(pos,radius)||(layout&&player&&dist(pos,player)<=72))continue;
  return {...pos,kind:"hunt-bear",r:radius,maxHp,hp:h.hp,home:pos,alert:false,face:3,side:0,age:0,state:"idle",stride:0,hit:0,wind:0,rest:0,dead:false};
 }
 return null;
}
function stage(b,state){
 if(state!==b.state){b.state=state;b.age=0;}
}
function face(b,dx,dy){
 b.face=facing(b.face,dx,dy);
 if(b.face<2)b.side=b.face;
}
function tick(b,p,dt,{move,clear,hurt,day}){
 b.age+=dt;
 if(b.dead)return;
 const d=dist(b,p),leash=dist(b,b.home),active=day&&dist(p,b.home)<330;
 const seen=active&&d<140&&clear(b,p);
 b.hit=Math.max(0,b.hit-dt);b.rest=Math.max(0,b.rest-dt);
 const commit=b.wind>0;
 if(commit){
  const prev=b.wind;b.wind=Math.max(0,b.wind-dt);
  if(prev>.31&&b.wind<=.31&&active&&d<b.r+25&&clear(b,p))hurt(19);
  stage(b,"attack");
  if(b.wind===0)b.rest=.72;
  return;
 }
 if(seen)b.alert=true;
 if(!active||leash>270)b.alert=false;
 if(b.alert&&d<=b.r+20&&clear(b,p)){
  face(b,p.x-b.x,p.y-b.y);
  if(b.rest<=0){b.wind=.72;stage(b,"attack");}
  else stage(b,"idle");
  return;
 }
 const target=b.alert?p:b.home,dx=target.x-b.x,dy=target.y-b.y,gap=Math.hypot(dx,dy);
 if(gap<=5){stage(b,"idle");return;}
 if(!b.alert&&gap<12){stage(b,"idle");return;}
 const v=Math.min(gap,b.alert?113*dt:48*dt);
 const before={x:b.x,y:b.y};
 move(b,dx/gap*v,dy/gap*v);
 const travelled=dist(before,b);
 if(travelled>.1){
  face(b,b.x-before.x,b.y-before.y);stage(b,b.alert?"run":"walk");
  b.stride=(b.stride+travelled/(b.alert?61:43))%1;
 }
 else stage(b,"idle");
}
function strike(h,b,damage){
 if(!h?.started||h.done||!b||b.dead||!Number.isFinite(damage)||damage<=0)return false;
 b.hp=Math.max(0,b.hp-damage);b.hit=.25;b.alert=true;
 if(b.hp>0){h.hp=b.hp;return false;}
 b.dead=true;stage(b,"fall");h.hp=maxHp;h.done=true;h.meat=Math.min(999,h.meat+3);return true;
}
function drawDen(c){
 const {x,y}=den;
 c.save();c.translate(x,y);
 c.fillStyle="#26271d60";c.beginPath();c.ellipse(1,-15,66,21,0,0,Math.PI*2);c.fill();
 c.fillStyle="#5e5a48";c.strokeStyle="#37372b";c.lineWidth=2;
 c.beginPath();[[-62,-23],[-53,-52],[-33,-73],[-6,-84],[20,-75],[35,-71],[57,-42],[67,-25],[43,-13],[21,-16],[-16,-12],[-42,-17]].forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.closePath();c.fill();c.stroke();
 c.fillStyle="#81745b";c.beginPath();c.moveTo(-54,-50);c.lineTo(-34,-73);c.lineTo(-7,-80);c.lineTo(14,-68);c.lineTo(-22,-59);c.closePath();c.fill();
 c.fillStyle="#252620";c.beginPath();c.moveTo(-29,-22);c.bezierCurveTo(-31,-49,-13,-62,3,-61);c.bezierCurveTo(25,-59,37,-47,34,-23);c.quadraticCurveTo(0,-14,-29,-22);c.fill();
 c.fillStyle="#141a18";c.beginPath();c.moveTo(-23,-24);c.bezierCurveTo(-21,-47,-10,-54,8,-54);c.quadraticCurveTo(30,-43,26,-24);c.closePath();c.fill();
 c.strokeStyle="#9f906a";c.lineWidth=1.5;
 for(const [a,b,d,e] of [[-56,-31,-42,-37],[-37,-59,-27,-62],[37,-47,55,-37],[37,-30,54,-26],[8,-67,22,-66]]){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();}
 c.restore();
}
function draw(c,b){
 const age=b.age;
 if(b.dead&&age>8)return;
 const anim=b.dead?[11,Math.min(7,Math.floor(age*13)),!!b.side]:
  b.hit>0?[10,Math.min(7,Math.floor((.25-b.hit)*28)),!!b.side]:
  b.state==="attack"?[9,Math.min(7,Math.floor(age/.72*8)),!!b.side]:
  b.state==="run"||b.state==="walk"?[(b.state==="run"?4:0)+b.face,Math.min(7,Math.floor((b.stride||0)*8)),false]:
  b.face<2?[8,Math.floor(age*3)%8,!!b.side]:[b.face,0,false];
 // The running side strip is slightly smaller in the source sheet, even
 // accounting for the lowered shoulders; match the resting bear's bulk.
 const [row,col,flip]=anim,[sx,sy,sw,sh]=FRAMES[row][col],s=row===4||row===5?.75:.68,w=sw*s,h=sh*s;
 c.save();
 if(b.dead)c.globalAlpha*=Math.min(1,(8-age)/1.4);
 c.translate(b.x,b.y);
 c.fillStyle="#1c1c175e";c.beginPath();c.ellipse(0,1,b.dead?30:24,7,0,0,Math.PI*2);c.fill();
 if(image.complete&&image.naturalWidth===1536){
  if(flip)c.scale(-1,1);
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";
  c.drawImage(image,sx,sy,sw,sh,-w/2,-h+4,w,h);
  if(flip)c.scale(-1,1);
 }else{
  c.fillStyle="#65503d";c.beginPath();c.ellipse(0,-10,24,b.dead?7:15,0,0,Math.PI*2);c.fill();
 }
 if(!b.dead&&b.alert){
  c.fillStyle="#261e18";c.fillRect(-18,-h-9,36,4);
  c.fillStyle="#d4814c";c.fillRect(-17,-h-8,34*clamp(b.hp/b.maxHp,1),2);
 }
 c.restore();
}
window.LastShelterBearHunt=Object.freeze({den,obstacle,meal,maxHp,woodCost,arrowCost,arrowsPerBatch,read,spawn,tick,strike,draw,drawDen});
})();
