/* Per-play-session wildlife layout. Canonical IDs are save keys, not positions. */
(()=>{
"use strict";
function hash(s){
 let h=2166136261;
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);
 return (h^h>>>16)>>>0;
}
// World distances are gameplay feet, the same coordinate system used for sprint costs.
const SHELTER_RADIUS=7000;
function outsideShelter(x,y,home,margin=0){
 return (x-home.x)**2+(y-home.y)**2>=(SHELTER_RADIUS+margin)**2;
}
function create(seed=Math.floor(Math.random()*4294967296)){
 const key=(name)=>hash(seed+":"+name);
 const order=(name,items)=>items.map((value,index)=>({value,index,rank:key(name+":"+index)}))
  .sort((a,b)=>a.rank-b.rank||a.index-b.index).map(o=>o.value);
 function homes(species,anchors,clear,reserved=[]){
  const r=species==="wolf"?12:13;
  const radii=species==="wolf"?[78,118,156,36]:[60,96,130,28];
  return anchors.map((s,index)=>{
   if(!s)return {id:species+index,unavailable:true};
   const point=Array.isArray(s)?{x:s[0],y:s[1]}:s;
   const id=point.id??species+index,name=species+":"+id;
   const phase=key(name+":phase")/4294967296*Math.PI*2;
   const sample=(radius,i)=>{
    const a=phase+i*Math.PI/6;
    return {x:Math.round(point.x+Math.cos(a)*radius),y:Math.round(point.y+Math.sin(a)*radius)};
   };
   const near=order(name+":near",Array.from({length:12},(_,i)=>sample(radii[3],i)));
   const away=order(name+":away",radii.slice(0,3).flatMap(radius=>Array.from({length:12},(_,i)=>sample(radius,i))));
   const result=[...away,...near,point].find(p=>reserved.every(o=>Math.hypot(p.x-o.x,p.y-o.y)>=54)&&clear(p.x,p.y,r,point));
   if(!result)return {...point,id,unavailable:true};
   reserved.push(result);return {...point,id,x:result.x,y:result.y};
  });
 }
 // One encounter location in each viable map cell. Jitter inside each cell and
 // keep cell IDs stable between layouts so a saved hunt cooldown cannot be reset.
 function wideHomes(species,bounds,clear,reserved=[],legacy=[]){
  const {width,height,home}=bounds,r=species==="wolf"?12:13;
  const span=species==="wolf"?3950:2080,edge=118;
  const headings=["north","east","south","west"];
  const cells=[];
  for(let col=0;col<Math.ceil(width/span);col++)for(let row=0;row<Math.ceil(height/span);row++){
   const left=col*span+edge,top=row*span+edge,right=Math.min(width,(col+1)*span)-edge,bottom=Math.min(height,(row+1)*span)-edge;
   if(left>=right||top>=bottom||!outsideShelter(right,bottom,home,1)&&!outsideShelter(left,top,home,1)&&
      !outsideShelter(left,bottom,home,1)&&!outsideShelter(right,top,home,1))continue;
   const name=species+"-sector-"+col+"-"+row;
   const point=(fx,fy)=>({x:Math.round(left+(right-left)*fx),y:Math.round(top+(bottom-top)*fy)});
   const candidates=Array.from({length:12},(_,i)=>point(
    (key(name+":x:"+i)%1000+.5)/1000,(key(name+":y:"+i)%1000+.5)/1000));
   candidates.push(point(.5,.5),point(.22,.22),point(.78,.22),point(.22,.78),point(.78,.78));
   const next=candidates.find(p=>outsideShelter(p.x,p.y,home,r)&&
    !reserved.some(o=>Math.abs(p.x-o.x)<112&&Math.abs(p.y-o.y)<112&&Math.hypot(p.x-o.x,p.y-o.y)<112)&&clear(p.x,p.y,r));
   if(!next)continue;
   reserved.push(next);cells.push({...next,id:name,...(species==="wolf"?{heading:headings[key(name)%4]}:{})});
  }
  // Existing cooldown IDs belong to the closest few relocated encounters.
  const nearest=[...cells].sort((a,b)=>Math.hypot(a.x-home.x,a.y-home.y)-Math.hypot(b.x-home.x,b.y-home.y));
  legacy.forEach((s,i)=>{if(nearest[i])nearest[i].id=s.id??species+i;});
  return cells;
 }
 return Object.freeze({seed,order,homes,wideHomes,perch:id=>key("roof:"+id)%100<76});
}
window.LastShelterWildlifePlacement=Object.freeze({create,hash,outsideShelter,shelterRadius:SHELTER_RADIUS});
})();
