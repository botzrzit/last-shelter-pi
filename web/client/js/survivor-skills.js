/* Character skills use earned XP only and never reduce existing inventory. */
(()=>{
"use strict";
const maxHealth=200,rankMax=5;
const list=Object.freeze([
 {id:"health",name:"الصحة",icon:"heart.svg",info:"يزيد الحد الأقصى للصحة 10 نقاط لكل رتبة، حتى 200."},
 {id:"movement",name:"سرعة الحركة",icon:"play.webp",info:"يزيد سرعة المشي والجري 2.5٪ لكل رتبة."},
 {id:"gather",name:"سرعة جمع الموارد",icon:"pickaxe.svg",info:"يُقلّل وقت قطع الأشجار واستخراج الحجر 5٪ لكل رتبة."},
 {id:"carry",name:"قدرة الحمل",icon:"backpack.svg",info:"يزيد سعة جراب المواد الإضافية من الصناديق. تُفرّغ مواده عند العودة للملجأ."},
 {id:"stamina",name:"التحمّل",icon:"energy.svg",info:"يعطي دفعة جري مؤقتة تصل إلى 8٪. تستعيدها بالمشي أو الوقوف."}
].map(Object.freeze));
const int=(v,cap)=>Number.isSafeInteger(v)?Math.max(0,Math.min(cap,v)):0;
const read=raw=>Object.fromEntries(list.map(({id})=>[id,int(raw?.[id],rankMax)]));
const points=(s,l)=>Math.max(0,int(l,50)-1-list.reduce((n,{id})=>n+int(s?.[id],rankMax),0));
const health=(clinic,level,skill)=>Math.min(maxHealth,100+int(clinic,8)*12+Math.max(0,int(level,50)-1)*5+int(skill,rankMax)*10);
const speedMult=v=>1+int(v,rankMax)*.025;
const gatherMult=v=>1-int(v,rankMax)*.05;
const carryLimit=v=>int(v,rankMax)*4;
const staminaSeconds=v=>int(v,rankMax)*.8;
function train(raw,id,level,clinic){
 const ranks=read(raw);
 if(!Object.hasOwn(ranks,id)||ranks[id]>=rankMax||points(ranks,level)<=0||
    id==="health"&&health(clinic,level,ranks.health)>=maxHealth)return null;
 ranks[id]++;return ranks;
}
function pouch(raw,rank){
 let left=carryLimit(rank),out={};
 for(const id of ["wood","scrap","stone"]){out[id]=int(raw?.[id],left);left-=out[id];}
 return out;
}
function collectPouch(raw,rank,contents){
 const next=pouch(raw,rank);
 let left=carryLimit(rank)-next.wood-next.scrap-next.stone,added=0;
 for(const id of ["wood","scrap","stone"]){
  const extra=Math.min(left,int(contents?.[id],2));
  next[id]+=extra;left-=extra;added+=extra;
 }
 return {next,added};
}
function stride(player,rank,running,dt){
 const limit=staminaSeconds(rank);
 if(!limit||!Number.isFinite(dt)||dt<=0)return 1;
 const charge=Number.isFinite(player.sprintCharge)?Math.min(limit,Math.max(0,player.sprintCharge)):limit;
 player.sprintCharge=Math.max(0,Math.min(limit,charge+(running?-dt:dt*.72)));
 return running?1+.08*Math.min(1,charge/dt):1;
}
window.LastShelterSkills=Object.freeze({list,read,points,train,health,speedMult,gatherMult,carryLimit,staminaSeconds,stride,pouch,collectPouch,maxHealth,rankMax});
})();
