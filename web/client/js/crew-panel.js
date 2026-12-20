/* Read-only roster projection. All saves, assignments and rewards belong to caller callbacks. */
(()=>{
"use strict";
const MESSAGES=Object.freeze({
 title:"فريق الملجأ", boost:"النشاط الكلي مفعّل", tagline:"أدوار مختلفة، ومساعدة تبقى معك كل يوم.",
 status:"الحالة", locked:"مقفل", eligible:"جاهز للتجنيد", idle:"في انتظار مهمة", rest:"يستريح", work:"يعمل الآن", away:"خارج الملجأ", finished:"جاهز للاستلام", quest:"مداهمة الإمدادات",
 count:"المجنّدون", level:"يحتاج إلى مستوى الحساب", progress:"تقدّم العمل", now:"المهمة الحالية",
 previous:"جنّد العضو السابق أولًا.", recruit:"جنّد", assign:"كلّف بالعمل", resume:"استأنف العمل", restAction:"أوقف التكليف", collect:"استلم المستحقات", close:"العودة إلى الملجأ",
 pause:"الوقت يتقدّم عند متابعة اللعب.", trial:"تجربة معزولة؛ تغييرات الفريق والمؤن لا تنتقل إلى ملجئك الأساسي.", readOnly:"تكليفات الفريق وتجنيده متاحة داخل الملجأ في النهار.",
 protagonist:"الشخصية الرئيسية", defaultName:"الحارس 07", you:"أنت", playerLevel:"المستوى", availableSkills:"نقاط المهارة المتاحة", skills:"ترقية المهارات",
 expedition:"رحلات الكشّاف", expIntro:"انقل الكشّاف من مهمته المعتادة إلى رحلة مؤن؛ اختر المدة حسب ما تحتاجه.",
 expUnavailable:"جنّد يونس أولًا لفتح رحلات المؤن.", expBusy:"أوقف تكليف الكشّاف وانتظر انتهاء استراحته واستلم مستحقاته قبل اختيار رحلة.", expNight:"تبدأ الرحلات في النهار فقط.", expTrial:"رحلات المؤن متاحة في اللعب الأساسي فقط.", expNightWait:"يختبئ الكشّاف ليلًا. يعود العدّ بعد الفجر.", expDusk:"لن ينهي الطريق قبل الظلام؛ سيختبئ حتى الفجر.",
 expDaytime:"وقت النهار المتبقّي", expDuration:"مدة السير نهارًا", expRewards:"المؤن المضمونة", expStart:"أرسل الكشّاف", expBlocked:"مهمة الكشّاف المعتادة غير متاحة حتى يعود.",
 expReady:"عاد الكشّاف ومعه المؤن.", expTake:"استلم مؤن الرحلة", seconds:"ث", help:"كل مجنّد يفتح مهمة مختلفة ومكافأة خاصة بالملجأ.",
});
const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const safeId=id=>typeof id==="string"&&/^[a-z-]{1,32}$/.test(id);
const elapsed=t=>Math.ceil(Math.max(0,Number.isFinite(t)?t:0));
const time=t=>{const n=elapsed(t);return `${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`;};
const word=(s)=>`<span>${esc(s)}</span>`;
const assignLabel=m=>m.cycles>0||m.progress>0?MESSAGES.resume:MESSAGES.assign;
const action=(id,kind,text,{primary=false,disabled=false}={})=>`<button type="button" class="${primary?"primary":"secondary"} crew-action" data-crew-key="${id}:${kind}" data-crew-id="${id}" data-crew-action="${kind}"${disabled?" disabled":""}>${esc(text)}</button>`;
const resource=Object.freeze({wood:"خشب",scrap:"خردة",med:"إسعاف",stone:"حجر"});
const tasks=Object.freeze({builder:"أعمال البناء والإصلاح",gardener:"ريّ الحقول وتجهيز الأعشاب",medic:"العلاج وتجهيز الإسعافات",scout:"فرز الخردة والاستطلاع",guard:"حراسة البوابة"});
const reward=(amounts)=>`<div class="crew-reward" aria-label="${MESSAGES.expRewards}">${Object.entries(amounts||{}).filter(([k,n])=>Object.hasOwn(resource,k)&&n>0).map(([k,n])=>`<span><bdi>+${Number(n)}</bdi>${word(resource[k])}</span>`).join("")}</div>`;
function card(model,crew,row,data,canAct,out){
 const {id}=row;if(!safeId(id))return "";
 const member=crew?.members?.[id], ready=!!member?.pending,away=id==="scout"&&out?.status==="travel";
 const status=!member?(model.canRecruit?.(crew,id,data.accountLevel)?"eligible":"locked"):away?"away":member.rest>1e-8?"rest":model.status?.(crew,id)||"idle";
 const mode=Object.hasOwn(MESSAGES,status)?status:"idle";
 const short=status==="away"?MESSAGES.away:ready?MESSAGES.finished:MESSAGES[mode];
 const art=window.LastShelterCrewArt?.portrait?.(id);
 const duration=Math.max(1,Number(row.taskSeconds)||1);
 const pct=status==="away"?out.progress:ready?1:Math.min(1,Math.max(0,(Number(member?.progress)||0)/duration));
 const rem=status==="away"?out.remaining:status==="rest"?member.rest:status==="work"?Math.max(0,model.remaining?.(crew,id)||0):0;
 const actionAllowed=canAct&&!away;
 let actions;
 if(!member){
  actions=status==="eligible"?action(id,"recruit",MESSAGES.recruit,{primary:true,disabled:!actionAllowed}):Number(data.accountLevel)>=row.level?`<p class="crew-lock">${MESSAGES.previous}</p>`:`<p class="crew-lock">${word(MESSAGES.level)}<bdi>${Number(row.level)||1}</bdi></p>`;
 } else if(away){
  actions=`<p class="crew-lock">${MESSAGES.expBlocked}</p>`;
 } else {
  actions=(ready?action(id,"collect",MESSAGES.collect,{primary:true,disabled:!actionAllowed}):"")
   + (member.assigned?action(id,"rest",MESSAGES.restAction,{disabled:!actionAllowed}):action(id,"assign",assignLabel(member),{primary:!ready,disabled:!actionAllowed}));
 }
 return `<article class="crew-member" data-crew-member="${id}" data-state="${mode}" tabindex="-1">
  <div class="crew-portrait">${art?`<img src="${esc(art)}" loading="eager" decoding="async" alt="">`:`<b aria-hidden="true">${esc(String(row.name||id).slice(0,1))}</b>`}</div>
  <div class="crew-member-main"><div class="crew-member-heading"><div><h3>${esc(row.name)}</h3><p>${esc(row.role)}</p></div><b class="crew-state">${esc(short)}</b></div>
  ${row.description?`<p class="crew-perk">${esc(row.description)}</p>`:""}
  ${member&&(member.assigned||away)?`<div class="crew-current">${word(MESSAGES.now)} <b>${esc(away?out.route.name:tasks[id]||row.role)}</b></div>`:""}
  ${member?`<div class="crew-detail"><progress max="1" value="${pct}" aria-label="${MESSAGES.progress}"></progress>${rem>0?`<bdi class="crew-number">${time(rem)}</bdi>`:""}</div>`:""}
  <div class="crew-actions">${actions}</div></div>
 </article>`;
}
function protagonistCard(player){
 if(!player)return "";
 const level=Math.min(50,Math.max(1,Math.floor(Number(player.level)||1)));
 const points=Math.min(49,Math.max(0,Math.floor(Number(player.points)||0)));
 const name=player.name?`<bdi data-no-i18n>${esc(player.name)}</bdi>`:esc(MESSAGES.defaultName);
 return `<article class="crew-member crew-protagonist" aria-labelledby="crewProtagonistName">
  <div class="crew-portrait crew-player-art"><img src="${(!globalThis.document||document.body?.dataset?.originalAudit==="2"||document.getElementById("piLoginGate"))?"assets/crew/survivor-portrait-v121.webp":"assets/survivor-v150/portrait-v151.webp"}" loading="eager" decoding="async" alt=""></div>
  <div class="crew-member-main"><div class="crew-member-heading"><div><h3 id="crewProtagonistName">${name}</h3><p>${MESSAGES.protagonist}</p></div><b class="crew-state">${MESSAGES.you}</b></div>
   <div class="crew-protagonist-stats"><span>${word(MESSAGES.playerLevel)} <bdi id="crewPlayerLevel">${level}</bdi></span>
    <span>${word(MESSAGES.availableSkills)} <bdi id="crewPlayerPoints">${points}</bdi></span></div>
   <div class="crew-actions"><button type="button" id="crewOpenSkills" class="primary crew-action">${MESSAGES.skills}</button></div>
  </div>
 </article>`;
}
function expedition(model,data,view,canAct){
 if(!model)return "";
 const scout=data.crew?.members?.scout,phase=data.day!==false,trial=!!(data.buildTrial&&!data.trial),blocked=!canAct||!phase||trial;
 const heading=`<h3 id="crewExpeditionTitle" tabindex="-1">${MESSAGES.expedition}</h3><p>${MESSAGES.expIntro}</p>`;
 let body="";
 if(trial)body=`<p class="crew-muted">${MESSAGES.expTrial}</p>`;
 else if(!scout)body=`<p class="crew-muted">${MESSAGES.expUnavailable}</p>`;
 else if(view.status==="travel"||view.status==="ready"){
  const arrived=view.status==="ready",route=view.route;
  body=`<article class="crew-trip-active">
   <img src="${esc(route.image)}" alt="" loading="lazy" decoding="async"><div>
    <h4>${esc(route.name)}</h4><p>${arrived?MESSAGES.expReady:!phase?MESSAGES.expNightWait:view.waitedAtDusk?MESSAGES.expDusk:esc(route.summary)}</p>
    ${arrived?reward(route.reward)+action("scout","expedition-collect",MESSAGES.expTake,{primary:true,disabled:blocked}):`<div class="crew-detail"><progress max="1" value="${view.progress}" aria-label="${MESSAGES.progress}"></progress><bdi class="crew-number">${time(view.remaining)}</bdi></div>`}
   </div></article>`;
 }else{
  const busy=!!(scout.assigned||scout.rest>0||scout.pending>0);
  body=`${busy?`<p class="crew-muted">${MESSAGES.expBusy}</p>`:!phase?`<p class="crew-muted">${MESSAGES.expNight}</p>`:""}
  ${Number.isFinite(data.daylight)?`<p class="crew-remaining">${word(MESSAGES.expDaytime)}<bdi>${time(data.daylight)}</bdi></p>`:""}
  <div class="crew-routes">${model.routes.filter(r=>safeId(r.id)).map(route=>`<article class="crew-route">
   <img src="${esc(route.image)}" alt="" loading="lazy" decoding="async">
   <div><h4>${esc(route.name)}</h4><small>${esc(route.site)}</small><p>${esc(route.summary)}</p>
   <span class="crew-remaining">${word(MESSAGES.expDuration)}<bdi>${time(route.duration)}</bdi></span>
   ${phase&&data.daylight<route.duration?`<p class="crew-warning">${MESSAGES.expDusk}</p>`:""}
   ${reward(route.reward)}${action(route.id,"expedition",MESSAGES.expStart,{primary:true,disabled:blocked||busy})}</div>
  </article>`).join("")}</div>`;
 }
 return `<section class="crew-trips" aria-labelledby="crewExpeditionTitle">${heading}${body}</section>`;
}
function html({model,data,clock,canAct=true,expeditions=window.LastShelterExpeditions}={}){
 if(!model||!Array.isArray(model.roles))return "";
 data=data||{};
 const crew=data.crew??model.read?.()??{},state={...data,crew};
 const resolved=typeof clock==="function"?clock():clock??state.elapsed;
 const out=expeditions?.view(state.expedition,resolved);
 const total=model.roles.filter(r=>crew.members?.[r.id]).length,boost=elapsed(model.boostRemaining?.(crew));
 return `<section class="building-panel facility-sheet crew-sheet" aria-labelledby="crewTitle">
 <header class="facility-header"><div><h2 class="facility-title" id="crewTitle">${MESSAGES.title}</h2><p>${MESSAGES.tagline}</p></div><div class="crew-summary"><b class="facility-level crew-count">${word(MESSAGES.count)}<bdi>${total} / ${model.roles.length}</bdi></b>${boost?`<b class="crew-boost">${word(MESSAGES.boost)}<bdi>${time(boost)}</bdi></b>`:""}</div></header>
 <div class="crew-body bag-body" id="crewBody" tabindex="0" aria-label="${MESSAGES.title}">
  ${state.trial?`<p class="crew-callout crew-trial-note">${MESSAGES.trial}</p>`:""}
  ${!canAct?`<p class="crew-callout">${MESSAGES.readOnly}</p>`:""}
  ${protagonistCard(state.protagonist)}
  <div class="crew-grid">${model.roles.map(r=>card(model,crew,r,state,canAct,out)).join("")}</div>
  ${out?expedition(expeditions,state,out,canAct):""}
 </div>
 <footer class="facility-footer crew-footer"><p>${MESSAGES.pause}</p><div class="building-actions"><button type="button" id="crewClose" class="secondary">${MESSAGES.close}</button></div></footer>
 </section>`;
}
function open({showModal,modalRoot,model,onClose,bindScroll,read,act,clock,canAct,onSkills}={}){
 if(typeof showModal!=="function"||!modalRoot?.querySelector||typeof read!=="function"||!model)return false;
 const editable=()=>typeof canAct==="function"?!!canAct():canAct!==false;
 function repaint(focus){
  const scroll=modalRoot.querySelector("#crewBody")?.scrollTop||0;
  showModal(html({model,data:read(),clock,canAct:editable()}));
  const area=modalRoot.querySelector("#crewBody");
  if(area){area.scrollTop=scroll;bindScroll?.(area,true);}
  const playerSkills=modalRoot.querySelector("#crewOpenSkills");
  if(playerSkills)playerSkills.onclick=()=>onSkills?.(); // Separate from day/camp crew assignments.
  const close=modalRoot.querySelector("#crewClose");
  if(close)close.onclick=()=>onClose?.();
  for(const b of modalRoot.querySelectorAll("[data-crew-action]")){
   b.onclick=()=>{
    if(b.disabled||!editable()||typeof act!=="function")return;
    const {crewId:id,crewAction:kind}=b.dataset;
    const result=act(id,kind);
    if(result===true||result?.ok===true)repaint({id,kind,key:b.dataset.crewKey});
   };
  }
  if(focus){
   const switched=focus.kind==="recruit"||focus.kind==="rest"?"assign":focus.kind==="assign"?"rest":focus.kind==="expedition-collect"?"expedition":undefined;
   const alt=focus.kind.startsWith("expedition")?modalRoot.querySelector("#crewExpeditionTitle"):modalRoot.querySelector(`[data-crew-member="${focus.id}"]`);
   const key=switched?`${focus.id}:${switched}`:focus.key,node=modalRoot.querySelector(`[data-crew-key="${key}"]:not(:disabled)`);
   (node||alt||close)?.focus?.({preventScroll:true});
  }
 }
 repaint();
 return true;
}
window.LastShelterCrewPanel=Object.freeze({open,html,messages:MESSAGES});
})();
