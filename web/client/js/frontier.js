(()=>{
"use strict";
const width=41600,height=27500,previousWidth=4400,previousHeight=5000,STEP=620,BAND=220,GROUND_RES=.65;
const areas=Object.freeze([
 {id:"old-road-entry",name:"مدخل الطريق القديم",label:"بداية الإسفلت المتشقق بعد طريق برج المياه.",x:4470,y:1670,r:265,terrain:"meadow"},
 {id:"oaks",name:"فسحة السنديان",label:"فسحة خضراء بين أشجار السنديان.",x:6750,y:3660,r:680,terrain:"forest"},
 {id:"dry-river",name:"مجرى النهر الجاف",label:"انخفض الماء، وبقي الحصى والرمل على قاعه.",x:5790,y:8140,r:700,terrain:"river"},
 {id:"thorn-plain",name:"سهل الشوك",label:"ممرات مفتوحة بين حزام من الشجيرات.",x:11110,y:4630,r:820,terrain:"meadow"},
 {id:"yellow-field",name:"الحقول الصفراء",label:"عشب يابس وبقايا أرض مزروعة.",x:16200,y:10130,r:960,terrain:"dry"},
 {id:"split-woods",name:"غابة المسارين",label:"مساران ترابيان يلتقيان بين الأشجار.",x:20550,y:7120,r:790,terrain:"forest"},
 {id:"wind-basin",name:"منخفض الريح",label:"أرض مفتوحة تتراكم فيها الحصى بين أعشاب قصيرة.",x:27100,y:11130,r:1050,terrain:"river"},
 {id:"salt-edge",name:"حافة السبخة",label:"أرض فاتحة متشققة في الجنوب الشرقي.",x:34800,y:14980,r:950,terrain:"salt"},
 {id:"scrub-south",name:"أحراش الجنوب",label:"شريط طويل من الشجيرات والأشجار المنخفضة.",x:18750,y:23000,r:1120,terrain:"scrub"},
 {id:"bottom-fields",name:"سهول الجنوب البعيد",label:"سهول رملية على طريق العودة من الجنوب.",x:7660,y:23700,r:1180,terrain:"dry"},
 {id:"wooded-south",name:"أجمة الوادي",label:"أشجار متقاربة وسط أرض ناعمة.",x:28740,y:22120,r:980,terrain:"forest"},
 {id:"road-end",name:"نهاية الطريق القديم",label:"هنا ينتهي الإسفلت ويبدأ درب القرية الجبلية.",x:39840,y:8710,r:320,terrain:"dry"}
]);
const reserves=Object.freeze([
 {id:"mountain-village-reserve",type:"mountain",x:40920,y:8240,w:1450,h:1390},
 {id:"fuel-stop",name:"محطة الوقود القديمة",label:"موقع محجوز. المحطة ستظهر بعد إضافة صورتها.",type:"station",x:13040,y:3800,w:660,h:460},
 {id:"warehouse-west",name:"المخزن الغربي القديم",label:"موقع محجوز بانتظار صورة المخزن.",type:"warehouse",x:9140,y:5370,w:600,h:440},
 {id:"warehouse-east",name:"ساحة المخازن الشرقية",label:"موقع محجوز بانتظار صور المخازن.",type:"warehouse",x:30400,y:11640,w:1000,h:650},
 {id:"mountains-north",name:"جبال الشمال البعيد",label:"سلسلة صخرية على أطراف المسار الجبلي.",type:"mountain",x:22900,y:2590,w:3000,h:1300},
 {id:"mountains-south",name:"جبال الجنوب البعيد",label:"سلسلة صخرية على أطراف المسار الجبلي.",type:"mountain",x:33170,y:22440,w:2800,h:1700},
 {id:"abandoned-cars",name:"قطاع السيارات المتوقفة",label:"محجوز على الطريق قرب نهايته. لا توجد سيارات بعد.",type:"cars",x:37460,y:8430,w:2000,h:650}
]);
const highway=Object.freeze([[3890,1490],[4360,1630],[5070,2070],[6140,2370],[7480,2210],[8980,2850],[10060,3610],[11470,3800],[12820,4160],[14280,4510],[16100,5310],[18100,5980],[20160,6090],[21940,5250],[24120,5170],[26340,6270],[28000,6730],[29720,6380],[31220,6900],[32900,7920],[35210,8650],[36860,8500],[38230,8530],[39340,8780],[39942,8710]]);
const carSpaces=Object.freeze([36890,37040,37215,37565,37810,38150,38430,38815].map((x,i)=>{
 const j=highway.findIndex(([p])=>p>=x),a=highway[j-1],b=highway[j],dx=b[0]-a[0],dy=b[1]-a[1];
 return Object.freeze({id:"old-car-"+(i+1),x,y:a[1]+(x-a[0])*dy/dx+[24,-26,20,-28,-18,27,22,-25][i],angle:Math.atan2(dy,dx)+(i%3-1)*.19});
}));
const trails=Object.freeze([
 [[1520,4870],[2860,5860],[4700,7240],[5790,8140],[7400,9270],[9770,10020],[13320,10900],[16200,10130],[18800,9400],[20550,7120],[20220,6070]],
 [[20550,7120],[20860,7305],[21165,7090],[21305,6770],[21045,6480],[20705,6490],[20480,6740]],
 [[6140,2370],[6690,3080],[6750,3660],[7820,4440],[9140,5370],[11110,4630],[11470,3800]],
 [[12820,4160],[12950,4140],[13140,3970],[13310,3900]],
 [[21940,5250],[22230,4590],[22680,3810],[23010,2885]],
 [[16100,5310],[15500,7610],[16200,10130],[15100,12270],[12930,14290],[10100,16800],[9230,19700],[7660,23700]],
 [[28000,6730],[27440,9130],[27100,11130],[30400,11640],[32500,13340],[34800,14980],[35580,17150],[34400,19180],[34550,22090],[34535,22390],[34260,22610],[33820,22657],[33360,22635]],
 [[7660,23700],[10070,22400],[13260,21780],[16130,22200],[18750,23000],[22620,22580],[25680,22370],[28740,22120],[31120,22630],[32170,22697],[32725,22710],[33090,22708],[33360,22635]],
 [[18750,23000],[20040,19520],[20170,16460],[20700,13420],[23100,11310],[27100,11130]],
 [[35210,8650],[34750,10870],[34800,14980]],
 [[39942,8710],[40360,8710],[40520,8710],[40520,8400],[41290,8400]]
]);
const caches=[
 ["far-oaks","wood-crate",6792,3696,{wood:7,cloth:1}],
 ["far-river","metal-crate",5852,8210,{scrap:5,parts:1}],
 ["far-wind","metal-crate",27190,11170,{scrap:7,wire:1}],
 ["iron-passenger-locker","metal-crate",32219,11712,{scrap:3,parts:1}],
 ["meridian-aid-crate","locker",26185,7131,{med:1,cloth:2}],
 ["far-scrub","wood-crate",18790,23036,{wood:8,cloth:1}]
];
const fixedCampCache=Object.freeze(["split-woods-camp-cache","wood-crate",20740,6887,{cloth:2,wood:3}]);
const rgb={
 meadow:[99,108,70], forest:[73,87,56], river:[132,118,86], dry:[137,124,81], salt:[156,140,110], scrub:[90,92,61]
};
const vegetation={
 meadow:[["grassA","grassB","sprigsA","flowers","sand"],["oak","goldOak","yellowBush"]],
 forest:[["moss","grassA","grassB","sprigsA","mossPieces"],["oak","deepOak","goldOak","amberOak"]],
 river:[["pebbles","gravelA","gravelB","sand","cracks"],["roundRock","flatRock","doubleRock"]],
 dry:[["sand","dirt","sprigsD","grassB","pebbles"],["amberOak","yellowBush","stump"]],
 salt:[["cracks","sand","gravelA","dirt","gravelC"],["flatRock","rockLine","whiteBush"]],
 scrub:[["grassA","sprigsB","sprigsC","mossPieces","fieldPieces"],["whiteBush","limeBush","goldOak"]]
};
const hash=(x,y,n=0)=>{let a=Math.imul(x,0x45d9f3b)^Math.imul(y,0x6c50b47c)^n;a=Math.imul(a^(a>>>13),0x27d4eb2d);return ((a^(a>>>15))>>>0)/4294967296};
function rng(n){return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const rgba=(a,alpha=1)=>`rgba(${a[0]|0},${a[1]|0},${a[2]|0},${alpha})`;
function noise(x,y,scale,seed){
 const px=x/scale,py=y/scale,a=Math.floor(px),b=Math.floor(py),tx=smooth(px-a),ty=smooth(py-b);
 return lerp(lerp(hash(a,b,seed),hash(a+1,b,seed),tx),lerp(hash(a,b+1,seed),hash(a+1,b+1,seed),tx),ty);
}
const oldDistance=(x,y)=>Math.max(x-previousWidth,y-previousHeight);
function colors(x,y){
 const v=noise(x,y,3800,2731),t=noise(x,y,9200,1563);
 let p=v<.31?"forest":t>.69?"dry":v>.69?"scrub":"meadow";
 let best=0,zone=null;
 for(const z of areas){
  const k=1-Math.hypot(z.x-x,z.y-y)/(z.r*1.65);
  if(k>best){best=k;zone=z;}
 }
 const alpha=smooth(oldDistance(x,y)/BAND),j=(noise(x,y,170,5139)-.5)*12+(noise(x,y,1090,1117)-.5)*23;
 const forest=smooth((.46-v)/.24),dry=smooth((t-.3)/.61),scrub=smooth((v-.58)/.32);
 const tone=rgb.meadow.map((g,i)=>{
  let c=lerp(lerp(lerp(g,rgb.forest[i],forest*.85),rgb.dry[i],dry*.8),rgb.scrub[i],scrub*.7);
  if(zone)c=lerp(c,rgb[zone.terrain][i],smooth(best)*.92);
  return lerp([96,100,74][i],c+j,alpha);
 });
 return {p:zone&&best>.20?zone.terrain:p,tone};
}
// Paint uses a continuous world-space palette, without changing decoration or collision placement.
const surfaces=["meadow","forest","dry","river","salt","scrub","scree"];
const pigment={
 meadow:[106,111,70], forest:[65,78,49], dry:[147,123,75],
 river:[136,121,96], salt:[177,158,124], scrub:[90,92,55], scree:[114,110,96]
};
const materials=Object.fromEntries([...surfaces,"asphalt"].map(id=>{
 const img=new Image(); img.decoding="async";return [id,img];
}));
let materialRevision=0,requested=false,materialsReady=false;
function requestMaterials(){
 if(requested)return;
 requested=true;
 let remaining=Object.keys(materials).length;
 const settled=()=>{if(--remaining===0){materialsReady=true;materialRevision++;}};
 for(const [id,img] of Object.entries(materials)){
  img.onload=img.onerror=settled;
  img.src=`assets/terrain/frontier/${id}.webp`;
 }
}
function groundProfile(x,y){
 const px=x+(noise(x,y,1280,1932)-.5)*285,py=y+(noise(x,y,1390,4928)-.5)*285;
 const vegetation=noise(px,py,2850,2731)*.77+noise(px,py,1080,152)*.23;
 const arid=noise(px,py,8750,1563);
 let weights={meadow:1,forest:0,dry:0,river:0,salt:0,scrub:0,scree:0};
 function mix(material,amount){
  if(amount<=0)return;
  for(const id of surfaces)weights[id]*=(1-amount);
  weights[material]+=amount;
 }
 mix("forest",smooth((.48-vegetation)/.24)*.92);
 mix("scrub",smooth((vegetation-.52)/.36)*.81);
 mix("dry",smooth((arid-.46)/.40)*.82);
 for(const z of areas){
  const dist=Math.hypot((px-z.x)/1.20,(py-z.y)/.84)/z.r;
  mix(z.terrain,smooth((1.68-dist)/1.05)*.99);
 }
 for(const z of reserves){
  if(z.type==="cars")continue;
  const mountain=z.type==="mountain",rx=z.w*(mountain?.65:.57),ry=z.h*(mountain?.82:.61);
  const dx=(px-z.x)/rx,dy=(py-z.y)/ry;
  mix(mountain?"scree":"river",smooth((1.14-Math.hypot(dx,dy))/.52)*(mountain?.94:.85));
 }
 const grain=(noise(x,y,410,95235)-.5)*17+(noise(x,y,126,18572)-.5)*9+(noise(x,y,54,722)-.5)*4;
 const tone=[0,1,2].map(i=>surfaces.reduce((value,id)=>value+weights[id]*pigment[id][i],grain));
 return {weights,tone};
}
function sampleCurve(points){
 const out=[];
 for(let i=0;i<points.length-1;i++){
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(i+2,points.length-1)];
  const n=Math.max(2,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/46));
  for(let k=0;k<n;k++){
   const t=k/n,t2=t*t,t3=t2*t;
   out.push([0,1].map(j=>.5*((2*b[j])+(-a[j]+c[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(-a[j]+3*b[j]-3*c[j]+d[j])*t3)));
  }
 }
 out.push(points.at(-1));return out;
}
const dryBed=[[3820,11020],[4330,10100],[4740,9290],[5290,8760],[5790,8140],[6230,7680],[6980,7460],[7980,7020],[8630,6370]];
const roadPoints=sampleCurve(highway),trailPoints=trails.map(sampleCurve);
const coordinate=(x,y)=>`${x}:${y}`;
const segmentGrid=new Map();
let pathId=0;
function insertSegments(points,isRoad,isBed=false){
 const path=pathId++;
 for(let i=0;i<points.length-1;i++){
  const a=points[i],b=points[i+1],pad=isBed?165:isRoad?155:(Math.max(a[0],b[0])>19400&&Math.min(a[0],b[0])<21610&&Math.max(a[1],b[1])>6300&&Math.min(a[1],b[1])<8120?170:70);
  const s={a,b,isRoad,isBed,i,path};
  for(let j=Math.floor((Math.min(a[1],b[1])-pad)/STEP);j<=Math.floor((Math.max(a[1],b[1])+pad)/STEP);j++)
   for(let k=Math.floor((Math.min(a[0],b[0])-pad)/STEP);k<=Math.floor((Math.max(a[0],b[0])+pad)/STEP);k++){
    const name=coordinate(k,j);if(!segmentGrid.has(name))segmentGrid.set(name,[]);
    segmentGrid.get(name).push(s);
   }
 }
}
insertSegments(roadPoints,true);for(const t of trailPoints)insertSegments(t,false);insertSegments(sampleCurve(dryBed),false,true);
function distanceTo(s,x,y){
 const [a,b]=[s.a,s.b],dx=b[0]-a[0],dy=b[1]-a[1],t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy));
 return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy);
}
function surfaceAt(x,y,max=62){
 const bits=segmentGrid.get(coordinate(Math.floor(x/STEP),Math.floor(y/STEP)))||[];
 return bits.some(s=>s.isRoad&&distanceTo(s,x,y)<max);
}
function clearOfTravel(x,y,gap){
 const bits=segmentGrid.get(coordinate(Math.floor(x/STEP),Math.floor(y/STEP)))||[];
 return !bits.some(s=>distanceTo(s,x,y)<(s.isRoad?119:gap));
}
function reservedAt(x,y,pad=0){
 return reserves.some(s=>s.type!=="cars"&&Math.abs(x-s.x)<s.w/2+pad&&Math.abs(y-s.y)<s.h/2+pad);
}
const cache=new Map();
const makeCanvas=typeof OffscreenCanvas==="function"?((w,h)=>new OffscreenCanvas(w,h)):typeof document!=="undefined"&&document.createElement?((w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h})):null;
function chunk(cx,cy){
 const key=coordinate(cx,cy);
 if(cache.has(key)){
  const a=cache.get(key);cache.delete(key);cache.set(key,a);return a;
 }
 const X=cx*STEP,Y=cy*STEP;
 const seg=segmentGrid.get(key)||[];
 const out={X,Y,props:[],decor:[],seg,paper:null};
 const seq=rng((hash(cx,cy,13407)*4294967296)>>>0);
 for(let i=0;i<45;i++){
  const x=X+seq()*STEP,y=Y+seq()*STEP;
  if(x<26||y<26||x>width-26||y>height-26||oldDistance(x,y)<100||reservedAt(x,y,80))continue;
  const path=seg.find(s=>distanceTo(s,x,y)<(s.isRoad?69:s.isBed?36:37));
  if(path)continue;
  const {p}=colors(x,y),[floor,objects]=vegetation[p],r=seq();
  const nearCache=caches.some(([, ,px,py])=>Math.hypot(x-px,y-py)<95);
  if(i<14&&!nearCache&&r<(p==="forest"?.9:p==="salt"?.31:.58)){
   const k=objects[Math.floor(seq()*objects.length)],span=seq(),w=k==="stump"?26+span*17:k.endsWith("Bush")?39+span*34:78+span*(p==="forest"?92:70);
   const pineTrail=x>19400&&x<21610&&y>6300&&y<8120&&seg.some(s=>!s.isRoad&&!s.isBed&&distanceTo(s,x,y)<138);
   if(!pineTrail&&!surfaceAt(x,y,108)&&!surfaceAt(x,y-w*.46,112))out.props.push([k,x,y,w,12,10]);
  }else if(r>.12)out.decor.push([floor[Math.floor(seq()*floor.length)],x,y,30+seq()*100]);
 }
 // Shallow scree textures keep reserved mountain meadows from reading as a flat cutout.
 const alpine=reserves.find(r=>r.type==="mountain"&&Math.abs(X+STEP/2-r.x)<r.w/2+STEP/2&&Math.abs(Y+STEP/2-r.y)<r.h/2+STEP/2);
 if(alpine){
  const detail=rng((hash(cx,cy,94753)*4294967296)>>>0),surfaces=["pebbles","gravelA","gravelB","grassB","sand"];
  for(let n=0;n<27;n++){
   const x=X+detail()*STEP,y=Y+detail()*STEP,k=surfaces[Math.floor(detail()*surfaces.length)],w=37+detail()*70;
   if(Math.abs(x-alpine.x)>=alpine.w/2||Math.abs(y-alpine.y)>=alpine.h/2||seg.some(s=>distanceTo(s,x,y)<51))continue;
   out.decor.push([k,x,y,w]);
  }
 }
 cache.set(key,out);if(cache.size>42)cache.delete(cache.keys().next().value);return out;
}
function chunks(x,y,w,h,pad=0){
 const out=[];
 for(let cy=Math.max(0,Math.floor((y-pad)/STEP));cy<=Math.min(Math.floor(height/STEP),Math.floor((y+h+pad)/STEP));cy++)
  for(let cx=Math.max(0,Math.floor((x-pad)/STEP));cx<=Math.min(Math.floor(width/STEP),Math.floor((x+w+pad)/STEP));cx++){
   if((cx+1)*STEP<previousWidth-8&&(cy+1)*STEP<previousHeight-8&&!segmentGrid.has(coordinate(cx,cy)))continue;
   out.push(chunk(cx,cy));
  }
 return out;
}
function visible(kind,x,y,w,h,pad=0){return chunks(x,y,w,h,pad).flatMap(a=>a[kind]);}
function stroke(c,a,b,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
}
function ribbons(c,segments,width,color,offset=0){
 if(!segments.length)return;
 c.beginPath();
 let previous=null;
 for(const s of segments){
  const {a,b}=s,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
  const ox=-dy/l*offset,oy=dx/l*offset;
  if(!previous||s.path!==previous.path||s.i!==previous.i+1)c.moveTo(a[0]+ox,a[1]+oy);
  c.lineTo(b[0]+ox,b[1]+oy);previous=s;
 }
 c.lineCap=c.lineJoin="round";c.lineWidth=width;c.strokeStyle=color;c.stroke();
}
function material(c,id){
 if(!materialsReady)return null;
 const im=materials[id];
 return im?.complete&&im.naturalWidth&&typeof c.createPattern==="function"?c.createPattern(im,"repeat"):null;
}
function roadVertex(s,t,o){
 const {a,b}=s,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
 return [lerp(a[0],b[0],t)-dy/l*o,lerp(a[1],b[1],t)+dx/l*o];
}
function gravel(c,s,num,size,offset,palette){
 const r=rng((hash(s.i,s.path,21471)*4294967296)>>>0);
 for(let i=0;i<num;i++){
  const [x,y]=roadVertex(s,r(),(r()-.5)*size+offset),d=.45+r()**3*3.1;
  c.fillStyle=palette[i%palette.length];
  c.beginPath();c.ellipse(x,y,d,d*(.42+r()*.4),r()*Math.PI,0,Math.PI*2);c.fill();
 }
}
function roads(c,seg,X,Y){
 const dirt=seg.filter(a=>!a.isRoad&&!a.isBed),asphalt=seg.filter(a=>a.isRoad),beds=seg.filter(s=>s.isBed);
 for(const [w,color,offset] of [[244,"#74655025",4],[209,"#8a76544b",6],[178,"#6b594649",10],[157,"#9f896560",-5],[129,"#b59b716f",-8],[79,"#bda9894a",8]])ribbons(c,beds,w,color,offset);
 const sand=material(c,"river"),grit=material(c,"dry"),pavement=material(c,"asphalt");
 if(sand){c.globalAlpha=.91;ribbons(c,beds,155,sand,1);c.globalAlpha=1;}
 for(const off of [-57,-17,39]){
  const eroded=beds.map(s=>{
   const a=roadVertex(s,0,off+(noise(...s.a,159,938)-.5)*32);
   const b=roadVertex(s,1,off+(noise(...s.b,159,938)-.5)*32);
   return {...s,a,b};
  });
  ribbons(c,eroded,13,"#69594332");
  ribbons(c,eroded,4,"#e0c39332",3);
 }
 for(const s of beds){
  gravel(c,s,15,155,-4,["#5b554460","#ded0a85e","#8c7d635f"]);
  if(s.i%4===0){
   const curve=roadVertex(s,.54,-34+(hash(s.i,5,229)-.5)*52);c.fillStyle="#ad956b58";
   c.beginPath();c.ellipse(...curve,24,7,Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]),0,Math.PI*2);c.fill();
  }
 }
 for(const [w,color] of [[69,"#82704c24"],[57,"#91805250"],[45,"#a0845b7c"],[35,"#9b7955a8"]])ribbons(c,dirt,w,color);
 for(const off of [-9,9]){
  ribbons(c,dirt,7.5,"#5f4c3945",off);
  ribbons(c,dirt,2.1,"#d6b17e44",off+2);
 }
 if(grit)ribbons(c,dirt,49,grit);
 for(const s of dirt)gravel(c,s,9,47,0,["#55493569","#cbad7b70","#ad925f63"]);
 for(const [w,color] of [[148,"#74604128"],[132,"#76644979"],[117,"#79705b"],[104,"#525448"],[95,"#494d45"]])ribbons(c,asphalt,w,color);
 if(pavement)ribbons(c,asphalt,104,pavement);
 for(const off of [-40,40])ribbons(c,asphalt,1.9,"#d9cdb44f",off);
 for(const s of asphalt){
  gravel(c,s,15,124,0,["#30362c83","#7c745a6b","#b1a3875c","#54564e60"]);
  const r=rng((hash(s.i,44,7133)*4294967296)>>>0);
  if(s.i%5<=1&&r()>.17){
   const a=.12+r()*.16,b=.75+r()*.15;
   stroke(c,roadVertex(s,a,.6),roadVertex(s,b,0),2.6,"#d5bb7288");
  }
  if(s.i%3===0){
   const t=.19+r()*.47,o=(r()-.5)*63;
   const crack=[[t-.26,o-19],[t-.10,o-10],[t-.05,o-3],[t+.03,o],[t+.12,o+12],[t+.17,o+20]];
   c.beginPath();for(let i=0;i<crack.length;i++)c[i?"lineTo":"moveTo"](...roadVertex(s,...crack[i]));
   c.lineWidth=1.1;c.strokeStyle="#252920c8";c.stroke();
   if(s.i%2===0)stroke(c,roadVertex(s,t+.03,o),roadVertex(s,t+.22,o-7),.7,"#232820b0");
  }
  if(r()<.24)for(const off of [-49,49]){
   if(r()<.31)continue;
   const [x,y]=roadVertex(s,.34+r()*.4,off+r()*5);
   const rx=9+r()*12,ry=2+r()*4,ang=Math.atan2(s.b[1]-s.a[1],s.b[0]-s.a[0]);
   c.beginPath();c.ellipse(x,y,rx,ry,ang,0,Math.PI*2);c.fillStyle="#847455c4";c.fill();
  }
 }
 const end=highway.at(-1);
 if(Math.abs(X+STEP/2-end[0])<STEP&&Math.abs(Y+STEP/2-end[1])<STEP){
  for(let n=0;n<26;n++){
   const r=rng(n*6877+59),x=end[0]-17+r()*56,y=end[1]+(r()-.5)*116,v=2+r()*6;
   c.fillStyle=n%3?"#575a4b95":"#9d87679a";c.beginPath();c.moveTo(x-v,y);c.lineTo(x,y-v*.55);c.lineTo(x+v,y);c.lineTo(x+v*.45,y+v*.71);c.fill();
  }
 }
}
const apron=[
 [[12815,3720],[13060,3668],[13258,3755],[13334,3884],[13311,3940],[13249,3975],[13154,3993],[13037,3979],[12851,3909]],
 [[8950,5084],[9190,5038],[9295,5110],[9348,5258],[9289,5315],[9138,5341],[9010,5297],[8945,5211]],
 [[9292,5302],[9489,5260],[9602,5352],[9610,5470],[9545,5524],[9363,5517],[9292,5448]],
 [[30012,11331],[30330,11291],[30392,11472],[30360,11550],[30199,11583],[30005,11524]],
 [[30518,11596],[30786,11575],[30866,11689],[30831,11785],[30629,11804],[30504,11718]]
];
function hardstands(c,k){
 for(const [index,points] of apron.entries()){
  const [x,y]=points[0];
  if(x>k.X+STEP+12||x<k.X-620||y>k.Y+STEP+260||y<k.Y-510||!c.closePath)continue;
  c.save();
  c.beginPath();points.forEach(([px,py],i)=>c[i?"lineTo":"moveTo"](px,py));c.closePath();
  const wide=Math.max(...points.map(p=>p[0]))-x,high=Math.max(...points.map(p=>p[1]))-y;
  c.lineJoin="round";c.lineWidth=17;c.strokeStyle="#8b806146";c.stroke();c.lineWidth=6;c.strokeStyle="#b0a08653";c.stroke();
  c.fillStyle=index?"#9b8a6e53":"#8c877486";c.fill();
  c.clip();
  const pat=material(c,index?"river":"asphalt");
  if(pat){c.fillStyle=pat;c.fillRect(x-48,y-180,wide+74,high+214);}
  const r=rng(731+index*761);
  for(let i=0;i<42;i++){
   const px=x-26+r()*(wide+45),py=y-52+r()*(high+79),rad=1+r()*4;
   c.fillStyle=i%3?"#c0aa8e6e":"#52473954";c.beginPath();c.ellipse(px,py,rad,rad*.50,-.35,0,Math.PI*2);c.fill();
  }
  for(const yy of (index?[]:[3780,3851,3914])){
   stroke(c,[12810,yy],[13335,yy+24],1.3,"#514c3d6c");
   stroke(c,[12810,yy+2],[13335,yy+26],1,"#b2aa9071");
  }
  c.restore();
 }
}
const floorOpacity=id=>({sand:.33,dirt:.38,cracks:.45,grassA:.59,grassB:.59,moss:.59,pebbles:.64}[id]??.84);
function terrainMarks(c,k){
 const spacing=86;
 // Marks are positioned from world coordinates, so a mark straddling a seam is identical in each chunk.
 for(let j=Math.floor((k.Y-140)/spacing);j<=Math.floor((k.Y+STEP+140)/spacing);j++)
  for(let i=Math.floor((k.X-140)/spacing);i<=Math.floor((k.X+STEP+140)/spacing);i++){
   const r=rng((hash(i,j,19761)*4294967296)>>>0),x=(i+r())*spacing,y=(j+r())*spacing;
   const w=groundProfile(x,y).weights;
   if(w.salt>.32&&r()<w.salt){
    const len=11+r()*20,angle=r()*Math.PI*2;
    const offsets=[[0,0],[.31,.10],[.67,-.10],[1,.09]],point=(a,b)=>[x+len*(Math.cos(angle)*a-Math.sin(angle)*b),y+len*(Math.sin(angle)*a+Math.cos(angle)*b)];
    c.beginPath();for(let n=0;n<offsets.length;n++)c[n?"lineTo":"moveTo"](...point(...offsets[n]));
    c.strokeStyle="#66544082";c.lineWidth=1.1;c.stroke();
    stroke(c,point(.31,.10),point(.44,.49),.8,"#75604878");
    stroke(c,point(.33,.145),point(.68,-.055),.75,"#ecd5a972");
   }
   if(w.scree>.36&&r()<w.scree){
    for(let n=0;n<5;n++){
     const px=x+(r()-.5)*51,py=y+(r()-.5)*28,l=2+r()**2*9;
     c.fillStyle="#403e3361";c.beginPath();c.ellipse(px+1.5,py+1.8,l,l*.55,-.24,0,Math.PI*2);c.fill();
     c.fillStyle=n%2?"#b8b2a25f":"#888776a1";c.beginPath();c.ellipse(px,py,l,l*.48,-.27,0,Math.PI*2);c.fill();
    }
   }
   if(w.dry>.61&&r()<.32&&Math.hypot((x-16200)*.86,y-10130)<1150){
    for(let n=-2;n<=2;n++){
     const [a,b]=[[x-26,y+n*5-6],[x+31,y+n*5+5]];
     stroke(c,a,b,1.7,"#6c53353e");
     stroke(c,[a[0],a[1]-1],[b[0],b[1]-1],1,"#d8bd7d55");
    }
   }
  }
}
function makeGround(k){
 if(!makeCanvas)return null;
 const F=GROUND_RES,bleed=2,P=Math.ceil((STEP+bleed*2)*F),c=makeCanvas(P,P),p=c.getContext("2d");
 p.scale(F,F);p.translate(bleed-k.X,bleed-k.Y);
 const field=makeCanvas(22,22),f=field.getContext("2d"),layer=makeCanvas(P,P),l=layer.getContext("2d"),samples=[];
 const left=k.X-46.5,top=k.Y-46.5,size=682;
 for(let j=0;j<22;j++)for(let i=0;i<22;i++){
  const x=k.X+(i-1)*31,y=k.Y+(j-1)*31,v=groundProfile(x,y);
  samples.push({v,x,y,i,j});f.fillStyle=rgba(v.tone);f.fillRect(i,j,1,1);
 }
 p.imageSmoothingEnabled=true;p.imageSmoothingQuality="low";
 p.drawImage(field,left,top,size,size);
 if(typeof l.setTransform==="function"){
  for(const id of surfaces){
   const pat=material(l,id);
   if(!pat||!samples.some(({v})=>v.weights[id]>.014))continue;
   f.clearRect(0,0,22,22);
   for(const {v,i,j} of samples){
    f.fillStyle=`rgba(0,0,0,${Math.min(1,v.weights[id]*1.18)})`;f.fillRect(i,j,1,1);
   }
   l.setTransform(1,0,0,1,0,0);l.clearRect(0,0,P,P);
   l.setTransform(F,0,0,F,(bleed-k.X)*F,(bleed-k.Y)*F);
   l.fillStyle=pat;l.fillRect(k.X-bleed,k.Y-bleed,STEP+2*bleed,STEP+2*bleed);
   l.globalCompositeOperation="destination-in";l.drawImage(field,left,top,size,size);l.globalCompositeOperation="source-over";
   p.drawImage(layer,k.X-bleed,k.Y-bleed,P/F,P/F);
  }
 }
 terrainMarks(p,k);
 hardstands(p,k);
 if(oldDistance(k.X,k.Y)<BAND){
  f.clearRect(0,0,22,22);
  for(const {x,y,i,j} of samples){
   f.fillStyle=`rgba(0,0,0,${smooth(oldDistance(x,y)/BAND)})`;f.fillRect(i,j,1,1);
  }
  p.globalCompositeOperation="destination-in";p.drawImage(field,left,top,size,size);p.globalCompositeOperation="source-over";
 }
 return c;
}
function makeRoadTile(k){
 if(!makeCanvas)return null;
 const F=.77,S=Math.ceil(STEP*F),sheet=makeCanvas(S,S),p=sheet.getContext("2d");
 p.scale(S/STEP,S/STEP);p.translate(-k.X,-k.Y);roads(p,k.seg,k.X,k.Y);
 return sheet;
}
function ground(ctx,cam,vw,vh){
 if(cam.x+vw<3450&&cam.y+vh<4600)return;
 requestMaterials();
 for(const k of chunks(cam.x,cam.y,vw,vh)){
  const rectX=Math.max(k.X,cam.x),rectY=Math.max(k.Y,cam.y),rectW=Math.min(k.X+STEP,cam.x+vw)-rectX,rectH=Math.min(k.Y+STEP,cam.y+vh)-rectY;
  if(rectW<=0||rectH<=0)continue;
  if(oldDistance(k.X+STEP,k.Y+STEP)>0){
   if(!k.paper||k.paperRev!==materialRevision){k.paper=makeGround(k);k.paperRev=materialRevision;}
   if(k.paper){
    // Paint only outside the old world; a narrow strip eases into the existing earth.
    const blend=(x,y,w,h)=>{
     if(w<=0||h<=0)return;
     ctx.drawImage(k.paper,(x-k.X+2)*GROUND_RES,(y-k.Y+2)*GROUND_RES,w*GROUND_RES,h*GROUND_RES,x,y,w,h);
    };
    const x2=rectX+rectW,y2=rectY+rectH;
    const ex=Math.max(rectX,previousWidth),sy=Math.max(rectY,previousHeight);
    if(ex<x2)blend(ex,rectY,x2-ex,rectH);
    if(sy<y2)blend(rectX,sy,Math.min(x2,previousWidth)-rectX,y2-sy);
   }
  }
  if(k.seg.length){
   // A chunk owns its road area; adjacent tiles don't paint it twice.
   if(!k.road||k.roadRev!==materialRevision){k.road=makeRoadTile(k);k.roadRev=materialRevision;}
   if(k.road)ctx.drawImage(k.road,k.X,k.Y,STEP,STEP);
   else{ctx.save();ctx.beginPath();ctx.rect(rectX,rectY,rectW,rectH);ctx.clip();roads(ctx,k.seg,k.X,k.Y);ctx.restore();}
  }
 }
}
function mapFog(w,h){
 const edges=[
  [0,0,4,h,0,0,1,0],[w-4,0,4,h,1,0,0,0],
  [0,0,w,3.8,0,0,0,1],[0,h-3.8,w,3.8,0,1,0,0]
 ];
 return `<defs>${edges.map(([, , , ,sx,sy,ex,ey],i)=>`<linearGradient id="world-fog-${i}" x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}"><stop stop-color="#b7bfad" stop-opacity=".85"/><stop offset="1" stop-color="#b7bfad" stop-opacity="0"/></linearGradient>`).join("")}</defs>${edges.map(([x,y,a,b],i)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" fill="url(#world-fog-${i})"/>`).join("")}`;
}
function worldMap(player,seen,marker,known,keySites=[]){
 const W=270,H=height*W/width,scale=W/width,landmarks=window.LastShelterLandmarks?.destinations,rect=(x,y,w,h,cls)=>`<rect x="${x*scale}" y="${y*scale}" width="${w*scale}" height="${h*scale}" class="${cls}"/>`;
 const xy=(x,y)=>`${(x*scale).toFixed(2)},${(y*scale).toFixed(2)}`;
 const line=(l,c)=>`<polyline points="${l.map(([x,y])=>xy(x,y)).join(" ")}" class="${c}"/>`;
 const dot=(x,y,r,c)=>{const [cx,cy]=xy(x,y).split(",");return `<circle cx="${cx}" cy="${cy}" r="${r}" class="${c}"/>`;};
 return `<svg class="expedition-map frontier-map" viewBox="0 0 ${W} ${H}" role="img" aria-label="خريطة العالم والطريق القديم">
 <rect width="${W}" height="${H}" rx="5" class="map-field"/>
 ${rect(0,0,previousWidth,previousHeight,"map-core")}
 <defs><pattern id="atlas-paper" width="9" height="7" patternUnits="userSpaceOnUse"><path d="M1 2h1m3 3h2M7 1h.7" fill="none" stroke="#fee5b2" stroke-opacity=".12" stroke-width=".6"/><path d="M1 5h1m3-4h.7" fill="none" stroke="#182b23" stroke-opacity=".22" stroke-width=".7"/></pattern></defs><rect x="1" y="1" width="${W-2}" height="${H-2}" rx="5" class="atlas-paper"/>
 ${Array.from({length:7},(_,i)=>`<path class="map-grid" d="M${(i+1)*W/8} 0V${H}"/>`).join("")}
 ${Array.from({length:5},(_,i)=>`<path class="map-grid" d="M0 ${(i+1)*H/6}H${W}"/>`).join("")}
 ${line(dryBed,"map-drybed")}${trails.map(l=>line(l,"map-path")).join("")}${line(highway,"map-highway")}
 ${window.LastShelterLandmarks?.lakeOnMap?.(scale,seen)??""}${window.LastShelterNorthFork?.onMap?.(scale,seen)??""}${window.LastShelterOakwoodPonds?.onMap?.(scale,seen)??""}${window.LastShelterWindMarsh?.onMap(scale,seen)??""}${window.LastShelterLandmarks?.railOnMap?.(scale,seen)??""}
 ${window.LastShelterFrontierFog?mapFog(W,H):""}
 ${(landmarks||[]).map(z=>rect(z.x-2/scale,z.y-2/scale,4/scale,4/scale,seen.includes(z.id)?"map-landmark map-landmark-seen":"map-landmark")).join("")}
 ${[...known,...areas].map(z=>dot(z.x,z.y,seen.includes(z.id)?2.4:1.55,seen.includes(z.id)?"map-seen":"map-hidden")).join("")}
 ${keySites.filter(z=>z.type==="market").map(z=>{
  const [cx,cy]=xy(z.x,z.y).split(",").map(Number),r=3.8;
  return `<path class="map-market" data-place="${z.id}" d="M${cx},${cy-r}L${cx+r},${cy}L${cx},${cy+r}L${cx-r},${cy}Z"><title>${z.name}</title></path>`;
 }).join("")}
 ${dot(900,600,3.8,"map-home")}
 ${marker?dot(marker.x,marker.y,6,"map-target"):""}
 ${dot(clamp(player.x,0,width),clamp(player.y,0,height),3,"map-player")}<g transform="translate(${W-15} 17)" aria-hidden="true"><text y="-3" class="atlas-north">N</text><path d="M0 12V1l-3 5M0 1l3 5" class="atlas-scale"/></g></svg>`;
}
window.LastShelterFrontier=Object.freeze({width,height,previousWidth,previousHeight,areas,reserves,carSpaces,highway,trails,caches:[...caches,fixedCampCache],surfaceAt,clearOfTravel,trailAt:index=>trailPoints[index]?.map(p=>p.slice())||[],ground,groundProfile,floorOpacity,visible,worldMap,oldDistance});
})();
