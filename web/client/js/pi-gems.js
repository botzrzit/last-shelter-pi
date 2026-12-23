(()=>{
"use strict";
const base="/api/pi/gems";
const catalog=Object.freeze([
 {sku:"rifle",price:100,ar:"البندقية",en:"Rifle",detail:"20 rounds",desc:"٢٠ طلقة",art:"rifle"},
 {sku:"pistol",price:80,ar:"المسدس",en:"Pistol",detail:"20 rounds",desc:"٢٠ طلقة",art:"pistol"},
 {sku:"ammo",price:35,ar:"صندوق الذخيرة",en:"Ammo crate",detail:"60 rounds",desc:"٦٠ طلقة",art:"ammo"},
 {sku:"med",price:25,ar:"عدة الإسعاف",en:"First aid",detail:"5 medkits",desc:"٥ حقائب إسعاف",art:"medical"},
 {sku:"builder",price:45,ar:"عدة البناء",en:"Builder's cache",detail:"120 wood · 50 scrap · 30 stone",desc:"١٢٠ خشب · ٥٠ خردة · ٣٠ حجر",art:"materials"},
]);
const REPEATABLE=new Set(["ammo","med","builder"]);
const REQUEST_ID=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
let working=false,pendingAd=null,pendingOwner=null;
const supportsV2=()=>window.LastShelterGemReceiptVersion===2;
const pendingKey=owner=>"lastShelterGemPendingV2:"+owner;
function pendingOrders(owner){
 try{
  const o=JSON.parse(localStorage.getItem(pendingKey(owner))||"{}");
  return Object.fromEntries(Object.entries(o??{}).filter(([k,v])=>REPEATABLE.has(k)&&typeof v==="string"&&REQUEST_ID.test(v)));
 }catch{return {}}
}
function writePending(owner,orders){
 const raw=JSON.stringify(orders),key=pendingKey(owner);
 localStorage.setItem(key,raw);
 if(localStorage.getItem(key)!==raw)throw Error("local_save");
}
function reserve(owner,sku){
 const o=pendingOrders(owner);
 if(o[sku])return o[sku];
 const id=window.crypto?.randomUUID?.();
 if(typeof id!=="string"||!REQUEST_ID.test(id))throw Error("local_save");
 o[sku]=id;writePending(owner,o);return id;
}
function clearPending(owner,sku,id){
 const o=pendingOrders(owner);
 if(o[sku]!==id)return;
 delete o[sku];
 try{writePending(owner,o);}catch{/* Keep the same idempotency key if saving failed. */}
}
function account(){let login=window.LastShelterPiLogin;return login?.isVerified()?login.identity?.accountRef??null:null;}
async function api(route="",data){
 const req={credentials:"same-origin",mode:"same-origin",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12500)};
 if(data){req.method="POST";req.headers={"Content-Type":"application/json"};req.body=JSON.stringify(data);}
 const res=await fetch(base+route+(supportsV2()?"?v=2":""),req);const body=await res.json().catch(()=>null);
 if(!res.ok||!body||!Number.isSafeInteger(body.gems)||!Array.isArray(body.receipts))throw Error(body?.error||"offline");
 return body;
}
async function viewAd(pi=window.Pi){
 if(typeof pi?.nativeFeaturesList!=="function"||!pi.Ads?.showAd)throw Error("unsupported");
 if(!(await pi.nativeFeaturesList())?.includes("ad_network"))throw Error("unsupported");
 const ready=await pi.Ads.isAdReady("rewarded");
 if(!ready?.ready){
  const requested=await pi.Ads.requestAd("rewarded");
  if(requested?.result==="ADS_NOT_SUPPORTED")throw Error("unsupported");
  if(requested?.result!=="AD_LOADED")throw Error("unavailable");
 }
 const seen=await pi.Ads.showAd("rewarded");
 if(seen?.result==="ADS_NOT_SUPPORTED")throw Error("unsupported");
 if(seen?.result!=="AD_REWARDED"||typeof seen.adId!=="string"||!seen.adId)throw Error("incomplete");
 return seen.adId;
}
function apply(state,owner,onReceipt){
 if(!owner||account()!==owner)return;
 for(const receipt of state.receipts){
  const ok=onReceipt(receipt);
  if(ok===true&&typeof receipt.orderId==="string"&&REQUEST_ID.test(receipt.orderId))clearPending(owner,receipt.sku,receipt.orderId);
 }
}
async function recover(onReceipt){
 const owner=account();if(!owner)return;
 try{const data=await api();apply(data,owner,onReceipt);}catch{/* failure never alters gameplay */}
}
function show({showModal,modalRoot,bindScroll,onBack,onReceipt,getOwned}){
 const ar=document.documentElement.lang.toLowerCase().startsWith("ar"),tr=(a,b)=>ar?a:b,owner=account();
 if(!owner)return;
 if(owner!==pendingOwner)pendingAd=null;
 pendingOwner=owner;
 showModal(`<section class="building-panel facility-sheet pi-shop gem-shop" aria-labelledby="gemTitle" dir="${ar?"rtl":"ltr"}">
 <header class="facility-header"><div><h2 class="facility-title" id="gemTitle">💎 ${tr("متجر الجواهر","Gem Shop")}</h2><p>${tr("جواهر داخل اللعبة فقط · لا تُخصم Pi","In-game gems only · No Pi charged")}</p></div><b class="facility-level gem-wallet"><bdi id="gemBalance">—</bdi> 💎</b></header>
 <div class="pi-shop-body" id="gemBody">
 <div class="gem-ad"><div><strong>${tr("شاهد إعلان Pi اختياريًا","Watch an optional Pi ad")}</strong><small>${tr("٢٠ جوهرة عند مشاهدة الإعلان كاملًا والتحقق منه","20 gems after a completed, verified ad")}</small></div><button class="primary" id="gemWatch" type="button" disabled>${tr("شاهد الإعلان","Watch ad")} · +20 💎</button></div>
 <p class="pi-shop-note" id="gemNotice" role="status" aria-live="polite">${tr("جارٍ جلب الرصيد…","Loading your balance…")}</p>
 <div class="pi-packs">${catalog.map(p=>`<button type="button" class="pi-pack" data-gem-sku="${p.sku}" disabled><img class="pi-pack-art" src="assets/shop-v35/${p.art}.webp" alt="" width="224" height="176" draggable="false"><span class="pi-pack-title"><strong>${ar?p.ar:p.en}</strong><bdi class="pi-amount">${p.price} 💎</bdi></span><span class="pi-pack-note" data-gem-note>${ar?p.desc:p.detail}</span></button>`).join("")}</div>
 </div><footer class="facility-footer"><button class="secondary" id="gemBack" type="button">${tr("رجوع للمتجر","Back to shelter shop")}</button></footer></section>`);
 const $=id=>modalRoot.querySelector("#"+id),notice=$("gemNotice"),watch=$("gemWatch"),back=$("gemBack"),balance=$("gemBalance");
 const cards=[...modalRoot.querySelectorAll("[data-gem-sku]")];
 let state=null;
 const say=(a,b)=>{if(modalRoot.contains(notice))notice.textContent=tr(a,b);};
 const paint=()=>{
  if(!modalRoot.contains(notice))return;
  if(state)balance.textContent=String(state.gems);
  watch.disabled=working||!state?.adsEnabled;
  watch.textContent=pendingAd?tr("تحقق من مكافأة الإعلان","Check ad reward"):tr("شاهد الإعلان · +20 💎","Watch ad · +20 💎");
  back.disabled=working;
  for(const card of cards){
   const p=catalog.find(p=>p.sku===card.dataset.gemSku),repeat=supportsV2()&&REPEATABLE.has(p.sku);
   const owned=!repeat&&(state?.receipts.some(r=>r.sku===p.sku)||getOwned()?.[p.sku]===true);
   const pending=repeat&&!!pendingOrders(owner)[p.sku];
   card.disabled=working||!state||owned||!pending&&state.gems<p.price;
   card.querySelector("[data-gem-note]").textContent=pending?tr("تحقق من الشراء السابق","Check previous purchase"):owned?tr("تم الحصول عليه","Already obtained"):ar?p.desc:p.detail;
  }
 };
 const accept=data=>{if(account()!==owner)return;state=data;apply(data,owner,onReceipt);paint();};
 const explain=e=>{
  const reason=e?.message;
  if(reason==="unsupported")say("حدّث Pi Browser لمشاهدة الإعلانات.","Update Pi Browser to watch ads.");
  else if(reason==="incomplete")say("لم تكتمل مشاهدة الإعلان. لم تُضف جواهر.","The ad wasn’t completed. No gems were added.");
  else if(reason==="unavailable")say("لا يوجد إعلان متاح الآن. جرّب لاحقًا.","No ad is available right now. Try again later.");
  else if(reason==="not_rewarded"||reason==="ad_verification_unavailable")say("لم يؤكد Pi المكافأة بعد. اضغط للتحقق مجددًا دون مشاهدة إعلان آخر.","Pi hasn’t confirmed the reward. Check again without watching another ad.");
  else if(reason==="local_save")say("تعذّر حفظ طلب الشراء. لم يبدأ شراء جديد.", "Could not save the purchase request. No new purchase started.");
  else say("تعذّر التحقق. افتح المتجر أو اضغط على الحزمة نفسها للتحقق من الطلب السابق.", "Could not verify. Open the shop or select the same bundle to check the previous request.");
 };
 watch.onclick=async()=>{
  if(working||!state?.adsEnabled||account()!==owner)return;
  working=true;paint();
  try{
   if(pendingAd?.expires<Date.now())pendingAd=null;
   if(!pendingAd){
    const {attempt}=await api("/attempt",{});
    if(account()!==owner||typeof attempt!=="string")return;
    const adId=await viewAd();
    if(account()!==owner)return;
    pendingAd={adId,attempt,expires:Date.now()+14*60000};
   }
   const data=await api("/reward",{adId:pendingAd.adId,attempt:pendingAd.attempt});
   if(account()!==owner)return;
   pendingAd=null;accept(data);
   if(data.result==="ok")say("أُضيفت ٢٠ جوهرة.","20 gems added.");
   else if(data.result==="already_claimed")say("صُرفت مكافأة هذا الإعلان من قبل.","This ad reward was already claimed.");
   else if(data.result==="invalid_attempt")say("انتهت صلاحية محاولة الإعلان. لم تُضف جواهر.","This ad attempt expired. No gems were added.");
   else say("رصيد الجواهر ممتلئ.","Your gem wallet is full.");
  }catch(e){explain(e);}finally{working=false;paint();}
 };
 for(const card of cards)card.onclick=async()=>{
  const p=catalog.find(p=>p.sku===card.dataset.gemSku);
  if(working||card.disabled||!p||account()!==owner)return;
  working=true;paint();
  try{
   const repeat=supportsV2()&&REPEATABLE.has(p.sku);
   const requestId=repeat?reserve(owner,p.sku):null;
   const data=await api("/buy",repeat?{sku:p.sku,requestId}:{sku:p.sku});
   if(account()!==owner)return;
   accept(data);
   if(data.result==="ok"){
    if(repeat&&pendingOrders(owner)[p.sku]===requestId)say("تم تسجيل الشراء. اضغط للتحقق من تسليم الحزمة، دون خصم جديد.","Purchase recorded. Check delivery without a new charge.");
    else say("تم الشراء. أضيفت الحزمة إلى حسابك.","Purchased. The bundle was added to your account.");
   }else if(data.result==="owned")say("تملك هذه الحزمة بالفعل.","You already own this bundle.");
   else if(data.result==="insufficient_gems"){
    if(repeat)clearPending(owner,p.sku,requestId);
    say("رصيد الجواهر غير كافٍ.","Not enough gems.");
   }else say("تعذر التحقق من الطلب. لا تدفع مرة أخرى.","Could not verify this purchase. Do not pay again.");
  }catch(e){explain(e);}finally{working=false;paint();}
 };
 back.onclick=()=>{if(!working)onBack();};bindScroll?.($("gemBody"));
 void api().then(data=>{accept(data);if(!working&&account()===owner){
  if(data.adsEnabled)say("اختر إعلانًا أو عرضًا من المتجر.","Choose an ad or a shop offer.");
  else say("إعلانات Pi غير مفعّلة حاليًا لهذا التطبيق.","Pi ads are not currently enabled for this app.");
 }}).catch(explain);
}
window.LastShelterGems=Object.freeze({show,recover,viewAd});
})();
