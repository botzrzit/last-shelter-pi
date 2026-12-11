/* Fictional bow poses: original crew bodies with layered, eight-way game animation. */
(() => {
 "use strict";
 const duration=.94,releaseAt=.48,baseScale=.54;
 const palettes=Object.freeze({
  survivor:["#66634d","#a39276","#806349","#a78866"],
  builder:["#67553b","#947b55","#865a42","#b78b66"],
  gardener:["#756b48","#b0a076","#885b44","#bf946e"],
  medic:["#858173","#bab29d","#785442","#ac8364"],
  scout:["#414b4a","#68716a","#71523d","#a07859"],
  guard:["#744b3b","#97624a","#80533d","#bc8962"]
 });
 const ids=Object.freeze(Object.keys(palettes)),sprites=new Map();
 let survivorMove;
 // time, reach, draw-back, lowered hands, visible nock. The feet never move.
 const keys=Object.freeze([
  [0,7,2,13,0],[.10,10,6,8,-.25],[.23,16,15,2,-1.7],
  [.38,18,20,0,-3.3],[releaseAt,18,20,0,-3.3],[.525,20,1,-1,2.4],
  [.625,19,0,1,1.3],[.76,13,1,6,.45],[duration,7,2,13,0]
 ].map(Object.freeze));
 const mix=(a,b,t)=>a+(b-a)*t;
 function frame(time){
  if(!Number.isFinite(time)||time<0||time>=duration)return null;
  let i=0;
  while(i<keys.length-2&&time>=keys[i+1][0])i++;
  const [a,b]=[keys[i],keys[i+1]],p=(time-a[0])/(b[0]-a[0]),t=p*p*(3-2*p);
  // Release is abrupt; the arm follows through while the string snaps straight.
  return {index:i,reach:mix(a[1],b[1],t),draw:time>=releaseAt&&time<.525?2:mix(a[2],b[2],t),drop:mix(a[3],b[3],t),lean:mix(a[4],b[4],t),nock:time<releaseAt};
 }
 function sprite(id){
  if(!Object.hasOwn(palettes,id))return null;
  if(!sprites.has(id)){
   const main=id==="survivor",image=new Image(),w=main?96:112,h=main?112:124;
   image.decoding="async";image.src=main?"assets/sprites/survivor-idle-v40.webp":`assets/crew/${id}-atlas.webp`;
   sprites.set(id,{image,w,h,width:main?w:w*25,lift:main?102:110});
  }
  return sprites.get(id);
 }
 const ready=art=>!!(art?.image.complete&&art.image.naturalWidth===art.width&&art.image.naturalHeight===art.h*4);
 function facing(dx,dy){
  if(!Number.isFinite(dx)||!Number.isFinite(dy))return null;
  const n=Math.hypot(dx,dy);if(!Number.isFinite(n)||n<1e-5)return null;
  const x=dx/n,y=dy/n,row=Math.abs(x)>=Math.abs(y)*.79?(x<0?1:0):(y<0?2:3);
  return {x,y,row,back:y<-.51};
 }
 // Screen projection only. These coordinates never affect gameplay targeting.
 const point=(d,distance,lift=0,side=0)=>[d.x*distance-d.y*side,-30+d.y*distance*.50+lift+d.x*side*.2];
 function tip(dx,dy,scale=baseScale){
  const d=facing(dx,dy);if(!d||!Number.isFinite(scale)||scale<=0)return null;
  const [x,y]=point(d,24,0);
  return {x:x*scale/baseScale,y:y*scale/baseScale};
 }
 function line(ctx,points,color,width){
  ctx.beginPath();ctx.moveTo(...points[0]);points.slice(1).forEach(p=>ctx.lineTo(...p));
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
 }
 function hand(ctx,p,skin){
  ctx.beginPath();ctx.ellipse(p[0],p[1],1.75,1.65,-.2,0,Math.PI*2);
  ctx.strokeStyle="#251d16";ctx.lineWidth=.68;ctx.fillStyle=skin;ctx.fill();ctx.stroke();
 }
 function limb(ctx,shoulder,elbow,handPos,palette){
  const [dark,light,tan,skin]=palette;
  line(ctx,[shoulder,elbow,handPos],"#3b3125",4.4);
  line(ctx,[shoulder,elbow],dark,3.55);
  line(ctx,[elbow,handPos],tan,2.7);
  line(ctx,[[shoulder[0]-.58,shoulder[1]-.65],[elbow[0]-.58,elbow[1]-.65]],light,.78);
  hand(ctx,handPos,skin);
 }
 function bow(ctx,d,pose,palette,bodyRow){
  const bowPos=point(d,pose.reach,pose.drop),nock=point(d,pose.reach-pose.draw,pose.drop);
  const close=point(d,pose.reach-pose.draw-.38,pose.drop,.64);
  const origin=[d.x*pose.lean,-33+d.y*pose.lean*.38],axis=bodyRow===0||bodyRow===1?Math.sign(d.x):d.x;
  const farShoulder=[origin[0]-axis*3.1-d.y*4.8,origin[1]-1],nearShoulder=[origin[0]+axis*1.6+d.y*4.7,origin[1]+1.4];
  limb(ctx,farShoulder,[mix(farShoulder[0],bowPos[0],.57),mix(farShoulder[1],bowPos[1],.58)+1.2],bowPos,palette);
  limb(ctx,nearShoulder,[close[0]-d.x*4.3+d.y*5.7,close[1]+3.4-d.y*3],close,palette);
  // Treat the limbs as a painted silhouette; the centre grip stays aligned to the hand.
  const [bx,by]=bowPos,s=d.x>.19?1:d.x<-.19?-1:d.y>0?1:-1;
  const tilt=d.y*4.5;
  const low=[bx-5.3*s-tilt,by+9.7],high=[bx-5.3*s+tilt,by-10.2];
  const pull=pose.nock?nock:[bx-2.1*s,by];
  line(ctx,[high,pull,low],"#eee3bf",.78);
  const curve=(color,width)=>{
   ctx.beginPath();ctx.moveTo(...high);
   ctx.bezierCurveTo(bx+1.5*s+tilt*.56,by-11,bx+4.4*s,by-4.1,bx,by);
   ctx.bezierCurveTo(bx+3.1*s,by+4,bx+1.6*s-tilt*.58,by+9,...low);
   ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
  };
  curve("#443323",2.8);curve("#a97748",1.65);curve("#deb477",.61);
  if(pose.nock){
   const head=point(d,pose.reach+6,pose.drop);
   const vx=head[0]-nock[0],vy=head[1]-nock[1];
   if(!window.LastShelterBowArt?.drawProjectile(ctx,...head,Math.atan2(vy,vx),{length:Math.hypot(vx,vy)})){
    line(ctx,[nock,head],"#25211c",1.82);line(ctx,[nock,head],"#dfca99",.88);
    line(ctx,[head,[head[0]-d.x*2.7+d.y*1.4,head[1]-d.y*1.35+d.x*1.5]],"#dcdedf",1);
   }
  }
  hand(ctx,[bx,by],palette[3]);
 }
 function drawnArt(id,art,gait,stride){
  if(gait!=="walk"&&gait!=="run")return {art,col:0};
  const col=(gait==="run"?9:1)+Math.floor(Math.min(.999,Math.max(0,stride||0))*8);
  if(id!=="survivor")return {art,col};
  if(!survivorMove){
   const image=new Image();image.decoding="async";image.src="assets/sprites/survivor-locomotion-v10.webp";
   survivorMove={...art,image,width:art.w*17};
  }
  return ready(survivorMove)?{art:survivorMove,col}:{art,col:0};
 }
 function body(ctx,art,row,col){
  const {w,h,image,lift}=art,s=baseScale,x=-w*s/2,y=5-lift*s;
  ctx.drawImage(image,col*w,row*h,w,h,x,y,w*s,h*s);
 }
 const carryPose=Object.freeze({reach:7,draw:1,drop:13,lean:0,nock:false});
 function draw(ctx,id,p,{dx=0,dy=1,elapsed=0,scale=baseScale,carry=false,gait="idle",stride=0,heading}={}){
  const d=facing(dx,dy),pose=carry?carryPose:frame(elapsed),owner=id&&sprite(id);
  if(!d||!pose||!ready(owner)||!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!Number.isFinite(scale)||scale<=0||!ctx?.drawImage)return false;
  const {art,col}=drawnArt(id,owner,gait,stride);
  const angle=Number.isInteger(heading)?heading*Math.PI/4:Math.atan2(dy,dx);
  const look={x:Math.cos(angle),y:Math.sin(angle)},half={x:0,y:0};
  const paintBody=()=>{
   const crew=window.LastShelterCrewArt;
   if(id!=="survivor"&&gait==="idle"&&crew?.draw?.(ctx,id,half,{action:"idle",dx:look.x,dy:look.y,time:0}))return;
   body(ctx,art,d.row,col);
  };
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(scale/baseScale,scale/baseScale);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";ctx.lineCap="round";ctx.lineJoin="round";
  if(d.back)bow(ctx,d,pose,palettes[id],d.row);
  // Legs use the original anchored stride. The upper body draws back before
  // release, then follows forward while the feet stay on the original baseline.
  ctx.save();ctx.beginPath();ctx.rect(-45,-20,90,54);ctx.clip();paintBody();ctx.restore();
  ctx.save();ctx.beginPath();
  const side=d.row<2,right=side?8:7.3,left=side?-8:-7.3,shoulder=side?-34:-36;
  const contour=[[-45,-90],[45,-90],[45,shoulder],[right,shoulder],[right,-20],[left,-20],[left,shoulder],[-45,shoulder]];
  ctx.moveTo(...contour[0]);contour.slice(1).forEach(q=>ctx.lineTo(...q));ctx.closePath();ctx.clip();
  ctx.translate(d.x*pose.lean,d.y*pose.lean*.38);
  paintBody();ctx.restore();
  if(!d.back)bow(ctx,d,pose,palettes[id],d.row);
  ctx.restore();return true;
 }
 function preload(id="survivor"){const a=sprite(id);if(id==="survivor"&&a)drawnArt(id,a,"walk",0);return a;}
 window.LastShelterLegacyBowArt=Object.freeze({draw,tip,preload,ready:id=>ready(sprite(id)),ids,duration,releaseAt,frame});
})();
