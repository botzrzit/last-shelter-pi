/* Original game only. Full-body art; the action's gameplay timings stay in the engine. */
(()=>{
"use strict";
const root="assets/survivor-v150/",W=240,H=218,X=120,Y=169,s=.5,F=5,aimSeconds=3;
const diagonal={1:"se",3:"sw",5:"nw",7:"ne"};
const lengths={stand:8,east:8,west:8,"walk-side-v153":8,"walk-south-v153":8,"walk-north-v153":8,"idle-north-v153":1,tree:6,rock:8,dig:8,axe:8,sideRifle:8,sidePistol:8,sideBow:8};
const points={"rifle-ne": [25.5, -39.29], "rifle-sw": [-20.28, -20.45], "rifle-nw": [-25.64, -39.29], "rifle-se": [20.14, -20.45], "sideRifle": [20.14, -32.42], "pistol-ne": [19.61, -38.46], "pistol-sw": [-19.63, -20.8], "pistol-nw": [-19.75, -38.46], "pistol-se": [19.49, -20.8], "sidePistol": [17.62, -31.19], "bow-ne": [19.54, -32.25], "bow-sw": [-20.35, -26.38], "bow-nw": [-19.68, -32.25], "bow-se": [20.2, -26.48], "sideBow": [17.29, -32.65]};
const images=new Map();
function stage(id){if(!images.has(id)){const url=root+id+".webp";const a=window.LastShelterAssetLoader?.image(url)??new Image();if(!a.src){a.decoding="async";a.src=url;}images.set(id,a);}return images.get(id);}
function preload(){for(const id in lengths)stage(id);for(const d of Object.values(diagonal))for(const w of ["rifle","pistol","bow"])stage(w+"-"+d);}
function canPaint(id){const a=stage(id);return a.complete&&a.naturalWidth===W*(lengths[id]??4)&&a.naturalHeight===H;}
function paint(ctx,p,id,f,flip=false,run=null){
 if(!canPaint(id)||![p?.x,p?.y].every(Number.isFinite)||!Number.isInteger(f)||f<0||f>=(lengths[id]??4))return false;
 ctx.save();ctx.translate(p.x,p.y+F);if(flip)ctx.scale(-1,1);
 if(run&&ctx.transform)ctx.transform(1,0,-run.lean,1,0,-run.lift);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(stage(id),W*f,0,W,H,-X*s,-Y*s,W*s,H*s);ctx.restore();return true;
}
const step=(progress,length)=>Math.min(length-1,Math.max(0,Math.floor(length*(Number.isFinite(progress)?progress:0))));
// Distance-driven run: both halves of the stride include a short airborne beat.
 // Transform the full silhouette around its original boot anchor, never resize body parts.
function runBeat(heading,phase){
 // Every half cycle places the lifted body on the actual passing-foot pose
 // (cels 2 and 6), then settles in time for the next heel strike.
 const stepPhase=((phase*2%1)+1)%1;
 const t=(stepPhase-.625)/.245;
 const flight=Math.max(0,1-t*t)**2;
 return {lean:heading===0||heading===4?.16+.02*flight:0,lift:2.15*flight};
}
function motion(ctx,p,{heading,gait,phase,now}){
 const walk=({0:"walk-side-v153",2:"walk-south-v153",4:"walk-side-v153",6:"walk-north-v153"})[heading];
 if(!walk)return false;
 if(gait==="run")return paint(ctx,p,walk,step(phase,8),heading===4,runBeat(heading,Number.isFinite(phase)?phase:0));
 if(gait==="walk")return paint(ctx,p,walk,step(phase,8),heading===4);
 if(heading===6)return paint(ctx,p,"idle-north-v153",0)||paint(ctx,p,walk,2);
 if(heading!==2)return paint(ctx,p,heading===4?"west":"east",0);
 // Infrequent idle gesture, not a continuous loop every few frames.
 const t=(now%16000)/1000;
 return paint(ctx,p,"stand",t>=12&&t<14?step((t-12)/2,8):0);
}
const head=(dx,dy)=>!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<1e-5?null:(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
const sides=(dx,dy)=>head(dx,dy)!==2&&head(dx,dy)!==6;
function treeFrame(elapsed,period=1,contact=.5){
 const t=((Math.max(0,elapsed)%period)/period),c=Math.max(.01,Math.min(.99,contact/period));
 return step(t/c,6);
}
function tree(ctx,p,{dx,time,period,impact}){return paint(ctx,p,"tree",treeFrame(time,period,impact),dx<0);}
function mine(ctx,p,{dx,time,period,impact}){
 const t=Math.max(0,time)%period;
 const f=t<impact?step(t/impact,6):6+step((t-impact)/(period-impact),2);
 return paint(ctx,p,"rock",f,dx<0);
}
function axeFrame(elapsed,impact,total){
 return elapsed<impact?step(elapsed/impact,4):4+step((elapsed-impact)/(total-impact),4);
}
// Cutting edge of the first contact cell, measured in this atlas's coordinates.
function axeContactOffset(side){
 return (side===1||side===-1)&&canPaint("axe")?{x:(162-X)*s*side,y:F+(80-Y)*s}:null;
}
function axe(ctx,p,{dx,dy,elapsed,impact,total}){return sides(dx,dy)&&paint(ctx,p,"axe",axeFrame(elapsed,impact,total),dx<0);}
function digFrame(elapsed,total,impact){
 const t=Math.max(0,elapsed)%total;
 return t<total*impact?step(t/(total*impact),7):7;
}
function dig(ctx,p,{dx,dy,elapsed,total,impact}){return sides(dx,dy)&&paint(ctx,p,"dig",digFrame(elapsed,total,impact),dx<0);}
function ranged(id,heading){
 if(!["rifle","pistol","bow"].includes(id)||heading==null||heading===2||heading===6)return null;
 return diagonal[heading]?{clip:id+"-"+diagonal[heading],side:false,flip:false}:{clip:"side"+id[0].toUpperCase()+id.slice(1),side:true,flip:heading===4};
}
function shotFrame(id,side,elapsed,hold){
 if(id==="bow"){
  if(side)return hold||elapsed>=.34?5:elapsed>=.19?3:elapsed>=.085?2:1;
  return hold||elapsed>=.34?3:elapsed>=.19?2:elapsed>=.085?1:0;
 }
 if(side)return hold?3:elapsed<.058?4:elapsed<.122?5:elapsed<.185?6:3;
 return hold?1:elapsed<.058?2:elapsed<.122?3:1;
}
function fire(ctx,p,{id,dx,dy,heading,elapsed,hold=false}){
 const v=ranged(id,heading??head(dx,dy));return !!v&&paint(ctx,p,v.clip,shotFrame(id,v.side,elapsed,hold),v.flip);
}
function origin(id,dx,dy,heading){
 const v=ranged(id,heading??head(dx,dy)),k=v&&points[v.clip];
 return k&&canPaint(v.clip)?{x:k[0]*(v.flip?-1:1),y:k[1]}:null;
}
function held(p,id,now){
 const aim=p?.sheetAim;
 return aim?.id===id&&Number.isFinite(now)&&now>=aim.at&&now-aim.at<aimSeconds*1000?aim:null;
}
// Original gameplay never falls through to a legacy art renderer. For an angle
// without approved art, use the closest available view; keep simulation facing.
function drawOriginal(ctx,p,o={}){
 let dir=p.artHeading;
 if(head(p.dirX,p.dirY)!=null){
  const k=Math.PI/4,a=Math.atan2(p.dirY,p.dirX),d=a-(dir??-10)*k;
  if(dir==null||Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))>k*.63)dir=head(p.dirX,p.dirY);
  p.artHeading=dir;
 }
 dir??=2;
 const side=dir===4||dir===5||dir===3?4:0;
 const view=dir===0||dir===4?dir:dir===1||dir===2||dir===3?2:6;
 if(dir!==2&&dir!==6)p.sheetFacingSide=side;
 const angle=(heading,dx,dy)=>{
  const h=heading??head(dx,dy)??dir;
  return h===6?(p.sheetFacingSide===4?5:7):h===2?(p.sheetFacingSide===4?3:1):h;
 };
 const faceX=(dx)=>Math.abs(dx??0)>.01?dx:(p.sheetFacingSide===4?-1:1);
 const idle=()=>paint(ctx,p,"stand",0)||paint(ctx,p,"east",0);
 const rifle=o.shot,aim=o.aim,bow=o.bow,w=o.work,a=o.axe;
 const fired=(item,hold=false)=>fire(ctx,p,{...item,heading:angle(item.heading,item.dx,item.dy),hold});
 if(bow&&fired(bow))return true;
 if(w&&!w.walk){
  if(w.kind==="tree")return tree(ctx,p,{...w,dx:faceX(w.dx)})||idle();
  if(w.kind==="rock")return mine(ctx,p,{...w,dx:faceX(w.dx)})||idle();
  if(w.kind==="trench")return dig(ctx,p,{...w,dx:faceX(w.dx),dy:0})||idle();
  if(w.kind==="build"){
   if(w.working)return dig(ctx,p,{dx:faceX(w.dx),dy:0,elapsed:w.time,total:.9,impact:.58})||idle();
   return idle();
  }
 }
 if(a)return axe(ctx,p,{...a,dx:a.side??faceX(a.dx),dy:0})||idle();
 if(rifle&&fired(rifle))return true;
 if(aim&&fired(aim,true))return true;
 const gait=p.visualGait??"idle",phase=p.visualStride??0;
 return motion(ctx,p,{heading:view,gait,phase,now:o.now??0});
}
function icon(id){return ["pistol","rifle","bow","arrow","axe"].includes(id)?root+"equipment-"+id+".png":null;}
window.LastShelterSurvivorV150=Object.freeze({preload,drawOriginal,motion,tree,mine,dig,axe,fire,origin,icon,held,head,treeFrame,axeFrame,axeContactOffset,digFrame,shotFrame,aimSeconds});
})();
