(()=>{
"use strict";
const texture=new Image();texture.src="assets/terrain/wild-grain.webp";
const roadSurface=new Image();roadSurface.src="assets/terrain/frontier/dry.webp";
const trailPatterns=new WeakMap();
const FRONT=window.LastShelterFrontier;
const ART=window.LastShelterWorldArt;
const width=FRONT?.width||4400,height=FRONT?.height||5000,oldWidth=1800,oldHeight=2000;
const zones=Object.freeze([
 {id:"orchard",name:"بستان الجنوب",label:"بستان مهجور على الطريق القديم.",x:605,y:1415,r:195,old:true},
 {id:"ridge",name:"التلال الصخرية",label:"تضاريس وعرة خلف البستان.",x:1220,y:1515,r:195,old:true},
 {id:"wet",name:"المنخفض الرطب",label:"مستنقع ضحل على طرف المنطقة الأولى.",x:920,y:1820,r:175,old:true},
 {id:"glade",name:"غابة الأرز",label:"غابة واسعة تتخلّلها ساحة مفتوحة؛ الغزلان تهرب من الاقتراب.",x:2440,y:790,r:305,color:"#687654",kind:"forest"},
 {id:"tower",name:"برج المياه",label:"برج صدئ يطل على الطريق الشرقي.",x:3565,y:1040,r:310,color:"#807450",kind:"tower"},
 {id:"depot",name:"مستودع الشحن",label:"ساحة تحميل مهجورة بين الحاويات.",x:3180,y:2210,r:340,color:"#7a6950",kind:"depot"},
 {id:"crossing",name:"معبر المستنقع",label:"جسر خشبي ضيق يصل ضفتي المياه.",x:1490,y:2730,r:285,color:"#727957",kind:"bridge"},
 {id:"quarry",name:"المحجر المهجور",label:"مصاطب حجرية واسعة. الالتفاف ممكن من الجهات المفتوحة.",x:3480,y:3660,r:370,color:"#7d705d",kind:"quarry"},
 {id:"relay",name:"محطة الإرسال",label:"هوائي قديم فوق هضبة في أقصى الجنوب.",x:1250,y:4260,r:305,color:"#6c694c",kind:"relay"}
]);
const paths=[
 [[1600,930],[1860,895],[2140,884],[2440,934],[2820,820],[3170,890],[3565,1150],[3890,1490],[3870,2010],[3430,2250],[3180,2395],[2990,2710],[3070,3160],[3480,3840],[2980,4030],[2420,4220],[1770,4190],[1250,4400]],
 [[880,1920],[987,2130],[1180,2340],[1460,2550],[1490,2730],[1520,3005],[1680,3380],[1580,3780],[1250,4400]],
 [[1520,3005],[1930,3110],[2440,2970],[2990,2710]]
];
const ponds=[
 [[811,2672],[1011,2588],[1203,2571],[1372,2604],[1492,2620],[1651,2607],[1841,2633],[2060,2742],[2193,2880],[2020,2947],[1845,2882],[1656,2828],[1489,2845],[1291,2809],[1100,2827],[912,2791]],
 [[1990,3670],[2110,3550],[2310,3511],[2510,3530],[2670,3650],[2600,3810],[2410,3870],[2190,3840],[2060,3760]]
];
const structures=[
 {type:"tower",x:3565,y:1040,w:156,h:208,hw:50,hh:38},
 {type:"depot",x:3180,y:2240,w:295,h:170,hw:141,hh:47},
 {type:"crate",x:3007,y:2300,w:109,h:61,hw:51,hh:22,tone:"#85634f"},
 {type:"crate",x:3398,y:2180,w:138,h:75,hw:66,hh:25,tone:"#697f70"},
 {type:"crate",x:3440,y:2350,w:106,h:60,hw:50,hh:22,tone:"#876643"},
 {type:"quarry",x:3480,y:3670,w:470,h:290,hw:197,hh:51},
 {type:"relay",x:1250,y:4275,w:217,h:245,hw:88,hh:43},
 {type:"crate",x:1440,y:4345,w:118,h:72,hw:55,hh:25,tone:"#77725a"}
];
const solids=structures.map(s=>({x:s.x,y:s.y-18,hw:s.hw,hh:s.hh}));
const waterBands=[ [950,2732,60,28],[1070,2720,65,56],[1190,2710,60,71],[1305,2716,61,64],[1396,2732,43,50],[1581,2726,43,54],[1680,2728,61,57],[1810,2750,69,55],[1940,2785,64,43],[2040,2830,46,34],
 [2140,3694,75,48],[2260,3687,69,87],[2400,3695,79,99],[2522,3704,61,69] ];
for(const [x,y,hw,hh] of waterBands)solids.push({x,y,hw,hh});
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const rnd=rng(568725);
const decor=[],props=[];
for(const z of zones.filter(z=>!z.old)){
 const rocky=z.kind==="quarry"||z.kind==="relay"||z.kind==="depot";
 for(let i=0;i<48;i++){
  const t=rnd()*Math.PI*2,d=(.56+rnd()*.9)*z.r,x=Math.round(z.x+Math.cos(t)*d),y=Math.round(z.y+Math.sin(t)*d);
  if(x<85||x>width-85||y<85||y>height-85||(x<oldWidth+65&&y<oldHeight+65))continue;
  const w=Math.round(62+rnd()*72),type=(rocky?["gravelA","pebbles","grassB","mossPieces","cracks"]:["grassA","grassB","moss","flowers","sprigsA"])[i%5];
  decor.push([type,x,y,w]);
  if(i%3!==0||Math.abs(x-1490)<126&&Math.abs(y-2730)<330||rocky&&Math.abs(y-z.y-125)<62)continue;
  const obj=(rocky?["roundRock","rockLine","flatRock"]:["oak","deepOak","goldOak"])[i/3%3|0];
  const pw=rocky?62+rnd()*75:125+rnd()*62;
  if(!structures.some(s=>Math.abs(s.x-x)<s.hw+100&&Math.abs(s.y-y)<s.hh+110))props.push([obj,x,y,pw,15,12]);
 }
}
const deerSpawns=[{x:2380,y:820},{x:2498,y:880},{x:2650,y:1005},{x:1376,y:3100},{x:1560,y:3205}];
const caches=[["explorer-depot","metal-crate",3190,2440,{scrap:7,parts:1}],["explorer-relay","wood-crate",1300,4470,{wood:8,wire:1}]];
function path(ctx,points,close=false){
 ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(close)ctx.closePath();
}
const chip=(v,a,b)=>Math.max(a,Math.min(b,v));
function inView(x,y,r,cam,vw,vh){return x+r>cam.x&&y+r>cam.y&&x-r<cam.x+vw&&y-r<cam.y+vh}
const rectangles=(x,y,w,h,ctx)=>ctx.fillRect(x,y,w,h);
function trail(ctx,points,offset=0){
 ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]+offset);
 for(let i=1;i<points.length-1;i++){
  const [x,y]=points[i],a=points[i-1],b=points[i+1];
  // Long routes ease around corners. The short approach points remain on the bridge.
  const approach=(v)=>Math.min(.24,54/Math.hypot(v[0]-x,v[1]-y)),t=approach(a),u=approach(b);
  ctx.lineTo(x+(a[0]-x)*t,y+(a[1]-y)*t+offset);
  ctx.quadraticCurveTo(x,y+offset,x+(b[0]-x)*u,y+(b[1]-y)*u+offset);
 }
 const last=points.at(-1);ctx.lineTo(last[0],last[1]+offset);
}
function drawGround(ctx,cam,vw,vh){
 if(cam.x+vw<=oldWidth-110&&cam.y+vh<=oldHeight-110)return;
 ctx.save();
 ctx.fillStyle="#60644a";ctx.fillRect(cam.x,cam.y,vw,vh);
 const landscape=window.LastShelterLandscape;
 for(const z of zones)if(!z.old&&inView(z.x,z.y,z.r*1.5,cam,vw,vh)){
  if(landscape?.biome(ctx,z))continue;
  const gr=ctx.createRadialGradient(z.x,z.y,35,z.x,z.y,z.r*1.38);
  gr.addColorStop(0,z.color);gr.addColorStop(.58,z.color+"a8");gr.addColorStop(1,z.color+"00");
  ctx.fillStyle=gr;ctx.fillRect(z.x-z.r*1.4,z.y-z.r*1.4,z.r*2.8,z.r*2.8);
 }
 if(texture.complete&&texture.naturalWidth){
  // Texture samples repeat in world coordinates, not in camera coordinates.
  const tile=256;
  for(let y=Math.floor(cam.y/tile)*tile;y<cam.y+vh;y+=tile)
   for(let x=Math.floor(cam.x/tile)*tile;x<cam.x+vw;x+=tile)
    ctx.drawImage(texture,x,y,tile,tile);
 }
 ctx.lineJoin="round";ctx.lineCap="round";
 let surface=trailPatterns.get(ctx);
 if(!surface&&roadSurface.complete&&roadSurface.naturalWidth&&typeof ctx.createPattern==="function"){
  surface=ctx.createPattern(roadSurface,"repeat");if(surface)trailPatterns.set(ctx,surface);
 }
 for(const points of paths){
  if(surface){
   // Painted material follows the old bends as a moving-free world-space stroke.
   for(const [color,w] of [["#93815318",74],["#a28c5732",62],["#9175464d",53]]){
    trail(ctx,points);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
   }
   ctx.save();ctx.globalAlpha=.76;trail(ctx,points);ctx.strokeStyle=surface;ctx.lineWidth=44;ctx.stroke();ctx.restore();
   continue;
  }
  for(const [color,w] of [["#93815338",72],["#a8915d42",55],["#ab905b4a",40],["#8b724e58",25]]){
   trail(ctx,points);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  for(const offset of [-8,8]){
   trail(ctx,points,offset);ctx.lineWidth=2.7;ctx.strokeStyle="#cfb58028";ctx.stroke();
  }
 }
 if(!landscape?.wetland(ctx,ponds,cam,vw,vh)){
  for(const points of ponds){path(ctx,points,true);ctx.fillStyle="#4a6250";ctx.fill();}
 }
 // The bridge is ground-level; collision bands leave its entire deck walkable.
 if(inView(1490,2730,208,cam,vw,vh)&&!ART?.rect(ctx,"marsh-bridge",1490,2733,94,299)){
  ctx.fillStyle="#2529276b";rectangles(1449,2595,98,289,ctx);
  for(let i=0;i<27;i++){
   ctx.fillStyle=["#8e7351","#7b644a","#a37e54"][i%3];rectangles(1450,2590+i*10.5,80,10,ctx);
   ctx.fillStyle="#c7a77380";rectangles(1452,2590+i*10.5,76,1,ctx);
  }
  ctx.fillStyle="#584934";rectangles(1451,2588,5,289,ctx);rectangles(1524,2588,5,289,ctx);
 }
 FRONT?.ground(ctx,cam,vw,vh);
 ctx.restore();
}
function poly(ctx,points,fill){path(ctx,points,true);ctx.fillStyle=fill;ctx.fill()}
function box(ctx,x,y,w,h,side,roof,depth){
 ctx.fillStyle=side;ctx.fillRect(x,y-depth,w,depth);
 ctx.fillStyle=roof;ctx.fillRect(x,y-h-depth,w,h);
 ctx.fillStyle="#fee0a54b";ctx.fillRect(x,y-h-depth,w,3);
 ctx.fillStyle="#19222056";ctx.fillRect(x+w-4,y-h-depth,4,h+depth);
}
function drawable(ctx,s){
 const {w,h,type}=s,x=-w/2,y=0;
 ctx.fillStyle="#24291c66";ctx.beginPath();ctx.ellipse(20,9,w*.51,30,0,0,Math.PI*2);ctx.fill();
 if(type==="tower"){
  ctx.lineWidth=9;
  for(const sx of [-1,1]){
   path(ctx,[[sx*50,-1],[sx*38,-118]]);ctx.strokeStyle="#514b3c";ctx.stroke();
   path(ctx,[[sx*43,-50],[-sx*46,-103]]);ctx.lineWidth=5;ctx.strokeStyle="#695c44";ctx.stroke();
  }
  box(ctx,x,-83,w,65,"#635541","#9c855c",19);
  ctx.fillStyle="#776244";ctx.beginPath();ctx.ellipse(0,-168,76,32,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="#a58d64";ctx.beginPath();ctx.ellipse(-4,-174,70,26,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle="#5c503b";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(-4,-174,48,18,0,0,Math.PI*2);ctx.stroke();
 }else if(type==="depot"||type==="crate"){
  const roof=type==="depot"?"#7f7663":s.tone;
  box(ctx,x,0,w,h*.66,"#514a39",roof,h*.24);
  ctx.fillStyle="#303a38";for(let i=0;i<(type==="depot"?4:1);i++)ctx.fillRect(x+16+i*(w-20)/4,-h*.19,(type==="depot"?w*.18:w-29),h*.17);
  for(let i=0;i<w-9;i+=9){ctx.fillStyle=i%18?"#f5d6a53c":"#28332d64";ctx.fillRect(x+i,-h*.87,2,h*.61)}
  if(type==="depot"){box(ctx,x+25,-h*.47,w*.22,h*.19,"#4d4434","#b49f73",11);box(ctx,x+w*.63,-h*.49,w*.18,h*.16,"#4d4434","#9d987c",9)}
 }else if(type==="quarry"){
  const bands=[["#514b40",1,0],["#957d60",.94,15],["#6d6053",.84,33],["#a19178",.76,48],["#786755",.64,68],["#988367",.50,88]];
  for(let n=0;n<bands.length;n++){
   const [tone,m,step]=bands[n],b=w*m/2,r=rng(50718+n*8341);
   const p=[[-b,-13-step],[-b*.86,-h*.48-step],[-b*.42,-h*.67-step],[b*.29,-h*.65-step],[b*.87,-h*.39-step],[b,-11-step],[b*.58,8-step],[b*.26,17-step],[-b*.35,14-step],[-b*.62,8-step]];
   const rock=[];
   for(let j=0;j<p.length;j++){
    const [x,y]=p[j],q=p[(j+1)%p.length];
    rock.push([x,y]);for(const f of [.28,.58,.81])rock.push([x+(q[0]-x)*f+(r()-.5)*8,y+(q[1]-y)*f+(r()-.5)*11]);
   }
   poly(ctx,rock,tone);
   ctx.save();path(ctx,rock,true);ctx.clip();
   for(let k=0;k<155;k++){
    const xx=-b+r()*2*b,yy=-h*.72-step+r()*(h*.72+22),l=2+r()*13;
    ctx.fillStyle=k%2?"#dfbf8447":"#332c2450";
    ctx.fillRect(xx,yy,l,.6+r()*2);
   }
   for(let k=0;k<8;k++){
    const xx=-b+r()*2*b,yy=-(r()*.62+.05)*h-step,l=8+r()*26;path(ctx,[[xx,yy],[xx+l*.2,yy-5],[xx+l*.55,yy-2],[xx+l,yy-12]]);
    ctx.strokeStyle=k%2?"#332d265f":"#d4b9925c";ctx.lineWidth=1.2;ctx.stroke();
   }
   ctx.restore();
  }
 }else if(type==="relay"){
  box(ctx,x,0,w,h*.27,"#625840","#9e9271",27);
  ctx.fillStyle="#313d35";ctx.fillRect(x+45,-24,31,24);ctx.fillRect(x+141,-21,28,12);
  for(const sx of [-1,1]){path(ctx,[[sx*39,-68],[0,-224]]);ctx.lineWidth=5;ctx.strokeStyle="#464e47";ctx.stroke()}
  for(let i=0;i<8;i++){const b=33-4*i,y=-79-17*i;path(ctx,[[-b,y],[b,y],[-b+4,y-17]]);ctx.lineWidth=2;ctx.strokeStyle="#c5b99d";ctx.stroke()}
  path(ctx,[[-48,-215],[49,-215]]);ctx.lineWidth=4;ctx.strokeStyle="#a8a38b";ctx.stroke();
  ctx.fillStyle="#d7a977";ctx.beginPath();ctx.arc(0,-224,4,0,Math.PI*2);ctx.fill();
 }
}
const structureCache=new WeakMap();
const artByStructure={tower:"water-tower",depot:"freight-depot",quarry:"quarry",relay:"relay"};
function structureArt(s){
 return artByStructure[s.type]||(s.type==="crate"?(s.tone==="#697f70"||s.tone==="#77725a"?"shipping-olive":"shipping-rust"):null);
}
function drawStructure(ctx,s,cam,vw,vh){
 if(!inView(s.x,s.y,Math.max(s.w,s.h)+35,cam,vw,vh))return;
 const id=structureArt(s);
 if(id&&ART?.prop(ctx,id,s.x,s.y+7,s.w,{maxHeight:s.h+28}))return;
 if(s.type==="quarry"&&typeof OffscreenCanvas==="function"){
  let paint=structureCache.get(s);
  if(!paint){
   paint=new OffscreenCanvas(s.w+90,s.h+96);const c=paint.getContext("2d");c.translate(paint.width/2,s.h+38);
   drawable(c,s);structureCache.set(s,paint);
  }
  ctx.drawImage(paint,s.x-paint.width/2,s.y-s.h-38);return;
 }
 ctx.save();ctx.translate(s.x,s.y);drawable(ctx,s);ctx.restore();
}
function mapView(player,seen,marker){
 const mapW=seen.includes("fishing-village")?269:220;
 const scale=.05,pts=coords=>coords.map(([x,y])=>`${x*scale},${y*scale}`).join(" ");
 const circle=(x,y,r,cls)=>`<circle cx="${(x*scale).toFixed(1)}" cy="${(y*scale).toFixed(1)}" r="${r}" class="${cls}"/>`;
 return `<svg class="expedition-map" viewBox="0 0 ${mapW} 250" role="img" aria-label="خريطة العالم وموقع اللاعب">
 <rect width="${mapW}" height="250" rx="6" class="map-field"/><rect width="90" height="100" class="map-core"/>
 <defs><pattern id="atlas-paper" width="9" height="7" patternUnits="userSpaceOnUse"><path d="M1 2h1m3 3h2M7 1h.7" fill="none" stroke="#fee5b2" stroke-opacity=".12" stroke-width=".6"/><path d="M1 5h1m3-4h.7" fill="none" stroke="#182b23" stroke-opacity=".22" stroke-width=".7"/></pattern></defs><rect x="1" y="1" width="${mapW-2}" height="${250-2}" rx="5" class="atlas-paper"/>
 ${ponds.map(p=>`<polygon points="${pts(p)}" class="map-water"/>`).join("")}
 ${window.LastShelterLandmarks?.lakeOnMap?.(scale,seen)??""}
 ${paths.map(p=>`<polyline points="${pts(p)}" class="map-path"/>`).join("")}
 <rect x="34" y="20" width="22" height="20" rx="2" class="map-home"/>
 ${zones.map(z=>circle(z.x,z.y,seen.includes(z.id)?3:2,seen.includes(z.id)?"map-seen":"map-hidden")).join("")}
 ${marker?circle(marker.x,marker.y,6,"map-target"):""}
 ${circle(chip(player.x,0,width),chip(player.y,0,height),3,"map-player")}<g transform="translate(${mapW-15} 17)" aria-hidden="true"><text y="-3" class="atlas-north">N</text><path d="M0 12V1l-3 5M0 1l3 5" class="atlas-scale"/></g></svg>`;
}
window.LastShelterWorld=Object.freeze({width,height,oldWidth,oldHeight,zones,paths:Object.freeze(paths),structures,solids,props,decor,deerSpawns,caches,drawGround,drawStructure,mapView});
})();
