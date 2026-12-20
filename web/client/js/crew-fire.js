/* Four-facing display poses for the playable survivor crew, isolated from gameplay ownership. */
(()=>{
"use strict";
const IDS=Object.freeze(["builder","gardener","medic","scout","guard"]);
const known=new Set(IDS),sheets=new Map();
const classic=id=>({builder:window.LastShelterSamerCombat,gardener:window.LastShelterLayanClassicCombat,
 medic:window.LastShelterNedaClassicCombat,scout:window.LastShelterYounesClassicCombat,guard:window.LastShelterKarimaClassicCombat})[id];
const W=160,H=128,AX=80,AY=112,COUNT=5,SCALE=.54,DURATION=.29;
const path=id=>known.has(id)?`assets/crew/${id}-fire.webp`:null;
const WEAPONS=Object.freeze(["pistol","rifle"]);
const FRAME_MS=[0,.043,.088,.14,.21];
const durationFor=tool=>tool==="pistol"?.24:tool==="rifle"?.34:DURATION;
const TIPS=Object.freeze({"builder":[[31,-69],[-29,-68],[2,-74],[-1,-58],[43,-70],[-42,-70],[-18,-75],[-1,-59]],"gardener":[[31,-67],[-30,-67],[2,-72],[-1,-56],[43,-69],[-42,-68],[-21,-73],[-1,-57]],"medic":[[32,-66],[-32,-65],[2,-73],[-1,-57],[45,-67],[-42,-65],[-19,-73],[-1,-58]],"scout":[[30,-68],[-31,-69],[2,-74],[-1,-58],[41,-68],[-42,-68],[-15,-73],[-1,-59]],"guard":[[31,-68],[-30,-69],[2,-74],[-1,-58],[42,-69],[-42,-68],[-18,-74],[-1,-59]]});
const facing=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?(dx<0?1:0):(dy<0?2:3);
function isLoaded(img){return !!img?.complete&&img.naturalWidth===W*COUNT&&img.naturalHeight===H*8;}
function preload(id){
 if(!known.has(id))return null;
 const art=classic(id);if(art)for(const tool of WEAPONS)art.preload(tool);
 if(id==="guard")window.LastShelterKarimaArt?.preload();
 let img=sheets.get(id);
 if(!img){img=new Image();img.decoding="async";img.src=path(id);sheets.set(id,img);}
 return img;
}
function options({tool,weapon,dx=0,dy=1,scale=SCALE}={}){
 const key=tool??weapon??"pistol";
 if(!WEAPONS.includes(key)||!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<1e-5||
    !Number.isFinite(scale)||scale<=0)return null;
 const dir=facing(dx,dy);
 return {key,row:(key==="rifle"?4:0)+dir,dir,scale};
}
function muzzle(id,input){
 const o=options(input);
 if(o&&id==="guard"){
  const at=window.LastShelterKarimaArt?.tip(o.key,input?.dx??0,input?.dy??1,o.scale);if(at)return at;
 }
 const tip=o&&TIPS[id]?.[o.row];
 if(!tip||!known.has(id))return null;
 return {x:tip[0]*o.scale,y:5+tip[1]*o.scale};
}
function draw(ctx,id,p,input={}){
 const o=options(input),t=input.elapsed??0;
 if(!o||!Number.isFinite(t)||t<0||t>=durationFor(o.key)||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!ctx?.drawImage)return false;
 const art=classic(id);
 if(art?.draw(ctx,o.key,p,{dx:input.dx??0,dy:input.dy??1,elapsed:t,duration:durationFor(o.key),scale:o.scale*art.scale/SCALE}))return true;
 if(id==="guard"&&window.LastShelterKarimaArt?.draw(ctx,p,{action:o.key,dx:input.dx,dy:input.dy,elapsed:t,scale:o.scale}))return true;
 const img=preload(id);if(!isLoaded(img))return false;
 const f=FRAME_MS.findLastIndex(v=>v<=t*DURATION/durationFor(o.key));
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(img,f*W,o.row*H,W,H,p.x-AX*o.scale,p.y+5-AY*o.scale,W*o.scale,H*o.scale);
 ctx.restore();return true;
}
window.LastShelterCrewFire=Object.freeze({draw,muzzle,preload,ready:id=>isLoaded(preload(id)),path,ids:IDS,weapons:WEAPONS,duration:DURATION,durationFor});
})();
