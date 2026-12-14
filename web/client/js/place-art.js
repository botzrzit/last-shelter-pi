/* Original-only art pass. World units, collision, navigation, and saved state
 * belong to the existing game; this layer paints underneath the same anchors. */
(()=>{
"use strict";
const W=window,PI2=Math.PI*2;
const styles=Object.freeze({
 plaza:["#ad956d","#dbc197","#5d5746","#9ba775"],
 workshop:["#8e7861","#bda58a","#54463b","#a7845c"],
 clinic:["#a9a69a","#e0d6b7","#5a645e","#99b094"],
 silo:["#9a8060","#c4ab82","#594e3b","#a89666"],
 tower:["#938777","#bdab90","#55564c","#94a48c"],
 water:["#8b9990","#b5c8b3","#455d57","#8eb095"],
 rural:["#9e8860","#c6b387","#625b41","#8aab61"],
 shore:["#989a7d","#ced0a6","#515c50","#87a99d"],
 stone:["#949185","#c7c0a6","#53594f","#889e87"],
 town:["#aaa294","#d4c8a9","#625c52","#90a077"],
 iron:["#827d70","#b1aba0","#4a4941","#9f8054"],
 ruin:["#807966","#a99b7e","#414438","#7e8970"]
});
const profiles={
 hq:"plaza",restaurant:"plaza",health:"clinic",bench:"workshop",workshop:"iron",sawmill:"workshop",
 mason:"stone",cistern:"water",scavenger:"silo","produce-store":"silo",sentinel:"tower","sentinel-2":"tower"
};
const hash=(a,b=0)=>{let v=Math.imul((a|0)^0x7da34269,0x85ebca6b)^Math.imul((b|0)^0xad961c74,0xc2b2ae35);v=Math.imul(v^(v>>>13),0x27d4eb2d);return ((v^(v>>>15))>>>0)/4294967296;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const inFrame=(cam,w,h,x,y,rx,ry)=>x+rx>=cam.x&&x-rx<=cam.x+w&&y+ry>=cam.y&&y-ry<=cam.y+h;
const reserve=(x,y,pad)=>W.LastShelterLivingWorld?.strength?.(x,y,pad)??1;
function canvas(w,h){
 if(typeof OffscreenCanvas==="function")return new OffscreenCanvas(w,h);
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=w;c.height=h;return c;
}
function poly(c,pts){
 c.beginPath();c.moveTo(...pts[0]);for(const p of pts.slice(1))c.lineTo(...p);c.closePath();
}
function boulder(c,x,y,w,h,seed,kind){
 const [mid,lit,dark]=styles[kind],n=hash(seed,993);
 const points=[[x-w*.50,y-h*.17],[x-w*.39,y-h*.45],[x+w*(.17+n*.17),y-h*.5],[x+w*.5,y-h*.18],[x+w*.44,y+h*.35],[x-w*.28,y+h*.45]];
 c.save();
 c.translate(.5,1.65);poly(c,points);c.fillStyle=dark;c.globalAlpha=.72;c.fill();
 c.translate(-.5,-1.65);poly(c,points);c.fillStyle=mid;c.globalAlpha=1;c.fill();
 c.beginPath();c.moveTo(...points[0]);c.lineTo(...points[1]);c.lineTo(...points[2]);
 c.lineWidth=.8;c.strokeStyle=lit;c.globalAlpha=.63;c.stroke();
 c.fillStyle=lit;c.globalAlpha=.23;c.fillRect(x-w*.24,y-h*.15,w*.31,Math.max(.4,h*.1));c.restore();
}
const plates=new Map();
function groundStamp(kind,variant=0){
 const key=kind+variant;if(plates.has(key))return plates.get(key);
 const im=canvas(164,92),c=im?.getContext("2d");if(!c)return null;
 const [mid,lit,dark,moss]=styles[kind];
 const g=c.createRadialGradient(78,44,10,82,46,79);
 g.addColorStop(0,dark+"d6");g.addColorStop(.52,mid+"b8");g.addColorStop(.78,mid+"55");g.addColorStop(1,mid+"00");
 c.save();c.translate(0,19);c.scale(1,.62);c.fillStyle=g;c.fillRect(0,-30,164,150);c.restore();
 for(let j=0;j<5;j++)for(let i=0;i<12;i++){
  const x=16+i*12+(j%2)*6,y=23+j*9,rad=Math.hypot((x-82)/73,(y-44)/26);
  const seed=variant*1000+i*17+j*31,n=hash(seed,144);
  if(rad>.98||n<Math.max(.08,(rad-.59)*1.12))continue;
  c.globalAlpha=clamp(1-rad*.43,.27,.9);boulder(c,x+(n-.5)*3,y+(hash(seed,1)-.5)*2,10+3*n,5.6+2*n,seed,kind);
 }
 c.globalAlpha=.63;
 for(let i=0;i<145;i++){
  const a=hash(i,variant+33)*PI2,r=Math.sqrt(hash(i,variant+88)),x=82+Math.cos(a)*74*r,y=44+Math.sin(a)*25*r;
  c.fillStyle=[dark,lit,moss][i%3]+(i%4?"82":"c0");c.fillRect(x,y,i%5?.9:2.4,i%7?.8:1.8);
 }
 plates.set(key,im);return im;
}
const shadowCache=new Map();
function shadowAsset(kind){
 if(shadowCache.has(kind))return shadowCache.get(kind);
 const im=canvas(180,92),c=im?.getContext("2d");if(!c)return null;
 const g=c.createRadialGradient(85,44,8,90,46,85);
 g.addColorStop(0,"#18281ddd");g.addColorStop(.38,"#25342ba0");g.addColorStop(.70,"#18282148");g.addColorStop(1,"#17272000");
 c.save();c.translate(0,18);c.scale(1,.66);c.fillStyle=g;c.fillRect(0,-40,180,180);c.restore();
 shadowCache.set(kind,im);return im;
}
function plate(c,kind,x,y,w,h,seed,strength=1){
 const art=groundStamp(kind,Math.floor(hash(seed)*3));if(!art)return;
 c.save();c.globalAlpha*=strength;c.drawImage(art,x-w/2,y-h/2,w,h);c.restore();
}
function shadow(c,x,y,w,h,n=1){
 const a=shadowAsset("world");if(!a)return;
 c.save();c.globalAlpha*=n;c.drawImage(a,x-w/2,y-h/2,w,h);c.restore();
}
function shade(c,img,x,y,w,h){
 // Alpha and edges remain exactly those of the authored sprite.
 const a=enhance(img);c.drawImage(a,x,y,w,h);
}
const graded=new WeakMap();
function enhance(im){
 const iw=im?.naturalWidth??im?.width,ih=im?.naturalHeight??im?.height;
 if(!iw||!ih)return im;
 if(graded.has(im))return graded.get(im);
 try{
  const s=Math.min(1,440/iw,450/ih);
  const w=Math.round(iw*s),h=Math.round(ih*s),b=canvas(w,h),c=b?.getContext("2d");
  if(!c?.getImageData)return im;
  c.drawImage(im,0,0,w,h);
  const data=c.getImageData(0,0,w,h),d=data.data,src=new Uint8ClampedArray(d);
  const lum=i=>.24*src[i]+.62*src[i+1]+.14*src[i+2];
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=(y*w+x)*4,a=d[i+3];if(a<232)continue;
   const l=lum(i),neighbors=[i-4,i+4,i-w*4,i+w*4];
   const [L,R,U,D]=neighbors;
   const local=d[L+3]>231&&d[R+3]>231&&d[U+3]>231&&d[D+3]>231?clamp(l-(lum(L)+lum(R)+lum(U)+lum(D))*.25,-25,25)*.23:0;
   const light=clamp((l-60)/155,0,1);
   const slope=light*4+(l-122)*.055+local;
   const s=1.09+.04*light;
   d[i]=l+(src[i]-l)*s+slope+light*6;
   d[i+1]=l+(src[i+1]-l)*s+slope+light*3;
   d[i+2]=l+(src[i+2]-l)*s+slope-light*2+(1-light)*3;
  }
  c.putImageData(data,0,0);graded.set(im,b);return b;
 }catch(_){graded.set(im,im);return im;}
}
function kindFor(row){
 if(row.vehicle||!row.bounds?.length)return null;
 const {file,id}=row;
 if(/^(ironworks-|rail-utility-|iron-transit-)/.test(file))return /fence|barrier|^ironworks-(?:poles?|drain)/.test(file)?null:"iron";
 if(/^(meridian-|abandoned-ruin-)/.test(file))return "ruin";
 if(/^ashcross-/.test(file))return /tree-|deadwood-/.test(file)?null:"ruin";
 if(/^(stonepass-detail-|mountain-cottage-)/.test(file))return "stone";
 if(/^(willow-detail-|alder-market-)/.test(file))return "town";
 if(/^lastlight-/.test(file))return /gate|wall/.test(file)?null:"stone";
 if(/^fishing-cabin-/.test(file)||id?.startsWith("fishing-village-")&&/^village-cottage-/.test(file))return "shore";
 if(/^village-(?:cottage-|barn)|^farmstead-windmill/.test(file))return "rural";
 return null;
}
function landmark(row,art){
 const kind=kindFor(row),d=reserve(row.x,row.y,row.w);
 if(!kind||!d)return null;
 return enhance(art);
}
function landmarkGround(c,cam,w,h,rows){
 for(const row of rows){
  const kind=kindFor(row),b=row.bounds?.[0];if(!b||!kind||!inFrame(cam,w,h,b.x,b.y,b.hw+46,b.hh+30))continue;
  const d=reserve(row.x,row.y,row.w);if(!d)continue;
  // The apron stays under the actual footprint and fades into the old ground.
  // It never implies a new entrance for north-facing or side-facing buildings.
  plate(c,kind,b.x,b.y+b.hh*.72,b.hw*2.85,b.hh*3+13,row.x,d*(kind==="town"||kind==="iron"?.53:.78));
  shadow(c,b.x+b.hw*.19,b.y+b.hh*.39,b.hw*2.8,b.hh*3.1,d*.70);
 }
}
function industrial(c,cam,w,h,rows){
 for(const [,x,y,road,span] of rows){
  const a=Math.min(y,road),b=Math.max(y,road),hw=span/2;
  if(!inFrame(cam,w,h,x,(a+b)/2,hw+6,(b-a)/2+8)||!reserve(x,y,span))continue;
  c.save();c.beginPath();c.rect(x-hw,a,span,b-a);c.clip();
  c.fillStyle="#3b383458";
  for(const d of [-1,1]){
   c.fillRect(x+d*span*.17-4,a+4,8,b-a-7);
   c.fillStyle="#cdb68b8c";c.fillRect(x+d*(hw-2),a+3,1,b-a-6);
   c.fillStyle="#3b383458";
  }
  // Oily wear around freight yards, not paint over roads or railway tracks.
  const u=Math.ceil(a/13)*13;
  for(let yy=u;yy<b-3;yy+=13){
   const m=hash(x,yy),px=x+(m-.5)*(span-10);
   c.fillStyle=yy%3===0?"#ada28b72":"#4740366d";
   c.fillRect(px,yy,2+m*7,1+m);
  }
  c.restore();
 }
}
function trim(c,x,y,kind,seed,heading=0){
 c.save();c.translate(x,y);c.rotate(heading);
 for(let k=0;k<4;k++)boulder(c,-12+k*8,(hash(seed,k)-.5)*2,7+hash(seed+k)*3,4.5,seed+k,kind);
 c.restore();
}
const gardens=new Map();
function bedArt(type){
 if(gardens.has(type))return gardens.get(type);
 const im=canvas(104,58),c=im?.getContext("2d");if(!c)return null;
 const g=c.createRadialGradient(52,35,4,52,35,45);
 g.addColorStop(0,"#364328b8");g.addColorStop(.60,"#41492d7a");g.addColorStop(1,"#41492d00");
 c.save();c.translate(0,17);c.scale(1,.55);c.fillStyle=g;c.fillRect(0,-24,104,114);c.restore();
 const colors=type==="clinic"?["#ede4c3","#d7d498","#fff0d1"]:type==="plaza"?["#daa65d","#b96853","#e4be72"]:["#b7a46f","#d2c195","#9faf69"];
 for(let n=0;n<89;n++){
  const q=hash(n,82),x=13+q*78,y=36+Math.sin(q*Math.PI)*12*(hash(n,73)-.45);
  const h=3+hash(n,11)*11,dx=(hash(n,47)-.5)*13;
  const c2=["#2f552a","#406836","#6d8a43","#849846"][n%4];
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+dx*.38,y-h*.85,x+dx,y-h);
  c.lineWidth=1+hash(n,37)*1.55;c.strokeStyle=c2;c.stroke();
  if(n%5===0){
   const px=x+dx,py=y-h,p=1+hash(n,1)*1.65;
   c.fillStyle=colors[n%3];c.beginPath();
   for(let i=0;i<4;i++){const a=i*PI2/4;c.ellipse(px+Math.cos(a)*p*.7,py+Math.sin(a)*p*.7,p,p*.73,a,0,PI2);}
   c.fill();c.fillStyle="#815747";c.fillRect(px-.6,py-.6,1.2,1.2);
  }
 }
 for(let k=0;k<7;k++)boulder(c,15+k*12,43+Math.sin(k*.55)*3,11,6,k+83,type);
 gardens.set(type,im);return im;
}
function bed(c,kind,x,y,width){
 const im=bedArt(kind);if(im)c.drawImage(im,x-width/2,y-width*.28,width,width*.56);
}
function shelter(c,cam,w,h,rows,{homeX,reserveSpot,night}){
 for(const f of rows){
  const {x,y,hw,hh,id,built}=f,kind=profiles[id]??"silo";
  if(!inFrame(cam,w,h,x,y,hw+38,hh+56))continue;
  if(built){
   plate(c,kind,x,y+hh*.51,hw*2+49,hh*2+42,x,night?.69:.91);
   shadow(c,x+hw*.10,y+hh*.38,hw*2.75,hh*2.6,.72);
  }
  if(!built&&id!=="bench"&&id!=="health"&&id!=="scavenger")continue;
  const sign=x<=homeX?-1:1,sx=x+sign*(hw*.65+16),sy=y+hh+12;
  if(id!=="hq"&&reserveSpot(sx,sy,12))trim(c,sx,sy,kind,x,.12*sign);
  if(built&&["hq","restaurant","health"].includes(id)){
   const yy=y+hh+17,dx=hw*.77;
   for(const side of [-1,1]){
    const xx=x+dx*side,width=id==="hq"?59:id==="restaurant"?66:44;
    if(reserveSpot(xx,yy,12)&&reserveSpot(xx-width*.39,yy,9)&&reserveSpot(xx+width*.39,yy,9))bed(c,kind,xx,yy,width);
   }
  }
 }
 const main=rows.find(f=>f.id==="hq"&&f.built);
 if(!main||Math.abs(main.x-homeX)>24)return;
 // Small worn stepping stones, not a continuous textured strip across the yard.
 const start=main.y+main.hh+11;
 for(let i=0;i<7;i++){
  const x=homeX+(i%3-1)*4,y=start+i*15,kind="plaza";
  if(!inFrame(cam,w,h,x,y,25,10)||!reserveSpot(x,y,18))continue;
  plate(c,kind,x,y,69-i*3,30,x+i,night?.35:.62-i*.043);
  boulder(c,x-10,y-1,19-hash(i)*5,7+i%2,i+90,kind);
  boulder(c,x+7,y+1,12+hash(i,82)*8,6,i+100,kind);
 }
}
W.LastShelterPlaceArt=Object.freeze({kindFor,shelter,landmarkGround,landmark,shade,industrial});
})();
