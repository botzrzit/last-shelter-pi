/* Persistent post-story projects; never alters campaign progress or the player's save schema elsewhere. */
(()=>{
"use strict";
const int=(v,max)=>Number.isSafeInteger(v)?Math.max(0,Math.min(max,v)):0;
const tasks=Object.freeze([
 Object.freeze({id:"walls",title:"تحصين المحيط",brief:"ابنِ أو دعّم أو أصلح قطعًا مختلفة من سور الملجأ.",icon:"wall.svg",material:"stone",base:8,work:2,pace:1.0,window:47}),
 Object.freeze({id:"works",title:"إعادة تشغيل الورش",brief:"ابنِ أو طوّر أو أصلح منشأة. إذا اكتملت ترقياتك، اصنع دفعة في الورشة بدلًا من ذلك.",icon:"bench.svg",material:"scrap",base:9,work:1,pace:.93,window:43}),
 Object.freeze({id:"stock",title:"احتياطي الإمداد",brief:"اجمع من الطبيعة أو افتح صناديق أو استلم إنتاج المنشآت أو احصد من الحقول.",icon:"warehouse.svg",material:"wood",base:16,work:3,pace:1.12,window:46})
]);
const campSeconds=180,maxRound=1_000_000;
const key=/^[a-z0-9:-]{1,48}$/i;
const byRound=round=>tasks[round%tasks.length];
function targets(round){
 const task=byRound(round),tier=Math.min(4,Math.floor(round/3));
 return {task,tier,work:task.work+(task.id==="stock"?Math.floor(tier/2):0),cost:task.base+tier*2,
  reward:{wood:22+tier*4,scrap:14+tier*3,stone:10+tier*2,coins:5+tier}};
}
function read(raw){
 const round=int(raw?.round,maxRound);
 const spec=targets(round);
 const phase=["idle","preparing","defense","reward"].includes(raw?.phase)?raw.phase:"idle";
 const marks=Array.isArray(raw?.marks)?[...new Set(raw.marks.filter(k=>typeof k==="string"&&key.test(k)))].slice(0,8):[];
 const progress=int(raw?.progress,spec.work),paid=raw?.paid===true;
 return {round,phase,marks:phase==="idle"?[]:marks,progress:phase==="idle"?0:progress,paid:phase!=="idle"&&paid,
  night:phase==="defense"?int(raw?.night,99999999):0,retries:phase==="idle"?0:int(raw?.retries,999999)};
}
function start(raw){
 const s=read(raw);return s.phase==="idle"?{...s,phase:"preparing"}:null;
}
function contribute(raw,available){
 const s=read(raw),spec=targets(s.round);
 if(s.phase!=="preparing"||s.paid||!Number.isFinite(available)||available<spec.cost)return null;
 return {next:{...s,paid:true},material:spec.task.material,cost:spec.cost};
}
function event(raw,e){
 const s=read(raw),spec=targets(s.round),task=spec.task.id;
 if(s.phase!=="preparing"||s.progress>=spec.work||!e)return null;
 if(task==="walls"){
  if(!["construction","reinforce","repair"].includes(e.type)||typeof e.wall!=="string"||!key.test(e.wall)||s.marks.includes(e.wall))return null;
  return {...s,marks:[...s.marks,e.wall],progress:s.progress+1};
 }
 if(task==="works"?(e.type==="craft"||!!e.facility&&["construction","repair"].includes(e.type)):
    ["forage","cache","produce","harvest"].includes(e.type)){
  return {...s,progress:Math.min(spec.work,s.progress+Math.max(1,int(e.amount,12)))};
 }
 return null;
}
const ready=s=>s.phase==="preparing"&&s.paid&&s.progress>=targets(s.round).work;
function arm(raw,night){
 const s=read(raw),n=int(night,99999999);
 return ready(s)&&n>0?{...s,phase:"defense",night:n}:null;
}
function dawn(raw,{night,won,seconds}){
 const s=read(raw);
 if(s.phase!=="defense"||s.night!==night)return null;
 return won&&seconds>=campSeconds?{...s,phase:"reward",night:0}:
  {...s,phase:"preparing",night:0,retries:Math.min(999999,s.retries+1)};
}
function claim(raw){
 const s=read(raw);
 if(s.phase!=="reward"||s.round>=maxRound)return null;
 return {next:read({round:s.round+1}),reward:targets(s.round).reward};
}
function pressure(raw,night,elapsed,base){
 if(raw?.phase!=="defense"||raw.night!==night)return null;
 const round=int(raw.round,maxRound),t=byRound(round),tier=targets(round).tier;
 return {open:elapsed%60<Math.min(48,t.window+tier*.5),interval:Math.max(2.75,base*t.pace*(1-tier*.035))};
}
window.LastShelterReconstruction=Object.freeze({read,targets,start,contribute,event,ready,arm,dawn,claim,pressure,campSeconds});
})();
