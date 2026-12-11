/* Optional commissions in the existing Last Shelter world. All transitions are pure. */
(()=>{
"use strict";
const location=(id,name,x,y,r)=>Object.freeze({id,name,x,y,r});
const camp=location("mission-camp","لوحة المهمات في الملجأ",900,666,116);
const sites=Object.freeze({
 camp,
 orchard:location("mission-orchard","السياج المائل في بستان الجنوب",682,1407,58),
 ridgeApproach:location("mission-ridge-path","الطريق السفلي للتلال الصخرية",1197,1330,98),
 ridgeMark:location("mission-ridge-mark","العلامة عند السفح الشرقي",1462,1622,67),
 depotApproach:location("mission-depot-road","طريق التحميل الشرقي",3430,2465,88),
 depotLedger:location("mission-depot-crate","ركن التحميل خلف مستودع الشحن",3168,2485,67),
 crossing:location("mission-crossing","مدخل معبر المستنقع",1488,2697,73),
 relay:location("mission-relay","عمود الخط خلف محطة الإرسال",1260,4458,73),
 reedPath:location("mission-reed-path","مدخل درب مرسى القصب",2770,4310,73),
 reedDock:location("mission-reed-dock","سلمى عند رصيف مرسى القصب",2900,4375,56),
 cedar:location("mission-cedar","فسحة الأرز على الطريق القديم",2438,939,68)
});
const visit=(target,label)=>Object.freeze({type:"visit",target,label,total:1});
const search=(target,label)=>Object.freeze({type:"search",target,label,total:1});
const talk=(target,label,speaker,line)=>Object.freeze({type:"search",target,label,total:1,speaker,line});
const gather=(resource,total,label)=>Object.freeze({type:"gather",resource,total,label});
const defend=(total,minCampShare,label)=>Object.freeze({type:"night-win",total,minCampShare,label});
const mission=(id,title,brief,requires,timeLimit,reward,steps)=>Object.freeze({
 id,title,brief,requires:Object.freeze(requires),timeLimit,reward:Object.freeze(reward),steps:Object.freeze(steps)
});
const missions=Object.freeze([
 mission("orchard-note","ورقة في البستان","رسم أحد العابرين طريقًا آمنًا إلى البستان. استعد ورقته قبل أن تضيع، ثم عُد إلى لوحة المهمات.",[],75,
  {wood:12,scrap:5,coins:8},[search(sites.orchard,"فتّش عند السياج المائل عن الورقة")]),
 mission("stone-reserve","احتياط السور","احتفظ بمخزون حجر يناسب إصلاحات الملجأ. تُحسب الأحجار التي تستخرجها بعد قبول المهمة فقط.",[],null,
  {wood:10,scrap:9,coins:9},[gather("stone",24,"استخرج ٢٤ حجرًا من الصخور")]),
 mission("ridge-marker","عين على التلال","الطريق المرسوم يتفرّع عند التلال. تحقق من المدخل ثم افحص العلامة الحجرية خلف السفح.",["orchard-note"],95,
  {scrap:12,stone:8,coins:12},[
   visit(sites.ridgeApproach,"اتبع الطريق إلى مدخل التلال"),
   search(sites.ridgeMark,"افحص العلامة المنقوشة عند السفح")
  ]),
 mission("camp-watch","نوبة البوابة","أخبر الناجين أن الطريق إلى الملجأ ما زال مفتوحًا. اثبت قرب البوابة حتى يطلع الفجر.",["orchard-note"],null,
  {wood:20,med:1,coins:18},[defend(1,.55,"انجُ من ليلة وابقَ قرب الملجأ ٥٥٪ من مدتها")]),
 mission("depot-ledger","دفتر الشحن","يحوي دفتر الشحن سجلًّا للطرود التي لم تصل. سِر من طريق التحميل وابحث عن الدفتر المفقود.",["ridge-marker"],105,
  {wood:14,scrap:18,coins:16},[
   visit(sites.depotApproach,"صل إلى طريق التحميل الشرقي"),
   search(sites.depotLedger,"فتّش ركن التحميل عن دفتر الشحن")
  ]),
 mission("relay-road","السلك المقطوع","يشير دفتر الشحن إلى خط قديم وراء المعبر. تتبّع السلك وسجّل رقم العمود عند المحطة.",["depot-ledger"],135,
  {scrap:16,med:1,coins:23},[
   visit(sites.crossing,"اعبر من مدخل جسر المستنقع"),
   search(sites.relay,"افحص عمود السلك خلف محطة الإرسال")
  ]),
 mission("road-supplies","مؤونة العابرين","جهّز حطبًا لمأوى على الطريق وحدد فسحة الأرز، ثم أمّن ليلة للوافدين. لا تُخصم المؤونة من حقيبتك.",["relay-road","camp-watch"],null,
  {wood:22,scrap:16,med:2,coins:25},[
   gather("wood",28,"اقطع أشجارًا حتى تجمع ٢٨ خشبًا جديدًا"),
   search(sites.cedar,"حدّد مكان كومة الحطب في فسحة الأرز"),
   defend(1,.65,"انجُ من ليلة وابقَ قرب الملجأ ٦٥٪ من مدتها")
  ]),
 mission("reed-missing-ferrier","غابت قائدة العبّارة","لم تعد سلمى من مرسى القصب. اتبع درب الرصيف، وتأكد من أنها بخير، ثم أبلغ الملجأ. لا توجد مهلة لهذه المهمة.",["orchard-note"],null,
  {wood:8,med:1,coins:10},[
   visit(sites.reedPath,"اتبع الدرب إلى مدخل مرسى القصب"),
   talk(sites.reedDock,"تحدّث مع سلمى عند الرصيف","سلمى","أنا بخير. تعطّل مجدافي، فعدت مشيًا إلى الرصيف. أخبرهم في الملجأ أنني سأعود عبر درب القصب اليوم.")
  ])
]);
// A contract repeats on a new game day. These are never purchase, trial, or offline goals.
const contract=(id,title,label,type,counts,needs={},reward={})=>Object.freeze({
 id:"contract-"+id,title,label,type,counts:Object.freeze(counts),needs:Object.freeze(needs),reward:Object.freeze(reward),contract:true
});
const contracts=Object.freeze([
 contract("wood","حطب للملجأ","اجمع الخشب بقطع الأشجار","gather",[14,28,42,56],{resource:"wood",capacity:"wood"},{wood:4,scrap:5,coins:5}),
 contract("stone","حمولة حجر","استخرج الحجر من الصخور","gather",[8,16,24,32],{resource:"stone",capacity:"stone"},{wood:7,scrap:5,coins:5}),
 contract("construction","تهيئة الملجأ","أكمل بناء قطع سور أو بناء أو ترقية منشآت","construction",[2,3,4,6],{capacity:"construction"},{wood:6,scrap:7,coins:8}),
 contract("upgrade","ترقية ميدانية","رقِّ المنشأة المحدّدة","upgrade",[1,1,1,1],{facilityChoice:true},{wood:9,scrap:9,coins:10}),
 contract("repair","إعادة الترميم","أصلح قطع سور أو منشآت متضررة","repair",[1,2,3,4],{capacity:"repair"},{wood:9,scrap:6,coins:8}),
 contract("reinforce","تحصين جديد","دعّم قطع سور بالحجر","reinforce",[1,2,3,4],{capacity:"reinforce"},{wood:6,stone:3,coins:7}),
 contract("craft","عمل الورشة","اصنع وصفة أو فكّك مواد في ورشة العمل","craft",[1,2,3,4],{facility:"bench"},{scrap:7,stone:4,coins:8}),
 contract("recycler","دفعات التدوير","استلم دفعات ورشة التدوير","produce",[1,1,2,2],{facility:"workshop",filterFacility:true},{wood:6,scrap:6,coins:7}),
 contract("mill","دفعات المنشرة","استلم دفعات المنشرة","produce",[1,1,2,2],{facility:"sawmill",filterFacility:true},{wood:9,stone:4,coins:9}),
 contract("treatment","علاج ميداني","استخدم حقيبة إسعاف عند انخفاض صحتك","heal",[1,1,2,2],{facility:"health"},{wood:7,med:1,coins:6}),
 contract("water","أرض تحتاج الماء","اسقِ حقولًا جافة","water",[1,2,3,4],{farm:true},{wood:5,scrap:7,coins:7}),
 contract("harvest","حصاد جديد","احصد محاصيل جاهزة","harvest",[1,2,3,4],{farm:true},{wood:7,scrap:6,coins:9}),
 contract("kitchen","مؤونة المطبخ","اطبخ وجبات في المطعم","cook",[1,2,3,4],{farm:true,facility:"restaurant"},{wood:7,med:1,coins:10}),
 contract("meal","زاد الرحلة","تناول وجبة مطبوخة عندما تنقص طاقتك","eat",[1,1,2,2],{farm:true},{wood:5,coins:7}),
 contract("crew","نوبة الفريق","استلم مستحقات أحد أفراد الفريق","crew-collect",[1,2,3,4],{crew:true},{scrap:6,stone:4,coins:9}),
 contract("scout","عودة الكشّاف","استلم مؤن رحلة الكشّاف","expedition-collect",[1,1,1,2],{scout:true},{wood:8,med:1,coins:10}),
 contract("explore","آفاق جديدة","اكتشف مناطق لم تزرها من قبل","discover",[1,1,2,3],{capacity:"discover"},{wood:7,scrap:7,coins:10}),
 contract("cache","صناديق الطريق","افتح صناديق مؤن على الخريطة","cache",[1,2,3,4],{capacity:"cache"},{wood:6,scrap:7,coins:8}),
 contract("forage","مؤن البرية","التقط موارد متناثرة خارج المخازن","forage",[2,3,4,6],{capacity:"forage"},{wood:5,stone:4,coins:6}),
 contract("hunt","تأمين الطرق","تخلّص من الزومبي في العالم","kill",[2,4,6,8],{},{wood:7,scrap:6,coins:8}),
 contract("tower","يقظة الأبراج","أصب الزومبي بإطلاق برج مراقبة","tower",[2,4,6,8],{tower:true},{scrap:7,stone:5,coins:9}),
 contract("guard","صمود حتى الفجر","انجُ من ليالٍ مع حماية الملجأ","night-win",[1,1,1,2],{},{wood:10,med:1,coins:12})
]);
const contractsById=new Map(contracts.map(c=>[c.id,c]));
const contractNeeds=Object.freeze({
 wood:"لا توجد أشجار جاهزة للقطع حاليًا.",
 stone:"لا توجد صخور جاهزة للتعدين حاليًا.",
 construction:"أتح قطعة سور أو منشأة قابلة للبناء أو الترقية.",
 repair:"يلزم وجود سور أو منشأة متضررة يمكن إصلاحها.",
 reinforce:"يلزم بناء قطعة سور غير مدعّمة.",
 discover:"لم تبقَ مناطق غير مكتشفة.",
 cache:"يلزم صندوق مؤن جاهز على الخريطة.",
 forage:"يلزم وجود موارد متناثرة جاهزة للالتقاط.",
 facilityChoice:"يلزم وجود منشأة قابلة للترقية الآن.",
 farm:"أكمل السور الثالث وابنِ المطعم لفتح الحقول.",
 crew:"جنّد عضوًا واحدًا من فريق الملجأ.",
 scout:"جنّد يونس الكشّاف لفتح رحلات المؤن.",
 tower:"ابنِ برج مراقبة أو أصلح برجًا متضررًا."
});
const tier=level=>level>=16?4:level>=9?3:level>=5?2:1;
const dayIndex=ctx=>safeInt(ctx?.dayIndex,1,99_999);
const acceptFacility=(raw,ctx)=>typeof raw==="string"&&/^[a-z][a-z0-9-]{0,30}$/.test(raw)&&(!ctx||ctx.facilityNames?.[raw])?raw:null;
function contractGate(contract,ctx){
 const need=contract.needs;
 if(need.capacity&&!(ctx?.limits?.[need.capacity]>0))return {key:need.capacity,label:contractNeeds[need.capacity]};
 if(need.facilityChoice&&!ctx?.upgradeable?.some(x=>acceptFacility(x,ctx)))return {key:"facilityChoice",label:contractNeeds.facilityChoice};
 for(const key of ["farm","crew","scout","tower"])if(need[key]&&ctx?.[key]!==true)return {key,label:contractNeeds[key]};
 if(need.facility&&!ctx?.facilities?.[need.facility])return {key:"facility",facility:need.facility,label:"يتطلب بناء المنشأة"};
 if(need.facility&&ctx?.inoperable?.includes(need.facility))return {key:"facility",facility:need.facility,label:"يتطلب إصلاح المنشأة"};
 return null;
}
function contractProgress(c,ctx){
 const rank=tier(ctx?.accountLevel),expected=c.counts[rank-1];
 const total=c.needs.capacity?Math.max(1,Math.min(expected,safeInt(ctx?.limits?.[c.needs.capacity],0,expected))):expected;
 const choices=ctx?.upgradeable?.filter(id=>acceptFacility(id,ctx))||[];
 // Rotate the eligible building deterministically with the in-game day.
 const facility=c.needs.facilityChoice&&choices.length?choices[(dayIndex(ctx)-1)%choices.length]:null;
 return {tier:rank,total,facility};
}
function contractSpec(c,a,ctx){
 const rank=a.tier||1,need=c.needs,cap=c.counts[rank-1];
 const total=Math.max(1,Math.min(cap,a.total||cap));
 const building=need.facilityChoice?a.facility:need.filterFacility?need.facility:null;
 const steps=[{type:c.type,label:c.label,total,resource:need.resource,facility:building,
  minCampShare:c.type==="night-win"?[.45,.5,.55,.6][rank-1]:0}];
 const reward=Object.fromEntries(Object.entries(c.reward).map(([k,v])=>[k,k==="med"?v+(rank===4?1:0):v+((rank-1)*(k==="coins"?3:2))]));
 return {...c,brief:c.label,requires:[],timeLimit:null,reward,steps,targetFacility:building,
  facilityName:ctx?.facilityNames?.[building]||null,tier:rank,goal:total};
}

const catalog=new Map(missions.map(m=>[m.id,m]));
// Lead with the trail of clues while keeping untimed side work selectable.
const offerOrder=["orchard-note","ridge-marker","camp-watch","depot-ledger","relay-road","road-supplies","reed-missing-ferrier","stone-reserve"];
function recommended(raw,ctx){
 const s=read(raw);
 if(s.active||ctx?.day!==true)return null;
 const options=offerOrder.map(id=>catalog.get(id)).filter(m=>!s.claimed.includes(m.id)&&unlocked(m,s));
 return options.find(m=>m.id!==s.lastFailure?.id)||options[0]||null;
}
const seals=new WeakSet();
const safeInt=(n,lo=0,hi=Number.MAX_SAFE_INTEGER)=>typeof n==="number"&&Number.isFinite(n)?Math.min(hi,Math.max(lo,Math.trunc(n))):lo;
const safeTime=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0?n:0;
function seal(active,claimed,lastFailure,contractClaims={}){
 const s=Object.freeze({active:active?Object.freeze(active):null,claimed:Object.freeze(claimed),lastFailure:lastFailure?Object.freeze(lastFailure):null,...(Object.keys(contractClaims).length?{contractClaims:Object.freeze(contractClaims)}:{})});
 seals.add(s);return s;
}
function read(raw){
 if(raw&&seals.has(raw))return raw;
 const claimed=Array.isArray(raw?.claimed)?[...new Set(raw.claimed.filter(id=>catalog.has(id)))]:[];
 const contractClaims=Object.fromEntries(contracts.flatMap(c=>safeInt(raw?.contractClaims?.[c.id],0,99_999)>0?[[c.id,safeInt(raw.contractClaims[c.id],0,99_999)]]:[]));
 const a=raw?.active,c=contractsById.get(a?.id);
 const rank=safeInt(a?.tier,1,4),max=c?.counts[rank-1]||1,fac=acceptFacility(a?.facility);
 const saved=c?{tier:rank,total:safeInt(a?.total,1,max),facility:fac}:null;
 const m=c&&(!c.needs.facilityChoice||fac)?contractSpec(c,saved):catalog.get(a?.id);
 let active=null;
 if(m&&!claimed.includes(m.id)&&m.requires.every(id=>claimed.includes(id))){
  const index=safeInt(a.index,0,m.steps.length),step=m.steps[index];
  const count=step?safeInt(a.count,0,step.total-1):0;
  active={id:m.id,index,count,startedAt:safeTime(a.startedAt),lastNight:safeInt(a.lastNight),...(saved||{})};
 }
 const f=raw?.lastFailure;
 const lastFailure=(catalog.has(f?.id)||contractsById.has(f?.id))&&!claimed.includes(f.id)&&!active&&["expired","abandoned"].includes(f.reason)
  ?{id:f.id,at:safeTime(f.at),reason:f.reason}:null;
 return seal(active,claimed,lastFailure,contractClaims);
}
function left(m,a,ctx){
 if(!a||!m.timeLimit)return null;
 return Math.max(0,m.timeLimit-Math.max(0,safeTime(ctx?.now)-a.startedAt));
}
function unlocked(m,state){return m.requires.every(id=>state.claimed.includes(id));}
function activeSpec(s,ctx){
 const a=s.active,c=contractsById.get(a?.id);
 return c?contractSpec(c,a,ctx):catalog.get(a?.id);
}
function row(m,state,ctx){
 const a=state.active?.id===m.id?state.active:null,o=a?m.steps[a.index]||null:null;
 const remaining=left(m,a,ctx),next=m.contract?state.contractClaims?.[m.id]||0:0;
 const block=m.contract&&!a?contractGate(m,ctx):null;
 const status=state.claimed.includes(m.id)?"claimed":a?(remaining===0?"failed":o?"active":"ready"):
  next>=dayIndex(ctx)?"cooldown":block||!unlocked(m,state)?"locked":state.lastFailure?.id===m.id?"failed":"available";
 const target=status==="active"?(o.target||(o.type==="night-win"?camp:null)):status==="ready"?camp:null;
 return {...m,status,step:o,target,progress:a?(o?a.count:1):0,total:o?.total??1,remaining,block,cooldown:status==="cooldown"?(next+1):null};
}
function list(raw,ctx,{includeContracts=false}={}){
 const s=read(raw);
 const main=missions.map(m=>row(m,s,ctx));
 return !includeContracts?main:[...contracts.map(c=>row(contractSpec(c,s.active?.id===c.id?s.active:contractProgress(c,ctx),ctx),s,ctx)),...main];
}
function current(raw,ctx){const s=read(raw);return s.active?row(activeSpec(s,ctx),s,ctx):null;}
function near(target,point){
 return !!(target&&point&&Number.isFinite(point.x)&&Number.isFinite(point.y)&&
  Math.hypot(target.x-point.x,target.y-point.y)<=target.r);
}
const msg=Object.freeze({
 accepted:"قُبلت المهمة. اتبع الهدف المحدد.",
 progress:"سُجّل تقدّم المهمة.",
 step:"اكتمل هذا الهدف. تابع إلى الهدف التالي.",
 ready:"أنجزت الأهداف. عد إلى لوحة المهمات لاستلام المكافأة.",
 claimed:"استلمت مكافأة المهمة.",
 expired:"انتهت المهلة قبل التسليم. يمكنك إعادة المحاولة من لوحة المهمات.",
 abandoned:"أُلغيت المهمة. يمكنك المحاولة من جديد.",
 active:"لديك مهمة جارية. أكملها أو ألغها أولًا.",
 day:"تُقبل المهمة وتُسلَّم نهارًا.",
 camp:"اقترب من لوحة المهمات في الملجأ.",
 target:"اقترب من علامة الهدف أولًا.",
 unready:"أنهِ أهداف المهمة قبل الاستلام.",
 locked:"أكمل المهمات السابقة أولًا.",
 done:"استلمت هذه المكافأة سابقًا.",
 cooldown:"يعود هذا التكليف في اليوم التالي.",
 prerequisite:"لم تستوفِ متطلبات هذا التكليف بعد."
});
function result(state,code,ok=false,reward){
 return {ok,state,code,message:msg[code]||"",...(reward?{reward}:{})};
}
function tick(raw,ctx){
 const s=read(raw),a=s.active;
 if(!a||left(activeSpec(s,ctx),a,ctx)!==0)return result(s,"ignored");
 return result(seal(null,s.claimed,{id:a.id,at:safeTime(ctx?.now),reason:"expired"},s.contractClaims),"expired",true);
}
function accept(raw,id,ctx){
 const already=tick(raw,ctx),s=already.state,c=contractsById.get(id),m=c||catalog.get(id);
 if(!m)return result(s,"ignored");
 if(s.claimed.includes(id))return result(s,"done");
 if(s.active)return result(s,"active");
 if(c){
  if((s.contractClaims?.[id]||0)>=dayIndex(ctx))return result(s,"cooldown");
  if(contractGate(c,ctx))return result(s,"prerequisite");
 }else if(!unlocked(m,s))return result(s,"locked");
 if(ctx?.day!==true)return result(s,"day");
 if(!near(camp,ctx.position))return result(s,"camp");
 return result(seal({id,index:0,count:0,startedAt:safeTime(ctx.now),lastNight:0,...(c?contractProgress(c,ctx):{})},s.claimed,null,s.contractClaims),"accepted",true);
}
function abandon(raw,ctx){
 const expired=tick(raw,ctx),s=expired.state,a=s.active;
 if(!a)return expired;
 return result(seal(null,s.claimed,{id:a.id,at:safeTime(ctx?.now),reason:"abandoned"},s.contractClaims),"abandoned",true);
}
function advance(raw,event,ctx){
 const expired=tick(raw,ctx),s=expired.state,a=s.active;
 if(!a)return expired;
 const m=activeSpec(s,ctx),step=m.steps[a.index];
 if(!step||event?.type!==step.type)return result(s,"ignored");
 let gain=1,lastNight=a.lastNight;
 if(step.type==="night-win"){
  const n=safeInt(event.night);
  if(n<=lastNight||typeof event.duration!=="number"||!Number.isFinite(event.duration)||event.duration<=0||
    typeof event.campSeconds!=="number"||!Number.isFinite(event.campSeconds)||event.campSeconds<event.duration*step.minCampShare)return result(s,"ignored");
  lastNight=n;
 }else if(m.contract){
  if(step.facility&&event.facility!==step.facility)return result(s,"ignored");
  if(step.resource&&event.resource!==step.resource)return result(s,"ignored");
  if(!(gain=safeInt(event.amount,0,step.total)))return result(s,"ignored");
 }else if(ctx?.day!==true){
  return result(s,event.type==="search"?"day":"ignored");
 }else if(step.type==="gather"){
  if(event.resource!==step.resource||!(gain=safeInt(event.amount,0,step.total)))return result(s,"ignored");
 }else if(!near(step.target,ctx?.position)){
  return result(s,step.type==="search"?"target":"ignored");
 }
 const total=a.count+gain,completed=total>=step.total,index=a.index+(completed?1:0);
 return result(seal({...a,index,count:completed?0:total,lastNight},s.claimed,null,s.contractClaims),
  index===m.steps.length?"ready":completed?"step":"progress",true);
}
function claim(raw,ctx){
 const expired=tick(raw,ctx),s=expired.state,a=s.active;
 if(!a)return expired;
 const m=activeSpec(s,ctx);
 if(a.index<m.steps.length)return result(s,"unready");
 if(ctx?.day!==true)return result(s,"day");
 if(!near(camp,ctx.position))return result(s,"camp");
 const contractClaims=m.contract?{...s.contractClaims,[m.id]:dayIndex(ctx)}:s.contractClaims;
 return result(seal(null,m.contract?s.claimed:[...s.claimed,m.id],null,contractClaims),"claimed",true,m.reward);
}
window.LastShelterMissions=Object.freeze({camp,sites,missions,contracts,read,list,current,recommended,accept,abandon,tick,advance,claim});
})();
