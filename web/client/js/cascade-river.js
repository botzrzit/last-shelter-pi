/* North Fork: rounded winding river, topographically placed cascades and real water collision. */
(()=>{
"use strict";
const id="northfork-falls";
const points=[
 [23617,2985,2],[23629,3013,16],[23648,3050,44],[23667,3100,67],[23726,3240,67],[23810,3342,76],[23943,3382,62],
 [24041,3501,56],[24026,3632,65],[24155,3776,83],[24393,3821,91],[24547,3910,110],
 [24552,4051,91],[24692,4202,97],[24910,4197,123],[25002,4296,144],[24976,4415,126],[24873,4446,92],[24798,4477,67],[24726,4491,39],[24662,4488,2]
];
const at=(i,k)=>points[Math.max(0,Math.min(points.length-1,i))][k];
const sample=[];
for(let i=0;i<points.length-1;i++)for(let k=0;k<12;k++){
 const t=k/12;
 const cat=j=>.5*((2*at(i,j))+(-at(i-1,j)+at(i+1,j))*t+(2*at(i-1,j)-5*at(i,j)+4*at(i+1,j)-at(i+2,j))*t*t+
  (-at(i-1,j)+3*at(i,j)-3*at(i+1,j)+at(i+2,j))*t*t*t);
 sample.push([cat(0),cat(1),cat(2)]);
}
sample.push(points.at(-1));
const bankSides=[1,-1].map(side=>sample.map((s,i)=>{
 const a=sample[Math.max(0,i-1)],b=sample[Math.min(sample.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
 const rough=1+.034*Math.sin(i*2.3)+.022*Math.cos(i*.71);
 return [s[0]-dy/l*s[2]*side*rough,s[1]+dx/l*s[2]*side*rough];
}));
const outline=Object.freeze(bankSides[0].concat(bankSides[1].slice().reverse()).map(Object.freeze));
const bounds={left:23340,right:25255,top:2820,bottom:4630};
const cliffs=Object.freeze([
 {x:23617,y:3207,hw:43,hh:26},{x:23806,y:3206,hw:48,hh:29},
 {x:23954,y:3508,hw:36,hh:28},{x:24113,y:3501,hw:35,hh:23},
].map(Object.freeze));
const approach=Object.freeze([[23010,2885],[23234,3078],[23493,3174],[23543,3232]].map(Object.freeze));
const bridge=Object.freeze({left:23841,right:24228,y:3634,half:46,clearHalf:39});
const onDeck=(x,y,pad=0)=>x>=bridge.left-pad&&x<=bridge.right+pad&&Math.abs(y-bridge.y)<=bridge.half+pad;
const bridgeTrails=Object.freeze([
 [[23543,3232],[23587,3370],[23662,3500],[23744,3586],[23805,3634],[23841,3634]],
 [[24228,3634],[24290,3634],[24352,3598],[24430,3600],[24506,3652]],
].map(path=>Object.freeze(path.map(Object.freeze))));
const mark=Object.freeze({id,name:"شلالات المجرى الشمالي",label:"شلالان متدرجان يفتحان على نهر متعرج بين الصخور، مع نقطة مشاهدة على الضفة الغربية.",x:23522,y:3225,r:193,type:"nature"});
const props=Object.freeze([
 ["stonePair",23603,3031,84],["roundRock",23706,3063,97],["flatRock",23589,3075,71],
 ["roundRock",23478,3093,66],["goldOak",23469,3320,101],["grassA",23561,3278,54],
 ["oak",23720,2892,116],["roundRock",23835,3272,73],["grassB",23878,3330,66],
 ["deepOak",24131,3302,127],["roundRock",23899,3596,105],["grassA",23914,3584,58],
 ["goldOak",24047,3787,101],["stonePair",24308,3680,75],["oak",24437,3657,115],
 ["grassA",24318,3967,72],["roundRock",24473,4115,63],["goldOak",24753,4059,125],
 ["stonePair",24830,4500,89],["oak",25078,4519,119]
].map(Object.freeze));
const stripes=[];
function nodes(y){
 const out=[];
 for(let i=0,j=outline.length-1;i<outline.length;j=i++){
  const [ax,ay]=outline[i],[bx,by]=outline[j];
  if((ay>y)!==(by>y))out.push(ax+(bx-ax)*(y-ay)/(by-ay));
 }
 return out.sort((a,b)=>a-b);
}
for(let y=bounds.top+4;y<bounds.bottom;y+=8){
 const row=nodes(y);
 for(let i=0;i<row.length;i+=2)stripes.push(Object.freeze({x:(row[i]+row[i+1])/2,y,hw:(row[i+1]-row[i])/2,hh:4,cascade:true}));
}
// Split only the water scanlines beneath the deck; the river remains solid elsewhere.
const bridgeRim=Object.freeze([-1,1].map(side=>Object.freeze({x:(bridge.left+bridge.right)/2,y:bridge.y+side*43,hw:(bridge.right-bridge.left)/2-7,hh:4,bridgeRail:true})));
const passageStripes=stripes.flatMap(b=>{
 if(Math.abs(b.y-bridge.y)+b.hh>bridge.clearHalf||b.x+b.hw<=bridge.left||b.x-b.hw>=bridge.right)return [b];
 const a=b.x-b.hw,z=b.x+b.hw,n=[];
 if(a<bridge.left)n.push(Object.freeze({...b,x:(a+bridge.left)/2,hw:(bridge.left-a)/2}));
 if(z>bridge.right)n.push(Object.freeze({...b,x:(z+bridge.right)/2,hw:(z-bridge.right)/2}));
 return n;
});
const inRange=(x,y,pad=0)=>x>=bounds.left-pad&&x<=bounds.right+pad&&y>=bounds.top-pad&&y<=bounds.bottom+pad;
function solids(p,r=0){
 if(!p||!inRange(p.x,p.y,r))return [];
 return [...passageStripes,...cliffs,...bridgeRim].filter(o=>Math.abs(o.x-p.x)<=o.hw+r&&Math.abs(o.y-p.y)<=o.hh+r);
}
function wet(x,y,pad=0){
 if(!inRange(x,y,pad))return false;
 return stripes.some(o=>Math.abs(o.x-x)<=o.hw+pad&&Math.abs(o.y-y)<=o.hh+pad)||cliffs.some(o=>Math.abs(o.x-x)<=o.hw+pad&&Math.abs(o.y-y)<=o.hh+pad);
}
function distanceFromTrail(x,y){
 let dist=Infinity;
 for(const path of [approach,...bridgeTrails,[[bridge.left,bridge.y],[bridge.right,bridge.y]]])for(let i=1;i<path.length;i++){
  const [x0,y0]=path[i-1],[x1,y1]=path[i],dx=x1-x0,dy=y1-y0,t=Math.max(0,Math.min(1,((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy)));
  dist=Math.min(dist,Math.hypot(x-x0-t*dx,y-y0-t*dy));
 }
 return dist;
}
const riverResites=new Map();
function margin(row){
 const [type,x,y,w]=row;
 if(x<22828||x>25300||y<2780||y>4700)return row;
 const test=(xx,yy)=>wet(xx,yy-w*.30,Math.min(35,w*.27))||distanceFromTrail(xx,yy-w*.40)<29+w*.32;
 if(!test(x,y))return row;
 const key=type+":"+x.toFixed(3)+":"+y.toFixed(3);
 if(riverResites.has(key))return riverResites.get(key);
 let match=null;
 for(let d=54;d<440&&!match;d+=43)for(const a of [0,Math.PI,Math.PI/2,-Math.PI/2,.8,2.3,-.8,-2.3]){
  const xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d;
  if(!test(xx,yy)&&xx>22865&&yy>2720){
   match=Object.freeze([type,xx,yy,w,...row.slice(4)]);break;
  }
 }
 riverResites.set(key,match||row);return match||row;
}
function trace(ctx,rows,closed=false){
 ctx.beginPath();for(let i=0;i<rows.length;i++)i?ctx.lineTo(...rows[i]):ctx.moveTo(...rows[i]);if(closed)ctx.closePath();
}
const visible=(c,w,h)=>c.x+w>bounds.left-525&&c.x<bounds.right+35&&c.y+h>bounds.top-130&&c.y<bounds.bottom+45;
const material=new Image();material.src="assets/terrain/frontier/dry.webp";
const patterns=new WeakMap();
function drawPath(ctx,c,w,h){
 if(!visible(c,w,h))return;
 ctx.lineCap="round";ctx.lineJoin="round";
 for(const path of bridgeTrails)for(const [width,color] of [[65,"#7e755451"],[55,"#aa967267"],[39,"#a28c657b"]]){
  trace(ctx,path);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
 }
 trace(ctx,approach);ctx.lineCap="round";ctx.lineJoin="round";ctx.lineWidth=52;ctx.strokeStyle="#a18c5c99";ctx.stroke();
 let tex=patterns.get(ctx);
 if(!tex&&material.complete&&material.naturalWidth){tex=ctx.createPattern(material,"repeat");if(tex)patterns.set(ctx,tex);}
 if(tex){ctx.globalAlpha=.28;trace(ctx,approach);ctx.lineWidth=33;ctx.strokeStyle=tex;ctx.stroke();ctx.globalAlpha=1;}
 ctx.fillStyle="#8b826470";ctx.fillRect(23508,3205,69,48);
}
function stoneFace(ctx,points,fill,edge,width=1.3){
 trace(ctx,points,true);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke();
}
function drawCliff(ctx,x,y,w,side,drop,seed){
 const a=side*1.0;
 const wing=(dx,dy)=>[x+dx*a,y+dy];
 stoneFace(ctx,[wing(0,-8),wing(w*.19,5),wing(w*.40,-1),wing(w*.58,18),wing(w*.84,12),wing(w*1.05,4),wing(w*1.12,-15),wing(w*.99,-drop*.31),wing(w*.83,-drop*.68),wing(w*.60,-drop*.79),wing(w*.16,-drop)],"#766957","#493f33",1.9);
 stoneFace(ctx,[wing(0,-8),wing(w*.34,-5),wing(w*.31,-drop*.83),wing(w*.16,-drop)],"#9b8a70","#5c5043");
 stoneFace(ctx,[wing(w*.34,-5),wing(w*.61,13),wing(w*.63,-drop*.58),wing(w*.31,-drop*.83)],"#8b7864","#5f5444");
 stoneFace(ctx,[wing(w*.61,13),wing(w*.99,16),wing(w*.77,-drop*.72),wing(w*.63,-drop*.58)],"#695f51","#4d4537");
 stoneFace(ctx,[wing(0,-drop*.85),wing(w*.16,-drop),wing(w*.44,-drop*.88),wing(w*.49,-drop*.79),wing(w*.77,-drop*.72),wing(w*.90,-drop*.97),wing(w*.71,-drop*1.10),wing(w*.55,-drop*1.04),wing(w*.33,-drop*1.25),wing(w*.22,-drop*1.19)],"#a09275","#665a47",2);
 for(let k=0;k<22;k++){
  const dx=w*(.05+((k*31+seed)%91)/105),dy=-drop*(.11+((k*17)%87)/109);
  ctx.strokeStyle=k%3===1?"#b2a08291":"#534738a8";ctx.lineWidth=1+(k%2)*.5;
  trace(ctx,[wing(dx,dy),wing(dx+w*.08,dy+3),wing(dx+w*.14,dy+2)]);ctx.stroke();
 }
}
const drops=Object.freeze([[23723,3246,121,73],[24042,3509,103,48]].map(Object.freeze));
function drawFalls(ctx,c,w,h,t){
 for(let ix=0;ix<drops.length;ix++){
  const [x,y,width,drop]=drops[ix],L=width/2;
  if(x+L+126<c.x||x-L-126>c.x+w||y+53<c.y||y-drop-40>c.y+h)continue;
  const drift=ix?-.10:.09;
  drawCliff(ctx,x-L,y,ix?73:94,-1,drop,13);
  drawCliff(ctx,x+L,y,ix?81:110,1,drop,18);
  const fill=ctx.createLinearGradient(x,y-drop,x+drift*width,y+8);
  fill.addColorStop(0,"#548b91");fill.addColorStop(.33,"#8cbbb7");
  fill.addColorStop(.75,"#b5d1c8");fill.addColorStop(1,"#9ec3bf");
  stoneFace(ctx,[[x-L+7,y-drop-4],[x+L-9,y-drop-3],[x+L+drift*width,y+3],
   [x+L*.39,y+15],[x-L*.47,y+12],[x-L+drift*width,y+2]],fill,"#739e97",1.2);
  ctx.lineCap="round";
  for(let i=0;i<23;i++){
   const u=(i+.5)/23,d=(t*(.76+(i%5)*.17)+i*.273)%1;
   const X=x-L+9+(width-18)*u,Y=y-drop+d*drop;
   const Long=Math.min(drop*(1-d)+8,10+(i%4)*7);
   ctx.strokeStyle=["#e0e6d08c","#badfdbbc","#4777888e","#f5edcf71"][i%4];ctx.lineWidth=1.5+(i%3)*.68;
   ctx.beginPath();ctx.moveTo(X+drift*d*width,Y);
   ctx.quadraticCurveTo(X+drift*d*width+3,Y+Long*.57,X+drift*d*width+1.5,Y+Long);ctx.stroke();
  }
  const plume=ctx.createRadialGradient(x+drift*width,y+12,3,x+drift*width,y+12,L*1.04);
  plume.addColorStop(0,"#e5e6cb51");plume.addColorStop(.5,"#c7ded32a");plume.addColorStop(1,"#b8d7d100");
  ctx.fillStyle=plume;ctx.fillRect(x-L*1.2,y-L*.9,L*2.4,L*1.9);
  // Soft impact foam dissipates into rings, with no collision beyond the actual banks.
  for(let i=0;i<16;i++){
   const k=(t*.59+i*.137)%1;
   const ax=x+(i*37%84)-42,ay=y+4+k*22+i%3*3;
   const rx=6+(i%6)*3+k*12;
   ctx.strokeStyle="rgba(221,234,216,"+(.48*(1-k))+")";ctx.lineWidth=1+(i%2)*.7;
   ctx.beginPath();ctx.ellipse(ax,ay,rx,3+k*5,.11,0,Math.PI*2);ctx.stroke();
  }
 }
}
const bridgeArt=new Image();bridgeArt.decoding="async";bridgeArt.src="assets/frontier/north-fork-steel-bridge.webp";
function drawBridge(ctx,c,w,h){
 const {left,right,y,half}=bridge;
 if(c.x+w<left||c.x>right||c.y+h<y-half-15||c.y>y+half+15)return;
 const width=right-left;
 ctx.fillStyle="#1b303360";ctx.fillRect(left+4,y-half+8,width,2*half);
 ctx.fillStyle="#72716a";ctx.fillRect(left,y-half+5,width,2*half-10);
 for(let x=left+6;x<right;x+=26){
  ctx.fillStyle="#1c282d76";ctx.fillRect(x,y-half+9,.9,2*half-18);
 }
 if(bridgeArt.complete&&bridgeArt.naturalWidth)ctx.drawImage(bridgeArt,left,y-half-5,width,2*half+10);
 for(const xx of [left,right-8]){
  ctx.fillStyle="#5b564c";ctx.fillRect(xx,y-half+4,8,2*half-8);
  ctx.fillStyle="#a09580";ctx.fillRect(xx,y-half+5,5,2*half-10);
 }
}
function draw(ctx,c,w,h,seconds=0){
 if(!visible(c,w,h))return;
 ctx.save();drawPath(ctx,c,w,h);
 const lake=window.LastShelterLandscape;
 if(!lake?.wetland?.(ctx,[outline],c,w,h)){
  trace(ctx,outline,true);ctx.lineWidth=34;ctx.strokeStyle="#a694678b";ctx.stroke();
 }
 trace(ctx,outline,true);ctx.lineWidth=10;ctx.strokeStyle="#63764e80";ctx.stroke();
 const g=ctx.createLinearGradient(23700,3100,25050,4410);
 g.addColorStop(0,"#3f7177");g.addColorStop(.40,"#416f75");g.addColorStop(.66,"#2b535f");g.addColorStop(1,"#44665f");
 trace(ctx,outline,true);ctx.fillStyle=g;ctx.fill();
 ctx.save();trace(ctx,outline,true);ctx.clip();
 ctx.lineWidth=16;ctx.strokeStyle="#718e7363";trace(ctx,outline,true);ctx.stroke();
 ctx.lineWidth=3;ctx.strokeStyle="#aec2a764";trace(ctx,outline,true);ctx.stroke();
 const t=Number.isFinite(seconds)?seconds:0;
 for(let i=4;i<sample.length-4;i+=2){
  const [x,y,width]=sample[i],a=sample[i-1],b=sample[i+1];
  if(x+136<c.x||x-136>c.x+w||y+115<c.y||y-115>c.y+h)continue;
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,tx=dx/l,ty=dy/l;
  for(let j=0;j<3;j++){
   const pos=((i*67+j*31)%99/99-.5)*1.54*width,along=((t*(18+j*4)+i*11)%39)-19;
   const u=x-ty*pos+tx*along,v=y+tx*pos+ty*along,r=7+((i*13+j*11)%26);
   ctx.strokeStyle=["#bccfc179","#8cb4b17e","#5e8b8a67"][j];ctx.lineWidth=1+j*.38;
   ctx.beginPath();ctx.moveTo(u,v);ctx.quadraticCurveTo(u+tx*r*.53-ty,v+ty*r*.53+tx,u+tx*r,v+ty*r);ctx.stroke();
  }
 }
 ctx.restore();drawFalls(ctx,c,w,h,t);drawBridge(ctx,c,w,h);ctx.restore();
}
function onMap(scale,seen){
 if(!seen.includes(id))return "";
 const pts=outline.map(([x,y])=>(x*scale).toFixed(2)+","+(y*scale).toFixed(2)).join(" ");
 return '<polygon points="'+pts+'" class="map-water"/><line x1="'+bridge.left*scale+'" y1="'+bridge.y*scale+'" x2="'+bridge.right*scale+'" y2="'+bridge.y*scale+'" stroke="#b5ac8d" stroke-width="0.8"/>';
}
window.LastShelterNorthFork=Object.freeze({id,mark,approach,bridge,bridgeTrails,onDeck,outline,props,wet,margin,solids,draw,onMap,distanceFromTrail});
})();
