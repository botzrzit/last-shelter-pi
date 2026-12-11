/* Last Shelter story: an optional campaign inside the existing continuous world. */
(()=>{
"use strict";
const title="النداء الأخير";
const sites=Object.freeze({
 camp:Object.freeze({id:"story-camp",name:"جهاز الملجأ",x:900,y:666,r:116}),
 tower:Object.freeze({id:"story-tower",name:"لوحة برج المياه",x:3565,y:1150,r:125}),
 depot:Object.freeze({id:"story-depot",name:"المستقبل في مستودع الشحن",x:3190,y:2418,r:128}),
 relay:Object.freeze({id:"story-relay",name:"لوحة محطة الإرسال",x:1250,y:4422,r:134})
});
const towerBands=["03","07","11"];
const branches=Object.freeze({
 beacon:Object.freeze({name:"منارة للناجين",summary:"بث عام يساعد عابرين لا تعرفهم. يجلب قافلة موارد، لكن الزومبي يتوافدون أسرع في بداية الليل.",result:"تترك القافلة عند البوابة كل فجر 12 خشبًا و6 خردة. أول دفعة من الحشد تتجمع أسرع.",wood:12,scrap:6,med:0,spawnStart:.55}),
 quiet:Object.freeze({name:"طريق بلا ضوء",summary:"قناة قصيرة لليلى ثم علامات صامتة على الطريق. يصل عدد أقل، لكن الملجأ يبقى أصعب على الحشد أن يكتشفه.",result:"تترك المجموعة حقيبة إسعاف كل فجر، ويتأخر وصول أول زومبي بضع ثوانٍ.",wood:0,scrap:0,med:1,spawnStart:3.6})
});
const stages=Object.freeze({
 start:{title:"الصوت الذي يعرفك",goal:"عد إلى جهاز الملجأ واسمع النداء.",site:"camp",body:"عاد اللاسلكي للعمل وحده. لا يبث موسيقى ولا حالة الطقس. ينادي رقم مناوبتك القديمة: الحارس 07."},
 tower:{title:"ثلاث طرقات",goal:"اصعد إلى برج المياه واضبط قناة الاتصال الحي.",site:"tower",body:"آخر جملة في النداء تتكرر حرفيًا. لكن ثلاث طرقات تأتي من الفراغ بين التسجيلات، لا من التسجيل نفسه."},
 depot:{title:"بين صوتين",goal:"أعد تشغيل المستقبل في مستودع الشحن.",site:"depot",body:"مررت من القناة 07 إلى القناة 11. يأتي ردّ واضح للحظة، ثم ينقطع. بقي مستقبلٌ واحد على شبكة الحي، داخل صندوق الشحن قرب باب التحميل.",cost:{wood:2,scrap:3}},
 relay:{title:"الرسالة التي لم تقلها",goal:"أعد توصيل لوحة محطة الإرسال لفتح مسار إلى المعبر.",site:"relay",body:"النداء بصوتك فعلًا: تسجيل تجربة الإخلاء قبل انهيار الشبكة. المدينة تعيد تشغيله تلقائيًا. أما الطرقات فمن ليلى. هي ومجموعتها عند المعبر، ولم يطلبوا منك فتح البوابة أصلًا.",cost:{wood:5,scrap:5}},
 shelter:{title:"لمن تفتح الطريق؟",goal:"عد إلى جهاز الملجأ واختر كيف يصل الناجون.",site:"camp",body:"فُصل التسجيل القديم. ليلى مستعدة للمجيء، لكنها تترك لك قرارًا: هل تخبر كل من يسمع، أم ترسم لها طريقًا لا يعلن مكان الملجأ؟"},
 watch:{title:"أبقِ الطريق مفتوحًا",goal:"ابدأ الليلة من الملجأ، وابقَ قريبًا منه حتى الفجر.",site:"camp",body:"أرسلت ليلى آخر رسالة: «إذا لقينا جسرنا مفتوح عند الفجر، بنعرف إنك ما زلت هناك». أكمل السور الأول إذا كان ناقصًا، ثم اصمد قرب الملجأ معظم الليل."},
 done:{title:"بعد آخر نداء",goal:"اكتملت القصة. أثر قرارك يبقى في العالم.",body:"عند الفجر وصلت المجموعة. من يومها لا يبقى الطريق خاليًا تمامًا، حتى حين يسكت الراديو."}
});
const chain=Object.freeze(["start","tower","depot","relay","shelter","watch","done"]);
const chapters=Object.freeze(["الإشارة","تتبّع الأثر","حتى الفجر"]);
const WATCH_FRACTION=.60;
function journey(s){
 const step=Math.max(0,chain.indexOf(s?.stage));
 const complete=step===chain.length-1;
 return {step,complete,chapters:chapters.map((name,i)=>({
  name,number:i+1,status:step>i*2+1?"done":step>=i*2?"active":"upcoming"
 }))};
}
function watchTiming(seconds,duration){
 const full=Math.max(0,Number(duration)||0),minimum=Math.ceil(full*WATCH_FRACTION);
 const spent=Math.max(0,Math.min(full,Math.floor(Number(seconds)||0)));
 return {spent,minimum,full,ready:full>0&&spent>=minimum};
}
const notes=Object.freeze({
 "meridian-last-list":Object.freeze({
  id:"meridian-last-list",x:26062,y:7136,r:49,
  title:"آخر قائمة عند باب الطوارئ",source:"دفتر نُهى · جناح طوارئ ميريديان",
  text:Object.freeze([
   "في أول ليلة ظنّ أهل ميريديان أن النفق هو طريق النجاة. كان جهاز الإذاعة يعيد رسالة الإخلاء القديمة، حتى بعد أن عاد سائقه الأخير وقال إن النفق أُغلق.",
   "وصلت العائلات إلى باب الطوارئ بدلًا من محطة الحافلات. امتلأ الممر، ولم يسمع الحارس نداءنا لنفتح المخرج الآخر. حين انقطع الضوء توقفت عن عدّ الواصلين وبدأت أكتب أسماء الذين خرجوا.",
   "لا أعرف من أين بدأ الوباء، لكنني أعرف لماذا فقدنا المدينة: لم يصدّق أحد أن الرسالة التي يسمعها لم تعد صالحة. تركت نسخة من القائمة هنا، لعلّ أحدهم يعود بحثًا عن اسم."
  ])
 }),
 "ironworks-platform-tape":Object.freeze({
  id:"ironworks-platform-tape",x:32049,y:11716,r:51,
  title:"آخر نداء على الرصيف",source:"تسجيل محطة الركاب · مجمّع الحديد",
  audio:"assets/audio/ironworks-final-platform.mp3",
  text:Object.freeze([
   "التسجيل بالإنجليزية. النص أدناه مترجم، ويمكن قراءته دون تشغيل الصوت.",
   "«هنا مكتب المحطة. غادر آخر قطار ركاب. وجّهوا من بقي ينتظر إلى معبر المشاة الشرقي. اتركوا مصباحًا على الرصيف لمن يأتي بعدهم.»"
  ])
 })
});
function readNotes(raw){
 if(!Array.isArray(raw))return [];
 return Object.keys(notes).filter(id=>raw.includes(id));
}
function nearNote(p){
 if(!p)return null;
 return Object.values(notes).find(n=>Math.hypot(n.x-p.x,n.y-p.y)<=n.r)||null;
}
function collectNote(raw,id,p){
 const stored=readNotes(raw);
 return nearNote(p)?.id===id&&!stored.includes(id)?[...stored,id]:stored;
}
function read(raw){
 let stage=chain.includes(raw?.stage)?raw.stage:"start";
 const route=Object.hasOwn(branches,raw?.route)?raw.route:null;
 if((stage==="watch"||stage==="done")&&!route)stage="shelter";
 return {stage,route:stage==="watch"||stage==="done"?route:null,tracking:raw?.tracking!==false};
}
const info=s=>stages[s?.stage]||stages.start;
const target=s=>sites[info(s).site]||null;
function near(s,p){
 const site=target(s);return !!site&&!!p&&Math.hypot(p.x-site.x,p.y-site.y)<=site.r;
}
function advance(s,{action,value,nearby=false,day=false,wood=0,scrap=0}={}){
 if(!nearby||!day)return {bad:"اقترب من نقطة المهمة نهارًا."};
 let next;
 switch(s.stage){
  case "start": if(action!=="listen")return null;next="tower";break;
  case "tower":
   if(action!=="tune"||!towerBands.includes(value))return null;
   if(value!=="11")return {bad:value==="07"?"هذا صوت التسجيل القديم، بلا رد. جرّب بحسب ملاحظة لوحة الصيانة.":"هذه قناة فحص البرج، ليست قناة الناجين."};
   next="depot";break;
  case "depot": if(action!=="restore")return null;next="relay";break;
  case "relay": if(action!=="connect")return null;next="shelter";break;
  case "shelter": if(action!=="choose"||!Object.hasOwn(branches,value))return null;next="watch";break;
  default:return null;
 }
 const cost=info(s).cost;
 if(cost&&(wood<cost.wood||scrap<cost.scrap))return {bad:"تحتاج إلى الخشب والخردة الموضّحين قبل الإصلاح."};
 return {next:{stage:next,route:next==="watch"?value:null,tracking:true},cost,
  scene:s.stage==="start"?"intro":s.stage==="depot"?"reveal":null};
}
function dawn(s,{won,time=0,duration=1}={}){
 if(!won)return {next:s};
 const ready=s.stage==="watch"&&duration>0&&time>=duration*WATCH_FRACTION;
 const active=s.stage==="done"||ready;
 const profile=active?branches[s.route]:null;
 if(!profile)return {next:s,missed:s.stage==="watch"};
 const next=ready?{...s,stage:"done"}:s;
 return {next,scene:ready?s.route:null,bonus:{wood:profile.wood,scrap:profile.scrap,med:profile.med}};
}
const settings=s=>(s.stage==="watch"||s.stage==="done")?branches[s.route]||null:null;
window.LastShelterStory=Object.freeze({title,read,info,target,near,advance,dawn,settings,branches,chain,journey,watchTiming,notes,readNotes,nearNote,collectNote,towerBands});
})();
