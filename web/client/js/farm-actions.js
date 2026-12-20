/* Survivor field art, registered to the same foot point and scale as normal motion. */
(()=>{
"use strict";
const clips=Object.freeze({
 prepare:{duration:1.64,contact:1.06},plant:{duration:1.36,contact:.94},water:{duration:1.68,contact:1.01},
 harvest:{duration:2.08,contact:1.04}
});
const art={},produce=new Map();
// Actual cap-to-boot size of the standing game's Survivor: (169-77)*0.5 = 46 world units.
const height=46;
const registrations={
 prepare:{scale:height/96,footX:[119,119,119,119,119,119,119,119],footY:[170,170,170,170,170,170,170,170]},
 plant:{scale:height/111,footX:[126,118,118,116,116,116,116,116],footY:[171,170,171,170,170,170,170,170]},
 water:{scale:height/110,footX:[119,118,118,117,119,118,118,120],footY:[170,169,169,169,169,169,169,169]},
 harvest:{scale:height/351,footX:[245,230,216,203,227,230,217,219],footY:[403,403,403,403,403,403,403,403]}
};
// Measured grip position in the three poses after the crop leaves the plot.
const grip=[null,null,null,null,[305,307],[240,240],[205,235],null];
function load(path){const img=new Image();img.decoding="async";img.src=path;return img;}
function image(id){
 if(!art[id]&&Object.hasOwn(clips,id)&&typeof Image==="function")art[id]=load("assets/farm-actions/"+id+(id==="harvest"?".png":".webp"));
 return art[id];
}
function prepareCrop(crop){
 const path=crop&&window.LastShelterFarm?.harvestArt(crop);
 if(!path||typeof Image!=="function")return null;
 if(!produce.has(path))produce.set(path,load(path));
 return produce.get(path);
}
function preload(){Object.keys(clips).forEach(image);}
function frame(id,elapsed){
 const t=elapsed/clips[id].duration*8,rounded=Math.round(t);
 return Math.max(0,Math.min(7,Math.floor(Math.abs(t-rounded)<1e-6?rounded:t)));
}
function draw(ctx,p,a){
 const img=image(a.id),r=registrations[a.id],harvest=a.id==="harvest";
 if(!r||!img?.complete||img.naturalWidth!==(harvest?1774:1920)||img.naturalHeight!==(harvest?887:218))return false;
 const f=frame(a.id,a.elapsed),cols=harvest?4:8,rows=harvest?2:1,col=f%cols,row=Math.floor(f/cols);
 const sx=Math.round(col*img.naturalWidth/cols),sy=Math.round(row*img.naturalHeight/rows);
 const w=Math.round((col+1)*img.naturalWidth/cols)-sx,h=Math.round((row+1)*img.naturalHeight/rows)-sy;
 const s=r.scale,x=-r.footX[f]*s,y=-r.footY[f]*s;
 ctx.save();ctx.translate(p.x,p.y+5);if(a.facing<0)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(img,sx,sy,w,h,x,y,w*s,h*s);
 if(harvest&&a.didApply&&grip[f]){
  const item=prepareCrop(a.crop);
  if(item?.complete&&item.naturalWidth&&item.naturalHeight){
   const [hx,hy]=grip[f],ratio=Math.min(12/item.naturalWidth,12/item.naturalHeight);
   const iw=item.naturalWidth*ratio,ih=item.naturalHeight*ratio;
   ctx.save();if(f===6)ctx.globalAlpha=.72;
   ctx.drawImage(item,x+hx*s-iw*.35,y+hy*s-ih*.76,iw,ih);
   ctx.restore();
  }
 }
 ctx.restore();return true;
}
window.LastShelterFarmActions=Object.freeze({clips,preload,prepareCrop,frame,draw});
})();
