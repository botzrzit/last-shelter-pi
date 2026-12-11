// Artwork for each upgrade; physics remains anchored at the facility's existing footing.
(()=>{
"use strict";
const catalog=Object.freeze({
 bench:{max:10,maxW:225,maxH:189},
 health:{max:8,maxW:228,maxH:181},
 workshop:{max:5,maxW:222,maxH:174},
 sentinel:{max:5,maxW:114,maxH:168},
 "sentinel-2":{min:1,max:5,maxW:116,maxH:168},
 sawmill:{max:5,maxW:233,maxH:209},
 mason:{max:5,maxW:185,maxH:193},
 cistern:{max:3,maxW:185,maxH:183},
 "produce-store":{max:3,maxW:175,maxH:125}
});
const aliases=Object.freeze({"sentinel-east":"sentinel-2","guard-tower":"sentinel-2",watchtower:"sentinel-2"});
const canonical=id=>typeof id==="string"&&Object.hasOwn(aliases,id)?aliases[id]:id;
function has(id){return Object.hasOwn(catalog,canonical(id))}
function key(id,level){
 id=canonical(id);
 if(!has(id)||!Number.isFinite(level))return null;
 const spec=catalog[id],l=Math.min(spec.max,Math.trunc(level));
 if(l<(spec.min||2))return null;
 return [id,l,spec];
}
function path(id,level){
 const item=key(id,level);
 return item?`assets/facility-variants/${item[0]}-${item[1]}.webp`:null;
}
// 'w/h' are capacity limits: pass decoded natural dimensions to preserve sprite aspect.
function extent(id,level,nativeWidth,nativeHeight){
 const item=key(id,level);
 if(!item)return null;
 const [,l,{max,maxW,maxH}]=item;
 const factor=.87+.13*(l/max),w=Math.round(maxW*factor),h=Math.round(maxH*factor);
 if(Number.isFinite(nativeWidth)&&nativeWidth>0&&Number.isFinite(nativeHeight)&&nativeHeight>0){
  const scale=Math.min(w/nativeWidth,h/nativeHeight);
  return {w:Math.round(nativeWidth*scale),h:Math.round(nativeHeight*scale)};
 }
 return {w,h};
}
window.LastShelterFacilityVariants=Object.freeze({path,has,extent});
})();
