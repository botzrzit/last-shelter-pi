/* The expanded map's seasonal flora. All decoration is non-interactive and keeps the same ground anchors on reload. */
(()=>{
"use strict";
const F=window.LastShelterFrontier,R=window.LastShelterRailExpansion,E=window.LastShelterEastVillages,L=window.LastShelterLandmarks;
if(!F?.eastMainland||!E?.towns?.length||!R)return;
const SECTOR=360,MAX_BLEED=125;
const palettes={
 // Flower slots: poppy, lupin, buttercup, cornflower, daisy, wild rose, calendula, purple/white.
 // Scenery slots: dogrose, crabapple, broom, lilac, fern/rock, fungi, lavender, rowan.
 "morrow-junction":[[1,4,6,7],[1,4,7]],
 "stonepass-crossing":[[0,2,4,6],[2,4,7]],
 "cedar-siding":[[1,3,4,7],[3,4,6]],
 "kettle-switch":[[1,2,5,6],[1,5,7]],
 "blackriver-yard":[[0,3,4,7],[4,5,6]],
 "applefall":[[2,4,5,7],[0,1,2]],
 "split-stone":[[1,3,6,7],[3,4,6]],
 "honey-stack":[[0,2,5,6],[0,2,7]],
 "haycut-ridge":[[0,2,6,7],[1,2,5]],
 "copper-crest":[[1,3,5,6],[0,5,6]],
 "slag-bridge":[[0,3,5,7],[3,4,7]]
};
const wild=[
 // Anchors follow bends already present on the expansion trails rather than a repeated roadside strip.
 ["cedar-bloom",[[53680,4270],[54325,4090],[54820,4410],[55480,4210]],[1,3,5,7],[1,3,4,7]],
 ["applefall-meadow",[[54020,15125],[53420,15330],[54660,14500],[53380,14780]],[0,2,4,6],[0,2,7]],
 ["honeycap-grove",[[71040,11980],[71550,11680],[70550,12480],[71020,12650]],[1,3,4,7],[4,5,6]],
 ["far-coast-headland",[[84690,13025],[85150,13340],[85490,14000],[84720,15120],[83920,14540]],[2,3,5,7],[0,3,4,7]],
 ["stonepass-east-ridge",[[42640,9070],[43100,9160],[43620,8940],[44040,9240]],[0,1,2,4],[0,2,4]]
];
const key=(x,y)=>Math.floor(x/SECTOR)+":"+Math.floor(y/SECTOR);
const round=Math.round;
const distance=(x,y,a,b)=>Math.hypot(x-a,y-b);
const frac=(a,b,t)=>a+(b-a)*t;
function seed(name){let n=2166136261;for(const c of name)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
function rng(n){return ()=> (n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296;}
function railDistance(x,y,lines){
 let d=Infinity;
 for(const l of lines)for(let i=1;i<l.length;i++){
  const a=l[i-1],b=l[i],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.min(1,Math.max(0,((x-a[0])*dx+(y-a[1])*dy)/Math.max(1,dx*dx+dy*dy)));
  d=Math.min(d,distance(x,y,a[0]+dx*t,a[1]+dy*t));
 }
 return d;
}
const railLines=[R.tracks,...E.towns.map(t=>t.rails)].filter(l=>l?.length>1);
const arts=new Map((L?.items||[]).map(a=>[a.id,a]));
const fields=new Map(),plans=new Map();
const residents=[
 {town:R.town,district:R.district,roads:[R.path,...R.roads],rooms:[...R.rooms,...R.addresses],tracks:R.tracks,trains:[R.train]},
 ...E.towns.map(t=>({town:t,district:t.district,roads:t.roads,rooms:t.rooms,tracks:t.rails,trains:t.trains}))
];
function indexBoxes(array){
 const buckets=new Map();
 for(const b of array)for(let j=Math.floor(b.t/SECTOR);j<=Math.floor(b.b/SECTOR);j++)for(let i=Math.floor(b.l/SECTOR);i<=Math.floor(b.r/SECTOR);i++){
  const k=i+":"+j;let rows=buckets.get(k);if(!rows)buckets.set(k,rows=[]);rows.push(b);
 }
 return buckets;
}
function homeBox(h){
 const a=arts.get(h.id),w=h.w, height=w*(a?.ratio??.95);
 return {l:h.x-w*.49-14,r:h.x+w*.49+14,t:h.y-height-8,b:h.y+17};
}
const buildings=indexBoxes(residents.flatMap(t=>[...t.rooms,...t.trains].map(homeBox)));
const porches=indexBoxes(residents.flatMap(({rooms})=>rooms.map(h=>{
 const street=Number.isFinite(h.street)?h.street:12285,
  doorX=Number.isFinite(h.doorX)?h.doorX:h.x,doorY=Number.isFinite(h.doorY)?h.doorY:h.y+14;
 return {l:doorX-29,r:doorX+29,t:Math.min(street,doorY)-10,b:Math.max(street,doorY)+14};
})));
const marginFor=w=>Math.max(13,w*.42);
function collides(boxes,x,y,rx,up){
 for(let j=Math.floor((y-up)/SECTOR);j<=Math.floor((y+7)/SECTOR);j++)for(let i=Math.floor((x-rx)/SECTOR);i<=Math.floor((x+rx)/SECTOR);i++){
  if(boxes.get(i+":"+j)?.some(b=>x+rx>b.l&&x-rx<b.r&&y+7>b.t&&y-up<b.b))return true;
 }
 return false;
}
function safe(x,y,w,group,trees=[]){
 const rx=marginFor(w),up=w*(group==="scenery"?1.02:.72);
 if(!F.insidePlayable(x,y,Math.max(rx,up))||!F.clearOfTravel(x,y,Math.max(46,rx+19))||
    F.surfaceAt(x-rx,y-up*.48,87)||F.surfaceAt(x+rx,y-up*.48,87)||F.surfaceAt(x,y-up*.92,87))return false;
 if(railDistance(x,y,railLines)<rx+32||collides(buildings,x,y,rx,up)||collides(porches,x,y,rx,up))return false;
 for(const [kind,px,py,pw] of trees){
  if(!/oak|palm|bush|stump|rock|stonepair/i.test(kind))continue;
  if(Math.abs(px-x)<rx+pw*.30&&py>=y-up-7&&py-pw*.63<y+7)return false;
 }
 return true;
}
function pointsAlong(roads,rnd){
 const picks=[];
 for(const road of roads||[])for(let j=1;j<road.length;j++){
  const [a,b]=[road[j-1],road[j]],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  if(len<140)continue;
  const n=Math.min(6,Math.max(1,Math.floor(len/250)));
  for(let i=0;i<n;i++){
   const at=(i+.34+rnd()*.31)/n,sign=rnd()>.49?1:-1,rise=156+rnd()*118;
   const x=frac(a[0],b[0],at),y=frac(a[1],b[1],at);
   picks.push([x-dy/len*rise*sign,y+dx/len*rise*sign],[x+dy/len*rise*sign,y-dx/len*rise*sign]);
  }
 }
 return picks;
}
function activeIn(rect){
 if(rect.x+rect.w>F.legacyWidth+28&&rect.x<F.width&&rect.y<F.height&&rect.y+rect.h>0)return true;
 const d=R.district;
 return Math.abs(rect.x+rect.w/2-d.x)<d.w*.6+rect.w/2&&Math.abs(rect.y+rect.h/2-d.y)<d.h*.65+rect.h/2;
}
const regions=[
 ...residents.map(({town,district,roads})=>({name:town.id,town,district,roads,
  l:district.x-district.w*.59,r:district.x+district.w*.59,t:district.y-district.h*.64,b:district.y+district.h*.64})),
 ...wild.map(([name,anchors,flowers,scenery])=>({name,anchors,flowers,scenery,
  l:Math.min(...anchors.map(a=>a[0]))-490,r:Math.max(...anchors.map(a=>a[0]))+490,
  t:Math.min(...anchors.map(a=>a[1]))-490,b:Math.max(...anchors.map(a=>a[1]))+490}))
];
function plan(region){
 const {name}=region;
 if(plans.has(name))return plans.get(name);
 const placed=[],sectors=new Map(),pockets=[];
 const points=(a,b,p)=>(a[0]-p.x)**2+(a[1]-p.y)**2-((b[0]-p.x)**2+(b[1]-p.y)**2);
 function push(spot){
  const k=key(spot.x,spot.y);let o=sectors.get(k);if(!o)sectors.set(k,o=[]);o.push(spot);placed.push(spot);
 }
 function plant(name,anchor,palette,limits,rnd,ordinal){
  const [ax,ay]=anchor,trees=F.visible("props",ax-200,ay-165,400,365,115);
  const cluster=[];
  // Organic scrims, not constant grid points. A silhouette above each cluster frames the color.
  const angle=rnd()*Math.PI*2,spread=limits.wide?102:72;
  let scene=0,blossoms=0;
  for(let i=0;i<29;i++){
   if(blossoms>=limits.flowers&&scene>=limits.scenery)break;
   const group=i%4===0&&scene<limits.scenery?"scenery":"flowers";
   if(group==="flowers"&&blossoms>=limits.flowers)continue;
   const a=angle+i*2.39996323,r=(i===0?0:16+rnd()*spread),x=round(ax+Math.cos(a)*r),y=round(ay+Math.sin(a)*r*.70);
   const pool=palette[group==="flowers"?0:1],idx=pool[(ordinal+(group==="flowers"?blossoms:scene)+ (i<=1?0:rnd()>.78?1:0))%pool.length];
   const w=round(group==="flowers"?40+rnd()*30:(idx===1||idx===7?65+rnd()*20:39+rnd()*28));
   if(!safe(x,y,w,group,trees)||cluster.some(p=>distance(x,y,p.x,p.y)<Math.max(25,(w+p.w)*.40))||
      placed.some(p=>distance(x,y,p.x,p.y)<Math.max(20,(w+p.w)*.34)))continue;
   if(limits.district&&(Math.abs(x-limits.district.x)>limits.district.w*.57||Math.abs(y-limits.district.y)>limits.district.h*.62))continue;
   cluster.push({id:name,group,idx,x,y,w});
   if(group==="flowers")blossoms++;else scene++;
  }
  if(blossoms<2)return false;
  pockets.push(Object.freeze({id:name,x:ax,y:ay,count:cluster.length,palette:palette[0].slice()}));
  for(const p of cluster)push(Object.freeze(p));
  return true;
 }
 if(region.town){
  const {town,district,roads}=region,rand=rng(seed(name)),palette=palettes[name],used=[];
  const candidates=pointsAlong(roads,rand);
  for(let i=0;i<32;i++){
   const a=i*2.39996+rand()*.7,r=150+rand()*780;
   candidates.push([town.x+Math.cos(a)*r,town.y+Math.sin(a)*r]);
  }
  // Pick a showpiece near the label, then seed separated groups along the village's actual routes.
  const ranked=candidates.map((p,i)=>({p,s:points(p,[town.x,town.y],town)+(i>0?rand()*115000:0)})).sort((a,b)=>a.s-b.s);
  for(const {p} of ranked){
   if(used.length>=9)break;
   if(used.some(q=>distance(...p,...q)<192))continue;
   if(plant(name,p,palette,{flowers:4+(used.length%3===0),scenery:2,district},rand,used.length))used.push(p);
  }
 }else{
  const rand=rng(seed(name));
  for(const [i,[x,y]] of region.anchors.entries()){
   const a=rand()*Math.PI*2;
   for(let j=0;j<8;j++){
    const t=j===0?0:100+j*34,b=a+j*2.39996;
    if(plant(name,[round(x+Math.cos(b)*t),round(y+Math.sin(b)*t)],[region.flowers,region.scenery],{flowers:7,scenery:3,wide:true},rand,i))break;
   }
  }
 }
 const bank=Object.freeze({sectors,placed:Object.freeze(placed),pockets:Object.freeze(pockets)});
 plans.set(name,bank);return bank;
}
function visible(x,y,w,h){
 if(![x,y,w,h].every(Number.isFinite)||w<=0||h<=0||!activeIn({x,y,w,h}))return [];
 const out=[];
 const l=Math.floor((x-MAX_BLEED)/SECTOR),r=Math.ceil((x+w+MAX_BLEED)/SECTOR);
 const t=Math.floor((y-12)/SECTOR),b=Math.ceil((y+h+MAX_BLEED)/SECTOR);
 // The camera never approaches the atlas' full extent; bound external preview/inspection queries too.
 if((r-l+1)*(b-t+1)>800)return [];
 for(const region of regions){
  if(region.r+MAX_BLEED<x||region.l-MAX_BLEED>x+w||region.b+MAX_BLEED<y||region.t-MAX_BLEED>y+h)continue;
  const {sectors}=plan(region);
  for(let j=t;j<=b;j++)for(let i=l;i<=r;i++)for(const p of sectors.get(i+":"+j)||[]){
   if(p.x+p.w*.5<x||p.x-p.w*.5>x+w||p.y+7<y||p.y-p.w*1.30>y+h)continue;
   out.push(p);
  }
 }
 return out.sort((a,b)=>a.y-b.y||a.x-b.x);
}
function image(group){
 if(!fields.has(group)){
  const im=new Image();im.decoding="async";im.src="assets/frontier/bloom-v229/"+group+".webp";fields.set(group,im);
 }
 return fields.get(group);
}
function draw(ctx,cam,w,h){
 const manifest=window.LastShelterFrontierBloomArt;
 if(!manifest)return 0;
 let count=0;
 for(const p of visible(cam.x,cam.y,w,h)){
  const q=manifest[p.group]?.[p.idx];if(!q)continue;
  const im=image(p.group);
  if(!im.complete||!im.naturalWidth||q.x<0||q.y<0||q.w<=0||q.h<=0||q.x+q.w>im.naturalWidth||q.y+q.h>im.naturalHeight)continue;
  const ratio=q.h/q.w,foot=p.group==="scenery"?.93:.90,max=p.w*(p.group==="scenery"?1.06:.78);
  const dw=Math.min(p.w,max/ratio),dh=dw*ratio;
  if(p.y-dh*foot>cam.y+h||p.y+dh*(1-foot)<cam.y)continue;
  ctx.drawImage(im,q.x,q.y,q.w,q.h,p.x-dw*.5,p.y-dh*foot,dw,dh);count++;
 }
 return count;
}
window.LastShelterFrontierBloom=Object.freeze({draw,visible,points:()=>regions.flatMap(r=>plan(r).placed),pockets:()=>regions.flatMap(r=>plan(r).pockets),visitedRegions:()=>plans.size,clear:(p)=>safe(p.x,p.y,p.w,p.group)});
})();
