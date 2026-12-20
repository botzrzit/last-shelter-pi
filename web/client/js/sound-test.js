/* Standalone Original 2 sound audition; no campaign audio or save mutations. */
(()=>{
"use strict";
const w=window,folder="assets/soundscape-v124/";
const groups={ambience:["Ambience & music","الأجواء والموسيقى"],steps:["Footsteps","الخطوات"],tools:["Tools & shelter","الأدوات والملجأ"],combat:["Combat","القتال"],zombies:["Zombies","الزومبي"],wildlife:["Wildlife","الحيوانات"],vehicle:["Vehicles","السيارات"],ui:["Interface & missions","الواجهة والمهام"],story:["Story & doors","القصة والأبواب"],legacy:["Archived & fallback","البدائل والأرشيف"]};
const arabic=Object.fromEntries(`birds|عصافير النهار
wind|رياح الحقل
night|أجواء الغابة ليلًا
water|أجواء الماء
rain|المطر
fire|طقطقة نار المخيم
industrial|أجواء مجمّع الحديد
music_safe|موسيقى الملجأ
music_threat|موسيقى الخطر
horde_far|قطيع زومبي بعيد
foliage|حفيف الأوراق
distant_dog|نباح كلب بعيد
step_dirt|المشي على التراب
step_grass|المشي على العشب
step_hard|المشي على الأرض الصلبة
step_wood|المشي على ألواح الخشب
step_water|المشي في الماء
step_mud|المشي في الوحل
run_dirt|الجري على التراب
run_grass|الجري على العشب
wood_chop|قطع الخشب بالفأس
build|مطرقة البناء
repair|صوت الإصلاح
gate_open|فتح البوابة الخشبية
gate_close|إغلاق البوابة الخشبية
metal_gate|البوابة المعدنية
pickaxe|ضربة المعول
stoneImpact|ارتطام المعول بالصخر
tree_fall|تصدّع جذع الشجرة
tree_land|ارتطام الشجرة بالأرض
bag|التقاط المؤن
cook|الطبخ
heal|العلاج
harvest|حصاد المحاصيل
water_crop|سقي المحاصيل
coins|استلام العملات
ui_click|ضغطة الزر
ui_error|تنبيه الخطأ
ui_confirm|نغمة التأكيد
mission|إشعار المهمة
radio|تشويش اللاسلكي
car_start|بدء تشغيل المحرك
car_door|باب السيارة
car_drive|المحرك أثناء القيادة
pistol|إطلاق المسدس
rifle|إطلاق البندقية
reload|إعادة التلقيم
bow|إطلاق السهم
arrow_hit|ارتطام السهم
melee|ضربة قريبة
door_knock|طرق خلف الباب
door_latch|مزلاج الباب
door_alarm|إنذار الباب
eventFoundationPlace|وضع أساس المبنى
eventWallDown|انهيار الجدار
zombieWallImpact|زومبي يضرب الجدار
eventCraft|اكتمال التصنيع
eventStorageClose|إغلاق المخزن
bearGrowl|زمجرة الدب
deerSnort|نفخة الأيل
farmSow|بذر الحبوب
farmTill|حرث التربة
eventLeader|ظهور قائد الزومبي
zombieDeathVoice|صرخة سقوط الزومبي
zombieHit|إصابة الزومبي
zombieAttack|صوت هجوم الزومبي
zombieGrowl|زمجرة الزومبي
zombieAlert|زومبي ينتبه للناجي
zombieMoan|أنين الزومبي
zombieStep|خطوة الزومبي
zombieCollapse|ارتطام الزومبي بالأرض
zombiePlayerImpact|ضربة زومبي للناجي
zombieClawSwish|حركة مخالب الزومبي
campaignVehicleIdle|محرك السيارة أثناء الوقوف
campaignVehicleImpact|اصطدام السيارة
campaignGravel|الإطارات فوق الحصى
campaignIgnitionFail|محاولة تشغيل المحرك الفاشلة
campaignIgnition|اشتعال المحرك
campaignVehicleDoorClose|صفقة باب السيارة
eventEmpty|نقرة السلاح الفارغ
eventBowDraw|شدّ وتر القوس
eventLocked|تنبيه إجراء مقفل
eventLevelUp|الارتقاء بالمستوى
eventMissionStart|بدء المهمة
eventSurvived|النجاة من الليل
eventMedkitOpen|فتح حقيبة الإسعاف
inventoryFull|الحقيبة ممتلئة
survivorFall|سقوط الناجي
survivorRecovery|نهوض الناجي
wolfHowl|عواء الذئب
wolfGrowl|زمجرة الذئب
wolfAttack|هجوم الذئب
wolfInjury|صوت إصابة الذئب
crowCall|نعيق الغراب
crowWing|رفرفة جناحي الغراب
deerAlarm|صوت فزع الأيل
mine|ضربة التعدين
wood|ضربة الخشب
step|خطوة عامة
gateOpen|فتح البوابة
gateClose|إغلاق البوابة
attack|ارتطام الضربة القريبة
shot|طلقة عامة
pickup|التقاط غرض
treeFallStart|بداية سقوط الشجرة
treeLand|ارتطام الشجرة بالأرض
uiClick|نقرة الواجهة
woodGateOpen|صرير فتح البوابة
woodGateClose|صرير إغلاق البوابة
dirtStep|تسجيل خطوة على التراب
eventFinishGun|الصوت الختامي لضربة السلاح
eventFinishAxe|الصوت الختامي لضربة الفأس
eventFinishBow|الصوت الختامي لضربة القوس
eventArrowLand|سقوط السهم
eventEquip|تجهيز غرض
eventAxeSwish|صفير الفأس
eventProjectileBlock|صدّ مقذوف
eventRank|نغمة الرتبة أو المستوى
eventVictory|الفوز
eventDefeat|الهزيمة
eventDiscovery|اكتشاف موقع
eventWaypoint|علامة الخريطة
eventLoot|العثور على غنيمة
eventFuel|التزوّد بالوقود
eventCargo|تحميل البضائع
eventRecruit|ضمّ ناجٍ
eventScout|الاستطلاع
eventEat|الأكل
eventDamage|تنبيه الإصابة
eventTower|برج الدفاع
recordDoor|اختبار القيادة: صفقة الباب المسجّلة
recordIdle|اختبار القيادة: تسجيل المحرك أثناء الوقوف
recordLoad|اختبار القيادة: تسجيل تسارع المحرك
recordStart|اختبار القيادة: تسجيل بدء التشغيل
platformTape|مجمع الحديد: النداء الأخير على الرصيف
treeSpareCrack|تسجيل بديل لتصدّع الشجرة
treeSpareLand|تسجيل بديل لارتطام الشجرة
treeSpareFall|التسجيلات الأصلية لسقوط الشجرة
oldZombie|مقاطع أصوات الزومبي القديمة
oldAttack|تسجيلات قديمة لهجوم الزومبي
oldEffects|مقاطع مؤثرات قديمة
oldField|مقاطع تسجيلات ميدانية قديمة
oldState|مقاطع قديمة لحالات الزومبي
tone-night|نغمة حلول الليل
tone-dawn|نغمة الفجر
tone-stone|نغمة ضرب الصخر
tone-heal|نغمة العلاج`.split("\n").map(x=>x.split("|")));
const english={coins:"Coin pickup",step_wood:"Walk on wood",tree_fall:"Tree trunk cracks",tree_land:"Tree hits the ground",ui_click:"Button click",recordDoor:"Driving test: recorded door slam",recordIdle:"Driving test: diesel idle",recordLoad:"Driving test: throttle",recordStart:"Driving test: ignition",platformTape:"Ironworks: final platform announcement",step_hard:"Walk on hard ground",bag:"Pick up supplies",bow:"Bow release",crowWing:"Crow wings at takeoff"};
const synth={gate:[190,136,.17],build:[245,360,.16],stone:[430,245,.13],repair:[240,300,.13],night:[142,94,.35],dawn:[330,495,.38],heal:[390,530,.17]};
const categories=(id,g)=>g==="ambience"||g==="music"?"ambience":g==="steps"||/step/i.test(id)&&!/^zombie/.test(id)?"steps":g==="vehicle"||/^(?:car_|campaign|record)|^event(?:Fuel|Cargo)$/.test(id)?"vehicle":/^(?:zombie|eventLeader)/.test(id)?"zombies":/^(?:wolf|crow|deer|bear|distant_dog)/.test(id)?"wildlife":/^(?:door_|radio|platformTape)/.test(id)?"story":/^(?:pistol|rifle|reload|bow|arrow_hit|melee|survivor|event(?:Finish|BowDraw|ArrowLand|Equip|Empty|AxeSwish|ProjectileBlock|Damage))/.test(id)?"combat":g==="ui"||/^(?:ui|event(?:Rank|Victory|Defeat|Discovery|Waypoint|Mission|Recruit|Scout)|inventory)/.test(id)?"ui":"tools";
const file=(path,gain=1,bank=false)=>({path,gain,bank});
const segment=(path,[offset,duration])=>({...file(path),offset,duration});
function catalog(){
 const out=[];const add=(id,group,variants,info)=>{
  if(!variants.length)return;
  const en=english[id]??id.replace(/[_-]/g," ").replace(/([a-z])([A-Z])/g,"$1 $2").replace(/^./,s=>s.toUpperCase());
  const ar=arabic[id]??(id.startsWith("tone-")?"نغمة احتياطية: "+(arabic[id.slice(5)]??en):en);
  out.push({id,group,variants,info,names:[en,ar]});
 };
 const live=w.LastShelterGameAudio?.soundTestCatalog?.()??{};
 for(const [id,e] of Object.entries(live)){
  const inBank=e.files.some(p=>p.startsWith("reviewed-ls-dec19/"));
  add(id,categories(id,e.group),e.files.map(p=>file(inBank?p:folder+p,e.trim??1,inBank)),id==="ui_click"?"current":e.loop?"loop":null);
 }
 const activeBank=new Set(["eventRank","eventVictory","eventDefeat","eventDiscovery","eventWaypoint","eventLoot","eventFuel","eventCargo","eventRecruit","eventScout","eventEat","eventDamage","eventTower","eventArrowLand","eventFinishGun","eventFinishAxe","eventFinishBow","eventAxeSwish","eventProjectileBlock","zombieGrowl","zombieAlert","zombieMoan","zombieStep","zombieHit","zombieAttack","zombieCollapse","zombiePlayerImpact","zombieClawSwish","zombieDeath"]);
 const listed=new Set(Object.keys(live));
 for(const {path,cues} of (w.LastShelterSoundTestBanks??[]))for(const [id,spans] of Object.entries(cues)){
  if(!activeBank.has(id)||listed.has(id))continue;
  listed.add(id);add(id,categories(id,null),spans.map(s=>segment(path,s)),"bank");
 }
 for(const [id,path] of Object.entries({recordDoor:"door-slam.wav",recordIdle:"pickup-idle-recorded.wav",recordLoad:"pickup-throttle-recorded.wav",recordStart:"pickup-ignition-selected.wav"}))add(id,"vehicle",[file("assets/vehicle-trial/sound/"+path)],"driving");
 add("platformTape","story",[file("assets/audio/ironworks-final-platform.mp3")],null);
 return out;
}
const tags={reviewed:["Selected sound","صوت معتمد"],current:["Currently used","مستخدم حاليًا"],alternate:["Alternate","بديل"],fallback:["Fallback","احتياطي"],loop:["Loop in game","متكرر في اللعبة"],bank:["Isolated effect","مؤثر منفصل"],driving:["Driving test","اختبار القيادة"],archive:["Archived","من الأرشيف"],generated:["Synthesized fallback","نغمة احتياطية مولّدة"]};
let session=null;
function close(){if(session){const old=session;session=null;old.dispose();}}
function output(){
 let ctx=null,master=null,active=null,signal=null,revision=0,volume=.55;const decoded=new Map();
 function halt(){
  revision++;signal?.abort();signal=null;
  if(active){const {n,unlink}=active;active=null;n.onended=null;try{n.stop();}catch{}try{n.disconnect();unlink();}catch{}}
 }
 function setVolume(v){volume=Math.max(0,Math.min(1,v));if(master)master.gain.setTargetAtTime(volume,ctx.currentTime,.018);}
 function get(){
  if(ctx)return ctx;
  const Audio=w.AudioContext||w.webkitAudioContext;
  if(!Audio)throw Error("Web Audio unavailable");
  ctx=new Audio();master=ctx.createGain();master.gain.value=volume;
  if(ctx.createDynamicsCompressor){const limit=ctx.createDynamicsCompressor();limit.threshold.value=-10;limit.knee.value=7;limit.ratio.value=5;master.connect(limit);limit.connect(ctx.destination);}
  else master.connect(ctx.destination);
  return ctx;
 }
 async function load(clip,c,s){
  if(decoded.has(clip.path)){const data=decoded.get(clip.path);decoded.delete(clip.path);decoded.set(clip.path,data);return data;}
  let bytes;
  if(clip.bank)bytes=await w.LastShelterReviewedAudioBytes(clip.path);
  else{
   const r=await fetch(clip.path,{signal:s,credentials:"same-origin"});if(!r.ok||/text\/html/i.test(r.headers.get("content-type")||""))throw Error("Audio unavailable");
   bytes=await r.arrayBuffer();
  }
  if(s?.aborted)throw Error("Cancelled");
  const data=await c.decodeAudioData(bytes.slice(0));
  if(!s?.aborted&&ctx===c){decoded.set(clip.path,data);if(decoded.size>8)decoded.delete(decoded.keys().next().value);}
  return data;
 }
 async function play(clip,update){
  halt();const ticket=revision,cxl=typeof AbortController==="function"?new AbortController():null;signal=cxl;
  update("loading");
  try{
   const c=get();await c.resume();if(ticket!==revision)return;
   let n,launch,unlink;
   if(clip.tone){
    const [from,to,duration]=synth[clip.tone],t=c.currentTime,gain=c.createGain();n=c.createOscillator();
    n.type="triangle";n.frequency.setValueAtTime(from,t);n.frequency.exponentialRampToValueAtTime(to,t+duration);
    gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.041,t+.025);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
    n.connect(gain);gain.connect(master);unlink=()=>gain.disconnect();launch=()=>{n.start(t);n.stop(t+duration+.01);};
   }else{
    const data=await load(clip,c,cxl?.signal);if(ticket!==revision)return;
    const offset=clip.offset??0,len=Math.min(clip.duration??data.duration,data.duration-offset);if(!(len>.005))throw Error("Empty cue");
    n=c.createBufferSource();n.buffer=data;const trim=c.createGain();trim.gain.value=clip.gain??1;n.connect(trim);trim.connect(master);
    unlink=()=>trim.disconnect();launch=()=>n.start(c.currentTime,offset,len);
   }
   active={n,unlink};n.onended=()=>{n.disconnect();unlink();if(active?.n!==n)return;active=null;update("ended");};
   launch();update("playing");
  }catch(e){if(revision===ticket){halt();update("failed");}}
 }
 function destroy(){halt();decoded.clear();const c=ctx;ctx=null;master=null;if(c&&c.state!=="closed")Promise.resolve(c.close?.()).catch(()=>{});}
 return {play,halt,setVolume,destroy};
}
function open(mount,{ar=false,back=()=>{}}={}){
 close();if(!mount)return false;
 const t=(en,arabic)=>ar?arabic:en,loc=a=>a[+ar],title=t("Sound Test","اختبار الأصوات");
 const a=output(),entries=catalog(),clips=entries.reduce((sum,f)=>sum+f.variants.length,0);
 mount.style.cssText="min-height:0;display:flex;flex-direction:column";
 mount.innerHTML=`<section class="building-panel facility-sheet sound-test" dir="${ar?"rtl":"ltr"}" data-no-i18n aria-label="${title}">
 <header class="facility-header"><div><h2 class="facility-title">${title}</h2><p>${t("Hear the active game recordings one at a time.","استمع إلى أصوات اللعبة المستخدمة حاليًا.")}</p></div></header>
 <div style="display:flex;flex:0 0 auto;flex-wrap:wrap;gap:6px 10px;padding:8px 12px;align-items:center">
 <label>${t("Group","المجموعة")} <select data-st-group></select></label>
 <label>${t("Search","بحث")} <input data-st-search type="search" autocomplete="off" style="max-width:16ch"></label>
 <label>${t("Test volume","مستوى الصوت")} <input data-st-vol type="range" min="0" max="100" value="55" style="max-width:90px"> <output data-st-amount>55%</output></label>
 <span data-st-status role="status" aria-live="polite">${t("Choose a sound.","اختر صوتًا.")}</span></div>
 <div class="bag-body" data-st-list aria-label="${t("Available sounds","الأصوات المتاحة")}" style="min-height:0;overflow:auto;overscroll-behavior:contain"></div>
 <footer class="facility-footer" style="flex:0 0 auto;display:flex;flex-wrap:wrap;gap:7px"><button type="button" class="secondary" data-st-stop disabled>${t("Stop","إيقاف")}</button><button type="button" class="secondary" data-st-back>${t("Back to challenges","العودة إلى التحديات")}</button></footer></section>`;
 const q=k=>mount.querySelector("[data-st-"+k+"]"),group=q("group"),search=q("search"),list=q("list"),stop=q("stop"),status=q("status"),gain=q("vol");
 const el=(name,text)=>{const n=document.createElement(name);if(text!=null)n.textContent=text;return n;};
 const opt=(target,caption,value)=>{const n=el("option",caption);n.value=value;target.append(n);};
 opt(group,t("All groups","كل المجموعات"),"");
 for(const [k,v] of Object.entries(groups))if(entries.some(e=>e.group===k))opt(group,loc(v),k);
 let visible=24;
 const fold=s=>s.toLocaleLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f]/g,"").replace(/[أإآ]/g,"ا");
 function render(focusMore=false){
  const filter=fold(search.value.trim()),hits=entries.filter(e=>(!group.value||e.group===group.value)&&(!filter||fold(e.names.join(" ")+" "+e.id+" "+groups[e.group].join(" ")).includes(filter)));
  const chunk=document.createDocumentFragment();
  chunk.append(el("small",t(hits.length+" entries · "+clips+" total samples",hits.length+" نتيجة · "+clips+" عيّنة في الاختبار")));
  if(!hits.length)chunk.append(el("p",t("No sounds match this search.","لا توجد أصوات تطابق البحث.")));
  let firstNew=null;
  for(const [i,item] of hits.slice(0,visible).entries()){
   const row=el("article");row.className="fog-card";row.style.cssText="margin:7px 0;padding:8px 10px";
   const name=loc(item.names),heading=el("strong",name),info=el("small",loc(groups[item.group])+(item.info?" · "+loc(tags[item.info]):""));info.style.cssText="display:block;margin-block:4px";
   const controls=el("div");controls.style.cssText="display:flex;align-items:center;gap:8px;flex-wrap:wrap";
   let variant=null;
   if(item.variants.length>1){
    variant=el("select");variant.setAttribute("aria-label",t("Variant of ","نسخة من ")+name);
    for(let j=0;j<item.variants.length;j++)opt(variant,t("Variant ","النسخة ")+(j+1),j);
    controls.append(variant);
   }
   const play=el("button",t("Play","تشغيل"));play.type="button";play.className="primary";play.style.minHeight="44px";play.setAttribute("aria-label",t("Play ","تشغيل ")+name);
   play.onclick=()=>{stop.disabled=false;void a.play(item.variants[Number(variant?.value||0)],state=>{
    if(state==="loading")status.textContent=t("Loading: ","جارٍ التحميل: ")+name;
    if(state==="playing")status.textContent=t("Playing: ","يعمل الآن: ")+name;
    if(state==="ended"){status.textContent=t("Finished: ","انتهى: ")+name;stop.disabled=true;}
    if(state==="failed"){status.textContent=t("Unavailable. Try again: ","تعذّر التشغيل. أعد المحاولة: ")+name;stop.disabled=true;}
   });};
   if(i>=visible-24&&!firstNew)firstNew=play;
   controls.append(play);row.append(heading,info,controls);chunk.append(row);
  }
  list.replaceChildren(chunk);
  if(hits.length>visible){const more=el("button",t("Show more sounds","إظهار مزيد من الأصوات"));more.type="button";more.className="secondary";more.onclick=()=>{visible+=24;render(true);};list.append(more);}
  if(focusMore)firstNew?.focus();
 }
 const refresh=()=>{visible=24;list.scrollTop=0;render();};
 group.addEventListener("change",refresh);search.addEventListener("input",refresh);
 gain.addEventListener("input",()=>{const v=Number(gain.value);q("amount").textContent=v+"%";a.setVolume(v/100);});
 stop.onclick=()=>{a.halt();status.textContent=t("Stopped.","تم الإيقاف.");stop.disabled=true;};
 const goBack=()=>{close();back();};q("back").onclick=goBack;
 const escape=e=>{if(e.key!=="Escape")return;e.preventDefault();e.stopImmediatePropagation();goBack();};
 const visibility=()=>{if(document.hidden&&!stop.disabled)stop.onclick();};
 document.addEventListener("keydown",escape,true);document.addEventListener("visibilitychange",visibility);
 session={dispose(){document.removeEventListener("keydown",escape,true);document.removeEventListener("visibilitychange",visibility);a.destroy();}};
 render();group.focus();return true;
}
w.LastShelterSoundTest=Object.freeze({open,close,catalog,output});
})();
