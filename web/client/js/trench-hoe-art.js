/* Full-body cartoon trench digging, using the existing team scale and foot origin. */
(()=>{
"use strict";
const ids=Object.freeze(["survivor","builder","gardener","medic","scout","guard"]);
const known=new Set(ids),sheets=new Map(),height=160,pivotY=143,duration=.92,impact=.58;
const aliases=Object.freeze({samer:"builder",layan:"gardener",neda:"medic",younes:"scout",karima:"guard"});
const resolve=id=>known.has(id)?id:Object.hasOwn(aliases,id)?aliases[id]:null;
const path=id=>{const key=resolve(id);return known.has(key)?"assets/crew/trench-hoe-"+key+".webp":null;};
function preload(id="survivor"){
 const key=resolve(id),url=path(key);
 if(!url)return null;
 if(!sheets.has(key)){
  const image=new Image();
  image.decoding="async";image.src=url;sheets.set(key,image);
 }
 return sheets.get(key);
}
function ready(id="survivor"){
 const img=preload(id),width=resolve(id)==="survivor"?160:176;
 return !!img?.complete&&img.naturalWidth===width*4&&img.naturalHeight===height*4;
}
function direction(dx=0,dy=1){
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return 0;
 return Math.abs(dx)>Math.abs(dy)?(dx>0?2:3):dy<0?1:0;
}
function phase(elapsed=0,total=duration){
 if(!Number.isFinite(elapsed)||!Number.isFinite(total)||total<=0)return 0;
 const ratio=(Math.max(0,elapsed)%total)/total;
 return ratio<.19?0:ratio<impact?1:ratio<.76?2:3;
}
function draw(ctx,id,p,{dx=0,dy=1,elapsed=0,duration:total=duration,scale,normalized=false}={}){
 const key=resolve(id);
 if(!key||!ctx?.drawImage||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!ready(key))return false;
 const hero=key==="survivor",width=hero?160:176;
 const old=scale??(hero?.46:.44),fallback=window.LastShelterSurvivorMetrics?.size("trench",old,normalized&&hero)??old;
 const row=direction(dx,dy),col=phase(elapsed,total);
 const fit=normalized&&hero&&window.LastShelterSurvivorRegistered?.fit("trench",row,col,width/2,pivotY,fallback);
 const s=fit?.s??fallback;
 if(!Number.isFinite(s)||s<=0)return false;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(sheets.get(key),col*width,row*height,width,height,
  p.x-(fit?.x??width/2)*s,p.y+5-(fit?.y??pivotY)*s,width*s,height*s);
 ctx.restore();return true;
}
window.LastShelterTrenchArt=Object.freeze({ids,path,duration,impact,preload,ready,direction,phase,draw});
})();
