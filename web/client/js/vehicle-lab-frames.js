/* Private vehicle test: original whole-body cells, physical cabin occlusion, and impact art. */
(()=>{
"use strict";
const cap=(n,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(n)?n:a));
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=cap(t);return t*t*(3-2*t);};
const length=(x,y)=>Math.hypot(x,y);
const roleAliases={builder:"samer",gardener:"layan",medic:"neda",scout:"younes",guard:"karima"};
// Source artwork is also used in normal play. Each key uses exactly one complete cell
// at the standard in-game scale. The toe anchors were measured on the painted boot soles.
const looks={
 survivor:{files:["assets/survivor-v150/east.webp","assets/survivor-v150/west.webp"],w:240,h:218,s:.5,rows:[0,0],pivot:[[[118,168],[128,168],[115,168],[132,168],[131,168],[126,168],[121,168],[118,168]],[[120,168],[111,168],[107,168],[108,168],[105,168],[116,168],[118,168],[119,168]]],sequence:[0,0,1,1,2,3,5,7]},
 samer:{pivot:[[[68,116],[49,116],[75,117],[46,117],[80,117]],[[58,116],[81,116],[69,117],[87,117],[50,116]]],sequence:[0,0,1,1,3,4,2,0]},
 layan:{pivot:[[[65,116],[56,116],[62,116],[85,116],[73,116]],[[62,116],[44,117],[58,116],[43,117],[57,116]]],sequence:[0,0,3,3,1,4,2,0]},
 neda:{pivot:[[[68,117],[49,116],[74,117],[48,116],[49,116]],[[59,116],[83,116],[63,116],[47,116],[50,116]]],sequence:[0,0,1,1,3,4,2,0]},
 younes:{pivot:[[[67,116],[81,117],[65,116],[78,116],[54,116]],[[57,117],[46,117],[58,117],[45,116],[53,116]]],sequence:[0,0,3,3,1,4,2,0]},
 karima:{pivot:[[[64,116],[82,116],[69,116],[82,116],[70,116]],[[61,116],[42,117],[58,116],[43,116],[55,116]]],sequence:[0,0,1,1,3,4,2,0]}
};
for(const [name,s] of Object.entries(looks))if(name!=="survivor"){
 const file="assets/crew/"+name+"-classic-walk.webp";
 Object.assign(s,{files:[file,file],w:128,h:128,s:.44,rows:[2,3]});
}
const images=new Map();
function art(path){
 const warmed=window.LastShelterAssetLoader?.image(path);if(warmed)return warmed;
 if(!images.has(path)){
  const image=new Image();
  if(!image.src){image.decoding="async";image.src=path;}
  images.set(path,image);
 }
 return images.get(path);
}
const isReady=image=>!!(image?.complete&&image.naturalWidth&&image.naturalHeight);
const zombieFiles=new Set(["armored","climber","crawler","drifter","drowned","ember","ferryman","herder","lurker","medic","miner","scavenger","spore","sprinter","straggler","warden","watchman","welder"]);
function zombieImage(name){
 if(name==="tank"||name==="brute")return art("assets/zombies/armored-full.webp");
 if(zombieFiles.has(name))return art("assets/zombies/"+name+"-full.webp");
 return art("assets/zombies/walker-full.webp");
}
const lookup=id=>looks[roleAliases[id]??id]??looks.survivor;
function preload(roles=Object.keys(looks),types=["walker","drifter","sprinter","tank"]){for(const id of roles)for(const file of lookup(id).files)art(file);for(const type of types)zombieImage(type);}
function oval(ctx,x,y,rx,ry,color,a=0){
 ctx.beginPath();ctx.ellipse(x,y,rx,ry,a,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function pose(table,t){
 let i=1;while(i<table.length-1&&t>table[i][0])i++;
 const a=table[i-1],b=table[i],f=smooth((t-a[0])/(b[0]-a[0]));return a.map((v,j)=>mix(v,b[j],f));
}
// 1–2: planted approach/settle, 3–4: hold the forward glove near the latch,
// 5–7: two steps with smaller lead-foot travel as the body passes the sill,
// 8: last whole-body cell is visible only through the cabin aperture.
const actorBeats=[0,.105,.195,.315,.48,.605,.74,.86];
const actorFrame=t=>{let i=actorBeats.length-1;while(i>0&&t<actorBeats[i])i--;return i;};
function actor(ctx,{role="survivor",x,y,facing=1,t=0,handleX,handleY}={}){
 if(![x,y].every(Number.isFinite))return false;
 const s=lookup(role),dir=facing<0?1:0,a=art(s.files[dir]);
 if(!isReady(a))return false;
 const p=cap(t), stage=actorFrame(p);
 if(p>=.95)return true;
 const c=s.sequence[stage],anchor=s.pivot[dir][c],scale=s.s;
 ctx.save();
 // Keep the feet planted at the authored pivot. The small rise is the rigid
 // whole character lifting onto the running board, not a body deformation.
 const rise=3.6*smooth((p-.46)/.24)*(1-smooth((p-.75)/.21)),
  lean=(facing<0?-1:1)*.105*smooth((p-.53)/.23);
 ctx.globalAlpha*=1-smooth((p-.83)/.12);
 if(p<.64)oval(ctx,x,y+4,7.1,2.65,"rgba(31,29,20,.23)");
 ctx.translate(x,y+5-rise);if(lean)ctx.rotate(lean);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(a,c*s.w,s.rows[dir]*s.h,s.w,s.h,-anchor[0]*scale,-anchor[1]*scale,s.w*scale,s.h*scale);
 ctx.restore();return true;
}
const fallKeys=[
 [0,0,0,.045,0],[.11,2,1,.12,0],[.24,6,4,.23,1],[.40,11,7,.37,1],
 [.56,16,8,.49,2],[.73,20,5,.39,2],[.89,22,1,.19,3],[1,23,0,.11,3]
];
function zombie(ctx,{type="walker",x,y,dx=1,dy=0,t=0,phase="impact",r=13}={}){
 if(![x,y].every(Number.isFinite))return false;
 let src=zombieImage(type);
 if(!isReady(src)||src.naturalWidth!==768||src.naturalHeight!==1120){
  src=zombieImage("walker");if(!isReady(src))return false;
 }
 const p=cap(t),fall=phase==="impact",runningWheel=phase==="roll",q=pose(fallKeys,fall?p:1),d=length(dx,dy)||1,ux=dx/d,uy=dy/d,
  sign=Math.abs(ux)>.19?(ux>=0?1:-1):(uy>=0?1:-1),
  // Source drifter/sprinter tumble backward; large stock deaths fold forward.
  flip=(["walker","tank","brute"].includes(type)?sign<0:sign>0),
  scale=.44*(type==="tank"||type==="brute"?1.13:type==="crawler"?.92:1),
  slide=fall?q[1]:23, lift=fall?q[2]:runningWheel?2.5*Math.sin(Math.PI*p):0,
  ground=fall?0:smooth(p),row=5,col=fall?Math.min(3,Math.floor(Math.min(.9999,p)*4)):3,
  press=runningWheel? .23*Math.sin(Math.PI*p):0;
 ctx.save();ctx.translate(x+ux*slide,y+uy*slide);
 const body=cap((p-.46)/.48);
 oval(ctx,0,1,mix(r*.9,r*1.43,fall?body:1),mix(4,6,fall?body:1),"rgba(25,24,19,.42)");
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.translate(0,1-lift);
 ctx.rotate(fall?sign*q[3]*(1-body*.8):sign*(.106+press*.55));
 ctx.scale(flip?-1:1,1-press);
 if(phase==="ground")ctx.globalAlpha*=1-.22*ground;
 ctx.drawImage(src,col*192,row*160,192,160,-96*scale,-145*scale,192*scale,160*scale);
 ctx.restore();
 // Contact dust, not gore. Seeded per world location, no per-paint allocation or random state.
 const dust=fall?Math.max(0,1-Math.abs(p-.86)*6):runningWheel?Math.sin(Math.PI*p):0;
 if(dust>0){
  ctx.save();ctx.translate(x+ux*slide,y+uy*slide);
  for(let i=0;i<9;i++){
   const a=i*2.39996+x*.019, reach=(4+(i%4)*2)*(1+p*.7);
   oval(ctx,Math.cos(a)*reach,Math.sin(a)*reach*.46-p*3, .76+(i%3)*.63,.52+(i%3)*.38,"rgba(197,166,115,"+(dust*(.24+(i%3)*.09))+")",a);
  }
  ctx.restore();
 }
 return true;
}
window.LastShelterVehicleFrames=Object.freeze({preload,actor,zombie,actorFrame,roles:Object.freeze(Object.keys(looks))});
})();
