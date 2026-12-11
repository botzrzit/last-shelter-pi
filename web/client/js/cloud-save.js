(()=>{
"use strict";
const endpoint="/api/shelter-save/pi";
const PI_ID=window.LastShelterPiLogin?.identity;
const accountEndpoint="/api/shelter-save/"+(PI_ID?"pi":"account");
const suffix=PI_ID?":pi:"+PI_ID.accountRef:"";
const world="lastShelterWorldV1"+suffix, prefsKey="lastShelterCloudPrefsV1"+suffix, backupKey="lastShelterCloudBackupV1"+suffix;
const e=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
const b64=bytes=>{let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")),x=>x.charCodeAt(0));
const digest=async input=>new Uint8Array(await crypto.subtle.digest("SHA-256",e.encode(input)));
const hex=a=>Array.from(a,x=>x.toString(16).padStart(2,"0")).join("");
const validate=raw=>{const s=JSON.parse(raw);if(!s||!Number.isInteger(s.night)||s.night<1||!s.upgrades||typeof s.upgrades!=="object")throw Error("save");return raw};
const codeFormat=/^LS1-[A-Za-z0-9_-]{43}$/;
const cleanCode=raw=>raw.replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu,"").trim();
const cipherKey=async code=>crypto.subtle.importKey("raw",await digest("last-shelter/encryption/v1:"+code.slice(4)),"AES-GCM",false,["encrypt","decrypt"]);
const keys=async code=>{
 if(!codeFormat.test(code))throw Error("format");
 if(!globalThis.crypto?.subtle)throw Error("secure");
 const seed=code.slice(4);
 return {bearer:hex(await digest("last-shelter/auth/v1:"+seed)),cipher:await cipherKey(code)};
};
const seal=async(raw,k)=>{
 const bytes=e.encode(validate(raw));if(bytes.length>700000)throw Error("size");
 const iv=crypto.getRandomValues(new Uint8Array(12));
 return "v1."+b64(iv)+"."+b64(new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},k,bytes)));
};
const open=async(box,k)=>{
 const parts=String(box).split(".");
 if(parts.length!==3||parts[0]!=="v1"||parts[1].length!==16||parts[2].length>950000)throw Error("save");
 return validate(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:un64(parts[1])},k,un64(parts[2]))));
};
const $=id=>document.getElementById(id);
const dialog=$("cloudSaveDialog");
if(!dialog)return;
const msg={
 accountCheck:"جارٍ التحقّق من حسابك وتفعيل الحفظ التلقائي…",
 accountUnavailable:"الحفظ بالحساب غير متاح الآن. تقدّمك محفوظ على هذا الجهاز، ويمكنك استخدام رمز حفظ سابق.",
 accountMismatch:"تغيّر الحساب. لم يُنقل حفظ هذا الجهاز إلى الحساب الآخر.",
 accountReady:"الحفظ التلقائي مفعّل على هذا الحساب.",
 accountEmpty:"سيرفع هذا الحساب الحفظ تلقائيًا عند بدء اللعب.",
 copyHint:"استرجع رمز LS1- من الجهاز الذي فعّلت الحفظ السحابي عليه؛ اسم المستخدم ليس رمز الحفظ.",
 copied:"نُسخ رمز الحفظ الخاص. احتفظ به في مكان آمن ولا ترسله لأحد.",
 notLinked:"لا يوجد رمز حفظ مؤكّد على هذا الجهاز. إن سبق لك تفعيل الحفظ، افتح اللعبة على الجهاز الذي فعّلته عليه.",
 clipboard:"تعذّر نسخ الرمز. افتح اللعبة مباشرة في متصفّح حديث يسمح بالنسخ ثم أعد المحاولة.",
 checking:"جارٍ التحقّق من رمز الحفظ والبحث عن نسخة سحابية…",
 format:"أدخل رمز الحفظ كاملًا كما نُسخ. يبدأ بـ LS1-، وليس اسم المستخدم.",
 code:"لم تتعرّف خوادمنا على هذا الرمز. انسخه من جديد وتحقّق من أنّه رمز لهذه النسخة من اللعبة.",
 empty:"الرمز صحيح. سيُرفع حفظ هذا الجهاز تلقائيًا.",
 emptyLocal:"الحفظ السحابي مفعّل. ستُرفع أول نسخة تلقائيًا عند بدء اللعب.",
 retry:"بقي تقدّمك محفوظًا على الجهاز. ستُستأنف المزامنة تلقائيًا بعد عودة الاتصال.",
 noChanges:"آخر تقدّم محفوظ سحابيًا. لا توجد تغييرات جديدة.",
 unlinked:"محفوظ على هذا الجهاز",
 offlineHeader:"محفوظ محليًا · المزامنة متوقّفة مؤقتًا",
 conflictHeader:"محفوظ محليًا · اختر نسخة الحفظ",
 missing:"لم تعد النسخة السحابية السابقة متاحة. لم يتغيّر حفظ هذا الجهاز.",
 ready:"الحفظ السحابي مفعّل.",
 found:"وجدنا نسخة سحابية مختلفة. اختر استعادتها أو إبقاء تقدّم هذا الجهاز. لم يجرِ استبدال أي حفظ.",
 uploading:"جارٍ رفع نسخة مشفّرة من تقدّمك…",
 restoring:"جارٍ استعادة النسخة السحابية…",
 saved:"محفوظ سحابيًا",
 queued:"محفوظ محليًا · بانتظار المزامنة",
 timeout:"لم تستجب خوادمنا في الوقت المحدد. أعد المحاولة. لم يتغيّر حفظ جهازك.",
 offline:"تعذّر الاتصال بخوادمنا. تحقّق من الإنترنت ثم أعد المحاولة. حفظ جهازك لم يتغيّر.",
 limited:"محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.",
 size:"الحفظ أكبر من الحد السحابي. بقي على جهازك.",
 save:"تعذّر قراءة نسخة الحفظ أو فكّ تشفيرها. لم يتغيّر حفظ هذا الجهاز.",
 storage:"تعذّر حفظ التغييرات على هذا الجهاز. تحقّق من المساحة أو إعدادات المتصفّح.",
 secure:"الحفظ السحابي يحتاج إلى متصفّح حديث واتصال آمن.",
 conflict:"تغيّرت النسخة السحابية أثناء المزامنة. تحقّق منها مرة أخرى قبل المتابعة."
};
let restoring=false,p=null,cache=null,remote=null,blocked=false,working=false,changing=false,timer=0,last="",lastError="",attempts=0,accountUnavailable=false;
const local=()=>{try{return localStorage.getItem(world)}catch{return null}};
function store(k,v){
 try{localStorage.setItem(k,v)}catch{throw Error("storage")}
}
try{
 const v=JSON.parse(localStorage.getItem(prefsKey)||"null");
 if(v&&Number.isInteger(v.revision)&&v.revision>=0){
  if(v.mode==="account"&&/^[a-f0-9]{64}$/.test(v.binding))p=v;
  else if(codeFormat.test(v.code))p=v;
 }
}catch{}
const ownAccount=()=>p?.mode==="account";
const accountBinding=async code=>hex(await digest("last-shelter/account-bind/v1:"+code));
const linkAt=(revision)=>ownAccount()?{mode:"account",binding:p.binding,revision}:{code:p.code,revision};
const legalReady=()=>!window.LastShelterLegal||window.LastShelterLegal.ready();
const label=txt=>{ $("cloudMessage").textContent=txt; };
const tr=txt=>window.ShelterI18n?.tr(txt)??txt;
const prefs=next=>{store(prefsKey,JSON.stringify(next));p=next};
const backoff=()=>Math.min(120000,4000*2**Math.max(0,attempts-1));
const transient=reason=>["offline","timeout","limited","conflict"].includes(reason);
const clearQueue=()=>{if(timer){clearTimeout(timer);timer=0;}};
const header=txt=>{$("saveStatus").textContent=txt;};
const locallySaved=()=>{
 if(!p)header(msg.unlinked);
 else if(blocked)header(msg.conflictHeader);
 else if(lastError)header(msg.offlineHeader);
 else header(!cache||local()!==last?msg.queued:msg.saved);
};
const busy=x=>{
 working=x;
 for(const id of ["cloudCode","cloudEnable","cloudChangeCode","cloudCopyCode","cloudAccountSync","cloudRestore","cloudKeep","cloudSyncNow"]){
  const element=$(id);if(element)element.disabled=x;
 }
};
const refreshButtons=()=>{
 $("cloudSetup").hidden=!!p&&!changing;
 const legacy=$("cloudLegacy");if(legacy){legacy.hidden=!!PI_ID||!!p&&!changing;if(changing)legacy.open=true;}
 const change=$("cloudChangeCode");if(change)change.hidden=!!PI_ID||!p||changing;
 const copy=$("cloudCopyCode");if(copy)copy.hidden=!p||ownAccount()||!cache||changing;
 const setup=$("cloudAccountSync");if(setup)setup.hidden=!!p;
 $("cloudSyncNow").hidden=!p||changing;
 $("cloudRestore").hidden=changing||!remote?.envelope;
 $("cloudKeep").hidden=changing||!blocked||!local();
};
const req=async(method,body,auth=cache)=>{
 const account=auth?.mode==="account";
 const h=account?{}:{Authorization:"Bearer "+auth.bearer};
 if(body)h["Content-Type"]="application/json";
 if(account&&method==="PUT")h["X-Shelter-Save-Account"]=auth.binding;
 const control=new AbortController(),deadline=setTimeout(()=>control.abort(),8500);
 try{
  let r;
  try{
   r=await fetch(account?accountEndpoint:endpoint,{method,headers:h,credentials:account?"same-origin":"omit",mode:account?"same-origin":"cors",cache:"no-store",redirect:"error",
    signal:control.signal,...(body?{body:JSON.stringify(body)}:{})});
  }catch{throw Error(control.signal.aborted?"timeout":"offline")}
  if(account&&PI_ID&&r.status===401)window.LastShelterPiLogin?.lock?.();
  if(account&&(r.status===401||r.status===403||r.status===404||r.status===405||r.status===501))throw Error("accountUnavailable");
  if(r.status===401||r.status===403)throw Error("code");
  if(r.status===409)throw Error("conflict");
  if(r.status===429)throw Error("limited");
  if(!r.ok)throw Error("offline");
  try{return await r.json()}catch{throw Error(control.signal.aborted?"timeout":account?"accountUnavailable":"save")}
 }finally{clearTimeout(deadline)}
};
const read=async auth=>{
 const r=await req("GET",undefined,auth);
 if(auth.mode==="account"){
  if(!codeFormat.test(r?.code))throw Error("accountUnavailable");
  if(auth.binding&&await accountBinding(r.code)!==auth.binding)throw Error("accountMismatch");
 }
 if(!r||!Number.isInteger(r.revision)||r.revision<0||
  (r.revision===0?r.envelope!==null:typeof r.envelope!=="string"||!r.envelope))throw Error("save");
 return r;
};
const status=()=>{
 if(blocked)label(remote?.envelope?msg.found:msg.missing);
 else if(!remote?.revision)label(ownAccount()?(local()?msg.accountReady:msg.accountEmpty):(local()?msg.empty:msg.emptyLocal));
 else label(local()===last?msg.noChanges:ownAccount()?msg.accountReady:msg.ready);
 locallySaved();
};
const updateRemote=r=>{
 remote=r;
 blocked=p.revision!==r.revision;
 lastError="";
 refreshButtons();
};
const fail=err=>{
 lastError=Object.hasOwn(msg,err.message)?err.message:"save";
 attempts++;
 if((lastError==="code"&&!changing)||lastError==="accountMismatch"||lastError==="accountUnavailable"){cache=null;refreshButtons();}
 label(lastError==="offline"&&p?msg.retry:msg[lastError]);
 locallySaved();
};
const saved=(revision,box,raw)=>{
 prefs(linkAt(revision));
 last=raw;attempts=0;updateRemote({revision,envelope:box});
 if(local()===last){label(msg.saved);header(msg.saved);}
 else {label(msg.queued);locallySaved();}
};
function restoreWorld(raw,revision,{emptyOnly=false}={}){
 const previous=local();
 if(emptyOnly&&previous!==null)return false;
 if(previous)store(backupKey,previous);
 store(world,raw);
 try{prefs(linkAt(revision));}catch(err){
  if(previous!==null)store(world,previous);else localStorage.removeItem(world);
  throw err;
 }
 clearQueue();blocked=false;restoring=true;location.reload();
 return true;
}
const applyRemote=async result=>{
 updateRemote({revision:result.revision,envelope:result.envelope});
 if(blocked&&result.envelope&&result.revision>p.revision){
  // A lost PUT response may still have committed. Match this browser's
  // ciphertext journal or the identical local snapshot, never merge blindly.
  let cloud;try{cloud=await open(result.envelope,cache.cipher)}catch{}
  if(cloud&&ownAccount()&&restoreWorld(cloud,result.revision,{emptyOnly:true}))return;
  if(cloud&&(cloud===local()||p.inflight?.revision===result.revision&&
      p.inflight.hash===hex(await digest(result.envelope)))){
   saved(result.revision,result.envelope,cloud);return;
  }
 }
 status();
};
const reconcile=async()=>applyRemote(await read(cache));
async function upload(raw,revision){
 const box=await seal(raw,cache.cipher);
 prefs({...p,inflight:{revision:revision+1,hash:hex(await digest(box))}});
 const r=await req("PUT",{revision,envelope:box});
 if(r?.revision!==revision+1)throw Error("save");
 saved(r.revision,box,raw);
}
const flush=async({manual=false,refresh=false}={})=>{
 if(working||changing||restoring||!p||!legalReady())return;
 clearQueue();
 if(!manual&&lastError&&!transient(lastError))return;
 if(globalThis.navigator?.onLine===false){fail(Error("offline"));return;}
 busy(true);
 try{
  if(!cache){
   label(ownAccount()?msg.accountCheck:msg.checking);
   if(ownAccount())await connectAccount();else await connect(p.code);
  }else if(refresh||blocked||lastError){
   label(msg.checking);await reconcile();
  }
  if(blocked||restoring)return;
  const raw=local();
  if(!raw||raw===last){attempts=0;if(manual)status();return;}
  label(msg.uploading);
  await upload(raw,p.revision);
 }catch(err){
  if(err.message==="conflict"){
   blocked=true;fail(err);refreshButtons();
   try{await reconcile()}catch(e){fail(e)}
  }else fail(err);
 }finally{busy(false);queue();}
};
function queue({now=false}={}){
 if(!p||working||changing||restoring||globalThis.navigator?.onLine===false)return;
 if(lastError&&!transient(lastError)||blocked&&!lastError)return;
 if(cache&&!lastError&&(!local()||local()===last))return;
 if(now)clearQueue();
 if(timer)return;
 timer=setTimeout(()=>{timer=0;void flush()},now?0:lastError?backoff():16000);
}
function schedule(){
 if(restoring)return;
 refreshButtons();
 if(local())locallySaved();
 queue();
}
async function connect(code,{replace=false}={}){
 const auth=await keys(code),result=await read(auth);
 const next=!replace||!ownAccount()&&p?.code===code ? p : {code,revision:0};
 // Load only for comparison; the running game and its local save stay untouched.
 let baseline="";
 if(result.envelope&&next.revision===result.revision){
  try{baseline=await open(result.envelope,auth.cipher)}catch{throw Error("save")}
 }
 if(next!==p||p?.pendingFirst)prefs({code:next.code,revision:next.revision}); // older prefs opted in with a verified code
 last=baseline;
 cache=auth;changing=false;await applyRemote(result);
}
async function connectAccount(){
 if(!globalThis.crypto?.subtle)throw Error("secure");
 const result=await read({mode:"account",binding:p?.binding});
 const auth={mode:"account",binding:await accountBinding(result.code),cipher:await cipherKey(result.code)};
 const next=ownAccount()?p:{mode:"account",binding:auth.binding,revision:0};
 let baseline="";
 if(result.envelope&&next.revision===result.revision){
  try{baseline=await open(result.envelope,auth.cipher)}catch{throw Error("save")}
 }
 if(next!==p)prefs(next);
 last=baseline;cache=auth;changing=false;accountUnavailable=false;
 if(baseline&&restoreWorld(baseline,result.revision,{emptyOnly:true}))return;
 await applyRemote({revision:result.revision,envelope:result.envelope});
}
async function tryAccount({manual=false}={}){
 if(p||working||changing||restoring||(!manual&&accountUnavailable)||globalThis.navigator?.onLine===false||!legalReady())return;
 busy(true);
 if(manual||dialog.open)label(msg.accountCheck);
 try{await connectAccount();}
 catch(err){
  if(!manual&&!p){
   if(err.message==="accountUnavailable"||err.message==="secure")accountUnavailable=true;
   label(msg.copyHint);locallySaved();
  }else fail(err);
 }finally{busy(false);refreshButtons();if(p)queue({now:true});}
}
$("cloudAccountSync")?.addEventListener("click",()=>tryAccount({manual:true}));
$("cloudNameForm")?.addEventListener("submit",event=>{
 event.preventDefault();
 const input=$("cloudPlayerName"),profile=window.LastShelterPlayerProfile;
 const saved=profile?.setName(input.value);
 if(saved)input.value=profile.name;
 $("cloudNameMessage").textContent=saved?"تم حفظ اسم المستخدم.":"تعذّر حفظ الاسم على هذا الجهاز.";
});
$("cloudSaveOpen").addEventListener("click",()=>{
 if(!dialog.open){
  $("cloudPlayerName").value=window.LastShelterPlayerProfile?.name??"";
  $("cloudNameMessage").textContent="";
  dialog.showModal();
 }
 if(working)return;
 if(changing)label(msg.copyHint);
 else if(!p)label(accountUnavailable?msg.accountUnavailable:"تقدّمك يُحفظ على هذا الجهاز، ويتزامن تلقائيًا عند ربطه بحسابك.");
 else if(lastError)label(lastError==="offline"?msg.retry:msg[lastError]);
 else status();
 refreshButtons();
});
$("cloudSaveClose").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>{
 if(!working){
  $("cloudCode").value="";changing=false;refreshButtons();
 }
 if(p)schedule();
});
$("cloudChangeCode")?.addEventListener("click",()=>{
 if(working)return;
 changing=true;label(msg.copyHint);refreshButtons();$("cloudCode").focus();
});
$("cloudCopyCode")?.addEventListener("click",async()=>{
 if(working||changing)return;
 if(!p||ownAccount()||!cache){label(msg.notLinked);return;}
 const clipboard=globalThis.navigator?.clipboard;
 if(!globalThis.isSecureContext||!clipboard?.writeText){label(msg.clipboard);return;}
 try{await clipboard.writeText(p.code);label(msg.copied);}
 catch{label(msg.clipboard);}
});
$("cloudSetup").addEventListener("submit",async event=>{
 event.preventDefault();
 if(working||(p&&!changing))return;
 const input=$("cloudCode"),code=cleanCode(input.value);
 if(!codeFormat.test(code)){fail(Error("format"));input.focus();return;}
 busy(true);label(msg.checking);
 try{await connect(code,{replace:true});input.value="";}
 catch(err){fail(err);}
 finally{busy(false);refreshButtons();if(!lastError)queue({now:true});}
});
$("cloudSyncNow").addEventListener("click",()=>flush({manual:true,refresh:true}));
$("cloudRestore").addEventListener("click",async()=>{
 if(!remote?.envelope||!cache||working||changing||!confirm(tr("استعادة نسخة السحابة وإعادة فتح اللعبة؟ سيُحتفظ بحفظك المحلي السابق كنسخة احتياطية على هذا الجهاز.")))return;
 const known=remote.revision;
 busy(true);label(msg.restoring);
 try{
  const latest=await read(cache);
  updateRemote({revision:latest.revision,envelope:latest.envelope});
  if(latest.revision!==known||!latest.envelope){status();busy(false);return;}
  let raw;try{raw=await open(latest.envelope,cache.cipher)}catch{throw Error("save")}
  restoreWorld(raw,latest.revision);
 }catch(err){fail(err);busy(false);}
});
$("cloudKeep").addEventListener("click",async()=>{
 if(!blocked||!cache||working||changing||!local())return;
 const known=remote?.revision;
 const prompt=remote?.envelope?"استبدال الحفظ السحابي بتقدّم هذا الجهاز؟":"رفع تقدّم هذا الجهاز لإنشاء نسخة سحابية؟";
 if(!confirm(tr(prompt)))return;
 busy(true);label(msg.uploading);
 try{
  const latest=await read(cache);updateRemote({revision:latest.revision,envelope:latest.envelope});
  // If another device changed the Cloud save while the prompt was open, ask again.
  if(latest.revision!==known){status();return;}
  if(latest.envelope){
   let backup;try{backup=await open(latest.envelope,cache.cipher)}catch{throw Error("save")}
   store(backupKey+":cloud",backup);
  }
  await upload(local(),latest.revision);
 }catch(err){
  if(err.message==="conflict"){
   blocked=true;
   try{await reconcile()}catch(e){fail(e)}
  }else fail(err);
 }
 finally{busy(false);queue();}
});
let ready=Promise.resolve();
window.LastShelterCloudSave=Object.freeze({schedule,get restoring(){return restoring},get ready(){return ready}});
window.addEventListener("shelterlegalaccepted",()=>{if(p)queue({now:true});else void tryAccount();});
window.addEventListener("online",()=>{if(p)queue({now:true});else void tryAccount();});
window.addEventListener("pageshow",()=>queue());
document.addEventListener?.("visibilitychange",()=>{
 if(document.visibilityState==="visible")queue({now:true});
});
refreshButtons();
ready=p?flush():tryAccount();
})();
