/* Last Shelter Original: approved whole-body cartoon atlases, no realistic fallback. */
(()=>{
"use strict";
const roster=window.LastShelterZombieRoster;
// Old three-piece legacy silhouettes and the photoreal v127 paintings are
// never selected. These reuse the existing painted four-view, whole-body
// sheets with separate movement, attack, and falling frames.
const skins=Object.freeze({
 walker:{atlas:"walker"},
 runner:{atlas:"sprinter",scale:.92,filter:"sepia(.35) saturate(.8) brightness(1.1)"},
 spitter:{atlas:"lurker",scale:.96,filter:"hue-rotate(-35deg) saturate(1.6)"},
 tank:{atlas:"armored",scale:1.13,filter:"sepia(.46) saturate(1.05)"},
 brute:{atlas:"warden",scale:1.17,filter:"saturate(.85) brightness(.78)"}
});
const extraArt=new Map();
const neutralSkin=Object.freeze({atlas:"walker"});
const figure=z=>z.leaderArt||z.type||"walker";
const skinFor=id=>Object.hasOwn(skins,id)?skins[id]:roster?.get(id)?{atlas:id}:neutralSkin;
const pathFor=type=>`assets/zombies/${type}-full.webp`;
const preview=id=>pathFor(skinFor(id).atlas);
const drawable=image=>!!image?.complete&&image.naturalWidth===768&&image.naturalHeight===1120;
function atlas(type){
 const path=pathFor(type);
 const retained=window.LastShelterAssetLoader?.image?.(path);
 if(drawable(retained))return retained;
 if(!extraArt.has(type)){const img=new Image();img.decoding="async";img.src=path;extraArt.set(type,img);}
 return extraArt.get(type);
}
function preload(types){for(const type of types)atlas(skinFor(type).atlas);}
function resolveFrame(z){
 const skin=skinFor(figure(z)), img=atlas(skin.atlas);
 if(drawable(img))return {skin,img};
 const backup=atlas("walker");
 return drawable(backup)?{skin:neutralSkin,img:backup}:null;
}
const axialSkins=new Set(["walker","drifter","sprinter","armored","lurker","crawler"]);
const axialImages=new Map();
function axialAtlas(type){
 if(!axialSkins.has(type))return null;
 const path=`assets/zombies/${type}-axial.webp`;
 const valid=i=>i?.complete&&i.naturalWidth===768&&i.naturalHeight===320;
 const retained=window.LastShelterAssetLoader?.image?.(path);
 if(valid(retained))return retained;
 if(!axialImages.has(type)){const img=new Image();img.decoding="async";img.src=path;axialImages.set(type,img);}
 const img=axialImages.get(type);
 return valid(img)?img:null;
}
const WALK_SCALE=.44,CELL_W=192,CELL_H=160,GROUND_X=96,GROUND_Y=145;
const FALL_MS=650,BODY_MS=5600;
// Per-cell crown/face center and head radius (atlas pixels), sampled from the
// opaque crown bands of the five living rows; row 4 mirrors with the attack.
const HEADS=Object.freeze({
 'armored':[97,34,16,95,34,16,97,36,16,96,33,16,78,35,16,80,34,17,78,38,17,79,36,16,113,35,16,112,34,16,112,38,17,112,36,16,96,29,16,95,29,16,96,32,16,96,29,16,128,38,15,128,40,15,132,42,15,131,41,15],
 'climber':[94,30,13,96,29,13,96,32,13,98,29,13,75,30,12,76,30,13,76,34,13,76,32,13,116,31,13,114,29,13,114,34,13,116,31,13,94,23,12,96,24,13,94,27,13,96,24,13,124,34,13,124,35,13,126,37,13,126,37,13],
 'crawler':[99,68,12,96,69,13,98,70,12,96,68,12,60,80,18,52,79,16,64,83,16,58,81,17,134,79,18,136,79,16,129,83,16,130,81,17,96,68,12,94,68,12,96,71,12,94,68,12,148,72,13,151,74,12,136,77,13,148,76,13],
 'drifter':[94,31,12,96,30,13,94,32,13,98,30,12,74,31,12,78,31,13,74,35,12,79,33,12,118,32,13,114,30,12,117,35,12,113,32,13,93,24,12,96,25,12,93,29,12,97,26,12,128,35,13,128,36,13,130,38,13,130,38,13],
 'drowned':[96,33,13,96,33,13,96,35,13,98,32,13,80,34,13,82,33,13,81,37,14,82,35,13,110,34,13,110,33,13,110,37,14,110,35,13,94,27,13,96,28,13,94,31,13,98,27,13,126,37,13,126,39,13,130,41,13,129,40,13],
 'ember':[98,32,11,96,33,12,98,35,12,97,32,12,80,34,13,80,33,13,80,37,12,80,35,12,112,34,12,112,33,13,111,37,12,111,35,12,94,32,12,94,32,12,94,36,12,94,32,12,126,38,12,126,40,11,130,42,11,128,42,12],
 'ferryman':[96,33,14,94,33,14,96,35,14,95,32,14,80,34,14,82,33,14,80,36,14,81,35,14,111,34,14,110,33,14,111,36,14,110,35,14,95,27,14,94,28,14,95,31,14,95,27,14,126,36,13,126,38,13,131,40,14,130,39,14],
 'herder':[98,25,9,96,25,9,98,27,9,96,24,9,80,26,10,80,26,10,81,29,10,81,28,11,111,26,10,110,25,9,110,29,10,110,27,9,96,19,9,96,20,9,96,23,9,96,19,9,127,29,9,128,31,9,132,33,9,130,32,9],
 'lurker':[96,29,11,94,29,12,96,31,11,94,28,11,82,30,12,82,29,12,82,33,12,82,31,12,110,30,12,110,29,12,110,33,12,110,31,12,98,23,11,97,24,11,98,27,10,98,23,11,126,33,12,126,35,12,130,37,12,129,36,12],
 'medic':[97,33,13,96,32,13,98,35,13,97,32,13,74,33,13,76,33,13,76,37,13,76,35,13,118,34,13,116,32,13,116,37,13,116,34,14,96,26,13,96,27,13,96,30,13,96,27,13,124,37,13,124,38,13,127,40,13,127,40,13],
 'miner':[96,30,15,94,30,15,96,32,15,96,29,15,80,31,15,82,30,15,80,34,15,82,32,15,110,31,15,110,30,15,110,34,15,110,32,15,96,24,15,94,25,15,96,28,15,96,24,15,126,34,15,126,36,15,130,38,15,130,37,15],
 'scavenger':[96,23,12,98,22,12,96,25,12,98,22,13,74,23,12,76,23,12,76,27,12,76,25,12,118,24,12,116,22,12,116,27,12,116,24,12,94,17,12,96,18,12,94,21,12,96,18,12,125,27,12,125,28,12,128,30,12,128,30,12],
 'spore':[95,39,14,96,39,14,99,39,14,95,39,14,72,41,16,72,41,15,74,43,15,70,42,14,116,44,16,116,44,16,114,46,16,118,45,15,98,37,12,96,37,13,98,39,13,100,38,13,113,46,16,112,49,18,116,49,16,120,47,16],
 'sprinter':[99,36,11,100,39,11,103,40,11,100,40,10,72,43,14,74,43,12,78,43,12,78,42,12,123,41,12,122,43,12,120,43,12,124,42,12,97,40,10,94,39,10,96,43,10,96,39,10,124,45,12,131,46,12,132,48,12,132,47,12],
 'straggler':[97,32,16,95,32,16,97,34,16,96,31,16,78,33,15,80,32,16,79,36,16,80,34,15,113,33,16,112,32,15,112,36,16,112,34,15,96,26,16,94,27,15,96,30,16,96,26,16,128,36,14,128,38,14,132,40,14,130,39,14],
 'walker':[97,38,13,97,39,13,96,41,13,97,39,13,86,40,13,87,40,13,86,43,13,86,41,13,105,40,13,105,40,13,105,43,13,105,41,13,95,38,13,96,38,13,95,42,13,95,38,13,124,44,13,124,46,13,130,48,13,127,48,13],
 'tank':[92,40,13,95,41,13,92,38,13,91,38,13,107,45,13,95,45,13,107,46,13,96,46,13,85,45,13,97,45,13,85,46,13,96,46,13,93,34,13,92,37,13,92,36,13,92,38,13,120,51,13,103,52,13,102,52,13,124,50,13],
 'warden':[97,34,16,95,34,16,98,36,15,96,33,15,79,33,16,80,32,16,77,37,17,80,34,15,112,33,16,111,32,16,112,36,16,114,35,18,96,25,14,94,26,14,96,30,14,96,25,14,128,36,14,128,38,14,133,40,14,134,40,16],
 'watchman':[98,32,18,96,32,18,98,34,18,96,31,18,79,33,18,80,32,18,79,36,18,80,34,18,112,33,18,112,32,18,112,36,18,112,34,18,96,26,18,96,27,18,96,30,18,96,26,18,128,36,18,128,38,18,132,40,18,131,39,18],
 'welder':[100,34,15,98,34,15,100,36,15,99,33,15,77,35,16,78,34,16,78,38,16,78,36,16,114,35,16,114,34,16,114,38,17,113,36,16,95,28,16,94,29,16,95,32,16,95,28,16,128,38,15,130,40,14,133,42,14,132,41,14],
});
const scaleFor=z=>WALK_SCALE*(skins[figure(z)]?.scale||roster?.get(figure(z))?.scale||1)*(z.leaderScale||1);
// World distance per complete stride, gait contact fractions, lateral lean, and
// the four painted stages of a swing. These alter rendering only, not hit timing.
const gaits=Object.freeze({
 shuffle:{stride:42,contacts:[.24,.53,.69],lean:.024,sway:.016,strike:[125,255,435,700]},
 scramble:{stride:43,contacts:[.12,.34,.61],lean:.071,sway:.008,strike:[75,172,300,530]},
 drag:{stride:31,contacts:[.34,.50,.82],lean:.029,sway:.029,strike:[138,267,443,723]},
 stomp:{stride:42,contacts:[.35,.47,.77],lean:.013,sway:.034,strike:[175,315,509,810]},
 stagger:{stride:39,contacts:[.19,.47,.82],lean:.020,sway:.050,strike:[120,270,457,735]}
});
const gaitIds=Object.freeze({
 runner:"scramble",sprinter:"scramble",ember:"scramble",climber:"scramble",medic:"scramble",scavenger:"scramble",lurker:"scramble",
 crawler:"drag",drowned:"drag",tank:"stomp",brute:"stomp",armored:"stomp",warden:"stomp",miner:"stomp",
 watchman:"stomp",welder:"stomp",straggler:"stomp",spore:"stagger",drifter:"stagger"
});
const gaitFor=z=>gaits[Object.hasOwn(gaitIds,figure(z))?gaitIds[figure(z)]:"shuffle"];
const memories=new WeakMap();
const twoPi=Math.PI*2;
const mod1=n=>n-Math.floor(n);
function memory(z,dx,dy,moving,attack,now,gait){
 let m=memories.get(z);
 if(!m){
  const seed=Math.abs(((z.x*1913|0)^(z.y*823|0))%1907)/1907;
  m={dx:0,dy:1,x:z.x,y:z.y,at:now,phase:seed,attackAt:null,awake:now};
  memories.set(z,m);
 }
 const mx=z.x-m.x,my=z.y-m.y,dist=Math.hypot(mx,my),dt=now-m.at,realStep=moving&&!attack&&dt>=0&&dt<=180&&dist>.005&&dist<Math.max(8,dt*.24+4);
 if(realStep){
  m.phase=mod1(m.phase+dist/gait.stride);
  m.awake=now;
 }
 if(moving&&!attack&&Number.isFinite(z.walkX)&&Number.isFinite(z.walkY)&&Math.hypot(z.walkX,z.walkY)>.03){
  m.dx=z.walkX;m.dy=z.walkY;
 }
 else if(!attack&&realStep){m.dx=mx;m.dy=my;}
 else if(Number.isFinite(dx)&&Number.isFinite(dy)&&Math.hypot(dx,dy)>.0005){m.dx=dx;m.dy=dy;}
 m.x=z.x;m.y=z.y;m.at=now;
 // A shared sample lets collision/embedded arrows read the exact same pose as
 // drawing. A second same-position read never advances the stride.
 if(attack){
  if(m.attackAt===null){
   m.attackAt=now;m.flip=m.dx<0;
   m.attackRow=Math.abs(m.dy)>=Math.abs(m.dx)*1.12?(m.dy<0?3:0):4;
  }
 }else {m.attackAt=null;m.attackRow=null;}
 return m;
}
function walkRow(m){
 const {dx,dy}=m,ax=Math.abs(dx),ay=Math.abs(dy),wasSide=m.row===1||m.row===2;
 // Holding the preceding axis in a small diagonal deadband stops cornering
 // and wall-sliding from flashing between front and side on consecutive frames.
 const side=m.row==null?ax>ay:wasSide?ax*1.19>=ay:ax>ay*1.19;
 return m.row=side?(dx<0?1:2):(dy<0?3:0);
}
function shadow(ctx,z,fallen=false){
 ctx.beginPath();
 ctx.ellipse(z.x+.8,z.y+.7,fallen?20:Math.max(7,z.r*.79),fallen?5:Math.max(4,z.r*.41),0,0,Math.PI*2);
 ctx.fillStyle="#10141469";ctx.fill();
}
function frame(ctx,z,{skin,img},row,col,flip=false,lean=0){
 const scale=scaleFor(z);
 ctx.save();ctx.translate(z.x,z.y+1);
 if(lean)ctx.transform(1,0,lean,1,0,0);
 if(flip)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;
 if(skin.filter&&"filter" in ctx)ctx.filter=skin.filter;
 ctx.drawImage(img,col*CELL_W,row*CELL_H,CELL_W,CELL_H,
  -GROUND_X*scale,-GROUND_Y*scale,CELL_W*scale,CELL_H*scale);
 ctx.restore();
}
function livingCell(m,moving,attack,now,gait){
 if(attack){
  const [load,reach,recoil,len]=gait.strike;
  const cycle=Math.max(0,now-m.attackAt)%len,col=cycle<load?0:cycle<reach?1:cycle<recoil?2:3;
  // Missing axial art stays facing the same direction while the sheet decodes.
  return m.attackRow===4?{row:4,col,flip:m.flip,lean:0}:{row:m.attackRow,col:0,axialCol:col,flip:false,lean:0};
 }
 const row=walkRow(m),direction=row===1?-1:row===2?1:0;
 const planted=!moving||now-m.awake>115;
 const [a,b,c]=gait.contacts,q=m.phase,col=planted?0:q<a?0:q<b?1:q<c?2:3;
 const lean=planted?0:-direction*gait.lean+gait.sway*Math.sin(q*twoPi);
 return {row,col,flip:false,lean};
}
function head(z,{dx=z?.dirX,dy=z?.dirY,moving=true,attack=false,now=performance.now()}={}){
 if(!z||z.dead||!Number.isFinite(z.x)||!Number.isFinite(z.y))return null;
 const art=resolveFrame(z);
 if(!art)return null;
 const gait=gaitFor(z),m=memory(z,dx,dy,moving,attack,now,gait);
 const {row,col,flip,lean}=livingCell(m,moving,attack,now,gait),i=(row*4+col)*3;
 const coords=HEADS[art.skin.atlas]??HEADS.walker,s=scaleFor(z),localY=(coords[i+1]-GROUND_Y)*s;
 return {x:z.x+(coords[i]-GROUND_X)*s*(flip?-1:1)+lean*localY,y:z.y+1+localY,r:Math.max(4.5,coords[i+2]*s)};
}
function drawFall(ctx,z){
 const art=resolveFrame(z);
 if(!art||!Number.isFinite(z.age)||z.age>=BODY_MS)return false;
 const col=Math.min(3,Math.max(0,Math.floor(z.age*4/FALL_MS)));
 ctx.save();ctx.globalAlpha*=Math.min(1,(BODY_MS-z.age)/650);
 shadow(ctx,z,true);frame(ctx,z,art,z.cause==="axe"?6:5,col,!!z.flip);ctx.restore();return true;
}
function draw(ctx,z,{dx=z?.dirX,dy=z?.dirY,moving=true,attack=false,now=performance.now()}={}){
 if(!z||z.dead||!Number.isFinite(z.x)||!Number.isFinite(z.y))return false;
 const art=resolveFrame(z);
 if(!art)return false;
 const gait=gaitFor(z),m=memory(z,dx,dy,moving,attack,now,gait);
 const {row,col,axialCol,flip,lean}=livingCell(m,moving,attack,now,gait);
 const axial=axialCol!==undefined&&art.skin.atlas===skinFor(figure(z)).atlas?axialAtlas(art.skin.atlas):null;
 shadow(ctx,z);
 if(axial)frame(ctx,z,{skin:art.skin,img:axial},row===3?1:0,axialCol);
 else frame(ctx,z,art,row,col,flip,lean);
 return true;
}
// Keep ready cartoon art for enemies whose individual atlas is still decoding.
preload(["walker","runner","crawler","tank"]);
window.LastShelterZombieArt=Object.freeze({draw,drawFall,head,preload,preview,fallLifetime:BODY_MS});
})();
