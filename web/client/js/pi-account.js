(()=>{
"use strict";
const API="/api/pi/account", SDK="https://sdk.minepi.com/pi-sdk.js";
const tokenPattern=/^[A-Za-z0-9_.~+/=-]{16,4096}$/;
let sdkReady=null,version=null;
const icon=(file)=>`<img class="ui-glyph" src="assets/ui/icons/${file}" alt="" draggable="false">`;
async function api(path,{accessToken,method="GET"}={}){
 const headers={Accept:"application/json"};
 if(accessToken)headers.Authorization="Bearer "+accessToken;
 const response=await fetch(API+path,{method,headers,cache:"no-store",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(6000),
  ...(method==="POST"?{body:"{}",headers:{...headers,"Content-Type":"application/json"}}:{})});
 if(!response.ok||!(response.headers.get("content-type")||"").includes("application/json"))throw new Error("unavailable");
 return response.json();
}
function loadSDK(sandbox){
 if(version!==null&&version!==sandbox)return Promise.reject(new Error("network changed"));
 if(sdkReady)return sdkReady;
 version=sandbox;
 sdkReady=new Promise((resolve,reject)=>{
  const finish=()=>{
   try{
    if(!window.Pi||typeof window.Pi.authenticate!=="function")throw new Error("SDK unavailable");
    window.Pi.init({version:"2.0",sandbox});resolve(window.Pi);
   }catch(error){reject(error)}
  };
  if(window.Pi)finish();
  else{
   const script=document.createElement("script");script.src=SDK;script.async=true;script.referrerPolicy="no-referrer";
   const timeout=setTimeout(()=>{script.remove();reject(new Error("SDK unavailable"))},6000);
   script.onload=()=>{clearTimeout(timeout);finish()};script.onerror=()=>{clearTimeout(timeout);script.remove();reject(new Error("SDK unavailable"))};
   document.head.appendChild(script);
  }
 }).catch(error=>{sdkReady=null;version=null;throw error});
 return sdkReady;
}
function show({showModal,onClose,modalRoot,probe=false}){
 const off="تسجيل الدخول والسحب غير مفعّلين في نسخة المعاينة. يلزم تسجيل اللعبة على Pi Testnet وإعداد خادم ومحفظة تطبيق اختبارية.";
 showModal(`<div class="building-panel facility-sheet pi-account" aria-labelledby="piAccountTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="piAccountTitle">${icon("account.svg")} حساب Pi Network</h2><p>الاتصال بالحساب والسحب التجريبي</p></div><b class="facility-level pi-preview-badge" id="piAccountBadge"><bdi>Testnet</bdi></b></header>
  <div class="pi-shop-body pi-account-body">
   <p class="pi-shop-note" id="piAccountStatus" role="status">${off}</p>
   <div class="pi-packs">
    <article class="pi-pack"><h3 class="pi-pack-title">${icon("character.svg")} تسجيل الدخول</h3><p class="pi-account-desc">يتم تسجيل الدخول من خلال Pi Browser بعد ربط التطبيق رسميًا. لا تُدخل كلمة مرور أو عبارة محفظتك هنا.</p>
    <div class="building-actions"><button type="button" class="secondary" id="piAccountLogin" aria-describedby="piAccountStatus" disabled>${icon("account.svg")} تسجيل الدخول إلى Pi</button></div></article>
    <article class="pi-pack"><h3 class="pi-pack-title">${icon("collect.svg")} سحب تجريبي <bdi dir="ltr">1 Test-Pi</bdi></h3><p class="pi-account-desc">هذه عملة اختبار بلا قيمة مالية. لا تُخصم من موارد اللعبة ولا تُسحب من رصيد Pi الحقيقي.</p>
    <div class="building-actions"><button type="button" class="primary" id="piWithdraw" aria-describedby="piAccountStatus" disabled>${icon("lock.webp")} سحب ١ Test-Pi</button></div></article>
   </div>
   <p id="piWithdrawConfirm" class="pi-shop-note" hidden>اضغط «تأكيد طلب السحب» مرة أخرى لإرسال طلب واحد لمحفظة Pi الاختبارية لحسابك.</p>
  </div>
  <footer class="facility-footer"><div class="building-actions"><button type="button" class="secondary" id="piAccountClose">${icon("close.webp")} إغلاق</button></div></footer>
 </div>`);
 const $=id=>modalRoot.querySelector("#"+id),login=$("piAccountLogin"),withdraw=$("piWithdraw"),status=$("piAccountStatus"),close=$("piAccountClose"),confirm=$("piWithdrawConfirm");
 const open=()=>modalRoot.querySelector("#piAccountLogin")===login;
 if(close)close.onclick=onClose;
 if(!probe||!login||!withdraw||!status||typeof fetch!=="function")return;
 let config=null,accessToken=null,accountState=null,accountRef=null,review=false,pending=false;
 const set=(message)=>{if(open())status.textContent=message};
 const refresh=(state)=>{
  if(!open())return;
  accountState=state?.withdrawal?.state;accountRef=state.accountRef;
  status.textContent=state.username?`تم التحقق من الحساب: ${state.username}`:"تم التحقق من حساب Pi.";
  if(accountState==="verified")status.textContent+=" · تأكد إرسال ١ Test-Pi.";
  else if(accountState==="pending")status.textContent+=" · طلب السحب قيد المعالجة؛ لم يتأكد الإرسال بعد.";
  else if(state.withdrawal?.eligible!==true)status.textContent+=" · السحب غير متاح لهذا الحساب.";
  withdraw.disabled=state.withdrawal?.eligible!==true||accountState!=="none";
 };
 const authenticate=async(scopes)=>{
  const pi=await loadSDK(config.sdkSandbox===true);
  // A prior SDK U2A transaction is never automatically completed by the account/withdrawal panel.
  const result=await pi.authenticate(scopes,()=>{});
  if(typeof result?.accessToken!=="string"||!tokenPattern.test(result.accessToken))throw new Error("invalid token");
  return result.accessToken;
 };
 api("/config").then(data=>{
  if(!open()||data.loginEnabled!==true||data.network!=="testnet")return;
  config=data;login.disabled=false;
  set("يمكنك تسجيل الدخول عبر Pi Browser. هذا الاتصال مخصص لشبكة الاختبار فقط.");
 }).catch(()=>{});
 login.onclick=async()=>{
  if(!config||pending)return;
  pending=true;review=false;confirm.hidden=true;withdraw.disabled=true;withdraw.textContent="سحب ١ Test-Pi";login.disabled=true;set("جارٍ التحقق من تسجيل الدخول…");
  try{
   accessToken=await authenticate(["username"]);
   const account=await api("/session",{method:"POST",accessToken});
   if(account.authenticated!==true||account.network!=="testnet")throw new Error("unverified account");
   refresh(account);
  }catch{accessToken=null;set("لم يكتمل تسجيل الدخول. افتح اللعبة في Pi Browser وحاول مجددًا.");}
  finally{pending=false;if(open())login.disabled=false}
 };
 withdraw.onclick=async()=>{
  if(!config?.withdrawEnabled||!accessToken||pending||accountState!=="none"||withdraw.disabled)return;
  if(!review){review=true;confirm.hidden=false;withdraw.textContent="تأكيد طلب السحب";return}
  pending=true;withdraw.disabled=true;login.disabled=true;confirm.hidden=true;
  try{
   accessToken=await authenticate(["username","wallet_address"]);
   const reaffirmed=await api("/session",{method:"POST",accessToken});
   if(reaffirmed.authenticated!==true||reaffirmed.accountRef!==accountRef||reaffirmed.withdrawal?.eligible!==true)throw new Error("account changed");
   const returned=await api("/withdraw",{method:"POST",accessToken});
   if(returned.authenticated!==true||returned.network!=="testnet")throw new Error("unverified status");
   refresh(returned);
  }catch{
   set("تعذر تأكيد حالة طلب السحب. سجّل الدخول مجددًا للتحقق قبل إعادة المحاولة.");
  }finally{pending=false;review=false;if(open()){login.disabled=false;withdraw.textContent="سحب ١ Test-Pi";}}
 };
}
window.LastShelterPiAccount=Object.freeze({show});
})();
