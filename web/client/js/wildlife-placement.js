/* Per-play-session wildlife layout. Canonical IDs are save keys, not positions. */
(()=>{
"use strict";
function hash(s){
 let h=2166136261;
 for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);
 return (h^h>>>16)>>>0;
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
 return Object.freeze({seed,order,homes,perch:id=>key("roof:"+id)%100<76});
}
window.LastShelterWildlifePlacement=Object.freeze({create,hash});
})();
