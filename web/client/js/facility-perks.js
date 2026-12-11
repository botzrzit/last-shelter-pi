/* Cumulative facility milestones. This module never reads or mutates a save. */
(()=>{
"use strict";
const fmt=n=>String(n).replace(/[.0-9]/g,c=>c==="."?"٫":"٠١٢٣٤٥٦٧٨٩"[Number(c)]);
const plus=(value,unit)=>`+${fmt(value)} ${unit}`;
const descriptions=Object.freeze({
 chopWood:e=>`${plus(e.chopWood,"خشب")} عند قطع شجرة`,
 mineStone:e=>`${plus(e.mineStone,"حجر")} عند تعدين صخرة`,
 cacheScrap:e=>`${plus(e.cacheScrap,"خردة")} من صناديق الخريطة التي تحتوي على خردة`,
 dawnCoins:e=>`${plus(e.dawnCoins,"عملات")} عند النجاة حتى الفجر`,
 dawnMed:e=>`${plus(e.dawnMed,"حقيبة إسعاف")} عند النجاة حتى الفجر`,
 buildingEnergyDiscount:e=>`توفير ${fmt(e.buildingEnergyDiscount)} طاقة عند بناء المباني وترقيتها`,
 craftCloth:e=>`${plus(e.craftCloth,"قماش")} من وصفات الورشة`,
 craftMed:e=>`${plus(e.craftMed,"إسعاف")} من وصفات الورشة`,
 craftMaterial:e=>`${plus(e.craftMaterial,"وحدة")} عند صناعة الخردة أو الحجر في الورشة`,
 dawnHeal:e=>`${plus(e.dawnHeal,"صحة")} عند النجاة حتى الفجر`,
 recycleStone:e=>`${plus(e.recycleStone,"حجر")} في كل دفعة تدوير`,
 towerSlowPercent:e=>`إصابات البرج تبطئ الزومبي ${fmt(e.towerSlowPercent)}٪ لمدة ${fmt(e.towerSlowSeconds)} ث`,
 wallWoodDiscount:e=>`توفير ${fmt(e.wallWoodDiscount)} خشب عند بناء كل قطعة على أساس السور`,
 repairHp:e=>`${plus(e.repairHp,"متانة مرمَّمة")} لكل عملية إصلاح`,
 waterEnergyRestore:e=>`استعادة ${fmt(e.waterEnergyRestore)} طاقة عند ريّ الحقل الجاف`,
 harvestSeeds:e=>`${plus(e.harvestSeeds,"بذرة")} عند الحصاد`,
 mealEnergy:e=>`${plus(e.mealEnergy,"طاقة")} من كل وجبة مطبوخة`
});
// Increment rows add to earlier perks. Level-dependent pre-existing effects remain separate.
const data={
 hq:[20,[[4,{buildingEnergyDiscount:1}],[8,{buildingEnergyDiscount:1}],[14,{buildingEnergyDiscount:1}],[20,{buildingEnergyDiscount:1}]]],
 bench:[10,[[3,{craftCloth:1}],[6,{craftMed:1}],[9,{craftMaterial:1}]]],
 health:[8,[[2,{dawnHeal:5}],[4,{dawnHeal:5}],[7,{dawnHeal:5}]]],
 scavenger:[10,[[3,{chopWood:4}],[5,{mineStone:3}],[7,{cacheScrap:2}],[9,{dawnCoins:5}],[10,{dawnMed:1}]]],
 workshop:[5,[[2,{recycleStone:2}],[4,{recycleStone:2}],[5,{recycleStone:1}]]],
 sentinel:[5,[[3,{towerSlowSeconds:.55,towerSlowPercent:18}],[5,{towerSlowSeconds:.30,towerSlowPercent:4}]]],
 sawmill:[5,[[2,{wallWoodDiscount:1}],[4,{wallWoodDiscount:1}]]],
 mason:[5,[[2,{repairHp:15}],[4,{repairHp:15}]]],
 cistern:[3,[[2,{waterEnergyRestore:1}],[3,{waterEnergyRestore:1}]]],
 "produce-store":[3,[[2,{harvestSeeds:1}]]],
 restaurant:[20,[[4,{mealEnergy:2}],[8,{mealEnergy:2}],[12,{mealEnergy:2}],[16,{mealEnergy:2}],[20,{mealEnergy:2}]]]
};
const empty=Object.freeze({}),noLines=Object.freeze([]);
const stageLevel=(value,max)=>{
 const n=typeof value==="number"?value:typeof value==="string"&&value.trim()?Number(value):0;
 return Number.isFinite(n)?Math.min(max,Math.max(0,Math.trunc(n))):0;
};
const describe=(keys,values)=>Object.freeze(keys.flatMap(key=>descriptions[key]&&values[key]>0?[descriptions[key](values)]:[]));
const facilities=new Map(Object.entries(data).map(([id,[max,milestones]])=>{
 const snapshots=[],texts=[],next=[];
 const active={}, milestonesByLevel=new Map(milestones);
 for(let l=0;l<=max;l++){
  for(const [key,delta] of Object.entries(milestonesByLevel.get(l)||empty)){
   active[key]=Math.round(((active[key]||0)+delta)*100)/100;
  }
  const old=id==="scavenger"?{nightBonusPercent:8*l,supplyCrateExtra:Math.floor(l/2)}:empty;
  snapshots.push(Object.freeze({...old,...active}));
  texts.push(describe(Object.keys(active),active));
 }
 let label=null;
 for(let l=max;l>=0;l--){
  next[l]=label;
  const crossing=milestonesByLevel.get(l);
  if(crossing)label=Object.freeze({level:l,lines:describe(Object.keys(crossing),snapshots[l])});
 }
 return [id,{max,snapshots,texts,next}];
}));
function effects(id,l){
 const m=facilities.get(id);
 return m?m.snapshots[stageLevel(l,m.max)]:empty;
}
function lines(id,l){
 const m=facilities.get(id);
 return m?m.texts[stageLevel(l,m.max)]:noLines;
}
function nextUnlock(id,l){
 const m=facilities.get(id);
 return m?m.next[stageLevel(l,m.max)]:null;
}
function cacheLoot(contents,warehouseLevel){
 const extra=effects("scavenger",warehouseLevel).cacheScrap;
 if(!extra||!contents||!Object.hasOwn(contents,"scrap")||!Number.isSafeInteger(contents.scrap)||contents.scrap<=0)return contents;
 return {...contents,scrap:Math.min(Number.MAX_SAFE_INTEGER,contents.scrap+extra)};
}
window.LastShelterFacilityPerks=Object.freeze({effects,lines,nextUnlock,cacheLoot});
})();
