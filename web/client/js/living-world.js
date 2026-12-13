/* Original: environment-only art; never mutates map, encounter, save, or collision state. */
(()=>{
"use strict";
const W=window,STEP=174,PATCH=265;
const protect=Object.freeze([
 {id:"split-woods",left:19090,top:6000,right:21990,bottom:8380},
 {id:"oakwood-ponds",left:6800,top:4230,right:8660,bottom:6810},
 {id:"oak-glade",left:5890,top:2790,right:7610,bottom:4530}
].map(Object.freeze));
const tones={
 green:{t:[104,139,49],s:[43,77,39],flowers:[0,1,2,3,5],density:.87},
 grove:{t:[113,139,46],s:[34,72,43],flowers:[0,1,2,5],density:.73},
 rural:{t:[121,151,56],s:[64,108,44],flowers:[1,2,3,4,5],density:.79},
 wet:{t:[77,141,113],s:[31,79,75],flowers:[0,1,5],density:.54},
 dry:{t:[172,141,60],s:[94,109,48],flowers:[1,2,4],density:.42},
 stone:{t:[173,150,116],s:[70,87,79],flowers:[0,1,5],density:.33},
 town:{t:[159,130,82],s:[73,104,61],flowers:[1,3,4],density:.29},
 industry:{t:[146,124,102],s:[47,76,84],flowers:[2,4],density:.15},
 ruin:{t:[151,120,78],s:[73,92,67],flowers:[1,2,4],density:.18},
 ash:{t:[137,113,82],s:[77,80,70],flowers:[2,4],density:.07}
};
const zones=[
 ["rural",900,595,1150,965],["grove",605,1436,430,315],["grove",2440,790,520,410],
 ["rural",1830,1340,490,410],["rural",3850,4800,960,620],
 ["wet",3950,4130,1320,690],["wet",1540,2810,1130,650],["wet",23522,3225,1370,1250],
 ["wet",26450,11720,1220,780],["stone",3450,3650,680,470],
 ["stone",23010,2800,2330,1230],["stone",33160,22490,2290,1180],["stone",40850,8390,1130,810],
 ["ash",4520,5810,750,610],["ruin",2749,1551,470,340],["town",11670,5600,1550,775],
 ["ruin",25250,7150,1510,890],["industry",31390,12430,1600,1060],
 ["industry",13040,4010,530,400],["industry",9170,5380,600,370],["town",39610,25940,1090,830]
].map(Object.freeze);
const hash=(x,y,k=0)=>{let h=Math.imul((x|0)^k,0x27d4eb2d)^Math.imul((y|0)+k,0x45d9f3b);h=Math.imul(h^(h>>>15),0x85ebca6b);return((h^(h>>>13))>>>0)/4294967296;};
const clip01=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{const p=clip01(x);return p*p*(3-2*p);};
const distance=(x,y,r)=>Math.hypot(Math.max(0,r.left-x,x-r.right),Math.max(0,r.top-y,y-r.bottom));
function strength(x,y,pad=0){return smooth((Math.min(...protect.map(r=>distance(x,y,r)))-pad)/300);}
function biome(x,y){
 let pick,best=Infinity;
 for(const z of zones){const d=Math.hypot((x-z[1])/z[3],(y-z[2])/z[4]);if(d<=1&&d<best){pick=z[0];best=d;}}
 if(pick)return pick;
 if(x<4450&&y<5060)return y>1640&&x<1280?"wet":"green";
 const profile=W.LastShelterFrontier?.groundProfile?.(x,y)?.weights;
 if(!profile)return "green";
 if(profile.scree>.40)return "stone";if(profile.salt>.40||profile.dry>.57)return "dry";
 if(profile.river>.48)return "wet";if(profile.forest>.40)return "grove";
 return "green";
}
const key=(x,y)=>x+","+y,tiles=new Map(),living=new Map(),textures=new Map(),facades=new Map(),atlas={};
const source=(id)=>{if(!atlas[id]&&typeof Image!=="undefined"){const a=new Image();a.decoding="async";a.src="assets/living-world/"+id+".webp";atlas[id]=a;}return atlas[id];};
const ok=i=>i?.complete&&i.naturalWidth>0;
function surface(size){
 if(typeof OffscreenCanvas==="function")return new OffscreenCanvas(size,size);
 if(typeof document!=="undefined"&&document.createElement){const c=document.createElement("canvas");c.width=c.height=size;return c;}
 return null;
}
function paintStamp(id,variant){
 const k=id+variant;
 if(textures.has(k))return textures.get(k);
 const c=surface(128),c2=c?.getContext?.("2d");
 if(!c2)return null;
 const a=tones[id],col=variant?a.s:a.t;
 c2.scale(1,.68);c2.translate(0,30);
 for(let i=0;i<5;i++){
  const off=i?18:0,x=64+(hash(i,3)-.5)*off*2,y=64+(hash(i,7)-.5)*off*1.6,R=i?31+i*4:59;
  const g=c2.createRadialGradient(x,y,0,x,y,R);
  const rgb=col.join(",");
  g.addColorStop(0,`rgba(${rgb},${i?.10:.42})`);
  g.addColorStop(.57,`rgba(${rgb},${i?.07:.22})`);
  g.addColorStop(1,`rgba(${rgb},0)`);
  c2.fillStyle=g;c2.fillRect(x-R,y-R,2*R,2*R);
 }
 textures.set(k,c);return c;
}
function memo(m,x,y,pick){
 const k=key(x,y);if(m.has(k))return m.get(k);
 const data=pick();if(m.size>=830)m.delete(m.keys().next().value);
 m.set(k,data);return data;
}
function grid(cam,w,h,spacing,pad,cb){
 const left=Math.max(0,Math.floor((cam.x-pad)/spacing)),right=Math.ceil((cam.x+w+pad)/spacing);
 const top=Math.max(0,Math.floor((cam.y-pad)/spacing)),bottom=Math.ceil((cam.y+h+pad)/spacing);
 for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)cb(x,y);
}
const siteOn=(cam,w,h,x,y,r)=>x+r>=cam.x&&x-r<=cam.x+w&&y+r>=cam.y&&y-r<=cam.y+h;
function base(ctx,cam,w,h,night){
 ctx.save();
 let seen=0;
 grid(cam,w,h,PATCH,210,(i,j)=>{
  if(seen>=120)return;
  const d=memo(tiles,i,j,()=>{
   const x=(i+.19+hash(i,j,45)*.62)*PATCH,y=(j+.19+hash(i,j,54)*.62)*PATCH;
   const reach=145+hash(i,j,87)*118;
   return {x,y,reach,id:biome(x,y),variant:hash(i,j,99)>.64?1:0,a:strength(x,y,reach+8)};
  });
  if(!d.a||!siteOn(cam,w,h,d.x,d.y,d.reach))return;
  const im=paintStamp(d.id,d.variant);if(!im)return;
  ctx.globalAlpha=d.a*(night?.48:.88);
  ctx.drawImage(im,d.x-d.reach,d.y-d.reach,d.reach*2,d.reach*2);seen++;
 });
 ctx.restore();return seen;
}
const orchardIds=new Set(["oak","deepOak","goldOak","amberOak","pinkOak","palmSmall"]);
function treeAsset(id,x,y){
 if(!orchardIds.has(id)||strength(x,y,350)<.88)return "";
 const random=hash(Math.round(x),Math.round(y),156),kind=biome(x,y);
 if(kind==="ash"||kind==="industry"||kind==="ruin"||kind==="dry"||random<.18)return "";
 if(id==="pinkOak")return "tree-3";
 if(id==="amberOak")return "tree-4";
 if(id==="goldOak")return "tree-2";
 if(id==="palmSmall")return kind==="wet"&&random>.80?"tree-6":"";
 return kind==="wet"&&random>.58?"tree-6":(kind==="stone"||kind==="grove")&&random>.73?"tree-5":"tree-1";
}
function tree(ctx,row,cam,w,h,oldH){
 const [id,x,y,span]=row;
 if(x+span/2<cam.x||x-span/2>cam.x+w||y<cam.y||y-oldH>cam.y+h)return false;
 const file=treeAsset(id,x,y);if(!file)return false;
 const im=source(file);if(!ok(im))return false;
 const imgW=Math.min(span*1.01,oldH*(im.naturalWidth/im.naturalHeight)*1.12);
 const shade=paintStamp("grove",1);
 if(shade){ctx.save();ctx.globalAlpha*=.65;
  ctx.drawImage(shade,x-imgW*.45,y-oldH*.16,imgW*1.03,oldH*.28);ctx.restore();}
 ctx.drawImage(im,x-imgW/2,y-oldH,imgW,oldH);
 return true;
}
function facade(img,s){
 const file=s?.file;
 if(!file||strength(s.x,s.y,s.w) < .90||
    !/^(?:village-cottage-|village-barn|fishing-cabin-|stonepass-detail-|willow-detail-|lastlight-|ironworks-|meridian-)/.test(file))return img;
 if(facades.has(file)){
  const v=facades.get(file);facades.delete(file);facades.set(file,v);return v;
 }
 const c=surface(1),cx=c?.getContext?.("2d");if(!cx?.getImageData)return img;
 const size=Math.min(365/img.naturalWidth,365/img.naturalHeight,1);
 c.width=Math.max(1,Math.round(img.naturalWidth*size));c.height=Math.max(1,Math.round(img.naturalHeight*size));
 cx.drawImage(img,0,0,c.width,c.height);
 const pixels=cx.getImageData(0,0,c.width,c.height),a=pixels.data;
 const warm=/amber|veranda|timber|barn|cedar|terracotta|copper|diner|market|gable|school/.test(file);
 const cool=/green|blue|slate|lime|moss|schist|cream/.test(file);
 const old=/ironworks-|meridian-/.test(file);
 for(let i=0;i<a.length;i+=4){
  if(a[i+3]<5)continue;
  const row=Math.floor(i/4/c.width)/c.height,r=a[i],g=a[i+1],b=a[i+2],l=.27*r+.55*g+.18*b;
  const upper=(1-smooth((row-.39)/.23))*smooth((l-26)/70),
    clay=upper*(warm?.8:0)*smooth((r-b+10)/57),slate=upper*(cool?.8:0),boost=old?1.12:1.22;
  a[i]=l+(r-l)*boost+(old?2:6)+clay*32-slate*10;
  a[i+1]=l+(g-l)*boost+(old?3:6)-clay*1+slate*6;
  a[i+2]=l+(b-l)*boost+(old?5:4)-clay*10+slate*13;
 }
 cx.putImageData(pixels,0,0);
 if(facades.size>=36)facades.delete(facades.keys().next().value);
 facades.set(file,c);return c;
}
// Painted once per biome and variant. World-space cells keep the meadow stable when panning.
const grassSites=new Map(),grassArt=new Map();
const grassTones={
 green:[1,"76,115,39","98,139,56","186,194,93"],
 grove:[.94,"49,98,49","82,126,67","154,179,89"],
 rural:[1,"103,128,39","140,166,58","200,209,115"],
 wet:[.93,"37,106,62","80,145,84","156,186,111"],
 dry:[.67,"104,118,41","151,154,64","201,182,103"],
 stone:[.66,"75,109,54","114,140,80","175,184,114"],
 town:[.76,"77,109,42","113,139,62","177,183,100"],
 industry:[.58,"65,95,46","100,123,59","160,170,89"],
 ruin:[.68,"77,103,47","111,133,69","171,177,106"],
 ash:[.53,"82,95,52","111,122,72","160,160,102"]
};
function grassStamp(kind,variant){
 const k=kind+":"+variant;if(grassArt.has(k))return grassArt.get(k);
 const im=surface(112),c=im?.getContext?.("2d");if(!c)return null;
 const [,shade,leaf,tip]=grassTones[kind];
 c.save();c.translate(56,66);c.scale(1,.55);
 const ground=c.createRadialGradient(0,0,0,0,0,55);
 ground.addColorStop(0,'rgba('+leaf+',.46)');
 ground.addColorStop(.56,'rgba('+leaf+',.29)');
 ground.addColorStop(1,'rgba('+leaf+',0)');
 c.fillStyle=ground;c.fillRect(-55,-55,110,110);c.restore();
 const count=21+(variant%3)*6;
 for(let n=0;n<count;n++){
  const a=hash(n,variant,620)*6.283,r=Math.sqrt(hash(n,variant,809))*46;
  const x=56+Math.cos(a)*r,y=64+Math.sin(a)*r*.50;
  const h=5+hash(n,variant,947)*11;
  for(const d of [-1,0,1]){
   const bend=d*(3+hash(n,d,variant+33)*5)+2;
   const len=h*(d===0?1:.66);
   c.beginPath();c.moveTo(x-1.6+d,y);
   c.quadraticCurveTo(x+bend*.18,y-len*.59,x+bend,y-len);
   c.quadraticCurveTo(x+bend*.55,y-len*.52,x+1.5+d,y);
   c.closePath();c.fillStyle='rgba('+(d===0?leaf:shade)+',.77)';c.fill();
   if(d===0&&len>9){
    c.beginPath();c.moveTo(x+.3,y-len*.31);c.quadraticCurveTo(x+bend*.36,y-len*.69,x+bend,y-len);
    c.strokeStyle='rgba('+tip+',.67)';c.lineWidth=.85;c.stroke();
   }
  }
 }
 grassArt.set(k,im);return im;
}
function grass(ctx,cam,w,h,night,clear){
 let seen=0;
 // Use a sparser, larger grid at distant zoom levels without increasing work per frame.
 const wide=w*h>2500000,step=wide?100:61,cache=wide?grassSites:grassNear;
 ctx.save();
 grid(cam,w,h,step,82,(i,j)=>{
  if(seen>=790)return;
  const d=memo(cache,i,j,()=>{
   const x=(i+.19+hash(i,j,424)*.62)*step,y=(j+.18+hash(i,j,354)*.64)*step;
   const kind=biome(x,y),span=(.82+hash(i,j,67)*.43)*step*1.31;
   const alpha=strength(x,y,span*.55);
   return {x,y,kind,span,alpha,draw:alpha>0&&hash(i,j,988)<grassTones[kind][0]&&clear(x,y),
    variant:(hash(i,j,719)*6)|0};
  });
  if(!d.draw||!siteOn(cam,w,h,d.x,d.y,d.span*.57))return;
  const art=grassStamp(d.kind,d.variant);if(!art)return;
  ctx.globalAlpha=d.alpha*(night?.57:.94);
  ctx.drawImage(art,d.x-d.span/2,d.y-d.span*.60,d.span,d.span);
  seen++;
 });
 ctx.restore();return seen;
}
const grassNear=new Map();
function details(ctx,cam,w,h,now,night,reduced,clear){
 let seen=0;
 ctx.save();
 grid(cam,w,h,STEP,42,(i,j)=>{
  if(seen>=90)return;
  const p=memo(living,i,j,()=>{
   const x=(i+.12+hash(i,j,12)*.77)*STEP,y=(j+.10+hash(i,j,747)*.81)*STEP,kind=biome(x,y);
   const t=tones[kind],m=hash(i,j,97);
   return {x,y,kind,draw:m<t.density&&strength(x,y,50)>.65&&clear(x,y),span:25+hash(i,j,79)*25,n:t.flowers[(hash(i,j,23)*t.flowers.length)|0]};
  });
  if(!p.draw||!siteOn(cam,w,h,p.x,p.y,43))return;
  const im=source("flowers-"+(p.n+1));if(!ok(im))return;
  const phase=now*.77+i*.91+j*1.27,span=p.span;
  const bend=reduced?0:Math.sin(phase)*(p.kind==="wet"?1.0:1.45);
  ctx.globalAlpha=night?.68:.87;
  ctx.drawImage(im,p.x-span/2+bend,p.y-span*.70,span,span*.74);
  if((p.kind==="green"||p.kind==="rural"||p.kind==="grove")&&((i+j*13)%4===0)){
   const lean=i%2===0?1:-1,mini=span*.52;
   ctx.globalAlpha*=.81;ctx.drawImage(im,p.x+span*.52*lean-mini/2-bend*.48,p.y-mini*.29,mini,mini*.75);
  }
  seen++;
 });
 ctx.restore();return seen;
}
function particles(ctx,cam,w,h,now,night,reduced){
 if(reduced)return 0;
 let n=0;
 ctx.save();
 grid(cam,w,h,242,24,(i,j)=>{
  if(n>=30)return;
  const x=(i+.24+hash(i,j,21)*.52)*242,y=(j+.25+hash(i,j,27)*.52)*242;
  if(strength(x,y,64)<.45||!siteOn(cam,w,h,x,y,46))return;
  const type=biome(x,y),p=hash(i,j,35);
  if(p<.38||type==="ash"||type==="industry"||type==="ruin"||type==="town"||type==="stone")return;
  const t=now*(night?.47:.31)+p*7,xx=x+Math.sin(t+i)*33,yy=y-13+Math.cos(t*1.37+j)*17;
  const a=.43+.20*Math.sin(t*1.60);
  ctx.globalAlpha=night?a*.84:a*.67;ctx.fillStyle=night?"#eaf2ae":"#f5dfa1";
  ctx.beginPath();ctx.arc(xx,yy,night?1.45:.90,0,6.283);ctx.fill();n++;
 });
 ctx.restore();return n;
}
function glow(ctx,x,y,r,alpha){
 const g=ctx.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,`rgba(255,183,93,${alpha})`);
 g.addColorStop(.36,`rgba(255,181,96,${alpha*.4})`);
 g.addColorStop(1,"rgba(255,181,96,0)");
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
}
function lamp(ctx,cam,w,h,facilities,now,reduced){
 ctx.save();ctx.globalCompositeOperation="screen";
 for(const f of facilities){
  if(!["hq","restaurant","bench"].includes(f.id)||!siteOn(cam,w,h,f.x,f.y,120))continue;
  const y=f.y+f.hh+14;if(strength(f.x,y,88)<.9)continue;
  const flicker=reduced?1:.90+Math.sin(now*2.2+f.x)*.055+Math.sin(now*5.6)*.025;
  ctx.save();ctx.translate(f.x,y);ctx.scale(1,.52);
  glow(ctx,0,0,f.id==="hq"?79:61,.275*flicker);ctx.restore();
 }
 ctx.restore();
}
function preload(){for(let n=1;n<=6;n++){source("tree-"+n);source("flowers-"+n);}}
W.LastShelterLivingWorld=Object.freeze({protect,strength,biome,treeAsset,base,tree,facade,grass,details,particles,lamp,preload});
})();
