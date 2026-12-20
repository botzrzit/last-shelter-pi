(()=>{
"use strict";
const rows=[
 ["a","supplies",[
  ["wood","خشب"],["scrap","خردة"],["stone","حجر"],["med","إسعاف"],["herb","أعشاب طبية"],["cloth","قماش"],["parts","قطع غيار"],
  ["seeds","بذور"],["rope","حبل"],["glass","زجاج"],["sheetmetal","صفائح معدنية"],["wire","أسلاك"],["fuel","وقود"],["battery","بطارية"],
 ]],
 ["a","tools",[
  ["pump","مضخة"],["fuse","مصهر"],["key","مفتاح"],["map","خريطة ممزقة"],["antenna","هوائي"],["ammo","ذخيرة"],["ammo-case","صندوق ذخيرة"],["wood-crate","صندوق خشبي"],["metal-crate","صندوق معدني"],["backpack","حقيبة ميدانية"],["locker","خزانة"],
 ]],
 ["b","nature",[
  ["seed-packet","كيس بذور"],["sweet-herb","نبتة عطرية"],["cotton","قطن"],["leather","جلد"],["bones","عظام"],["antler","قرون"],["feather","ريش"],["fur","فراء"],["claw","مخلب"],["fang","ناب"],
  ["snow","ثلج"],["salt","ملح"],["clay","طين"],["moss","طحلب"],["glow-mushroom","فطر مضيء"],["resin","راتنج"],
 ]],
 ["b","equipment",[
  ["bottle","قارورة زجاج"],["pottery","قطع فخار"],["brick","طوب"],["rebar","حديد تسليح"],["coal","فحم"],["gold","خام ذهب"],["binoculars","منظار"],["compass","بوصلة"],
  ["lighter","ولاعة"],["radio","جهاز لاسلكي"],["notebook","دفتر"],["tags","بطاقات معدنية"],["tarp","قماش عازل"],["chain","سلسلة"],["padlock","قفل"],["gear","ترس"],["spring","نابض"],["bearing","محمل"],
 ]],
];
const GROUPS=Object.freeze({supplies:"موارد الملجأ",tools:"العتاد والحاويات",nature:"خامات طبيعية",equipment:"الخامات والأجهزة"});
const items=rows.flatMap(([sheet,group,list])=>list.map(([id,label])=>Object.freeze({id,label,sheet,group})));
const lookup=Object.freeze(Object.fromEntries(items.map(a=>[a.id,a])));
function asset(id,kind="icon"){
 const p=lookup[id];
 return p?`assets/loot-${p.sheet}/${p.id}-${kind==="ground"?"ground":"icon"}.webp`:null;
}
window.LastShelterLoot=Object.freeze({items:Object.freeze(items),groups:GROUPS,asset});
})();
