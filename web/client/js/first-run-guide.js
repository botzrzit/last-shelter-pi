/* Optional tour. Dismissing it is separate from accepting the legal notice and from backup setup. */
(()=>{
"use strict";
const win=window, doc=document, $=id=>doc.getElementById(id);
const dlg=$("firstRunGuide"), opener=$("homeQuickGuide");
if(!dlg?.showModal||!opener)return;
const flag="lastShelterFirstRunGuideV1";
let seen=false,step=0,openingCloud=false;
const readSeen=()=>{try{return seen||win.localStorage.getItem(flag)==="1";}catch{return seen;}};
function markSeen(){
 seen=true;
 try{win.localStorage.setItem(flag,"1");}catch{}
}
const icon=(name)=>'<img src="assets/'+name+'" class="guide-icon" alt="">';
const ui="ui/icons/";
const cards=[
 {heading:"اسم المستخدم للحفظ", rows:[[ui+"save.svg","حفظ التقدّم","أيقونة الحفظ أعلى الصفحة تفتح إعدادات الحفظ السحابي. اسم المستخدم اختياري ويُحفظ مع تقدّمك."]]},
 {heading:"استكشف الخريطة وتابع مهامك",rows:[
  ["loot-a/map-icon.webp","خريطة الاستكشاف","اضغط على الخريطة لاختيار وجهة وتتبّعها."],
  [ui+"book.webp","لوحة المهمات","اختر مهمّة من اللوحة وتابع هدفها."],
  [ui+"story-radio.svg","دفتر القصة","تابع فصول النداء الأخير واقرأ مذكّرات الناجين."]]},
 {heading:"تحرّك واجمع وابنِ",rows:[
  [ui+"character.svg","عصا الحركة","اسحب العصا للتحرّك. ادفعها قليلًا للمشي بهدوء."],
  ["loot-a/backpack-icon.webp","حقيبة الناجي","راجع مواردك أو افتح دليل الميدان. للتصنيع توجّه إلى ورشة العمل."],
  [ui+"build.webp","البناء","اقترب من موقع البناء واضغط على أيقونة البناء أو الترقية."]]},
 {heading:"دافع عن الملجأ",rows:[
  [ui+"attack.svg","الهجوم","استخدم زر الهجوم، وأيقونة السلاح أعلى الشاشة للتبديل."],
  [ui+"wall.svg","ترقية السور","افتح قائمة السور لاختيار القطع وترقيتها."],
  ["loot-a/med-icon.webp","العلاج","استخدم حقيبة إسعاف لاستعادة الصحة."],
  [ui+"timer.svg","ساعة الملجأ","راقب الوقت المتبقي قبل الظلام."]]}
];
function draw(){
 const page=cards[step];
 $("guideStepTitle").textContent=page.heading;
 $("guideStepNumber").textContent=(step+1)+" / "+cards.length;
 $("guideIconList").innerHTML=page.rows.map(([art,label,copy])=>'<li>'+icon(art)+'<div><b>'+label+'</b><p>'+copy+'</p></div></li>').join("");
 $("guideNameBlock").hidden=step!==0;
 $("guidePrev").hidden=step===0;
 $("guideNext").textContent=step===cards.length-1?"إنهاء الجولة":"التالي";
 $("guideMessage").textContent="";
 win.ShelterI18n?.render(dlg);
 $("guideStepTitle").focus();
}
function show(){
 if(dlg.open||$("cloudSaveDialog")?.open||win.LastShelterLegal&&!win.LastShelterLegal.ready())return;
 step=0;$("guideName").value=win.LastShelterPlayerProfile?.name??"";
 dlg.showModal();draw();
}
function close(){
 markSeen();
 if(dlg.open)dlg.close();
}
function advance(){
 if(step===0){
  const wanted=$("guideName").value.trim(),profile=win.LastShelterPlayerProfile;
  if(wanted&&wanted!==profile?.name&&!profile?.setName(wanted)){
   $("guideMessage").textContent="تعذّر حفظ الاسم. يمكنك المتابعة دون إدخاله.";
   $("guideName").focus();return;
  }
 }
 if(step<cards.length-1){step++;draw();}else close();
}
$("guideNext").addEventListener("click",advance);
$("guidePrev").addEventListener("click",()=>{if(step>0){step--;draw();}});
$("guideSkip").addEventListener("click",close);
$("guideName").addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();advance();}});
$("guideCloudOpen")?.addEventListener("click",()=>{
 if(!dlg.open)return;
 openingCloud=true;
 dlg.close();$("cloudSaveOpen")?.click();
 if(!$("cloudSaveDialog")?.open){openingCloud=false;dlg.showModal();draw();}
});
$("cloudSaveDialog")?.addEventListener("close",()=>{
 if(!openingCloud)return;
 openingCloud=false;
 if(!dlg.open&&!doc.body.classList.contains("game-active")){dlg.showModal();draw();$("guideCloudOpen")?.focus();}
});
dlg.addEventListener("cancel",event=>{event.preventDefault();close();});
dlg.addEventListener("keydown",event=>event.stopPropagation());
dlg.addEventListener("keyup",event=>event.stopPropagation());
dlg.addEventListener("close",()=>{if(openingCloud||doc.body.classList.contains("game-active"))return;$("continueBtn")?.focus();});
opener.addEventListener("click",show);
const auto=()=>{if(!readSeen())show();};
win.addEventListener("shelterlegalaccepted",auto);
auto();
})();
