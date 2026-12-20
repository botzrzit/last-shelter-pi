/* Grounded fictional action silhouettes for the survivor and shelter crew. */
(() => {
 "use strict";
 const duration=.78,contact=.43,unit=.54,images=new Map();
 const colors=Object.freeze({
  survivor:["#4b4b38","#817755","#b1845d"],builder:["#57442f","#8b7351","#b68461"],
  gardener:["#747351","#b5a879","#c79871"],medic:["#7d7970","#b1ac99","#ad8263"],
  scout:["#394542","#646d63","#996e52"],guard:["#6d4437","#986650","#b6815c"]
 });
 const ids=Object.freeze(Object.keys(colors));
 function classic(id){
  return ({builder:window.LastShelterSamerCombat,gardener:window.LastShelterLayanClassicCombat,
   medic:window.LastShelterNedaClassicCombat,scout:window.LastShelterYounesClassicCombat,
   guard:window.LastShelterKarimaClassicCombat})[id];
 }
 const mix=(a,b,n)=>a+(b-a)*n;
 // Authored game-space key poses: forward reach, cross-body spacing, raised
 // height and the weathered tool's local rotation, in contact-relative time.
 const keys=[
  [0,3,4,13,-.17,"ready"],[.20,-3,7,5,-.58,"gather"],[.62,-7,4,-7,-1.06,"wind"],
  [.82,-1,3,-9,-.61,"swing"],[1,15,0,.5,.37,"contact"],
  [1.12,18,-2,6,.72,"follow"],[1.33,12,-4,10,.90,"settle"],
  [1.61,6,-2,14,.24,"recover"],[2,3,4,13,-.17,"ready"]
 ];
 function sample(time,impact=contact,total=duration){
  if(![time,impact,total].every(Number.isFinite)||time<0||time>=total||impact<=0||impact>=total)return null;
  const p=time<impact?time/impact:1+(time-impact)/(total-impact);
  let i=0;while(i<keys.length-2&&p>=keys[i+1][0])i++;
  const [a,b]=[keys[i],keys[i+1]],t=(p-a[0])/(b[0]-a[0]);
  const k=i===3||i===4?t:t*t*(3-2*t);
  return {reach:mix(a[1],b[1],k),cross:mix(a[2],b[2],k),height:mix(a[3],b[3],k),
   tilt:mix(a[4],b[4],k),beat:a[5],after:time-impact};
 }
 function preload(id="survivor"){
  classic(id)?.preload("axe");
  if(id==="survivor"&&window.LastShelterSurvivorAxeArt)return window.LastShelterSurvivorAxeArt.preload();
  if(id==="gardener"&&window.LastShelterLayanCombatArt)return window.LastShelterLayanCombatArt.preload("axe");
  if(!Object.hasOwn(colors,id))return null;
  if(images.has(id))return images.get(id);
  const main=id==="survivor",image=new Image(),sa=new Image();
  image.decoding=sa.decoding="async";
  image.src=main?"assets/sprites/survivor-idle-v40.webp":`assets/crew/${id}-atlas.webp`;
  if(main)sa.src="assets/sprites/survivor-locomotion-v10.webp";
  const src={image,move:main?sa:image,w:main?96:112,h:main?112:124,pivot:main?102:110,columns:main?17:25};
  images.set(id,src);return src;
 }
 function aim(dx,dy){
  const n=Math.hypot(dx,dy);if(!Number.isFinite(n)||n<.00001)return null;
  dx/=n;dy/=n;
  const index=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
  const row=Math.abs(dx)>Math.abs(dy)*.8?(dx<0?1:0):(dy<0?2:3);
  return {dx,dy,index,row,back:dy<-.52};
 }
 function source(ctx,s,d,{gait,stride,actor,id}){
  if(id==="survivor"&&window.LastShelterSurvivorMotion){
   const walking=gait==="walk"||gait==="run",p=walking?actor:{x:0,y:0,dirX:d.dx,dirY:d.dy};
   ctx.save();if(walking)ctx.translate(-p.x,-p.y);
   const drawn=window.LastShelterSurvivorMotion.draw(ctx,p,{stationary:!walking,look:!walking});
   ctx.restore();if(drawn)return;
  }else if(id!=="survivor"&&window.LastShelterCrewArt?.draw?.(ctx,id,{x:0,y:0},{action:gait,dx:d.dx,dy:d.dy,time:0}))return;
  const moving=(gait==="walk"||gait==="run")&&s.move.complete&&s.move.naturalWidth===s.w*s.columns;
  const n=Number.isFinite(stride)?Math.floor(Math.max(0,Math.min(.9999,stride))*8):0;
  const col=moving?(gait==="run"?9:1)+n:0;
  const {w,h,pivot}=s,x=-w*unit/2,y=5-pivot*unit;
  ctx.drawImage(moving?s.move:s.image,col*w,d.row*h,w,h,x,y,w*unit,h*unit);
 }
 function body(ctx,s,d,opt){
  // Only the relaxed lower arms are masked: keep face, uniform, bag, and
  // planted legs from the original painted sprite rather than redraw them.
  const side=d.row<2,w=side?7.9:7.4;
  ctx.save();ctx.beginPath();ctx.moveTo(-38,-70);ctx.lineTo(38,-70);ctx.lineTo(38,-34);
  ctx.lineTo(w,-34);ctx.lineTo(w-.4,-12);ctx.lineTo(38,-12);ctx.lineTo(38,15);
  ctx.lineTo(-38,15);ctx.lineTo(-38,-12);ctx.lineTo(-w+.4,-12);ctx.lineTo(-w,-34);ctx.lineTo(-38,-34);
  ctx.closePath();ctx.clip();source(ctx,s,d,opt);ctx.restore();
 }
 function stroke(ctx,path,color,width){
  ctx.beginPath();ctx.moveTo(...path[0]);for(const p of path.slice(1))ctx.lineTo(...p);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 function arm(ctx,a,b,c,coat){
  const [shade,light,skin]=coat;
  stroke(ctx,[a,b,c],"#392d22",4.2);stroke(ctx,[a,b],shade,3.6);stroke(ctx,[b,c],skin,2.45);
  const x=mix(a[0],b[0],.70),y=mix(a[1],b[1],.70);
  stroke(ctx,[[a[0]-.30,a[1]-.50],[x-.27,y-.55]],light,.85);
  stroke(ctx,[[x-.1,y+.7],[b[0]+.28,b[1]+.50]],"#483a2e",.75);
  ctx.fillStyle=skin;ctx.strokeStyle="#4a3529";ctx.lineWidth=.62;ctx.beginPath();
  ctx.ellipse(c[0],c[1],1.68,1.53,-.3,0,2*Math.PI);ctx.fill();ctx.stroke();
 }
 function tool(ctx,at,angle){
  ctx.save();ctx.translate(...at);ctx.rotate(angle);ctx.scale(.79,.82);
  stroke(ctx,[[-5,0],[11,0],[17,-.5]],"#332318",3.65);
  stroke(ctx,[[-4,-.45],[11,-.45],[17,-.75]],"#a87648",2.25);
  stroke(ctx,[[1,-.85],[12,-.82],[16,-1.02]],"#d6a66d",.77);
  // Beveled, contrasting metal profile reads clearly at phone scale.
  ctx.beginPath();ctx.moveTo(12,-1.8);ctx.lineTo(15,-6.5);ctx.quadraticCurveTo(20,-8.1,22,-6.1);
  ctx.quadraticCurveTo(23.4,-2.25,22.6,2.2);ctx.lineTo(16.5,1.15);
  ctx.lineTo(12.4,1.65);ctx.closePath();ctx.fillStyle="#77817a";ctx.fill();ctx.strokeStyle="#39413a";ctx.lineWidth=1.1;ctx.stroke();
  stroke(ctx,[[15.3,-6.2],[19.5,-7.1],[21.6,-5.7],[22.2,-2.1],[21.8,1.4]],"#d3cfaa",1.05);
  stroke(ctx,[[14.1,-1.15],[18.5,-1.8],[21.5,-1]],"#a1a79a",.64);
  stroke(ctx,[[5,-1],[6,1],[7.5,-1],[8.8,.9]],"#533922",.54);
  ctx.restore();
 }
 function rig(ctx,d,k,coat,part){
  const {dx,dy}=d,side=d.row<2?Math.sign(dx):0;
  const crossed=side?Math.sign(dx):1;
  const hx=dx*k.reach-dy*k.cross,hy=-32+dy*k.reach*.67+dx*k.cross*.34+k.height;
  const near=[side*1.8+dy*4.5,-31.6],far=[-side*3.4-dy*3.8,-33.2];
  const hand=[hx,hy],help=[hx-dx*4+dy*2,hy-dy*2+dx*1.8];
  const ang=Math.atan2(dy*.73,dx)+crossed*k.tilt;
  const elbow=(s,h,x,y)=>[(s[0]+h[0])*.5+x,(s[1]+h[1])*.5+y];
  if(part==="far"){arm(ctx,far,elbow(far,help,-dy*2.2-1.6,2),help,coat);return;}
  tool(ctx,hand,ang);
  arm(ctx,near,elbow(near,hand,dy*3.3+dx*1.7,k.height<0?1:3),hand,coat);
  if(k.after>=-.03&&k.after<=.08){
   const a=k.after,opacity=(1-Math.abs(a-.015)/.08)*.33;
   const x=hx+Math.cos(ang)*14,y=hy+Math.sin(ang)*14;
   ctx.save();ctx.globalAlpha*=Math.max(0,opacity);ctx.beginPath();ctx.moveTo(x-dx*10-dy*7,y-dy*6+dx*7);
   ctx.quadraticCurveTo(x+dx*1-dy*11,y+dy*3+dx*9,x+dx*7+dy*3,y+dy*7-dx*3);
   ctx.strokeStyle="#eedcb0";ctx.lineWidth=2.1;ctx.stroke();ctx.restore();
  }
 }
 function draw(ctx,id,p,{dx=0,dy=1,elapsed=0,scale,impact=contact,total=duration,gait="idle",stride=0,normalized=false}={}){
  if(id==="survivor"&&window.LastShelterClassicFrames){
   const art=window.LastShelterClassicFrames;
   if(art.drawAxe(ctx,p,{dx,dy,elapsed,scale:scale==null?.46:scale*.46/.54,impact,total,normalized}))return true;
  }
  const art=p?.karima!==false&&classic(id);
  if(art?.draw(ctx,"axe",p,{dx,dy,elapsed,duration:total,scale:scale==null?art.scale:scale*art.scale/(id==="gardener"?(window.LastShelterLayanCombatArt?.scale??.52):id==="guard"?.54:.58)}))return true;
  if(id==="survivor"&&window.LastShelterSurvivorAxeArt)
   return window.LastShelterSurvivorAxeArt.draw(ctx,p,{dx,dy,elapsed,scale,impact,total,normalized});
  if(id==="survivor"&&normalized)return false; // prefer a calibrated whole pose over the emergency rig
  scale=scale??unit;
  if(id==="gardener"&&window.LastShelterLayanCombatArt)
   return window.LastShelterLayanCombatArt.drawAxe(ctx,p,{dx,dy,elapsed,scale,impact,total});
  const d=aim(dx,dy),k=sample(elapsed,impact,total),s=preload(id);
  if(!d||!k||!s?.image.complete||s.image.naturalWidth!==(id==="survivor"?s.w:s.w*s.columns)||
   s.image.naturalHeight!==s.h*4||![p?.x,p?.y,scale].every(Number.isFinite)||scale<=0||!ctx?.drawImage)return false;
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale/unit,scale/unit);
  ctx.lineCap="round";ctx.lineJoin="round";ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  rig(ctx,d,k,colors[id],"far");
  if(d.back)rig(ctx,d,k,colors[id],"near");
  body(ctx,s,d,{gait,stride,actor:p,id});
  if(!d.back)rig(ctx,d,k,colors[id],"near");
  ctx.restore();return true;
 }
 preload();preload("guard");
 window.LastShelterHumanAction=Object.freeze({draw,aim,sample,preload,ids,duration,contact});
})();
