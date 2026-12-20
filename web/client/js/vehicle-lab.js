/* Isolated test circuit. No game saves, network calls or rewards. */
(()=>{"use strict";
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x)), lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const heading=(from,to,n)=>from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*n;
const roles=Object.freeze(["survivor","builder","gardener","medic","scout","guard"]);
const types=Object.freeze(["drifter","sprinter","crawler","lurker","armored","drifter","sprinter","crawler"]);
const bounds=Object.freeze({left:2415,right:3425,top:2360,bottom:3040});
const obstacles=Object.freeze([{x:2645,y:2470,hw:42,hh:18},{x:2890,y:2900,hw:30,hh:18},{x:3180,y:2500,hw:47,hh:21},{x:3260,y:2880,hw:35,hh:18}]);
const slots=[[2790,2710],[2840,2654],[2890,2770],[3050,2640],[3145,2735],[3220,2800],[3190,2590],[2950,2820]];
const dirt={top:2535,bottom:2850};
const phases={walk:"walk",settle:"settle",entry:"entry",ignition:"ignition",driving:"driving",exit:"exit"};
const speedLimit=215,bodyRadius=23;
const limit=p=>p==="slow"?.35:p==="normal"?.65:1;
const cap=p=>["slow","normal","full"].includes(p)?p:"full";
const localBoard=(car,p)=>{
 const x=p.x-car.x,y=(p.y-car.y)/.84,c=Math.cos(car.heading),s=Math.sin(car.heading);
 return {x:x*c+y*s,y:-x*s+y*c};
};
const worldBoard=(car,x,y)=>{
 const c=Math.cos(car.heading),s=Math.sin(car.heading);
 return {x:car.x+x*c-y*s,y:car.y+(x*s+y*c)*.84};
};
const BODY_X=49,BODY_Y=23;
// Clearance is measured in the truck's oriented ground plane, not a single
// front-facing box. Strict intersection leaves the outer walking ring free.
function crossesBody(car,a,b){
 const u=localBoard(car,a),v=localBoard(car,b);
 let start=0,end=1;
 for(const [axis,r] of [["x",BODY_X],["y",BODY_Y]]){
  const speed=v[axis]-u[axis],at=u[axis];
  if(Math.abs(speed)<1e-8){if(Math.abs(at)>=r)return false;continue;}
  const a=(-r-at)/speed,b=(r-at)/speed;
  start=Math.max(start,Math.min(a,b));end=Math.min(end,Math.max(a,b));
  if(start>=end)return false;
 }
 return true;
}
function boardingPlan(car,from,isBlocked=()=>false){
 const spot={...station(car)},q=localBoard(car,spot),h=localBoard(car,{x:spot.handleX,y:spot.handleY+17});
 // The painted handle can sit higher than its ground position on diagonal sprites.
 // Keep the actor on the outside until the actual door-opening animation.
 if(Math.abs(q.x)<BODY_X+6&&Math.abs(q.y)<BODY_Y+8)
  Object.assign(spot,worldBoard(car,clamp(q.x,-35,35),(Math.sign(q.y)||Math.sign(h.y)||1)*(BODY_Y+13)));
 const lx=BODY_X+12,ly=BODY_Y+12;
 const nodes=[{x:from.x,y:from.y},spot,...[[-lx,-ly],[lx,-ly],[lx,ly],[-lx,ly],[-lx,0],[lx,0],[0,-ly],[0,ly]].map(q=>worldBoard(car,...q))];
 const distance=nodes.map((_,i)=>i?Infinity:0),prev=nodes.map(()=>-1),seen=new Set();
 for(let i=0;i<nodes.length;i++){
  let k=-1;
  for(let j=0;j<nodes.length;j++)if(!seen.has(j)&&(k<0||distance[j]<distance[k]))k=j;
  if(k<0||!Number.isFinite(distance[k]))break;
  if(k===1){
   const path=[];for(let n=1;n>0;n=prev[n])path.unshift(nodes[n]);
   return {spot,path};
  }
  seen.add(k);
  for(let j=1;j<nodes.length;j++)if(j!==k&&!seen.has(j)){
   const a=nodes[k],b=nodes[j],d=Math.hypot(b.x-a.x,b.y-a.y),cost=distance[k]+d;
   if(cost>=distance[j]||crossesBody(car,a,b)||isBlocked(a,b))continue;
   distance[j]=cost;prev[j]=k;
  }
 }
 return null;
}
function followBoarding(actor,path,step){
 let travelled=0;
 while(path.length&&step>1e-6){
  const q=path[0],dx=q.x-actor.x,dy=q.y-actor.y,d=Math.hypot(dx,dy);
  if(d<1e-6){path.shift();continue;}
  const advance=Math.min(d,step);
  actor.x+=dx/d*advance;actor.y+=dy/d*advance;
  actor.dirX=dx/d;actor.dirY=dy/d;travelled+=advance;step-=advance;
  if(advance>=d-1e-6)path.shift();
 }
 actor.visualGait=travelled>.01?"walk":"idle";
 actor.visualStride=((actor.visualStride||0)+travelled/65)%1;
 return !path.length;
}
function station(car,sign=1){const a=window.LastShelterVehicleTurnArt;if(a)return a.station(car);const face=Math.cos(car.heading)>=0?1:-1;return{x:car.x-27*face,y:car.y+28*sign,face,handleX:car.x-18*face,handleY:car.y-21};}
function make(roster,role,mode="pickup"){
 const T=window.LastShelterTowTruck,towing=mode==="tow"&&T;
 const car=towing?{...T.purchase(null,T.PRICE,{x:2585,y:2710}).truck,heading:0,skin:"tow"}:{x:2585,y:2710,heading:0,skin:"rust"};
 const zombies=slots.map(([x,y],i)=>roster.make(types[i],x,y,1,i*.31)||roster.make("lurker",x,y,1,i*.31));
 for(let i=0;i<zombies.length;i++)zombies[i].home={x:zombies[i].x,y:zombies[i].y};
  // Start in the outer walking ring, on the same side as the actual door.
 const q=station(car);
 const near=Math.cos(car.heading)>=0?1:-1;
 const start=worldBoard(car,-18,near*64);
 const tow=towing?{yard:{x:2580,y:2500},wreck:{...T.SITES[0],x:2760,y:2680,heading:.1}}:null;
 return {car,tow,player:{...start,r:12,speed:176,dirX:0,dirY:1},zombies:tow?[]:zombies,
  stage:phases.walk,phaseTime:0,time:0,speedCap:"full",role:roles.includes(role)?role:roles[0],speed:0,kills:0,
  dustTrail:[],dustDistance:0,dustSerial:0,bursts:[],muted:false,sfx:null};
}
function doorSlam(s){if(!s.muted)s.sfx?.event("door-close");}
function driveAudio(s,active){if(!s.muted)s.sfx?.engine(s.speed/speedLimit,active);}
function stopAudio(s){s.sfx?.stop();}
function onDirt(x,y){return y>=dirt.top&&y<=dirt.bottom&&x>=bounds.left+18&&x<=bounds.right-18;}
function kickDust(s,x,y,travel,dx,dy,groundCheck=onDirt){
 const car=s.car, strength=clamp((s.speed-25)/speedLimit,.035,1);
 if(s.speed<31||!groundCheck(car.x-27*dx,car.y-27*dy)){s.dustDistance=0;return;}
 const spacing=15-strength*5;
 s.dustDistance%=spacing;
 const total=s.dustDistance+travel;
 for(let at=spacing-s.dustDistance;at<=travel;at+=spacing){
  const step=at/travel,px=x+(car.x-x)*step,py=y+(car.y-y)*step;
  const r=Math.sin(++s.dustSerial*67.415),side=r*5;
  const wx=px-32*dx-side*dy,wy=py-32*dy+side*dx;
  if(!groundCheck(wx,wy))continue;
  // One continuous wake across the back of the body, not two wheel emitters.
  s.dustTrail.push({x:wx,y:wy,h:car.heading,side,
   vx:-dx*(18+strength*20)-dy*r*9,vy:-dy*(18+strength*20)+dx*r*9-3,
   time:s.time,life:.97+strength*.50+r*.10,length:17+strength*9,width:28+strength*6,
   gain:.42+strength*.35});
 }
 s.dustDistance=total%spacing;
 if(s.dustTrail.length>68)s.dustTrail.splice(0,s.dustTrail.length-68);
}
function burst(s,x,y,dx,dy,kind){
 s.bursts.push({x,y,dx,dy,kind,time:s.time,seed:s.kills+Math.floor(s.time*97)});
 if(s.bursts.length>28)s.bursts.shift();
}
function bodyFootprint(car){
 const c=Math.cos(car.heading),s=Math.sin(car.heading);
 return [-32,0,32].map(d=>({x:car.x+c*d,y:car.y+s*d*.61,hw:17,hh:11}));
}
function interact(s,collision){
 if(s.tow){
  const p=s.player,c=s.car,w=towWreck(s);
  if(s.stage===phases.walk&&Math.hypot(p.x-c.x,p.y-c.y)<120){
   p.x=c.x;p.y=c.y;p.r=bodyRadius;s.stage=phases.ignition;s.phaseTime=0;if(!s.muted)s.sfx?.event("ignition");return true;
  }
  if(s.stage===phases.driving&&s.speed<=35){
   for(const a of [Math.PI/2,-Math.PI/2,0,Math.PI]){
    const x=c.x+Math.cos(a)*57,y=c.y+Math.sin(a)*57;
    if(collision(x,y,12)||w&&Math.hypot(x-w.x,y-w.y)<36)continue;
    Object.assign(p,{x,y,r:12,visualGait:"idle"});s.stage=phases.walk;s.speed=0;driveAudio(s,false);return true;
   }
  }
  return false;
 }
 if(s.stage===phases.walk){
  const q=station(s.car);
  if(Math.hypot(q.x-s.player.x,q.y-s.player.y)>120)return false;
  const plan=boardingPlan(s.car,s.player,(a,b)=>{
   const steps=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/6));
   for(let i=1;i<=steps;i++)if(collision(a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps,11))return true;
   return false;
  });
  if(!plan)return false;
  s.stage=phases.settle;s.phaseTime=0;s.doorSpot=plan.spot;s.boardPath=plan.path;window.LastShelterVehicleTurnArt?.warmDoor(s.car.heading);return true;
 }
 if(s.stage===phases.driving&&s.speed<=35){
  const q=station(s.car);
  if(q.y<bounds.top+15||q.y>bounds.bottom-15||q.x>bounds.right-13||q.x<bounds.left+13||collision(q.x,q.y,12))return false;
  s.speed=0;s.stage=phases.exit;s.phaseTime=0;s.doorSpot=q;window.LastShelterVehicleTurnArt?.warmDoor(s.car.heading);
  driveAudio(s,false);s.dustDistance=0;return true;
 }
 return false;
}
function towWreck(s){
 const w=s.tow?.wreck,c=s.car;
 return w&&!c.delivered.includes(w.id)?{...w,...c.moved[w.id]}:null;
}
function towAction(s,collision,apply=false){
 const T=window.LastShelterTowTruck,w=towWreck(s),c=s.car,y=s.tow?.yard;
 if(!T||!w||s.stage!==phases.driving)return null;
 if(c.attached){
  const atYard=Math.hypot(c.x-y.x,c.y-y.y)<=68&&Math.hypot(w.x-y.x,w.y-y.y)<=125;
  if(apply){if(atYard)T.deliver(c,true);else T.release(c);}
  return atYard?"deliver":"detach";
 }
 const range=Math.hypot(c.x-w.x,c.y-w.y);
 if(range<T.MIN_GAP||range>T.MAX_GAP)return null;
 if(apply){
  for(let f=.15;f<.99;f+=.15)if(collision(c.x+(w.x-c.x)*f,c.y+(w.y-c.y)*f,5))return null;
  if(!T.hook(c,w))return null;
 }
 return "hook";
}
function moveToward(p,q,max,move,extra){
 const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy);
 if(d<.1)return true;
 const step=Math.min(max,d);
 move(p,dx*step/d,dy*step/d,extra);
 p.dirX=dx/d;p.dirY=dy/d;
 return Math.hypot(q.x-p.x,q.y-p.y)<1;
}
function update(s,intent,dt,move,staticCollision){
 if(!(dt>0&&dt<=.06))return;
 s.time+=dt;s.phaseTime+=dt;
 const p=s.player,car=s.car,t=s.phaseTime,{dx,dy,pace}=intent;
 if(s.stage===phases.walk){
  const x=p.x,y=p.y;
  if(pace){const w=towWreck(s);move(p,dx*pace*176*dt,dy*pace*176*dt,[...obstacles,...bodyFootprint(car),...(w?[{x:w.x,y:w.y,hw:24,hh:20}]:[])]);p.dirX=dx;p.dirY=dy;}
  let d=Math.hypot(p.x-x,p.y-y);
  p.visualGait=d>.04?(pace>.75?"run":"walk"):"idle";p.visualStride=((p.visualStride||0)+d/76)%1;
 }else if(s.stage===phases.settle){
  if(followBoarding(p,s.boardPath,dt*142)){s.stage=phases.entry;s.phaseTime=0;}
 }else if(s.stage===phases.entry){


  if(t>=.93&&t-dt<.93)doorSlam(s);
  if(t>=1.19){s.stage=phases.ignition;s.phaseTime=0;if(!s.muted)s.sfx?.event("ignition");Object.assign(p,{x:car.x,y:car.y,r:bodyRadius,visualGait:"idle"});}
 }else if(s.stage===phases.ignition){
  if(t>=1.82){s.stage=phases.driving;s.phaseTime=0;driveAudio(s,true);}
 }else if(s.stage===phases.exit){

  if(t>=.86&&t-dt<.86)doorSlam(s);
  if(t>=1.05){s.stage=phases.walk;s.phaseTime=0;Object.assign(p,{x:s.doorSpot.x,y:s.doorSpot.y,r:12,dirX:0,dirY:1,visualGait:"idle"});}
 }else if(s.stage===phases.driving){
  const T=window.LastShelterTowTruck;
  const goal=(s.tow?T.SPEED*(car.attached?T.LOADED_SPEED:1):speedLimit)*pace*limit(s.speedCap), want=pace?Math.atan2(dy,dx):car.heading;
  const turn=Math.abs(Math.atan2(Math.sin(want-car.heading),Math.cos(want-car.heading)));
  car.heading=heading(car.heading,want,clamp(dt*(s.speed<50?16:9),0,1));
  const limited=goal*(1-.61*clamp(turn/Math.PI,0,1)), acc=limited>=s.speed?380:640;
  s.speed+=clamp(limited-s.speed,-acc*dt,acc*dt);
  const ax=Math.cos(car.heading),ay=Math.sin(car.heading),x=car.x,y=car.y;
  const tx=x+ax*s.speed*dt,ty=y+ay*s.speed*dt;
  const wreck=towWreck(s),clearOfWreck=!wreck||!!car.attached||Math.hypot(tx-wreck.x,ty-wreck.y)>=Math.min(T.MIN_GAP,Math.hypot(x-wreck.x,y-wreck.y))-.01;
  if(clearOfWreck&&!staticCollision(tx,ty,bodyRadius,car.heading)&&(!s.tow||T.follow(car,{x:tx,y:ty},(a,b)=>{
   const distance=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(distance/6));
   for(let k=1;k<=n;k++)if(staticCollision(a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n,T.WRECK_R))return false;
   return true;
  }))){
   car.x=tx;car.y=ty;
  }else{
   s.speed=0;s.dustDistance=0;
  }
  p.x=car.x;p.y=car.y;car.wheelSP=s.speed/speedLimit;
  car.wheelDistance=((car.wheelDistance||0)+Math.hypot(car.x-x,car.y-y))%4096;
  const travel=Math.hypot(car.x-x,car.y-y);
  if(travel>.07&&s.speed>28)kickDust(s,x,y,travel,ax,ay);
  else s.dustDistance=0;

  if(travel>.02)for(const z of s.zombies){
   if(z.vehicleImpact&&z.vehicleImpact.rolled)continue;
   const {along,cross}=carSpace(z,car,ax,ay);
   const previous=(z.x-x)*ax+(z.y-y)*ay;
   if(!z.vehicleImpact&&s.speed>=49&&Math.abs(cross)<20+z.r*.65&&along<=45+z.r*.55&&along>=-14-z.r*.4){
    const side=(cross>=0?1:-1),fall=Math.abs(cross)>13;
    z.vehicleImpact={since:s.time,dx:ax,dy:ay,rolled:false,side,fall,reach:s.speed/speedLimit};
    s.kills++;
    burst(s,z.x,z.y,ax,ay,"impact");s.speed*=.87;
   }else if(z.vehicleImpact&&!z.vehicleImpact.rolled&&Math.abs(cross)<=22&&along<=-19&&previous>-24){
    z.vehicleImpact.rolled=true;z.vehicleImpact.rollAt=s.time;
    burst(s,z.x,z.y,ax,ay,"wheel");s.speed*=.92;
   }
  }
  driveAudio(s,true);
 }
 // Enemies wake at the ignition. A small lead makes the first contact approachable,
 // but they still move around the test obstacles rather than spawning under the car.
 if(s.stage===phases.driving||s.kills>0){
  for(const z of s.zombies)if(!z.vehicleImpact){
   const dx=p.x-z.x,dy=p.y-z.y,d=Math.hypot(dx,dy);
   const alert=d<275||s.kills>0&&d<340;
   z.lookX=dx;z.lookY=dy;
   const beforeX=z.x,beforeY=z.y;
   if(alert&&d>26)moveToward(z,{x:p.x,y:p.y},dt*(z.type==="sprinter"?62:z.type==="crawler"?28:42),move);
   z.isWalking=Math.hypot(z.x-beforeX,z.y-beforeY)>.06;
  }
 }else for(const z of s.zombies){z.lookX=car.x-z.x;z.lookY=car.y-z.y;z.isWalking=false;}
 for(let i=s.dustTrail.length-1;i>=0;i--)if(s.time-s.dustTrail[i].time>=s.dustTrail[i].life)s.dustTrail.splice(i,1);
 while(s.bursts.length&&s.time-s.bursts[0].time>1.0)s.bursts.shift();
}
function carSpace(z,car,ax,ay){
 const qx=z.x-car.x,qy=z.y-car.y;return {along:qx*ax+qy*ay,cross:qx*(-ay)+qy*ax};
}
function doorAmount(s){
 if(s.stage===phases.entry)return smooth((s.phaseTime-.24)/.22)*(1-smooth((s.phaseTime-.78)/.15));
 if(s.stage===phases.exit)return smooth(s.phaseTime/.18)*(1-smooth((s.phaseTime-.61)/.25));
 return 0;
}
function actorPose(s){
 const entering=s.stage===phases.entry,exiting=s.stage===phases.exit;
 if(!entering&&!exiting)return null;
 const q=s.doorSpot, t=entering?clamp((s.phaseTime-.01)/.94,0,1):1-clamp((s.phaseTime-.10)/.64,0,1);
 const handle=window.LastShelterVehicleTurnArt?.hand(s.car,doorAmount(s))||{x:q.handleX,y:q.handleY};
 const reach=smooth((t-.02)/.21),step=smooth((t-.44)/.49);
 const handleLand=q.handleX-q.face*12,feetLand=q.handleY+24;
 const frontX=lerp(q.x,handleLand,reach*.28),frontY=lerp(q.y,feetLand,reach*.30);
 return {role:s.role,x:lerp(frontX,q.seatX??s.car.x-13*q.face,step),y:lerp(frontY,q.seatY??s.car.y-4,step),
  facing:q.face,handleX:handle.x,handleY:handle.y,t};
}
function ground(ctx,s,cam,w,h,art){
 const {left,right,top,bottom}=bounds, x0=Math.max(left,cam.x),x1=Math.min(right,cam.x+w),y0=Math.max(top,cam.y),y1=Math.min(bottom,cam.y+h);
 ctx.fillStyle="#26362d";ctx.fillRect(cam.x,cam.y,w,h);
 if(x1<=x0||y1<=y0)return;
 if(!art?.tile(ctx,"surface-forest",x0,y0,x1,y1,190)){ctx.fillStyle="#565e42";ctx.fillRect(x0,y0,x1-x0,y1-y0);}
 const ylo=Math.max(y0,dirt.top),yhi=Math.min(y1,dirt.bottom);
 if(yhi>ylo){
  if(!art?.tile(ctx,"surface-quarry",x0,ylo,x1,yhi,220)){ctx.fillStyle="#8c7652";ctx.fillRect(x0,ylo,x1-x0,yhi-ylo);}
  ctx.fillStyle="#ab8b5240";ctx.fillRect(x0,ylo,x1-x0,yhi-ylo);
 }
 // Authored margins scattered by an integer hash, never over the training lane.
 for(let j=0;j<116;j++){
  const x=left+12+((j*631+71)%983), y=j%2?top+13+((j*157)%151):dirt.bottom+12+((j*131)%164);
  if(x<cam.x-20||x>cam.x+w+20||y<cam.y-18||y>cam.y+h+18)continue;
  const size=1+j%4;
  ctx.fillStyle=j%3?"#a6ad6688":"#dbc18199";
  ctx.beginPath();ctx.ellipse(x,y,size+2,size*.45+1,j,0,Math.PI*2);ctx.fill();
 }
 ctx.lineWidth=2;ctx.strokeStyle="#c8aa7168";ctx.setLineDash([12,10]);ctx.strokeRect(left+9,top+9,right-left-18,bottom-top-18);ctx.setLineDash([]);
}
let dustImage;
function dust(ctx,s,cam,w,h){
 if(!s.dustTrail.length)return;
 if(!dustImage){
  dustImage=document.createElement("canvas");dustImage.width=dustImage.height=96;
  const c=dustImage.getContext("2d");
  for(const [x,y,r] of [[44,52,37],[59,46,29],[31,38,24],[58,66,22]]){
   const g=c.createRadialGradient(x,y,0,x,y,r);
   g.addColorStop(0,"rgba(218,181,127,.44)");
   g.addColorStop(.47,"rgba(193,152,101,.28)");
   g.addColorStop(1,"rgba(183,145,96,0)");
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
 }
 ctx.save();
 for(const p of s.dustTrail){
  const a=s.time-p.time,t=clamp(a/p.life,0,1),length=p.length+25*t,width=p.width+31*t;
  const x=p.x+p.vx*a,y=p.y+p.vy*a,r=Math.max(length,width);
  if(x+r<cam.x||y+r<cam.y||x-r>cam.x+w||y-r>cam.y+h)continue;
  ctx.globalAlpha=p.gain*(1-t)**1.55*Math.min(1,.57+a*6);
  ctx.save();ctx.translate(x,y);ctx.scale(1,.78);ctx.rotate(p.h);
  ctx.drawImage(dustImage,-length,-width,length*2,width*2);ctx.restore();
 }
 ctx.restore();
}
function particles(ctx,s){
 for(const p of s.bursts){
  const a=s.time-p.time;if(a<0||a>.86)continue;
  ctx.save();ctx.globalAlpha=(1-a/.86)*.63;
  for(let i=0;i<12;i++){
   const r=i*2.4+p.seed,x=p.x+(Math.cos(r)*p.dx+Math.sin(r))*(7+a*40)+p.dx*a*34;
   const y=p.y+(Math.sin(r)*p.dy+Math.cos(r))*(5+a*23)+p.dy*a*25;
   ctx.fillStyle=i%3?"#d5b787":"#ede0b8";
   ctx.beginPath();ctx.ellipse(x,y,2+.7*(i%4)+a*4,1.2+a*2,r,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
}
window.LastShelterVehicleLab=Object.freeze({towWreck,towAction,roles,types,bounds,obstacles,make,update,interact,doorAmount,actorPose,ground,dust,kickDust,boardingPlan,followBoarding,crossesBody,limit,cap,particles,stopAudio,driveAudio,speedLimit});
})();
