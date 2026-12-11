(()=>{
"use strict";
const identity=window.LastShelterPiLogin?.identity;
const api="/api/shelter-ranks/"+(identity?"pi":"sites");
const marker="lastShelterRanksV1:"+(identity?.accountRef||"sites");
const aliases=/^Shelter-[A-F0-9]{12}$/;
const caps={level:1000,kills:100000000,coins:1000000000};
const labels={
 title:"لوحة ترتيب الناجين",
 subtitle:"يشارك اللاعبون إحصاءاتهم اختياريًا باسم مستعار. الإحصاءات من أجهزتهم، وليست موثّقة ولا تُمنح عليها جوائز.",
 level:"مستوى الشخصية",kills:"إجمالي قتلى الزومبي",coins:"رصيد عملات الملجأ",rank:"الترتيب",player:"الناجي",
 loading:"جارٍ تحميل الترتيب…",empty:"لم يشارك أي ناجٍ بعد.", unavailable:"لوحة الترتيب غير متاحة الآن. تقدّمك لم يتغيّر.",
 unlisted:"أنت لا تشارك في الترتيب. يمكنك نشر إحصاءاتك الثلاث باسم مستعار.",
 listed:"إحصاءاتك منشورة باسم مستعار. تتحدّث تلقائيًا أثناء اللعب.",
 login:"سجّل الدخول لعرض لوحة الترتيب والمشاركة.", waiting:"تم تحديث حديثًا. انتظر قليلًا ثم أعد المحاولة.",
 test:"لا تُنشر إحصاءات التجارب أو وضع التصوير في الترتيب.", publish:"شارك إحصاءاتي", update:"حدّث ترتيبي",
 remove:"أزل اسمي من الترتيب", removed:"أُزيلت مشاركتك من الترتيب.", saved:"تم تحديث ترتيبك.", mine:"أنت",
 close:"إغلاق"
};
let optedAlias=null,last=null,pending=null,timer=0,posting=false;
try{const v=localStorage.getItem(marker);if(aliases.test(v))optedAlias=v;}catch{}
function remember(row){
 optedAlias=aliases.test(row?.alias)?row.alias:null;
 if(row&&optedAlias)last=valid(row);else last=null;
 try{if(optedAlias)localStorage.setItem(marker,optedAlias);else localStorage.removeItem(marker);}catch{}
}
function valid(p){
 if(!p||typeof p!=="object")return null;
 const safe={};
 for(const [key,max] of Object.entries(caps)){
  if(!Number.isInteger(p[key])||p[key]<(key==="level"?1:0)||p[key]>max)return null;
  safe[key]=p[key];
 }
 return safe;
}
const equal=(a,b)=>!!a&&!!b&&a.level===b.level&&a.kills===b.kills&&a.coins===b.coins;
function stats(source){try{return valid(typeof source==="function"?source():source)}catch{return null}}
function error(status){return Object.assign(new Error("leaderboard"),{status})}
async function request(method,sort,data){
 const headers={Accept:"application/json"};
 if(data){
  headers["Content-Type"]="application/json";
  if(data.optIn===false&&optedAlias)headers["X-Shelter-Rank-Alias"]=optedAlias;
 }
 const result=await fetch(api+(sort?"?sort="+encodeURIComponent(sort):""),{
  method,headers,credentials:"same-origin",mode:"same-origin",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(7500),
  ...(data?{body:JSON.stringify(data)}:{})
 });
 if(!result.ok)throw error(result.status);
 if(!/^application\/json\b/i.test(result.headers.get("Content-Type")||""))throw error(503);
 return result.json();
}
function pauseUpdates(){if(timer)clearTimeout(timer);timer=0;pending=null;}
async function automatic(){
 timer=0;
 if(posting||!optedAlias||!pending||globalThis.navigator?.onLine===false)return;
 const data=pending;pending=null;
 if(equal(data,last))return;
 posting=true;
 try{
  const result=await request("PUT",null,{...data,optIn:false});
  if(result.participant?.alias===optedAlias)remember(result.participant);
 }catch(e){
  if(e.status===401||e.status===403||e.status===409)remember(null);
  else if(!pending)pending=data;
 }finally{
  posting=false;if(pending&&optedAlias)schedule(pending);
 }
}
function schedule(source){
 const current=stats(source);
 if(!current){
  // Dropping stale queued snapshots on entering a test or isolated mode avoids
  // ever sending progress from a non-ranking world.
  pauseUpdates();return;
 }
 if(!optedAlias)return;
 if(equal(current,last)){pauseUpdates();return;}
 pending=current;
 if(!timer&&globalThis.navigator?.onLine!==false)timer=setTimeout(automatic,65000);
}
window.addEventListener("online",()=>{if(pending&&optedAlias)schedule(pending)});
const renderMessage=e=>e?.status===401||e?.status===403?labels.login:e?.status===429?labels.waiting:labels.unavailable;
const make=(tag,text)=>{
 const node=document.createElement(tag);if(text!==undefined)node.textContent=text;
 return node;
};
const views={
 start:`<section class="building-panel facility-sheet shelter-ranks" aria-labelledby="ranks-title"><header class="facility-header"><div><h2 class="facility-title" id="ranks-title" tabindex="-1">${labels.title}</h2><p>${labels.subtitle}</p></div></header>
 <p class="ranks-status" role="status" data-ranks-status></p>
 <div class="ranks-sort" role="group" aria-label="${labels.rank}">${["level","kills","coins"].map(k=>`<button type="button" class="secondary" data-ranks-sort="${k}" aria-pressed="false">${labels[k]}</button>`).join("")}</div>
 <div class="ranks-list" tabindex="0"><table><thead><tr>${["rank","player","level","kills","coins"].map(k=>`<th scope="col">${labels[k]}</th>`).join("")}</tr></thead><tbody data-ranks-rows></tbody></table></div>
 <footer class="facility-footer"><div class="ranks-actions"><button type="button" data-ranks-publish class="primary" disabled>${labels.publish}</button><button type="button" class="secondary" data-ranks-remove hidden>${labels.remove}</button><button type="button" class="secondary" data-ranks-close>${labels.close}</button></div></footer></section>`
};
function createDialog(){
 const d=document.createElement("dialog");
 d.className="shelter-ranks-dialog";d.setAttribute("aria-labelledby","ranks-title");document.body.append(d);
 return d;
}
function open({showModal,modalRoot,onClose,getStats}={}){
 const embedded=typeof showModal==="function";
 const root=embedded?(modalRoot||document.getElementById("modalContent")):createDialog();
 if(!root)return null;
 if(embedded)showModal(views.start);else {root.innerHTML=views.start;root.showModal();}
 const find=q=>root.querySelector(q), panel=find(".shelter-ranks"), body=find("[data-ranks-rows]"), statusEl=find("[data-ranks-status]");
 if(!panel||!body||!statusEl)return null;
 const submit=find("[data-ranks-publish]"), remove=find("[data-ranks-remove]"), close=find("[data-ranks-close]"), filters=[...root.querySelectorAll("[data-ranks-sort]")];
 let selected="level",participant=null,ready=false,doing=false,serial=0,closed=false;
 const alive=()=>!closed&&panel.isConnected&&find(".shelter-ranks")===panel&&(embedded||root.open);
 const set=text=>{if(alive())statusEl.textContent=text;};
 function controls(){
  if(!alive())return;
  for(const button of filters){button.setAttribute("aria-pressed",String(button.dataset.ranksSort===selected));button.disabled=doing;}
  submit.disabled=!ready||doing||!stats(getStats);
  submit.textContent=participant?labels.update:labels.publish;
  remove.hidden=!participant;remove.disabled=doing;
 }
 function rows(data){
  if(!alive())return;
  body.replaceChildren();
  for(const row of data.slice(0,30)){
   const values=valid(row);
   if(!values||!aliases.test(row?.alias)||!Number.isInteger(row.rank)||row.rank<1||row.rank>30)continue;
   const line=make("tr");if(row.mine===true)line.className="rank-mine";
   line.append(make("td",String(row.rank)));
   const alias=make("td");const bdi=make("bdi",row.alias);bdi.dir="ltr";alias.append(bdi);if(row.mine===true)alias.append(" · ",make("small",labels.mine));
   line.append(alias);
   for(const key of ["level","kills","coins"])line.append(make("td",String(values[key])));
   body.append(line);
  }
 }
 async function refresh(message){
  const current=++serial;ready=false;controls();if(!message)set(labels.loading);
  try{
   const data=await request("GET",selected);
   if(!alive()||current!==serial)return;
   if(data.clientReported!==true||!Array.isArray(data.rows))throw error(503);
   participant=data.participant;remember(participant);ready=true;
   rows(data.rows);
   set(message||(!stats(getStats)?labels.test:participant?labels.listed:data.rows.length?labels.unlisted:labels.empty+" "+labels.unlisted));
  }catch(e){if(current===serial)set(renderMessage(e));}
  finally{if(current===serial)controls();}
 }
 async function mutate(publish){
  if(doing||posting||!alive()||publish&&!ready)return;
  const data=publish?stats(getStats):null;if(publish&&!data)return;
  doing=true;posting=true;pauseUpdates();controls();
  try{
   const result=await request(publish?"PUT":"DELETE",null,publish?{...data,optIn:!participant}:null);
   if(publish&&!result.participant)throw error(503);
   participant=result.participant;
   remember(participant);await refresh(publish?labels.saved:labels.removed);
  }catch(e){set(renderMessage(e));}
  finally{doing=false;posting=false;controls();}
 }
 function exit(){
  if(closed)return;
  closed=true;serial++;if(!embedded){root.close();root.remove();}
  onClose?.();
 }
 for(const filter of filters)filter.onclick=()=>{if(!doing&&filter.dataset.ranksSort!==selected){selected=filter.dataset.ranksSort;void refresh();}};
 submit.onclick=()=>mutate(true);remove.onclick=()=>mutate(false);close.onclick=exit;
 if(!embedded)root.addEventListener("cancel",e=>{e.preventDefault();exit();});
 controls();void refresh();find("#ranks-title")?.focus();
 return panel;
}
window.LastShelterLeaderboard=Object.freeze({open,show:open,schedule});
})();
