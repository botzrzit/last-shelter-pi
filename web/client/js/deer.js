/* Painted Arabian deer wildlife, extracted from the owner's no-grass motion sheet. */
(()=>{
"use strict";
const atlas=new Image();
atlas.src="assets/deer/arabian-deer-v16.webp";
const axialAtlas=new Image();
axialAtlas.src="assets/deer/arabian-deer-axial-v212.webp";
const CELL_W=178,CELL_H=139,FOOT=125;
const AXIS_W=144,AXIS_H=139,AXIS_FOOT=125;
const axialReady=()=>axialAtlas.complete&&axialAtlas.naturalWidth>=AXIS_W*4;
const ROW={
 idle:[0,4],walk:[1,8],run:[2,8],graze:[3,8],alert:[4,5],
 turnRight:[5,7],turnLeft:[6,8],flee:[7,5]
};
const PI=Math.PI,TAU=PI*2, RADIUS=13, ALERT_RADIUS=112, IMMEDIATE_RADIUS=72;
const MAX_HP=42, MEAT=2, RESPAWN_MS=6*60_000, RESPAWN_DISTANCE=420, CORPSE_TIME=12;
const ANGLE_OFFSETS=[0,.41,-.41,.84,-.84,1.31,-1.31,PI/2,-PI/2,1.77,-1.77,2.4,-2.4,PI];
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const finite=(v,f)=>Number.isFinite(v)?v:f;
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const angleDelta=(a,b)=>wrapAngle(b-a);
// Four headings with a small transition band near diagonals, to prevent
// rapid swaps while collision steering alternates between nearby angles.
function updateFacing(d){
 const x=Math.cos(d.heading),y=Math.sin(d.heading);
 const axial=d.facing==="north"||d.facing==="south";
 const threshold=axial?1/1.12:1.12;
 d.facing=Math.abs(y)>Math.abs(x)*threshold?(y<0?"north":"south"):(x<0?"west":"east");
 d.flip=d.facing==="west";
}
function axialPose(d,q=0,gallop=false){
 if(!axialReady()||!["north","south"].includes(d.facing))return null;
 return [(d.facing==="north"?1:0)+(gallop?2:0),Math.min(3,Math.floor(clamp(q,0,.9999)*4)),false,true];
}
// The artist aligned the lowest hoof in the sheet at 123–125 px. Keep it on
// the ground at contact, and only lift the gallop's actual suspension frames.
const RUN_LIFT=[0,.29,1,.53,0,.24,1,.54];
const WALK_CYCLE=34,RUN_CYCLE=79,FLEE_LEG=57;
const runFrame=d=>Math.min(7,Math.floor(d.stride*8));
// The rear walk sheet was narrower than the opposite axial view. Match
// the torso proportions around the same ground pivot, not the full silhouette
// of a side view. Ease out the correction as the painted fall rolls sideways.
const northWidth=(row,frame)=>row===3?1+.27*(1-frame/7):[1.38,1.19,1.12][row];
const DEER_V231_CELL=156,DEER_V231_DIRECTIONS=["north","south","east","west"];
let rebuiltAtlases,rebuiltReady=false;
function loadRebuiltAtlases(){
 if(rebuiltAtlases||typeof document==="undefined"||document.body?.dataset?.originalAudit!=="2"||
    window.LastShelterDeerRebuildMeta?.cell!==DEER_V231_CELL)return;
 rebuiltAtlases=Object.fromEntries(DEER_V231_DIRECTIONS.map(dir=>{
  const image=new Image();
  image.decoding="async";
  image.src="assets/wildlife/deer-v231/"+dir+".webp";
  return [dir,image];
 }));
}
// Keep a coherent full artwork set until all four new directions have decoded.
function rebuiltArtReady(){
 if(!rebuiltReady&&rebuiltAtlases){
  rebuiltReady=DEER_V231_DIRECTIONS.every(dir=>{
   const im=rebuiltAtlases[dir];
   return im.complete&&im.naturalWidth===DEER_V231_CELL*8&&im.naturalHeight===DEER_V231_CELL*4;
  });
 }
 return rebuiltReady;
}
function rebuiltFrame(d){
 if(!(d.dead?d.rebuiltCorpse:rebuiltArtReady()))return null;
 const dir=d.facing,im=rebuiltAtlases[dir];
 if(!im)return null;
 let row=0,frame=0;
 if(d.dead){
  row=3;frame=Math.min(7,Math.floor(Math.max(0,d.corpseAge)*15));
 }else if(d.state==="graze"){
  row=2;frame=Math.floor(Math.max(0,d.age)*4.3)%8;
 }else if(!(d.blocked>0)&&(d.state==="walk"||d.state==="run"||d.state==="flee")){
  row=d.state==="walk"?0:1;
  frame=Math.min(7,Math.floor(clamp(d.stride,0,1)*8));
 }
 const [x,y]=window.LastShelterDeerRebuildMeta?.anchors?.[dir]?.[row]??[];
 return {im,row,frame,width:dir==="north"?northWidth(row,frame):1,x:clamp(finite(x,78),0,DEER_V231_CELL),y:clamp(finite(y,112),0,DEER_V231_CELL)};
}
function makeDeer(spawn,index,width,height,random){
 const point=Array.isArray(spawn)?{x:spawn[0],y:spawn[1]}:spawn||{};
 const x=clamp(finite(point.x,width/2),RADIUS,width-RADIUS),y=clamp(finite(point.y,height/2),RADIUS,height-RADIUS);
 const heading=finite(point.heading,random()*TAU);
 const deer={id:point.id??"deer"+index,kind:"deer",x,y,homeX:x,homeY:y,r:RADIUS,hp:MAX_HP,maxHp:MAX_HP,dead:false,
  heading,desired:heading,flip:Math.cos(heading)<0,state:index%2?"graze":"idle",age:0,
  until:1.55+random()*2.2,speed:0,fear:0,reassess:0,
  scale:clamp(finite(point.scale,.56),.43,.68),turnFrom:heading,stride:(index*.38)%1,launch:0,blocked:0};
 updateFacing(deer);return deer;
}
function create(spawns,options={}){
 loadRebuiltAtlases();
 const width=Math.max(RADIUS*2+1,finite(options.width,1800)),
  height=Math.max(RADIUS*2+1,finite(options.height,2000));
 const random=typeof options.random==="function"?options.random:Math.random;
 const trackLife=22,trailLimit=28,revealRange=260;
 const now=typeof options.now==="function"?options.now:Date.now,source=Array.isArray(spawns)?spawns:[];
 let clock=0;
 const trails=new Map();
 const entities=source.map((s,i)=>makeDeer(s,i,width,height,random));
 for(const [index,d] of entities.entries()){
  trails.set(d,{marks:[],distance:0,side:1});
  const wait=options.cooldowns&&Object.hasOwn(options.cooldowns,d.id)?options.cooldowns[d.id]:0,t=now();
  if(Number.isFinite(wait)&&wait>t){d.dead=true;d.hp=0;d.respawnAt=Math.min(wait,t+RESPAWN_MS);d.corpseAge=Infinity;}
  if(source[index]?.unavailable){d.inactive=true;d.dead=true;d.hp=0;d.corpseAge=Infinity;}
  else if(!d.dead&&options.startPlayer&&Math.hypot(d.x-options.startPlayer.x,d.y-options.startPlayer.y)<38){d.spawnPending=true;d.dead=true;d.corpseAge=Infinity;d.respawnAt=0;}
 }
 function recordStep(d,ox,oy,heading,stride){
  const trail=trails.get(d);
  const span=d.state==="walk"?18:26;
  if(trail.distance+stride<span){trail.distance+=stride;return;}
  const along=Math.max(0,span-trail.distance);
  const edge=trail.side*3.5;
  const x=ox+Math.cos(heading)*along-Math.sin(heading)*edge;
  const y=oy+Math.sin(heading)*along+Math.cos(heading)*edge;
  trail.marks.push({x,y,heading,at:clock});
  if(trail.marks.length>trailLimit)trail.marks.shift();
  trail.side*=-1;trail.distance=(trail.distance+stride)%span;
 }
 function nearbyTracks(player){
  if(!Number.isFinite(player?.x)||!Number.isFinite(player?.y))return [];
  return [...trails.values()].flatMap(t=>t.marks.filter(m=>clock-m.at<trackLife&&
   Math.abs(m.x-player.x)<=revealRange&&Math.abs(m.y-player.y)<=revealRange&&Math.hypot(m.x-player.x,m.y-player.y)<=revealRange));
 }
 function drawTracks(ctx,player,view){
  let count=0;
  for(const m of nearbyTracks(player)){
   if(m.x<view.x-6||m.x>view.x+view.w+6||m.y<view.y-6||m.y>view.y+view.h+6)continue;
   ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.heading);
   ctx.globalAlpha*=.90*Math.min(1,(trackLife-(clock-m.at))/7);
   ctx.lineWidth=1.25;ctx.fillStyle="#4c392a";ctx.strokeStyle="#e1c39a";
   for(const side of [-1,1]){
    ctx.beginPath();ctx.ellipse(.2,side*2,4.05,1.65,side*-.17,0,TAU);ctx.fill();ctx.stroke();
   }
   ctx.restore();count++;
  }
  return count;
 }
 function state(d,name,length){
  d.state=name;d.age=0;d.until=length;
 }
 function naturalIdle(d){
  const grazes=random()<.62;state(d,grazes?"graze":"idle",grazes?2.45+random()*2.4:1.1+random()*2);
 }
 function chooseWalk(d){
  const diff=Math.hypot(d.homeX-d.x,d.homeY-d.y);
  const desired=diff>130?Math.atan2(d.homeY-d.y,d.homeX-d.x)+(random()-.5)*.8:
   d.heading+(random()-.5)*3.95;
  d.desired=wrapAngle(desired);
  if(Math.abs(angleDelta(d.heading,d.desired))>1.16){
   d.turnFrom=d.heading;state(d,"turn",.38);
  }else state(d,"walk",1.3+random()*1.9);
 }
 function startFlee(d,player,alarm=false){
  if(alarm&&clock>=(d.nextAlarm??0)){
   d.nextAlarm=clock+7;
   if(typeof options.onAlarm==="function") options.onAlarm({x:d.x,y:d.y});
  }
  d.fear=1.77+random()*.72;d.reassess=0;
  if(player){d.turnFrom=d.heading;d.desired=Math.atan2(d.y-player.y,d.x-player.x);}
  d.launch=0;d.blocked=0;
  state(d,"flee",.44);
 }
 function step(d,h,v,dt,player,flee,canMove){
  // Choose a locally clear heading, sliding around rocks/trees and staying out of enclosure meshes.
  if(v<=0||dt<=0)return false;
  const stride=v*dt,rad=d.r,dist=player?Math.hypot(d.x-player.x,d.y-player.y):Infinity;
  const headers=ANGLE_OFFSETS.map(off=>h+off);
  if(d.x<rad+stride*2||width-d.x<rad+stride*2)headers.push(PI/2,-PI/2);
  if(d.y<rad+stride*2||height-d.y<rad+stride*2)headers.push(0,PI);
  for(const a of headers){
   const x=d.x+Math.cos(a)*stride,y=d.y+Math.sin(a)*stride;
   if(x<rad||x>width-rad||y<rad||y>height-rad)continue;
   if(player&&flee&&dist<ALERT_RADIUS*1.3&&Math.hypot(x-player.x,y-player.y)<dist-.22)continue;
   if(entities.some(other=>other!==d&&!other.dead&&Math.hypot(x-other.x,y-other.y)<(other.r+rad)*.9))continue;
   if(canMove&&!canMove(x,y,rad,d))continue;
   recordStep(d,d.x,d.y,a,stride);
   d.x=x;d.y=y;d.heading=wrapAngle(a);
   d.stride=(d.stride+stride/(flee?RUN_CYCLE:WALK_CYCLE))%1;
   d.launch+=d.state==="flee"?stride:0;d.blocked=0;
   updateFacing(d);
   return true;
  }
  return false;
 }
 function update(dt,player,canMove){
  if(!(dt>0)||!Number.isFinite(dt))return;
  dt=Math.min(.09,dt);clock+=dt;
  for(const t of trails.values())while(t.marks.length&&clock-t.marks[0].at>=trackLife)t.marks.shift();
  const nearby=player&&Number.isFinite(player.x)&&Number.isFinite(player.y)?player:null;
  const canRespawn=options.canRespawn??canMove;
  for(let index=0;index<entities.length;index++){
   const d=entities[index],range=nearby?Math.hypot(d.x-nearby.x,d.y-nearby.y):Infinity;
   if(d.inactive)continue;
   if(d.dead){
    d.corpseAge+=dt;
    if(now()>=d.respawnAt&&(!nearby||Math.hypot(d.homeX-nearby.x,d.homeY-nearby.y)>(d.spawnPending?72:RESPAWN_DISTANCE))&&
       !entities.some(o=>o!==d&&!o.dead&&Math.hypot(o.x-d.homeX,o.y-d.homeY)<RADIUS*2)&&(!canRespawn||canRespawn(d.homeX,d.homeY,RADIUS,d))){
     const fresh=makeDeer(source[index],index,width,height,random);
     trails.delete(d);trails.set(fresh,{marks:[],distance:0,side:1});entities[index]=fresh;
    }
    continue;
   }
   if(d.hp<MAX_HP&&range>300&&clock>=(d.healAt??0))d.hp=MAX_HP;
   const feeling=d.state==="flee"||d.state==="run";
   d.age+=dt;
   if(range<ALERT_RADIUS&&!feeling&&d.state!=="alert"){
    // The approach is visible: head rises before the deer bolts, except at immediate range.
    if(range<IMMEDIATE_RADIUS){startFlee(d,nearby,true);}
    else{
     const toward=Math.atan2(nearby.y-d.y,nearby.x-d.x);
     d.turnFrom=d.heading; d.desired=toward;
     d.heading=toward;updateFacing(d);
     d.speed=0;state(d,"alert",.34+random()*.10);
    }
   }
   if(d.state==="alert"){
    if(d.age>=d.until||range<IMMEDIATE_RADIUS)startFlee(d,nearby,true);
    else continue;
   }
   if(d.state==="flee"||d.state==="run"){
    d.fear-=dt;
    if(range<ALERT_RADIUS*1.66)d.fear=Math.max(d.fear,.55);
    if(d.fear<=0){
     d.speed=0;naturalIdle(d);
    }else{
     if(d.state==="flee"&&d.age>=d.until)state(d,"run",d.fear);
     d.reassess-=dt;
     if(nearby&&range<ALERT_RADIUS*2.7&&d.reassess<=0){
      const away=Math.atan2(d.y-nearby.y,d.x-nearby.x);
      d.desired=wrapAngle(away+(random()-.5)*.42);d.reassess=.22;
     }
     const wounded=d.hp<MAX_HP;
     d.speed=Math.min(wounded?152:244,d.speed+(wounded?245:360)*dt);
     if(!step(d,d.desired,d.speed,dt,nearby,true,canMove)){d.speed=0;d.reassess=0;d.blocked+=dt;}
     else if(range>=ALERT_RADIUS*2.7)d.desired=d.heading;
     continue;
    }
   }
   if(d.state==="turn"){
    const pct=clamp(d.age/d.until,0,1);
    d.heading=wrapAngle(d.turnFrom+angleDelta(d.turnFrom,d.desired)*pct);updateFacing(d);
    if(pct>=1)state(d,"walk",1.15+random()*1.7);
    continue;
   }
   if(d.state==="walk"){
    if(d.age>=d.until){d.speed=0;naturalIdle(d);continue}
    const heading=wrapAngle(d.heading+angleDelta(d.heading,d.desired)*Math.min(1,dt*4));
    d.speed=35;
    if(!step(d,heading,d.speed,dt,nearby,false,canMove)){d.speed=0;naturalIdle(d);}
    continue;
   }
   if(d.age>=d.until)chooseWalk(d);
  }
 }
 function rowAndFrame(d){
  if(d.state==="turn")return axialPose(d)??[0,0,!!d.flip];
  const [r,n]=ROW[d.state]||ROW.idle;
  const moving=d.state==="walk"||d.state==="run"||d.state==="flee";
  if(moving){
   if(d.blocked>0)return axialPose(d)??[4,0,!!d.flip];
   const q=d.state==="flee"?clamp(d.launch/FLEE_LEG,0,.9999):d.stride;
   const directional=axialPose(d,q,d.state!=="walk");
   if(directional)return directional;
   return [r,Math.min(n-1,Math.floor(q*n)),!!d.flip];
  }
  if(d.state!=="graze"){
   const directional=axialPose(d);
   if(directional)return directional;
  }
  const fps=d.state==="graze"?4.3:d.state==="alert"?13.3:2.9;
  const elapsed=Math.max(0,d.age);
  const frame=d.state==="alert"?Math.min(n-1,Math.floor(fps*elapsed)):Math.floor(fps*elapsed)%n;
  // The actual sheet has a near-axial rear stance; use it for an away-facing pause.
  if(d.state==="idle"&&Math.sin(d.heading)<-.90)return [5,6,false];
  return [r,frame,!!d.flip];
 }
 function strike(d,damage,player){
  if(!entities.includes(d)||d.dead||!Number.isFinite(damage)||damage<=0)return null;
  d.hp=Math.max(0,d.hp-damage);d.healAt=clock+32;
  if(d.hp>0){startFlee(d,player);return {meat:0};}
  d.fallenPose=rowAndFrame(d);d.rebuiltCorpse=rebuiltArtReady();d.dead=true;d.corpseAge=0;d.respawnAt=now()+RESPAWN_MS;
  return {meat:MEAT};
 }
 function huntables(){return entities.filter(d=>!d.dead);}
 function cooldowns(){
  return Object.fromEntries(entities.filter(d=>d.dead&&d.respawnAt>0).map(d=>[d.id,d.respawnAt]));
 }
 function fallAngle(d){return !d.dead?0:(d.fallenPose?.[2]?-.94:.94)*Math.sin(Math.min(1,d.corpseAge/.48)*Math.PI/2);}
 function groundLift(d){
  if(d.dead||d.blocked>0||(!d.speed))return 0;
  if(d.state==="run")return RUN_LIFT[runFrame(d)]*2.5*d.scale/.56;
  if(d.state==="flee")return Math.sin(clamp(d.launch/FLEE_LEG,0,1)*PI)*2.1*d.scale/.56;
  return 0;
 }
 function impact(d){
  const painted=rebuiltFrame(d);
  if(painted){
   const centerY=painted.row===3?76+Math.round(14*painted.frame/7):75;
   return {x:d.x+(78-painted.x)*d.scale*painted.width,y:d.y+(centerY-painted.y)*d.scale-groundLift(d)};
  }
  const yaw=fallAngle(d),s=d.scale/.56,dy=-25*s;
  return {x:d.x-Math.sin(yaw)*dy,y:d.y+Math.cos(yaw)*dy-groundLift(d)};
 }
 function draw(ctx,d){
  if(!d||d.dead&&d.corpseAge>=CORPSE_TIME)return false;
  const rebuilt=rebuiltFrame(d);
  if(!rebuilt&&(!atlas.complete||atlas.naturalWidth<CELL_W*8))return false;
  const s=d.scale,lift=groundLift(d);
  ctx.save();
  if(d.dead)ctx.globalAlpha*=Math.max(0,Math.min(1,(CORPSE_TIME-d.corpseAge)/1.5));
  ctx.beginPath();ctx.ellipse(d.x,d.y+1,(d.dead?24:17+lift)*s/.56,4.9*s/.56,0,0,TAU);
  ctx.fillStyle=lift>1?"#15170f42":"#15170f55";ctx.fill();
  ctx.translate(d.x,d.y-lift);
  ctx.imageSmoothingEnabled=true;
  if(rebuilt){
   const c=DEER_V231_CELL,sx=s*rebuilt.width;
   ctx.drawImage(rebuilt.im,rebuilt.frame*c,rebuilt.row*c,c,c,-rebuilt.x*sx,-rebuilt.y*s,c*sx,c*s);
  }else{
   const [r,f,flip,axial]=d.fallenPose??rowAndFrame(d),sheet=axial?axialAtlas:atlas;
   const cw=axial?AXIS_W:CELL_W,ch=axial?AXIS_H:CELL_H,foot=axial?AXIS_FOOT:FOOT;
   const w=cw*s,h=ch*s;
   if(d.dead)ctx.rotate(fallAngle(d));
   if(flip)ctx.scale(-1,1);
   ctx.drawImage(sheet,f*cw,r*ch,cw,ch,-w/2,-foot*s,w,h);
  }
  ctx.restore();return true;
 }
 return {entities,update,draw,drawTracks,huntables,strike,impact,cooldowns};
}
window.LastShelterDeer=Object.freeze({create,maxHp:MAX_HP,respawnMs:RESPAWN_MS});
})();
