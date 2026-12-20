// Raster art for visible world props; the art never defines a collision box.
(()=>{
"use strict";
const root="assets/world-art/";
const catalog=Object.freeze([
 "water-tower","freight-depot","shipping-rust","shipping-olive","quarry","relay","marsh-bridge",
 "recycler","side-timber","side-metal","field-barricade","facility-plot","facility-worksite",
 "wall-foundation","story-radio","story-beacon","story-sign","arena-pavement","arena-barrier","arena-rubble","arena-rim",
 "surface-forest","surface-pavement","surface-quarry","surface-marsh","farm-strip","trampled-bed","siege-debris","mission-board","mission-kit"
]);
const files=new Set(catalog),cache=new Map();
function asset(id){
 if(!files.has(id))return null;
 const path=root+id+".webp"+(id==="side-timber"||id==="side-metal"?"?v=34":"");
 let a=window.LastShelterAssetLoader?.peek?.(path)??cache.get(id);
 if(!a){a=new Image();a.decoding="async";a.src=path;cache.set(id,a);}
 return a.complete&&a.naturalWidth&&a.naturalHeight?a:null;
}
function rect(ctx,id,x,y,w,h,rotation=0){
 const a=asset(id);if(!a)return false;
 if(!rotation){ctx.drawImage(a,x-w/2,y-h/2,w,h);return true;}
 ctx.save();ctx.translate(x,y);ctx.rotate(rotation);ctx.drawImage(a,-w/2,-h/2,w,h);ctx.restore();return true;
}
function prop(ctx,id,x,y,w,{maxHeight=Infinity,flip=false,ax=.5,ay=1}={}){
 const a=asset(id);if(!a)return false;
 const s=Math.min(w/a.naturalWidth,maxHeight/a.naturalHeight),dw=a.naturalWidth*s,dh=a.naturalHeight*s;
 if(!flip){ctx.drawImage(a,x-dw*ax,y-dh*ay,dw,dh);return true;}
 ctx.save();ctx.translate(x,y);ctx.scale(-1,1);ctx.drawImage(a,-dw*ax,-dh*ay,dw,dh);ctx.restore();return true;
}
function tile(ctx,id,left,top,right,bottom,cell){
 const a=asset(id);if(!a||!(right>left&&bottom>top&&cell>0))return false;
 for(let y=Math.floor(top/cell)*cell;y<bottom;y+=cell){
  for(let x=Math.floor(left/cell)*cell;x<right;x+=cell){
   const l=Math.max(left,x),t=Math.max(top,y),w=Math.min(x+cell,right)-l,h=Math.min(y+cell,bottom)-t;
   ctx.drawImage(a,(l-x)*a.naturalWidth/cell,(t-y)*a.naturalHeight/cell,w*a.naturalWidth/cell,h*a.naturalHeight/cell,l,t,w,h);
  }
 }
 return true;
}
window.LastShelterWorldArt=Object.freeze({asset,catalog,rect,prop,tile});
})();
