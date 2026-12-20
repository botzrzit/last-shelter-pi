/* Reusable furnished floor plan. The original roof is a separate translucent layer. */
((root)=>{
"use strict";
const W=900,H=540;
const partitions=Object.freeze([[444,46,12,192],[50,229,158,14],[308,229,294,14],[698,229,152,14]]);
const templates={
 house:[[90,78,126,72,"bed"],[321,62,88,44,"cabinet"],[561,72,124,63,"table"],[752,78,66,79,"shelf"],[620,347,109,68,"bench"],[104,326,125,49,"crate"]],
 cottage:[[90,66,124,59,"cabinet"],[275,84,118,73,"bed"],[619,76,116,59,"table"],[756,99,52,74,"shelf"],[165,349,144,64,"bench"],[689,345,111,55,"crate"]],
 store:[[86,73,175,52,"shelf"],[356,75,52,94,"shelf"],[529,76,165,61,"shelf"],[772,81,49,107,"shelf"],[123,349,111,64,"crate"],[679,342,116,71,"crate"]],
 clinic:[[102,75,130,65,"bed"],[350,73,58,80,"cabinet"],[575,82,148,60,"table"],[761,81,49,79,"shelf"],[100,354,143,60,"clinic"]],
 canteen:[[102,74,132,56,"table"],[318,67,91,48,"cabinet"],[546,78,178,69,"table"],[760,76,60,80,"shelf"],[122,335,167,72,"table"],[638,322,119,68,"table"]]
};
// Plan the sets as a furnished home: beds against walls, coherent kitchens,
 // seating facing coffee tables, and room-width walking lanes left unblocked.
templates.house=[
 [75,67,149,83,"bed"],[232,69,48,51,"nightstand"],[337,55,80,59,"wardrobe"],
 [468,51,143,62,"sink"],[621,51,88,63,"stove"],[727,54,105,56,"sideboard"],
 [735,138,89,55,"table"],[703,147,28,39,"chair"],
 [76,385,163,71,"sofa"],[142,324,86,46,"coffee"],[741,399,78,59,"armchair"],[757,340,72,42,"desk2"]
];
templates.cottage=[
 [77,63,128,62,"wardrobe"],[240,68,147,86,"bed"],[181,93,47,46,"nightstand"],
 [468,54,117,60,"sideboard"],[596,53,133,63,"sink"],[761,61,68,60,"stove"],
 [741,153,89,49,"table"],[708,159,26,39,"chair"],
 [89,383,159,72,"sofa"],[152,322,89,48,"coffee"],[760,398,65,63,"armchair"],[753,330,82,47,"desk2"]
];
templates.workshop=[[100,73,174,68,"bench"],[342,69,68,54,"cabinet"],[564,72,132,65,"bench"],[761,72,61,76,"shelf"],[122,330,133,70,"crate"],[659,342,129,57,"crate"]];
templates.lodge=[
 [73,60,132,80,"bed"],[215,63,45,49,"nightstand"],[333,58,84,60,"wardrobe"],
 [499,64,141,80,"bed"],[648,63,48,49,"nightstand"],[744,72,84,57,"wardrobe"],
 [78,390,178,77,"sofa"],[124,322,100,54,"coffee"],[684,333,102,54,"desk"],[734,395,78,63,"armchair"]
];
templates.ruin=[[92,81,146,65,"bed"],[354,72,55,56,"cabinet"],[621,78,161,63,"table"],[752,347,72,58,"rubble"],[118,342,126,67,"rubble"]];
templates.fishing=[
 [87,57,142,82,"bed"],[240,56,50,51,"nightstand"],[335,72,72,63,"wash"],
 [500,65,160,71,"fishing"],[675,63,76,65,"stove"],[771,77,52,58,"shelf"],
 [82,392,164,70,"sofa"],[135,333,98,49,"coffee"],[713,369,103,63,"crate"]
];
templates.stone=[
 [82,77,136,75,"bed"],[226,74,47,49,"nightstand"],[341,63,65,53,"planters"],
 [471,52,147,62,"sink"],[625,60,87,68,"stove"],[743,54,81,57,"sideboard"],
 [739,148,84,51,"table"],[705,154,27,38,"chair"],
 [102,392,158,67,"sofa"],[139,334,98,50,"coffee"],[700,362,116,65,"mudroom"]
];
templates.canteen=[
 [87,55,111,59,"sideboard"],[202,55,119,60,"sink"],[336,57,80,65,"stove"],
 [476,55,125,56,"sideboard"],[721,65,100,61,"table"],[689,72,24,43,"chair"],[752,133,38,29,"chair"],
 [92,373,146,67,"table"],[148,333,36,32,"chair"],[147,443,37,28,"chair"],
 [661,363,135,58,"table"],[704,325,39,33,"chair"],[702,426,38,35,"chair"]
];
const loot={
 house:[["cans",645,179,"Canned food","معلّبات","a"],["cloth",275,178,"Cloth","قماش","a"]],
 cottage:[["battery",643,172,"Battery","بطارية","a"],["herb",249,177,"Herbs","أعشاب","a"]],
 store:[["scrap",262,172,"Scrap metal","خردة معدنية","a"],["med",651,172,"Medkit","حقيبة إسعاف","a"]]
};
const alleys=[[208,308],[602,698]];
const baseDesigns=new Map(),designs=new Map();
const tint=[
 ["#806449","#5b4835","#6c533d","#704e42","#aa895f","#c9af81"],
 ["#5c6962","#48534e","#72776d","#6a555f","#aa9f78","#cfb490"],
 ["#86735d","#625445","#766554","#5b6953","#b49e76","#dcc49b"],
 ["#6a5448","#4d3e37","#795e4b","#70464d","#9b7e61","#d1b18b"],
 ["#7b7266","#5d564e","#99907c","#596257","#a18c68","#c7b299"],
 ["#686055","#4e483e","#797164","#78573f","#a78e68","#d2b495"],
];
const hash=id=>[...id].reduce((a,ch)=>Math.imul(a^ch.charCodeAt(0),16777619)>>>0,2166136261);
function makeDesign(kind,id=""){
 const hq=id==="shelter:hq",seed=id?hash(id):0,mirror=!hq&&Boolean(id)&&Boolean(seed&1),variant=id&&!hq?1+((seed>>>4)%5):0;
 const authored=id.startsWith("map:")?(root.LastShelterRailExpansion?.address(id.slice(4))??root.LastShelterEastVillages?.address(id.slice(4))):null;
 if(authored)return morrowDesign(authored,kind,id,seed);
 const xN=[0,15,-22,32,-35,6][variant],yN=[0,26,-16,17,32,-9][variant];
 const warpX=x=>x+xN*Math.max(0,1-Math.abs(x-450)/400);
 const warpY=y=>y+yN*(y<235?(y-48)/187:Math.max(0,(478-y)/243));
 const rect=([x,y,w,h,tag])=>{
  const a=warpX(x),b=warpX(x+w),top=warpY(y),bottom=warpY(y+h);
  return [mirror?W-b:a,top,b-a,bottom-top,tag];
 };
 // Both upstairs rooms open onto the hall rather than into the service wings.
 const hallDoors=hq?[[344,436],[464,556]]:alleys;
 const walls=hq?[partitions[0],[50,229,294,14],[436,229,28,14],[556,229,294,14]]:partitions;
 const doors=hallDoors.map(([a,b])=>{a=warpX(a);b=warpX(b);return mirror?[W-b,W-a]:[a,b];}).sort((a,b)=>a[0]-b[0]);
 const families={house:"foyer",cottage:"annex",fishing:"gear",stone:"pantry",lodge:"suite",store:"stock",clinic:"waiting",canteen:"service",workshop:"toolroom",ruin:"broken"};
 const family=families[kind]||"foyer",side=(seed&2)?1:-1;
 const more=[],sideDoors=[],annexes=[];
 const home=["house","cottage","fishing","stone","lodge"].includes(kind);
 const furniture=hq?[
  ...[69,191,313,505,627,749].map(x=>[x,60,89,82,"bed"]),
  [78,181,60,32,"sideboard"],[747,173,71,37,"sideboard"],
 ]:(templates[kind]||templates.house).slice();
 const fitting=(left,items)=>items.map(([x,y,w,h,k])=>[left?x:W-x-w,y,w,h,k]);
 function wing(left,use){
  const x=left?330:558,doorTop=kind==="store"?322:293,doorEnd=kind==="store"?419:392;
  more.push([x,236,11,doorTop-236],[x,doorEnd,11,478-doorEnd]);
  const door=rect([x,doorTop,11,doorEnd-doorTop]);
  sideDoors.push(door);
  const [ax,ay]=rect([left?198:700,447,0,0]);
  annexes.push({x:ax,y:ay,line:door[0]+door[2]/2,use});
  if(use==="utility")return;
  for(let i=furniture.length-1;i>=0;i--){
   const [fx,fy,fw]=furniture[i];
   if(fy>=242&&(left?fx+fw/2<326:fx+fw/2>562))furniture.splice(i,1);
  }
  const layout=use==="bath"?
   (seed&0x100)?[[72,372,109,82,"bathtub"],[74,285,60,63,"toilet"],[148,301,97,55,"bathsink"],[206,414,66,46,"towels"]]:
   [[70,374,96,77,"shower"],[74,282,64,62,"toilet"],[152,305,94,52,"bathsink"],[199,415,66,45,"towels"]]:
   [[72,280,143,62,"office"],[126,349,54,45,"chair"],[73,407,102,55,"wardrobe"],[229,412,49,44,"planters"]];
  furniture.push(...fitting(left,layout));
 }
 if(id&&home){
  wing(side<0,"bath");
  if(kind==="lodge"||kind==="stone"||(kind==="house"&&(seed&16))){
   wing(side>0,"office");
   if(!hq)furniture.push([373,248,151,49,"sofa"],[413,304,72,29,"coffee"]);
  }else{
   const left=side>0;
   // Keep the existing sofa or chair grouping; add a bookshelf to the foyer
   // only away from the occupied seating and the doorway to the bathroom.
   if(kind==="fishing")furniture.push([left?87:761,449,46,21,"shelf"]);
  }
 }else if(id&&["stock","waiting","service","toolroom"].includes(family))wing(side<0,"utility");
 else if(id&&family==="broken"){
  const left=side<0,a=left?62:630;more.push([a,341,114,10]);
 }
 // Furnishing choice and orientation persist per address, and are not
 // interchangeable merely by recoloring: some homes have a desk in place
 // of a side cabinet, a stove vs breakfast setup, or chairs vs bench seats.
 const choices={
  nightstand:["nightstand","nightstand","desk2"],
  wardrobe:["wardrobe","wardrobe","cabinet"],
  sideboard:["sideboard","cabinet","sideboard"],
  sofa:["sofa","couch","sofa"],
  coffee:["coffee","coffee","coffee"],
  armchair:["armchair","armchair","mudroom"],
  counter:["sink","sideboard","sink"],
  shop:["shelf","crate","shelf"],
 };
 const keyFurn=furniture.map(([x,y,w,h,k],i)=>{
  const code=(hash(id+"-fixture-"+i)>>>9),opts=choices[k],j=(code%9)-4;
  const tag=id&&opts?opts[code%opts.length]:k;
  const dx=id?j*.42:0,dy=id?((code>>>3)%7-3)*.39:0;
  return rect([x+dx,y+dy,w,h,tag]);
 });
 const dy=warpY(230);
 const at=(x,y)=>{const [a,b]=rect([x,y,0,0]);return [a,b];};
 const passages=doors.map(([a,b],i)=>({axis:"h",a,b,line:dy,hinge:i===0?a+8:b-8,side:i===0?1:-1}));
 for(const [x,y,w,h] of sideDoors)passages.push({axis:"v",a:y,b:y+h,line:x+w/2,hinge:y+h-8,side:-1});
 return {kind,id,mirror,seed,variant,family,doors,sideDoors,passages,annexes,at,doorLine:dy,walls:[...walls,...more].map(rect),furniture:keyFurn,
  palette:tint[id?(seed>>>10)%tint.length:kind==="store"?1:kind==="cottage"?2:0],
  window:[130+seed%100,610+(seed>>>12)%104],rug:[339+(seed>>>3)%34,365+(seed>>>16)%27,161+(seed>>>5)%32,60]};
}
// Authored address plans: the room mix, fixture set and door geometry are
// address data; no generic home substitution for a clinic or a rail depot.
function morrowDesign(a,kind,id,seed){
 const v=a.variant%17,cluster=a.town?Math.floor(a.variant/17):0,layoutShift=cluster?((cluster*13+v)%37)-18:0,split=layoutShift+[430,450,467,416,453,473,431,457,442,469,423,465,439,417,456,472,429][v];
 const hall=Math.round(layoutShift*.4)+[220,207,239,226,213,235,218,244,225,204,240,234,216,227,222,242,211][v];
 const wing=v%3===0?585: v%3===1?320:569;
 const west=wing<450;
 const dl=[178+v%5*9,306+v%5*9],dr=[590-v%4*10,718-v%4*10];
 const wallV=[[split-6,48,12,hall-48],[wing-6,hall+7,12,73],[wing-6,hall+182,12,478-(hall+182)]];
 const wallH=[[50,hall-6,dl[0]-50,12],[dl[1],hall-6,dr[0]-dl[1],12],[dr[1],hall-6,850-dr[1],12]];
 const wall=[wallV[0],...wallH,...wallV.slice(1)];
 const slots=[
  [[70,61,98,62],[181,62,92,61],[294,61,90,57]],
  [[split+27,61,106,59],[split+142,62,87,54],[split+242,62,83,53]],
  west?[[729,320,98,59],[732,389,96,62],[623,370,78,49]]:[[69,319,120,63],[75,392,104,61],[201,380,99,56]],
  west?[[65,282,109,60],[74,390,113,62],[206,391,85,57]]:[[708,283,107,56],[724,392,100,62],[600,390,96,56]],
 ];
 const sizes={bed:[1,1.17],bench:[1.04,.82],chair:[.53,.75],desk2:[.89,.86],office:[1,.9],shelf:[.95,.65],
  wardrobe:[.9,.7],crate:[.74,1],toilet:[.49,.83],sink:[1.03,.77],stove:[.69,.87],bathtub:[1,1.04]};
 const furniture=a.inventory.flatMap((tags,n)=>tags.map((tag,j)=>{
  const [x,y,w,h]=slots[n][j],k=sizes[tag]??[1,1];
  return [x+((v+j*3+cluster*7)%12),y+(a.town?(2+cluster+j)%9:0),w*k[0],h*k[1],tag];
 }));
 const passages=[
  {axis:"h",a:dl[0],b:dl[1],line:hall,hinge:dl[0]+8,side:1},
  {axis:"h",a:dr[0],b:dr[1],line:hall,hinge:dr[1]-8,side:-1},
  {axis:"v",a:hall+80,b:hall+182,line:wing,hinge:hall+174,side:-1}
 ];
 return {kind,id,seed,variant:v,mirror:false,family:"authored",zones:a.zones,doors:[dl,dr],sideDoors:[],passages,
  annexes:[{x:west?160:746,y:435,line:wing,use:"utility"}],doorLine:hall,walls:wall,furniture,
  palette:tint[(v*5)%tint.length],window:[108+(v%6)*25,690+(v%4)*23],rug:[345+(v%5)*9,379,68+(v%4)*13,42]};
}
function design(kind,id){
 if(!id){if(!baseDesigns.has(kind))baseDesigns.set(kind,makeDesign(kind));return baseDesigns.get(kind);}
 const key=kind+":"+id;if(!designs.has(key))designs.set(key,makeDesign(kind,id));return designs.get(key);
}
function layout(arg){return typeof arg==="string"?design(arg):arg;}
function plan(kind){return layout(kind).furniture;}
function allowed(arg,x,y,r=11,states){
 if(x<50+r||x>850-r||y<48+r||y>478-r)return false;
 const p=layout(arg);
 for(const [a,b,w,h] of p.walls)if(x>a-r&&x<a+w+r&&y>b-r&&y<b+h+r)return false;
 for(const [a,b,w,h] of p.furniture)if(x>a-r&&x<a+w+r&&y>b-r&&y<b+h+r)return false;
 if(states)for(let i=0;i<p.passages.length;i++){
  const d=p.passages[i],across=d.axis==="h"?y:x,along=d.axis==="h"?x:y;
  if((states[i]?.t??0)<.76&&Math.abs(across-d.line)<r+5&&along>d.a-r&&along<d.b+r)return false;
 }
 return true;
}
function doorStates(arg){return layout(arg).passages.map(()=>({t:0,hold:0}));}
function tickDoors(arg,states,x,y,dt){
 const p=layout(arg);let opening=false;
 for(let i=0;i<p.passages.length;i++){
  const d=p.passages[i],s=states[i],across=d.axis==="h"?y:x,along=d.axis==="h"?x:y;
  const close=Math.abs(across-d.line)<86&&along>d.a-23&&along<d.b+23;
  if(close){if(s.t<=0)opening=true;s.hold=.38;}
  else s.hold=Math.max(0,s.hold-dt);
  s.t=Math.max(0,Math.min(1,s.t+(s.hold>0?dt*7.4:-dt*4.6)));
 }
 return opening;
}
const tone={bed:"#545d52",table:"#8f6441",bench:"#615b4f",cabinet:"#614633",shelf:"#685f4a",crate:"#7d5e3c",couch:"#747855",clinic:"#6c787a",stove:"#54534b",fishing:"#5e6664",desk:"#795a42",mudroom:"#777654",wash:"#727c77",planters:"#916956",rubble:"#5a5146",nightstand:"#795d43",wardrobe:"#72543c",sofa:"#757856",coffee:"#7c654d",sink:"#999688",sideboard:"#918269",chair:"#6d583e",desk2:"#72513b",armchair:"#8a6c48",bathtub:"#d0ceb1",shower:"#7e9396",toilet:"#c9c8b6",bathsink:"#8a968d",towels:"#87a1a6",office:"#6b5440"};
const assetFiles=Object.freeze(["assets/interiors/furniture-v207.webp","assets/interiors/materials-v207.webp","assets/interiors/details-v207.webp","assets/interiors/home-fixtures-v208.webp"]);
const crops=Object.freeze({bed:[9,64,270,159],table:[297,56,270,176],cabinet:[585,76,270,135],bench:[9,336,270,192],shelf:[297,310,270,244],crate:[594,297,252,270],couch:[9,642,270,155],rug:[297,656,270,127],clinic:[585,617,270,205]});
const details=Object.freeze({stove:[14,9,260,270],fishing:[297,26,270,236],desk:[585,28,270,232],mudroom:[9,340,270,184],woodDoor:[366,297,132,270],steelDoor:[654,297,132,270],wash:[9,608,270,224],planters:[297,595,270,249],rubble:[585,616,270,208]});
const fixtures=Object.freeze({chair:[47,9,145,222],nightstand:[274,9,172,222],sink:[489,62,222,116],wardrobe:[729,53,222,133],coffee:[9,289,222,141],sofa:[249,295,222,129],sideboard:[489,285,222,149],desk2:[729,263,222,194],armchair:[12,489,216,222],bathtub:[249,527,222,145],toilet:[539,489,122,222],bathsink:[749,489,182,222],shower:[24,729,192,222],towels:[275,729,170,222],office:[489,739,222,202]});
const atlasIndex=k=>crops[k]?0:details[k]?2:3;
const images=new Map();
function asset(url){
 if(!images.has(url)&&typeof Image==="function"){
  const im=root.LastShelterAssetLoader?.image(url)??new Image();if(!im.src)im.src=url;
  images.set(url,im);
 }
 const a=images.get(url);return a?.complete&&a.naturalWidth?a:null;
}
function prop(ctx,k,x,y,w,h){
 const c=crops[k]??details[k]??fixtures[k],atlas=asset(assetFiles[atlasIndex(k)]);if(!atlas||!c)return false;
 const [sx,sy,sw,sh]=c;
 const aspect=(w/h)/(sw/sh),count=aspect>2.55&&["shelf","crate"].includes(k)?Math.min(3,Math.floor(aspect)):1;
 const pitch=w/count;
 for(let i=0;i<count;i++){
  const tileX=x+pitch*i,ww=Math.min(pitch,h*(sw/sh)*1.38),hh=Math.min(h,pitch*(sh/sw)*1.22);
  ctx.drawImage(atlas,sx,sy,sw,sh,tileX+(pitch-ww)/2,y+(h-hh)/2,ww,hh);
 }
 return true;
}
function drawDoor(ctx,x,y,w,h,steel=false){
 const a=asset(assetFiles[2]),[sx,sy,sw,sh]=steel?details.steelDoor:details.woodDoor;
 if(!a)return false;
 ctx.drawImage(a,sx,sy,sw,sh,x,y,w,h);return true;
}
function surface(ctx,kind,p){
 const a=asset(assetFiles[1]);if(!a)return;
 const m=kind==="clinic"||kind==="canteen"?3:kind==="ruin"||kind==="workshop"?2:kind==="store"||kind==="stone"||p.variant===3?1:0;
 const size=a.naturalWidth/2;
 function layer(index,rect,opacity){
  const [x,y,w,h]=rect,sx=(index%2)*size,sy=(index>>1)*size;
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.globalAlpha*=opacity;
  const tw=269,th=217;
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){
   // Reflect opposite edges so the tiles meet without a seam.
   ctx.save();ctx.translate(47+tw*i+(i%2?tw:0),46+th*j+(j?th:0));ctx.scale(i%2?-1:1,j?-1:1);
   ctx.drawImage(a,sx,sy,size,size,0,0,tw,th);ctx.restore();
  }
  ctx.restore();
 }
 layer(m,[47,46,806,434],.78);
 const center=p.walls[0][0]+6;
 if(kind==="house"||kind==="cottage"||kind==="fishing"||kind==="canteen")layer(3,p.mirror?[49,49,center-49,p.doorLine-49]:[center,49,851-center,p.doorLine-49],.72);
 if(kind==="workshop"||kind==="clinic")layer(1,[51,p.doorLine+10,798,467-p.doorLine],.60);
 for(const aux of p.annexes){
  const left=aux.x<aux.line,rect=left?[49,p.doorLine+14,aux.line-49,465-p.doorLine]:[aux.line,p.doorLine+14,851-aux.line,465-p.doorLine];
  if(aux.use==="bath")layer(3,rect,.91);
  if(aux.use==="office")layer(0,rect,.92);
 }
}
const roomStrings={
 store:[["Stockroom","غرفة المخزون"],["Dispatch office","غرفة الشحن"],["Loading hall","ردهة التحميل"],["Spare stock","مخزن احتياطي"]],
 workshop:[["Workbench","ورشة العمل"],["Spare parts","غرفة القطع"],["Workshop hall","مدخل الورشة"],["Tool room","غرفة الأدوات"]],
 clinic:[["Treatment room","غرفة العلاج"],["Medical supplies","خزانة المؤن الطبية"],["Clinic entrance","مدخل العيادة"],["Waiting room","غرفة الانتظار"]],
 canteen:[["Dining room","غرفة الطعام"],["Kitchen","المطبخ"],["Dining hall","ردهة المطعم"],["Pantry","غرفة المؤن"]],
 fishing:[["Fisher’s bedroom","غرفة الصياد"],["Net-mending room","غرفة إصلاح الشباك"],["Living room","غرفة الجلوس"],["Tackle room","غرفة أدوات الصيد"]],
 lodge:[["Bunk room","غرفة الأسرّة"],["Private quarters","الغرفة الخاصة"],["Common room","ردهة المقر"],["Side lounge","غرفة الجلوس"]],
 ruin:[["Damaged bedroom","غرفة نوم متضررة"],["Ruined kitchen","مطبخ متضرر"],["Entry hall","ردهة الدخول"],["Scorched annex","الغرفة المحترقة"]],
 stone:[["Stone bedroom","غرفة النوم الحجرية"],["Hearth room","غرفة الموقد"],["Living room","غرفة الجلوس"],["Pantry","غرفة المؤن"]],
 home:[["Bedroom","غرفة النوم"],["Kitchen & storage","المطبخ والتخزين"],["Living room","غرفة الجلوس"],["Utility room","غرفة الخدمات"]]
};
function nameRoom(arg,x,y){
 const p=layout(arg),names=p.zones??roomStrings[p.kind]??roomStrings.home;
 if(y<p.doorLine-7){const right=x>p.walls[0][0]+6;return names[(right!==p.mirror)?1:0];}
 if(y>p.doorLine+12)for(const aux of p.annexes){
  if((x>aux.line)!==(aux.x>aux.line))continue;
  if(aux.use==="bath")return ["Bathroom","الحمّام"];
  if(aux.use==="office")return ["Study","المكتب"];
  return names[3];
 }
 return names[2];
}
function floor(ctx,arg,t=(a)=>a,labels=false){
 const p=layout(arg),{kind}=p,[base,seam,grain,rug,trim,brass]=p.palette;

 const fill=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 const wood=!["store","clinic","workshop","ruin"].includes(kind);
 fill("#362d24",35,35,830,455);
 fill(base,47,46,806,434);
 const step=wood?18:31;
 for(let y=48;y<477;y+=step){fill(seam,49,y,802,1);
  for(let x=50+(wood?(y*13+p.seed)%113:0);x<840;x+=wood?121:37)fill(grain,x,y,1,step-2);
 }
 // Rugs, shadows and skirting remain beneath the transparent roof.
 fill("#312920",35,35,830,11);fill(trim,38,42,823,5);
 fill("#44352a",38,44,11,436);fill("#44352a",851,44,11,436);
 fill("#44352a",38,478,371,12);fill("#44352a",491,478,371,12);fill("#b19871",409,478,82,12);
 surface(ctx,kind,p);
 // Trim, light wells, a runner and distinct fittings stay below the roof.
 const [rx,ry,rw,rh]=p.rug;
 fill(rug,rx,ry,rw,rh);
 for(const y of [ry+4,ry+8,ry+rh-8,ry+rh-4])fill(brass+"80",rx+5,y,rw-10,1.5);
 for(let x=rx+15;x<rx+rw-10;x+=18){fill(brass+"52",x,ry+rh/2-7,5,14);fill(brass+"60",x-5,ry+rh/2-2,15,4);}
 prop(ctx,"rug",rx,ry,rw,rh);
 for(const cx of p.window){
  fill("#211e19",cx-38,38,76,14);fill("#88a69c",cx-34,42,68,6);
  for(const dx of [-22,0,22])fill(brass,cx+dx,40,3,11);
  ctx.save();const glow=ctx.createRadialGradient(cx,48,2,cx,48,87);
  glow.addColorStop(0,"#ffdb9452");glow.addColorStop(1,"#ffdb9400");ctx.fillStyle=glow;
  ctx.beginPath();ctx.moveTo(cx-26,48);ctx.lineTo(cx+26,48);ctx.lineTo(cx+66,145);ctx.lineTo(cx-68,145);ctx.closePath();ctx.fill();ctx.restore();
 }
 for(const [x,y,w,h] of p.walls){fill("#292822",x+4,y+5,w,h);fill("#4c392d",x,y,w,h);fill(trim,x,y,w,3);}
 const dy=p.doorLine;
 for(const [i,[a,b]] of p.doors.entries()){
  const hinge=i===0?a+8:b-13;
  fill("#a2875e",a,dy,b-a,12);fill("#49382a",a,dy-4,8,20);fill("#49382a",b-8,dy-4,8,20);
  fill(brass,hinge-2,dy-2,4,6);
  ctx.save();ctx.beginPath();ctx.arc(hinge+2,dy-1,43,i===0?-Math.PI/2:-Math.PI,i===0?0:-Math.PI/2);ctx.strokeStyle="#d7ba7e66";ctx.setLineDash([4,5]);ctx.lineWidth=2;ctx.stroke();ctx.restore();
 }
 for(const [x,y,w,h] of p.sideDoors){
  fill("#968261",x,y,w,h);fill("#4e3928",x-4,y,w+8,8);fill("#4e3928",x-4,y+h-8,w+8,8);
  fill(brass,x,y+h-11,5,6);
  ctx.save();ctx.beginPath();ctx.arc(x+4,y+9,43,0,Math.PI/2);ctx.strokeStyle="#d7ba7e55";ctx.setLineDash([4,5]);ctx.lineWidth=1.75;ctx.stroke();ctx.restore();
 }
 for(const [x,y,w,h,k] of p.furniture){
  if(asset(assetFiles[atlasIndex(k)])){
   ctx.save();ctx.globalAlpha*=.55;prop(ctx,k,x+5,y+6,w,h);ctx.restore();
   prop(ctx,k,x,y,w,h);continue;
  }
  fill("#211d1a73",x+6,y+9,w,h);fill("#40352b",x,y,w,h);fill(tone[k],x+3,y+3,w-6,h-6);
  if(k==="bed"){fill("#7b8160",x+7,y+10,w-14,h-17);fill("#c0aa8d",x+12,y+17,29,h-33);fill("#64694f",x+47,y+12,w-59,h-20);}
  else if(k==="crate"){for(let j=11;j<w-5;j+=15)fill("#564233",x+j,y+4,3,h-8);}
  else if(k==="shelf"||k==="cabinet"){fill("#392e25",x+4,y+h/2,w-8,4);for(let j=12;j<w-15;j+=20)fill(j%3?"#b59361":"#687854",x+j,y+9,13,12+(j%11));}
  else{fill("#b18a5e",x+8,y+8,w-17,3);fill("#544435",x+12,y+h-12,w-24,4);fill("#b6a78c",x+w*.43,y+13,13,11);fill("#343729",x+w*.65,y+16,9,9);fill(brass,x+w*.65+2,y+18,5,4);}
 }
 if(labels){
  ctx.font="600 16px system-ui";ctx.textAlign="center";ctx.fillStyle="#fae7bf";
  ctx.fillText(t(...nameRoom(p,246,dy-25)),246,dy-20);
  ctx.fillText(t(...nameRoom(p,656,dy-25)),656,dy-20);
  ctx.fillText(t(...nameRoom(p,450,310)),450,315);
  ctx.font="600 14px system-ui";
  for(const aux of p.annexes)ctx.fillText(t(...nameRoom(p,aux.x,aux.y)),aux.x,p.doorLine+27);
 }
}
function paintDoors(ctx,arg,states){
 const p=layout(arg),steel=["store","workshop","clinic"].includes(p.kind);
 for(const [i,d] of p.passages.entries()){
  const val=states?.[i]?.t??0,ease=val*val*(3-2*val),vert=d.axis==="v",len=(d.b-d.a)*.86;
  const theta=vert?(-Math.PI/2+ease*Math.PI*.45):(d.side>0?-ease*Math.PI*.46:Math.PI+ease*Math.PI*.46);
  ctx.save();ctx.translate(vert?d.line:d.hinge,vert?d.hinge:d.line+3);ctx.rotate(theta);
  ctx.fillStyle="#1e19178f";ctx.fillRect(0,-2,len+4,13);
  ctx.fillStyle=steel?"#626b67":"#977348";ctx.fillRect(0,-5,len,10);
  ctx.save();ctx.rotate(-Math.PI/2);
  drawDoor(ctx,-5,0,10,len,steel);ctx.restore();
  ctx.fillStyle="#392b23";ctx.fillRect(1,4,len-2,2.5);
  ctx.fillStyle=steel?"#d1c09b":"#f0c774";ctx.fillRect(len-18,-8,10,4);
  ctx.restore();
 }
}
function roofHint(ctx,kind){
 ctx.save();
 ctx.fillStyle=kind==="store"?"#3b4d4b2e":"#55443b2b";ctx.strokeStyle="#e1bb7e55";ctx.lineWidth=4;
 ctx.beginPath();ctx.moveTo(28,64);ctx.lineTo(117,29);ctx.lineTo(782,29);ctx.lineTo(872,64);
 ctx.lineTo(872,470);ctx.lineTo(783,502);ctx.lineTo(117,502);ctx.lineTo(28,470);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.moveTo(28,64);ctx.lineTo(450,266);ctx.lineTo(872,64);
 ctx.moveTo(450,266);ctx.lineTo(450,503);ctx.stroke();
 ctx.lineWidth=1.7;ctx.strokeStyle="#cab08a31";
 for(let y=86;y<468;y+=kind==="store"?27:22){
  ctx.beginPath();ctx.moveTo(33,y);ctx.lineTo(450,y+28);ctx.lineTo(868,y);ctx.stroke();
 }ctx.restore();
}
const excludedShelter=new Set(["sentinel","sentinel-2","cistern"]);
function placeRoom(s,source){
 if(!s||source==="shelter"&&excludedShelter.has(s.id))return null;
 if(source==="map"&&(!s.bounds?.length||s.vehicle||!(
 root.LastShelterRailExpansion?.address(s.id)||root.LastShelterEastVillages?.address(s.id)||
 /^(?:morrow-(?:cottage|produce-store|signal-workshop)|rural-(?:cottage|barn)|abandoned-(?:house|ruin)|market-town-(?!square|static)|warehouse-|survivors-village-(?!gate)|burned-village-(?!tree)|industrial-(?:dispatch|workshop|assembly|steel|loading)|ruined-city-(?!wreck))/.test(s.id)||
 /^(?:village-cottage-|fishing-cabin-|stonepass-detail-|mountain-cottage-)/.test(s.file)||s.file==="village-barn"||s.file==="farmstead-windmill")))return null;
 const b=source==="shelter"?s:s.bounds.reduce((a,v)=>!a||v.hw*v.hh>a.hw*a.hh?v:a,null);
 const large=source==="shelter"&&s.id==="hq";
 const width=large?Math.max(525,b.hw*4.9):source==="shelter"?Math.max(100,b.hw*1.59):Math.max(106,Math.min(s.w*.73,b.hw*2.43));
 const height=large?Math.round(width*.60):source==="shelter"?Math.max(77,b.hh*2.04):Math.max(74,Math.min(width*.79,s.w*s.ratio*.61));
 const bottom=source==="shelter"?b.y+b.hh+1:s.y-4,x=b.x;
 const doorY=Math.max(bottom,b.y+b.hh)+15;
 const kind=root.LastShelterRailExpansion?.address(s.id)?.kind??root.LastShelterEastVillages?.address(s.id)?.kind??(/warehouse|scavenger|produce-store|pantry|store|barn/.test(s.id)?"store":
  /health|clinic/.test(s.id)?"clinic":/diner|restaurant|bakery/.test(s.id)?"canteen":
  /workshop|hardware|bench|sawmill|mason|smith|forge|garage|industrial/.test(s.id)?"workshop":
  /abandoned-|burned-/.test(s.id)?"ruin":/hq|lodge|hotel|hall/.test(s.id)?"lodge":
  /fishing-/.test(s.id)?"fishing":/mountain-|stonepass-/.test(s.id)?"stone":
   /stone|porch|blue|cottage/.test(s.id)?"cottage":"house");
 return {id:s.id,source,x,y:bottom-height,width,height,doorX:x,doorY,kind,large,plan:design(kind,source+":"+s.id)};
}
function toWorld(room,x,y){return {x:room.x+(x/W-.5)*room.width,y:room.y+y/H*room.height};}
function fromWorld(room,p){return {x:((p.x-room.x)/room.width+.5)*W,y:(p.y-room.y)/room.height*H};}
function move(room,p,dx,dy,states){
 let {x,y}=fromWorld(room,p);
 const sx=dx/room.width*W,sy=dy/room.height*H,r=22;
 // The camera may magnify narrow homes. Substep in local floor coordinates so
 // a running character cannot jump across an internal wall on a slow frame.
 const n=Math.max(1,Math.ceil(Math.max(Math.abs(sx),Math.abs(sy))/9)),ax=sx/n,ay=sy/n;
 for(let i=0;i<n;i++){
  if(allowed(room.plan,x+ax,y,r,states))x+=ax;
  if(allowed(room.plan,x,y+ay,r,states))y+=ay;
 }
 Object.assign(p,toWorld(room,x,y));
}

const quartersPosts=Object.freeze([[181,169],[302,175],[559,172],[697,169],[454,299]]);
function residentPosition(room,order){
 if(!room?.large||!quartersPosts[order])return null;
 const [x,y]=quartersPosts[order];return allowed(room.plan,x,y,22)?toWorld(room,x,y):null;
}
const onPorch=(room,p)=>p.y>=room.doorY-13&&Math.abs(p.x-room.doorX)<=30&&p.y<=room.doorY+46;
const atExit=(room,p)=>{const {x,y}=fromWorld(room,p);return Math.abs(x-450)<=(room.large?64:112)&&y>=408;};
// Supplies live at reachable standing positions inside each house. Never
// stock ammo or fuel, and do not place scavenging crates in owned shelter rooms.
const supplyDesigns=new WeakMap();
const suppliesByKind={
 store:[["wood","scrap"],["stone","cloth"]],clinic:[["med","cloth"],["herb","med"]],
 workshop:[["scrap","parts"],["wood","stone"]],ruin:[["stone","scrap"],["wood","cloth"]],
 fishing:[["wood","cloth"],["scrap","herb"]],canteen:[["wood","herb"],["cloth","med"]],
 house:[["wood","cloth"],["scrap","med"]],cottage:[["wood","herb"],["stone","cloth"]],
 stone:[["stone","cloth"],["scrap","wood"]],lodge:[["wood","cloth"],["med","scrap"]]
};
function supplySpots(room){
 if(!room||room.source!=="map")return [];
 const p=room.plan;
 if(supplyDesigns.has(p))return supplyDesigns.get(p);
 const step=10,queue=[[450,440]],seen=new Set(["450:440"]);
 for(let i=0;i<queue.length;i++){
  const [x,y]=queue[i];
  for(const [u,v] of [[x+step,y],[x-step,y],[x,y+step],[x,y-step]]){
   const k=u+":"+v;
   if(seen.has(k)||!allowed(p,u,v,22))continue;
   seen.add(k);queue.push([u,v]);
  }
 }
 const spec=suppliesByKind[room.kind]??suppliesByKind.house;
 const spots=spec.map((items,slot)=>{
  const u=slot?661:250,v=148+(p.seed%5-2)*17;
  const candidates=queue.filter(([x,y])=>y<p.doorLine-28&&(slot?x>470:x<430));
  const loc=candidates.reduce((best,b)=>!best||Math.hypot(b[0]-u,b[1]-v)<Math.hypot(best[0]-u,best[1]-v)?b:best,null);
  if(!loc)return null;
  const contents=Object.fromEntries(items.map((id,i)=>[id,id==="med"?1+((p.seed>>>slot)&1):id==="herb"||id==="parts"||id==="cloth"?2+((p.seed>>>(slot+1))&1):4+((p.seed>>>(i+slot))&3)]));
  return {id:room.id+":"+(slot+1),x:loc[0],y:loc[1],contents};
 }).filter(Boolean);
 supplyDesigns.set(p,spots);return spots;
}
const raster=new Map();
function worldFloor(ctx,room,states){
 // One painted tile per visible interior. Never regenerate its textures every frame.
 const plan=room.plan;let tile=raster.get(plan.id);
 if(!tile&&typeof OffscreenCanvas==="function"&&assetFiles.every(asset)){
  tile=new OffscreenCanvas(W,H);floor(tile.getContext("2d"),plan);raster.set(plan.id,tile);
  if(raster.size>12)raster.delete(raster.keys().next().value);
 }
 const roomLeft=room.x-room.width/2;
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.translate(roomLeft,room.y);ctx.scale(room.width/W,room.height/H);
 if(tile)ctx.drawImage(tile,0,0);else floor(ctx,plan);
 paintDoors(ctx,plan,states);ctx.restore();
}
root.LastShelterHouseFloor=Object.freeze({W,H,partitions,plan,design,loot,allowed,doorStates,tickDoors,paintDoors,floor,roofHint,assetFiles,nameRoom,placeRoom,residentPosition,supplySpots,toWorld,fromWorld,move,onPorch,atExit,worldFloor});
})(typeof window==="undefined"?globalThis:window);
