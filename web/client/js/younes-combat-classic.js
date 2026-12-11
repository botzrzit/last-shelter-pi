/* Hand-painted combat cels in the classic lab, independent of combat rules. */
(()=>{
"use strict";
const W=176,H=160,X=88,Y=143,S=.44,tiles=new Map();
const tools=Object.freeze(["bow","pistol","rifle","axe"]);
const durations=Object.freeze({bow:.72,pistol:.24,rifle:.34,axe:.78});
const tips=[[121,96],[84,31],[140,62],[35,64]]; // Nocked arrow tips, pixels within full cells.
function preload(tool){
 if(!tools.includes(tool))return null;
 let art=tiles.get(tool);
 if(!art){art=new Image();art.decoding="async";art.src="assets/crew/younes-classic-"+tool+".webp";tiles.set(tool,art);}
 return art;
}
function ready(tool){const a=preload(tool);return !!a?.complete&&a.naturalWidth===W*4&&a.naturalHeight===H*4;}
function direction(dx,dy){
 if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<.001)return null;
 return Math.abs(dx)>Math.abs(dy)?(dx>0?2:3):dy<0?1:0;
}
function cardinal(dx,dy){const norm=Math.hypot(dx,dy);return norm>.001&&Math.min(Math.abs(dx),Math.abs(dy))/norm<=.32;}
function frame(tool,elapsed,duration=durations[tool],carry=false){
 if(carry)return 0;
 if(!Number.isFinite(elapsed)||!Number.isFinite(duration)||duration<=0||elapsed<0||elapsed>=duration)return null;
 const breaks=tool==="bow"?[.064,.160,.34]:tool==="axe"?[.155,.43,.592]:[duration*.14,duration*.45,duration*.72];
 return elapsed<breaks[0]?0:elapsed<breaks[1]?1:elapsed<breaks[2]?2:3;
}
function point(dx,dy,scale=S){
 const row=direction(dx,dy);
 if(row===null||!cardinal(dx,dy)||!ready("bow")||!Number.isFinite(scale)||scale<=0)return null;
 const [tx,ty]=tips[row];
 return {x:(tx-X)*scale,y:5*scale/S+(ty-Y)*scale};
}
function draw(ctx,tool,p,{dx=0,dy=1,elapsed=0,duration=durations[tool],carry=false,scale=S,cell=null}={}){
 const row=direction(dx,dy),column=Number.isInteger(cell)&&cell>=0&&cell<4?cell:frame(tool,elapsed,duration,carry);
 if(!ctx?.drawImage||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!Number.isFinite(scale)||scale<=0||row===null||column===null||!ready(tool))return false;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(tiles.get(tool),column*W,row*H,W,H,p.x-X*scale,p.y+5*scale/S-Y*scale,W*scale,H*scale);
 ctx.restore();return true;
}
window.LastShelterYounesClassicCombat=Object.freeze({draw,ready,preload,point,cardinal,frame,scale:S,durations});
})();
