/* Optional scout routes. These spend played daylight, not wall-clock time. */
(()=>{
"use strict";
const MAX_TIME=60_000_000;
const nowValue=n=>Number.isFinite(n)&&n>=0&&n<=MAX_TIME?n:null;
const routes=Object.freeze([
 {id:"orchard",name:"دورية البستان",site:"بستان القِطاف الأخير",summary:"دور قصير قرب الملجأ؛ يعود الكشّاف ببعض ألواح السياج وقطع الخردة.",image:"assets/regions/orchard.webp",duration:45,reward:{wood:10,scrap:4}},
 {id:"depot",name:"رحلة مستودع الشحن",site:"مستودع الشحن",summary:"مشوار أبعد إلى ساحة التحميل؛ مؤن أكثر، لكن الكشّاف يبقى غائبًا مدة أطول.",image:"assets/regions/depot.webp",duration:105,reward:{wood:18,scrap:14,med:1}},
].map(r=>Object.freeze({...r,reward:Object.freeze(r.reward)})));
const table=new Map(routes.map(r=>[r.id,r]));
function read(raw){
 const route=table.get(raw?.route),departedAt=nowValue(raw?.departedAt);
 if(!route||departedAt===null||departedAt+route.duration>MAX_TIME)return null;
 return {route:route.id,departedAt,plannedNightStop:raw.plannedNightStop===true};
}
function view(raw,elapsed){
 const state=read(raw),time=nowValue(elapsed);
 if(!state||time===null)return {status:"idle",route:null,remaining:0,progress:0,waitedAtDusk:false};
 const route=table.get(state.route),spent=Math.max(0,time-state.departedAt);
 const remaining=Math.max(0,route.duration-spent);
 return {status:remaining>0?"travel":"ready",route,remaining,progress:1-remaining/route.duration,waitedAtDusk:state.plannedNightStop};
}
function isAway(raw,elapsed){return view(raw,elapsed).status==="travel";}
function depart(raw,id,{elapsed,daylight,scout,day}={}){
 const route=table.get(id),time=nowValue(elapsed);
 if(!route||time===null||time+route.duration>MAX_TIME||!Number.isFinite(daylight)||!day||daylight<=0)
  return {ok:false};
 // A finished route still holds unclaimed loot. Do not overwrite it when starting another.
 if(read(raw)||!scout||scout.assigned===true||(scout.rest||0)>0||(scout.pending||0)>0)return {ok:false};
 return {ok:true,next:{route:id,departedAt:time,plannedNightStop:daylight<route.duration}};
}
function collect(raw,elapsed){
 const state=view(raw,elapsed);if(state.status!=="ready")return {ok:false};
 return {ok:true,next:null,rewards:{...state.route.reward}};
}
window.LastShelterExpeditions=Object.freeze({routes,read,view,isAway,depart,collect});
})();
