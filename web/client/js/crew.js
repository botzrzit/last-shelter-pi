/* Saved camp crew schedule. Only active simulation time advances work/rest. */
(()=>{
"use strict";
const BOOST_SECONDS=360,BOOST_RATE=1.25,PENDING_CAP=3;
// Recruits are paced by account level; existing members are never removed.
const rows=[
 ["builder","سامر","عامل البناء","يساعدك في البناء ويصلح الأضرار البسيطة أو يجهز خشبًا.",5,"bench",24,8,{wood:4}],
 ["gardener","ليان","المزارعة","تسقي حقلًا جافًا أو تجمع أعشابًا قرب الملجأ.",7,"produce-store",20,9,{herb:2}],
 ["medic","ندى","المسعفة","تعالج المصاب القريب أو تجهز حقيبة إسعاف.",9,"health",32,11,{med:1}],
 ["scout","يونس","الكشّاف","يفرز خردة للملجأ ويمكن إرساله في رحلة استطلاع.",12,"scavenger",27,9,{scrap:4}],
 ["guard","كريمة","الحارسة","تراقب البوابة وتصد الزومبي القريب ليلًا.",15,"gate",22,8,{stone:2}]
];
const roles=Object.freeze(rows.map(([id,name,role,description,level,facility,taskSeconds,restSeconds,reward],i)=>
 Object.freeze({id,name,role,description,level,facility,taskSeconds,restSeconds,reward:Object.freeze(reward),order:i})));
const byId=new Map(roles.map(r=>[r.id,r]));
const role=id=>byId.get(id)||null;
const bounded=(n,min,max)=>Number.isFinite(n)?Math.min(max,Math.max(min,n)):min;
function read(raw){
 const clock=bounded(raw?.clock,0,240_000_000);
 const boostUntil=bounded(raw?.boostUntil,0,clock+BOOST_SECONDS);
 const members={};
 // Ignore invalid saves that skip earlier recruits; a valid existing crew stays intact.
 for(const r of roles){
  const m=raw?.members?.[r.id];
  if(!m||typeof m!=="object"||Array.isArray(m))break;
  members[r.id]={
   assigned:m.assigned===true,progress:bounded(m.progress,0,r.taskSeconds-.001),
   rest:bounded(m.rest,0,r.restSeconds),pending:Math.floor(bounded(m.pending,0,PENDING_CAP)),
   cycles:Math.floor(bounded(m.cycles,0,1e8))
  };
 }
 return {clock,boostUntil,members};
}
function canRecruit(crew,id,account){
 const spec=role(id);
 return !!(spec&&crew?.members&&!crew.members[id]&&Number.isInteger(account)&&account>=spec.level&&
  (!spec.order||crew.members[roles[spec.order-1].id]));
}
function recruit(crew,id,account){
 if(!canRecruit(crew,id,account))return false;
 crew.members[id]={assigned:false,progress:0,rest:0,pending:0,cycles:0};return true;
}
function assign(crew,id,enabled){
 const m=role(id)&&crew?.members?.[id];
 if(!m||typeof enabled!=="boolean"||m.assigned===enabled)return false;
 m.assigned=enabled;return true;
}
function status(crew,id){
 const m=role(id)&&crew?.members?.[id];
 return !m?"locked":!m.assigned?"idle":m.rest>1e-8?"rest":"work";
}
function boostRemaining(crew){return Math.max(0,(crew?.boostUntil||0)-(crew?.clock||0));}
function boost(crew){
 if(!crew?.members||boostRemaining(crew)>0)return false;
 crew.boostUntil=crew.clock+BOOST_SECONDS;
 if(crew.boostUntil<=crew.clock)return false;
 return true;
}
const rate=crew=>boostRemaining(crew)>0?BOOST_RATE:1;
function remaining(crew,id){
 const r=role(id),m=r&&crew?.members?.[id];
 if(!m)return 0;
 if(m.assigned&&m.rest>0)return m.rest;
 const left=Math.max(0,r.taskSeconds-m.progress);
 const boosted=Math.min(left/BOOST_RATE,boostRemaining(crew));
 return boosted+left-boosted*BOOST_RATE;
}
function tick(crew,dt,canWork=()=>true){
 if(!crew?.members||!(dt>0)||!Number.isFinite(dt))return [];
 const step=Math.min(1,dt),start=crew.clock,stop=start+step,done=[];
 // Split at expiry so the paid test effect never advances the following frame.
 const slices=start<crew.boostUntil&&crew.boostUntil<stop
  ?[[crew.boostUntil-start,BOOST_RATE],[stop-crew.boostUntil,1]]
  :[[step,start<crew.boostUntil?BOOST_RATE:1]];
 crew.clock=stop;
 for(const r of roles){
  const m=crew.members[r.id];if(!m)continue;
  for(const [span,pace] of slices){
   let t=span;
   if(m.rest>0){const slept=Math.min(m.rest,t);m.rest-=slept;t-=slept;}
   if(t<=0||!m.assigned||!canWork(r.id))continue;
   const need=Math.max(0,r.taskSeconds-m.progress)/pace;
   if(t<need-1e-9){m.progress+=t*pace;continue;}
   m.progress=0;m.rest=Math.max(0,r.restSeconds-(t-need));m.cycles++;
   done.push({id:r.id,cycle:m.cycles});
  }
 }
 return done;
}
function bank(crew,id){
 const m=role(id)&&crew?.members?.[id];
 if(!m||m.pending>=PENDING_CAP)return false;
 m.pending++;return true;
}
function collect(crew,id){
 const r=role(id),m=r&&crew?.members?.[id];if(!m?.pending)return null;
 const count=m.pending;m.pending=0;
 return Object.fromEntries(Object.entries(r.reward).map(([key,n])=>[key,n*count]));
}
window.LastShelterCrew=Object.freeze({roles,role,read,canRecruit,recruit,assign,status,remaining,tick,bank,collect,boost,boostRemaining,rate,BOOST_SECONDS,BOOST_RATE});
})();
