(()=>{
"use strict";
const $=id=>document.getElementById(id),gate=$("piLoginGate");
if(!gate)return;
const action=$("piLoginContinue"),out=$("piLoginStatus"),shell=$("app");
const root="/api/shelter-save/pi",sdkSource="https://sdk.minepi.com/pi-sdk.js";
const accountFormat=/^pi_[a-f0-9]{48,64}$/;
let active=null,inProgress=false,sdkLoad=null,config=null,readyPi=null,started=false,loaded=false,loading=false;
const messages={
 ready:"اضغط «تابع بحساب Pi» لفتح نافذة الموافقة.",
 connection:"تعذّر الاتصال بخادم الدخول. اضغط «تابع بحساب Pi» لإعادة الاتصال.",
 session:"وصل رد من Pi، لكن خادم اللعبة لم يؤكّد الجلسة. جرّب التسجيل مجددًا.",
 storage:"تم التحقق من Pi، لكن المتصفح لم يحتفظ بالجلسة. افتح اللعبة من تطبيق Pi Browser وحاول مرة أخرى.",
 loading:"جارٍ فتح تسجيل الدخول إلى Pi…",
 waiting:"وافق على تسجيل الدخول داخل Pi Browser. إذن الشراء يُطلب فقط عند اختيار حزمة.",
 browser:"افتح رابط اللعبة داخل Pi Browser. ثم جرّب تسجيل الدخول مجددًا.",
 consent:"لم يكتمل تسجيل الدخول. اضغط «تابع بحساب Pi» للمحاولة مجددًا.",
 unavailable:"هذه النسخة لم تُربط بعد بعنوان تطبيق Pi المسجّل. اللعب غير متاح هنا حتى يكتمل الربط.",
 loadingAssets:"تم تسجيل الدخول. سيُفتح الملجأ بعد اكتمال التحميل.",
 loadingWorld:"تم التحقق من حساب Pi. جارٍ التحقّق من حفظك…",
 legal:"تم التحقق من حساب Pi. اقرأ الشروط وإشعار الخصوصية قبل اللعب.",
 restarting:"انتهت جلسة Pi. أعد تحميل الصفحة لتسجيل الدخول مجددًا."
};
function status(key){out.textContent=messages[key]||messages.consent}
function deadline(promise,ms){
 return new Promise((resolve,reject)=>{
  const t=setTimeout(()=>reject(Error("timeout")),ms);
  Promise.resolve(promise).then(v=>{clearTimeout(t);resolve(v);},e=>{clearTimeout(t);reject(e);});
 });
}
async function call(path,options={}){
 const response=await fetch(root+path,{credentials:"same-origin",mode:"same-origin",cache:"no-store",redirect:"error",
  signal:AbortSignal.timeout(path==="/session"&&options.method==="POST"?25000:12000),...options});
 if(response.status===401)return null;
 if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))throw Error("backend");
 return response.json();
}
function script(url){
 return new Promise((resolve,reject)=>{
  const el=document.createElement("script");el.src=url;el.async=false;el.referrerPolicy="no-referrer";
  let timer;
  const finish=(err)=>{clearTimeout(timer);el.onload=null;el.onerror=null;if(err){el.remove();reject(err)}else resolve()};
  el.onload=()=>finish();el.onerror=()=>finish(Error("script"));
  timer=setTimeout(()=>finish(Error("script")),12500);document.head.append(el);
 });
}
function sdk(){
 if(!sdkLoad)sdkLoad=(async()=>{
  if(!window.Pi)await script(sdkSource);
  if(typeof window.Pi?.authenticate!=="function"||typeof window.Pi?.init!=="function")throw Error("browser");
  window.Pi.init({version:"2.0",sandbox:config?.sdkSandbox===true});
  return readyPi=window.Pi;
 })().catch(error=>{sdkLoad=null;throw error});
 return sdkLoad;
}
async function openGame(account){
 if(started)return;
 if(account?.authenticated!==true||!accountFormat.test(account.accountRef))throw Error("identity");
 started=true;active=Object.freeze({accountRef:account.accountRef,username:account.username});
 if(window.LastShelterLegal&&!window.LastShelterLegal.mount()){
  status("legal");return;
 }
 await loadGame();
}
async function loadGame(){
 if(!active||loaded||loading||window.LastShelterLegal&&!window.LastShelterLegal.ready())return;
 if(!window.LastShelterAssetLoader?.ready){status("loadingAssets");return;}
 loading=true;status("loadingWorld");
 // No game scripts (or reads of a player's local save) run before verification.
 try{
  await script("js/cloud-save.js?v=130");
  await deadline(window.LastShelterCloudSave?.ready||Promise.resolve(),13000).catch(()=>{});
  if(window.LastShelterCloudSave?.restoring)return;
  await script("js/shelter-leaderboard.js?v=113");
  await script("js/pi-checkout.js?v=130");
  await script("js/game.js?v=134");
  await script("js/first-run-guide.js?v=3");
 }catch(e){lock();return;}
 loaded=true;shell.hidden=false;shell.inert=false;gate.hidden=true;
 $("continueBtn")?.focus();
}
function lock(){
 if(!started)return;
 active=null;shell.hidden=true;shell.inert=true;gate.hidden=false;
 status("restarting");action.hidden=false;action.disabled=false;
}
window.LastShelterPiLogin=Object.freeze({get identity(){return active;},isVerified:()=>!!active,getSDK:sdk,lock});
function configReady(){return config?.loginEnabled===true&&config.network==="mainnet"&&config.sdkSandbox===false}
async function prepare(){
 if(inProgress||started)return;
 inProgress=true;action.disabled=true;status("loading");
 try{
  config=await call("/config");
  if(!configReady()){status("unavailable");return;}
  const current=await call("/session");
  if(current?.authenticated===true){await openGame(current);return;}
  try{await sdk();}catch{status("browser");return;}
  status("ready");
 }catch{status("connection");}
 finally{inProgress=false;action.disabled=false;}
}
async function requestLogin(){
 if(started){if(!active)location.reload();else if(!loaded&&window.LastShelterLegal&&!window.LastShelterLegal.ready())window.LastShelterLegal.open();return;}
 if(inProgress)return;
 if(!configReady()||!readyPi){void prepare();return;}
 inProgress=true;action.disabled=true;status("waiting");
 let phase="pi";
 try{
  // Invoke the official SDK inside the actual click, before any await.
  const login=await deadline(readyPi.authenticate(["username"],()=>{}),90000);
  if(typeof login?.accessToken!=="string"||!/^[A-Za-z0-9_.~+/=-]{16,4096}$/.test(login.accessToken))throw Error("token");
  phase="session";
  const account=await call("/session",{method:"POST",headers:{Authorization:"Bearer "+login.accessToken,"Content-Type":"application/json"},body:"{}"});
  if(!account?.authenticated){status("session");return;}
  const confirmed=await call("/session");
  if(!confirmed?.authenticated||confirmed.accountRef!==account.accountRef){status("storage");return;}
  await openGame(confirmed);
 }catch{status(phase==="pi"?"consent":"session");}
 finally{inProgress=false;action.disabled=false;}
}
window.addEventListener("shelterlegalaccepted",()=>void loadGame());
window.addEventListener("shelterassetsready",()=>void loadGame());
action.addEventListener("click",()=>void requestLogin());
// Never silently keep playing through an invalidated or switched Pi session.
let checking=false;
async function verifyPage(){
 if(!started||!active||checking||document.visibilityState!=="visible")return;
 checking=true;
 try{const state=await call("/session");if(state?.authenticated!==true||state.accountRef!==active?.accountRef)lock();}
 catch{/* a transient network failure does not change an existing verified identity */}
 finally{checking=false;}
}
document.addEventListener("visibilitychange",()=>void verifyPage());
void prepare();
})();
