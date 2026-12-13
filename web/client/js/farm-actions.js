/* The main Survivor's painted farming actions, with one common boot anchor. */
(()=>{
"use strict";
const clips=Object.freeze({
 prepare:{duration:1.64,contact:1.06},plant:{duration:1.36,contact:.94},water:{duration:1.68,contact:1.01}
});
const art={};
function image(id){
 if(!art[id]&&Object.hasOwn(clips,id)&&typeof Image==="function"){
  const a=new Image();a.decoding="async";a.src="assets/farm-actions/"+id+".webp";art[id]=a;
 }
 return art[id];
}
function preload(){Object.keys(clips).forEach(image);}
function frame(id,elapsed){return Math.max(0,Math.min(7,Math.floor(elapsed/clips[id].duration*8)));}
function draw(ctx,p,a){
 const img=image(a.id);if(!img?.complete||img.naturalWidth!==1920||img.naturalHeight!==218)return false;
 ctx.save();ctx.translate(p.x,p.y+5);if(a.facing<0)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(img,frame(a.id,a.elapsed)*240,0,240,218,-60,-84.5,120,109);
 ctx.restore();return true;
}
window.LastShelterFarmActions=Object.freeze({clips,preload,frame,draw});
})();
