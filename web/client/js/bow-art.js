/* Complete, separately painted archery cells: carry, raise, draw, release, recover. */
(() => {
 "use strict";
 const duration=.72,releaseAt=.34,baseScale=.54,W=144,H=128,AX=72,AY=112,FRAMES=5;
 const arrowTexture=new Image();arrowTexture.decoding="async";arrowTexture.src="assets/bow-v47/arrow-v109.webp";
 const legacy=window.LastShelterLegacyBowArt,step=Math.PI/4;
 let travelSheet;
 const strideIndex=s=>Math.floor(Math.max(0,Math.min(.99999,Number.isFinite(s)?s:0))*8);
 const ids=Object.freeze(["survivor","builder","gardener","medic","scout","guard"]),sprites=new Map();
 // Source rows are E, SE, S, NE, N. Mirror complete cells for west-facing views.
 const headings=Object.freeze([[0,1],[1,1],[2,1],[1,-1],[0,-1],[3,-1],[4,1],[3,1]].map(Object.freeze));
 const rasterIds=Object.freeze(["survivor","builder","medic","scout","guard"]);
 const align=Object.freeze([
  [32,55],[32,61],[25,68],[33,46],[24,49]
 ].map(Object.freeze));
 function sprite(id){
  if(!rasterIds.includes(id))return null;
  if(!sprites.has(id)){
   const img=new Image();img.decoding="async";img.src=`assets/bow-v47/${id}-bow-v47.webp`;
   sprites.set(id,img);
  }
  return sprites.get(id);
 }
 const ready=art=>!!(art?.complete&&art.naturalWidth===W*FRAMES&&art.naturalHeight===H*5);
 function direction(dx,dy,previous){
  if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<1e-5)return null;
  const yaw=Math.atan2(dy,dx);
  if(Number.isInteger(previous)&&previous>=0&&previous<8){
   const gap=yaw-previous*step;
   if(Math.abs(Math.atan2(Math.sin(gap),Math.cos(gap)))<step*.65)return previous;
  }
  return (Math.round(yaw/step)+8)%8;
 }
 function facing(dx,dy,heading){
  const i=direction(dx,dy,heading);
  if(i==null)return null;
  const [row,mirror]=headings[i];
  return {i,row,mirror};
 }
 function frame(time){
  if(!Number.isFinite(time)||time<0||time>=duration)return null;
  if(time<.058)return {cell:0,name:"carry"};
  if(time<.17)return {cell:1,name:"raise"};
  if(time<releaseAt)return {cell:2,name:"draw"};
  if(time<.50)return {cell:3,name:"release"};
  return {cell:4,name:"recover"};
 }
 function forward(dx,dy){
  const n=Math.hypot(dx,dy*.44);
  return n>1e-5?{x:dx/n,y:dy*.44/n}:null;
 }
 function tip(dx,dy,scale=baseScale,id="survivor",heading,normalized=false){
  if(id==="scout"){
   const art=window.LastShelterYounesClassicCombat,at=art?.point(dx,dy,scale*art.scale/.58);
   if(at)return at;
  }
  if(id==="medic"){
   const art=window.LastShelterNedaClassicCombat,at=art?.point(dx,dy,scale*art.scale/.58);
   if(at)return at;
  }
  if(id==="builder"){
   const art=window.LastShelterSamerCombat,at=art?.point(dx,dy,scale*art.scale/.58);
   if(at)return at;
  }
  if(id==="gardener"){
   const modern=window.LastShelterLayanClassicCombat,old=window.LastShelterLayanCombatArt;
   const at=modern?.point(dx,dy,scale*modern.scale/(old?.scale??.52));
   if(at)return at;
   if(old)return old.bowTip(dx,dy,scale);
  }
  if(id==="guard"){
   const art=window.LastShelterKarimaClassicCombat,modern=art?.point(dx,dy,scale*art.scale/.54);
   if(modern)return modern;
   const at=window.LastShelterKarimaArt?.tip("bow",dx,dy,scale);if(at)return at;
  }
  if(!rasterIds.includes(id)&&legacy)return legacy.tip(dx,dy,scale);
  const d=facing(dx,dy,heading),v=forward(dx,dy);
  if(!d||!v||!Number.isFinite(scale)||scale<=0)return null;
  const [x,y]=(personAlign[id]??align)[d.row];
  const offset={x:x*d.mirror*scale+v.x*4*scale/baseScale,y:5*scale/baseScale+(y-AY)*scale+v.y*4*scale/baseScale};
  const ms=window.LastShelterSurvivorMetrics;
  if(!normalized||id!=="survivor"||!ms)return offset;
  // The enclosing tower camera may contribute a separate scene projection.
  const fallback=ms.size("bow",baseScale),foot=5*scale/baseScale;
  const fit=window.LastShelterSurvivorRegistered?.fit("bow",d.row,3,AX,AY,fallback);
  const ratio=(fit?.s??fallback)/baseScale;
  return {x:offset.x*ratio,y:foot+(offset.y-foot+(AY-(fit?.y??AY))*scale)*ratio};
 }
 // Keep the painted point anchored through rotation; the second row hides
 // the blade in the object instead of leaving it visibly floating over it.
 function drawProjectile(ctx,x,y,angle,{alpha=1,stuck=false,length=34}={}){
  if(!arrowTexture.complete||arrowTexture.naturalWidth!==256||arrowTexture.naturalHeight!==112||
     ![x,y,angle,alpha,length].every(Number.isFinite)||alpha<=0||length<=0||!ctx?.drawImage)return false;
  const s=length/238;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.globalAlpha*=Math.min(1,alpha);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  ctx.drawImage(arrowTexture,0,stuck?56:0,256,56,-247*s,-28*s,256*s,56*s);
  ctx.restore();return true;
 }
 function paintNocked(ctx,d,dx,dy,id,elapsed){
  const grip=tip(dx,dy,baseScale,id,d.i),v=forward(dx,dy);
  // The shaft first comes out close to the torso, then is drawn to the final
  // illustrated hand. This exact endpoint starts the gameplay projectile.
  const t=Math.max(0,Math.min(1,(elapsed-.070)/.228)),pull=t*t*(3-2*t);
  const length=(d.row===2||d.row===4?8:16)*(.55+.45*pull);
  const x=grip.x-v.x*8*(1-pull),y=grip.y+(6-v.y*3)*(1-pull),angle=Math.atan2(v.y,v.x);
  if(drawProjectile(ctx,x,y,angle,{length}))return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(-length,0);ctx.lineTo(-4.3,0);
  ctx.strokeStyle="#392e22";ctx.lineWidth=1.6;ctx.stroke();
  ctx.strokeStyle="#e4c69c";ctx.lineWidth=.85;ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-4.6,-2.05);ctx.lineTo(-4.6,2.05);ctx.closePath();
  ctx.fillStyle="#fbefd9";ctx.fill();
  ctx.restore();
 }
 const personAlign=Object.freeze({
  builder:[[27,53],[30,55],[22,62],[24,49],[13,48]],
  medic:[[29,54],[29,59],[18,64],[25,46],[20,48]],
  scout:[[28,53],[26,57],[17,61],[19,49],[17,49]],
  guard:[[30,57],[29,61],[19,64],[25,51],[19,52]]
 });
 function walkingFeet(ctx,id,p,gait,stride){
  if(id!=="survivor"||!(gait==="walk"||gait==="run"))return false;
  const motion=window.LastShelterSurvivorMotion;
  if(motion?.ready?.()){
   ctx.save();ctx.translate(-p.x,-p.y);
   const drawn=motion.draw(ctx,p);ctx.restore();if(drawn)return true;
  }
  if(!travelSheet){travelSheet=new Image();travelSheet.decoding="async";travelSheet.src="assets/sprites/survivor-locomotion-v10.webp";}
  if(!travelSheet.complete||travelSheet.naturalWidth!==1632||travelSheet.naturalHeight!==448)return false;
  const row=Math.abs(p.dirX||0)>Math.abs(p.dirY||0)?(p.dirX<0?1:0):(p.dirY<0?2:3);
  const col=(gait==="run"?9:1)+strideIndex(stride);
  ctx.drawImage(travelSheet,col*96,row*112,96,112,-48*baseScale,5-102*baseScale,96*baseScale,112*baseScale);return true;
 }
 function draw(ctx,id,p,{dx=0,dy=1,elapsed=0,scale=baseScale,carry=false,gait="idle",stride=0,heading,normalized=false}={}){
  if(id==="scout"){
   const art=window.LastShelterYounesClassicCombat;
   if(art?.cardinal(dx,dy)&&art.draw(ctx,"bow",p,{dx,dy,elapsed,carry,scale:scale*art.scale/.58}))return true;
  }
  if(id==="medic"){
   const art=window.LastShelterNedaClassicCombat;
   if(art?.cardinal(dx,dy)&&art.draw(ctx,"bow",p,{dx,dy,elapsed,carry,scale:scale*art.scale/.58}))return true;
  }
  if(id==="builder"){
   const art=window.LastShelterSamerCombat;
   if(art?.cardinal(dx,dy)&&art.draw(ctx,"bow",p,{dx,dy,elapsed,carry,scale:scale*art.scale/.58}))return true;
  }
  if(id==="gardener"){
   const modern=window.LastShelterLayanClassicCombat,old=window.LastShelterLayanCombatArt;
   if(modern?.cardinal(dx,dy)&&modern.draw(ctx,"bow",p,{dx,dy,elapsed,carry,scale:scale*modern.scale/(old?.scale??.52)}))return true;
   if(old)return old.drawBow(ctx,p,{dx,dy,elapsed,scale,carry,projectile:drawProjectile});
  }
  if(id==="guard"){
   const art=window.LastShelterKarimaClassicCombat;
   if(art?.cardinal(dx,dy)&&art.draw(ctx,"bow",p,{dx,dy,elapsed,carry,scale:scale*art.scale/.54}))return true;
   if(window.LastShelterKarimaArt?.draw(ctx,p,{action:"bow",dx,dy,elapsed,carry,scale}))return true;
  }
  if(!rasterIds.includes(id)&&ids.includes(id)){
   // The gardener's alternate rig keeps the same sequence in lockstep
   // with the painted crew's faster release after rescaling both phases.
   const t=!legacy?elapsed:elapsed<releaseAt?elapsed/releaseAt*legacy.releaseAt:
    legacy.releaseAt+(elapsed-releaseAt)/(duration-releaseAt)*(legacy.duration-legacy.releaseAt);
   return legacy?.draw(ctx,id,p,{dx,dy,elapsed:t,scale,carry,gait,stride,heading})??false;
  }
  const dir=facing(dx,dy,heading),pose=carry?{cell:0,name:"carry"}:frame(elapsed),art=id&&sprite(id);
  if(!dir||!pose||!ready(art)||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!Number.isFinite(scale)||scale<=0||!ctx?.drawImage)return false;
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale/baseScale,scale/baseScale);
  if(normalized&&id==="survivor"&&window.LastShelterSurvivorMetrics){
   const fallback=window.LastShelterSurvivorMetrics.size("bow",baseScale);
   const fit=window.LastShelterSurvivorRegistered?.fit("bow",dir.row,pose.cell,AX,AY,fallback);
   const s=fit?.s??fallback;
   ctx.translate(0,5+(AY-(fit?.y??AY))*s);ctx.scale(s/baseScale,s/baseScale);ctx.translate(0,-5);
  }
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  let legs=false;
  const hasLegMotion=!normalized&&id==="survivor"&&(gait==="walk"||gait==="run");
  if(hasLegMotion&&ctx.rect&&ctx.clip){
   ctx.save();ctx.beginPath();ctx.rect(-55,-12,110,32);ctx.clip();
   legs=walkingFeet(ctx,id,p,gait,stride);ctx.restore();
  }
  // The painted upper pose retains its bend, equipment and aiming direction.
  // When moving, a planted foot cycle remains independent below the knees.
  ctx.save();
  if(legs){ctx.beginPath();ctx.rect(-55,-75,110,63);ctx.clip();}
  ctx.scale(dir.mirror,1);
  ctx.drawImage(art,pose.cell*W,dir.row*H,W,H,-AX*baseScale,5-AY*baseScale,W*baseScale,H*baseScale);
  ctx.restore();
  if(pose.name==="draw"||pose.name==="raise"&&elapsed>.077)paintNocked(ctx,dir,dx,dy,id,elapsed);
  ctx.restore();return true;
 }
 function preload(id="survivor"){
  if(id==="scout")window.LastShelterYounesClassicCombat?.preload("bow");
  if(id==="medic")window.LastShelterNedaClassicCombat?.preload("bow");
  if(id==="builder")window.LastShelterSamerCombat?.preload("bow");
  if(id==="gardener")window.LastShelterLayanClassicCombat?.preload("bow");
  if(id==="gardener"&&window.LastShelterLayanCombatArt)return window.LastShelterLayanCombatArt.preload("bow");
  if(id==="guard"){window.LastShelterKarimaClassicCombat?.preload("bow");window.LastShelterKarimaArt?.preload();}
  return rasterIds.includes(id)?sprite(id):legacy?.preload(id);
 }
 window.LastShelterBowArt=Object.freeze({draw,tip,direction,drawProjectile,preload,ready:id=>id==="gardener"&&window.LastShelterLayanCombatArt?(window.LastShelterLayanClassicCombat?.ready("bow")||window.LastShelterLayanCombatArt.ready("bow")):rasterIds.includes(id)?ready(sprite(id)):(legacy?.ready(id)??false),ids,rasterIds,duration,releaseAt,frame});
})();
