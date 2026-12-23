(()=>{
"use strict";
const PRODUCTS=Object.freeze([
 {id:"starter",name:"مؤن البداية",amount:"0.1",note:"خشب وخردة لأول ورشة وسور.",icon:"build.webp",art:"materials",wood:120,scrap:48},
 {id:"pistol",name:"مسدس + ٥٠ رصاصة",amount:"0.2",note:"طلقات أسرع وضرر أقل من البندقية.",icon:"armory.svg",art:"pistol",pistol:1,ammo:50},
 {id:"timber",name:"عدّة النجّار",amount:"0.2",note:"دفعة كبيرة من الخشب مع قليل من الخردة.",icon:"sawmill.svg",art:"materials",wood:240,scrap:16},
 {id:"salvage",name:"صندوق الخردة",amount:"0.25",note:"خردة إضافية لترقية المنشآت.",icon:"scrap.webp",art:"salvage",wood:40,scrap:168},
 {id:"builder",name:"حزمة البناء",amount:"0.3",note:"خشب وخردة للبناء، وحجر للتدعيم.",icon:"warehouse.svg",art:"materials",wood:340,scrap:128,stone:72},
 {id:"weapon",name:"بندقية + ٥٠ رصاصة",amount:"0.3",note:"ضرر ومدى أعلى، لكن إطلاقها أبطأ من المسدس.",icon:"armory.svg",art:"rifle",weapon:1,ammo:50},
 {id:"ammo",name:"١٠٠ رصاصة",amount:"0.3",note:"ذخيرة مشتركة للمسدس والبندقية. لا تمنح سلاحًا.",icon:"ammo.svg",art:"ammo",ammo:100},
 {id:"masonry",name:"عدّة التحصين",amount:"0.4",note:"حجر لتدعيم السور ومواد للإصلاح.",icon:"mason.svg",art:"materials",wood:96,scrap:40,stone:200},
 {id:"crewboost",name:"النشاط الكلي للفريق",amount:"0.4",note:"تستغرق دورات عمل الناجين وقتًا أقل بـ20٪ ليوم لعب واحد. الراحة العادية مجانية.",icon:"energy.svg",art:"crewboost",crewBoostDays:1},
 {id:"medical",name:"مؤن العيادة",amount:"0.45",note:"حقائب إسعاف لليلة صعبة.",icon:"clinic.svg",art:"medical",wood:48,scrap:48,med:20},
 {id:"defender",name:"حزمة الدفاع",amount:"0.6",note:"موارد وإسعافات للاستعداد لليلة أطول.",icon:"wall.svg",art:"supplies",wood:600,scrap:260,stone:192,med:12},
 {id:"logistics",name:"قافلة الموارد",amount:"0.8",note:"مواد بناء وتدعيم للتوسعة، من دون إسعافات.",icon:"collect.svg",art:"salvage",wood:820,scrap:336,stone:280},
 {id:"shelter",name:"إمداد الملجأ",amount:"1",note:"الدفعة الأكبر للتوسعة وتجهيز القاعدة.",icon:"hq-mark.svg",art:"supplies",wood:1000,scrap:440,stone:340,med:24},
 {id:"coins",name:"حزمة عملات الملجأ",amount:"1",note:"250 عملة داخل اللعبة فقط، من دون موارد أو عتاد.",icon:"coin.svg",art:"coin-pack",coins:250},
].map(product=>Object.freeze({...product,coins:product.coins??Math.round(Number(product.amount)*250/5)*5})));
const GEAR=new Set(["pistol","weapon","ammo"]);
const COIN_PACK="coins";
const canSandbox=id=>GEAR.has(id)||id===COIN_PACK;
const playerNames={axe:"الفأس",pistol:"المسدس",rifle:"البندقية"};
const FORMAT={coins:["عملات الملجأ","coin.svg"],wood:["خشب","wood.webp"],scrap:["خردة","scrap.webp"],stone:["حجر","stone.svg"],med:["إسعاف","med.webp"],pistol:["مسدس","armory.svg"],weapon:["بندقية","armory.svg"],ammo:["رصاصة","ammo.svg"],crewBoostDays:["يوم لعب","energy.svg"]};
const painted=Object.freeze({"wood.webp":"wood","scrap.webp":"scrap","stone.svg":"stone","med.webp":"med","ammo.svg":"ammo","build.webp":"wood-crate","warehouse.svg":"metal-crate"});
const img=file=>`<img class="ui-glyph" src="${painted[file]?window.LastShelterLoot?.asset(painted[file],"icon")||"assets/ui/icons/"+file:"assets/ui/icons/"+file}" alt="" draggable="false">`;
const price=p=>p.amount?`<bdi class="pi-amount" dir="ltr">${p.amount} Pi</bdi>`:`<span class="pi-amount">متاح للمعاينة فقط</span>`;
const testLabel=id=>id===COIN_PACK?"جرّب حزمة العملات":"جرّب شراء السلاح";
const art=p=>`<img class="pi-pack-art" src="assets/shop-v35/${p.art}.${p.id===COIN_PACK?"svg":"webp"}" alt="" width="224" height="176" loading="lazy" decoding="async" draggable="false">`;
function show({showModal,onClose,modalRoot,onTry,onCrewTry,openTest,openCrewTest,getGear=()=>null,getCrew=()=>null,bindScroll,bowOffer,openCoinSupply,openGems,checkout,onReceipt,prefer="pistol"}){
 const gearTrial=typeof onTry==="function",crewTrial=typeof onCrewTry==="function",trial=gearTrial||crewTrial,
  initial=PRODUCTS.find(p=>p.id===prefer)||PRODUCTS.find(p=>p.id==="pistol");
 const canTry=p=>gearTrial&&canSandbox(p.id)||crewTrial&&p.id==="crewboost";
 const quote=p=>canTry(p)?`<bdi class="pi-amount" dir="auto">${p.id==="crewboost"?getCrew()?.price??160:getGear()?.trialPrices?.[p.id]??0} رصيد</bdi>`:price(p);
 let selected=initial,busy=false;
 const bowText=(ar,en)=>window.ShelterI18n?.getLanguage?.()==="ar"?ar:en;
 const bowCard=!trial&&typeof bowOffer?.open==="function"?`
   <button type="button" class="secondary pi-bow-offer" id="piBowOffer" data-no-i18n>
    ${img("bow.svg")} <span><strong>${bowText("قوس الصيد","Hunting bow")}</strong>
    <small>${bowOffer.owned?bowText("موجود في الحقيبة","Already in your inventory"):bowText("مع ٨ سهام بداية","Includes 8 starter arrows")}</small></span>
    ${bowOffer.owned?"":`<bdi>${bowOffer.price} ${bowText("عملة ملجأ","Shelter Coins")}</bdi>`}
   </button>`:"";
 const cards=products=>products.map(p=>`<button class="pi-pack" type="button" aria-pressed="${p===initial}" data-pack="${p.id}">
  ${art(p)}<span class="pi-pack-title"><strong>${p.name}</strong>${quote(p)}</span>
  <span class="pi-pack-note">${p.note}</span><span class="pi-pack-contents">${Object.entries(FORMAT).filter(([id])=>p[id]).map(([id,[label,file]])=>`<span>${img(file)} <b>${p[id]}</b> ${label}</span>`).join("")}</span>
 </button>`).join("");
 showModal(`<div class="building-panel facility-sheet pi-shop" aria-labelledby="piShopTitle">
  <header class="facility-header"><div><h2 class="facility-title" id="piShopTitle">${img("warehouse.svg")} متجر الملجأ</h2><p>العتاد والإمدادات بعملة Pi Network</p></div><b class="facility-level pi-preview-badge">${trial?"اختبار منفصل":"Pi Network"}</b></header>
  <nav class="pi-shop-nav" aria-label="أقسام المتجر"><button id="piShopGear" class="secondary" type="button">العتاد</button><button id="piShopCrew" class="secondary" type="button">الفريق</button><button id="piShopSupplies" class="secondary" type="button">الإمدادات</button><span id="piShopLoadout"></span></nav>
  <div class="pi-shop-body" id="piShopBody" role="region" aria-label="قائمة حزم الإمداد" tabindex="0">
   <p class="pi-shop-note" id="piNotice" role="status" aria-live="polite">${crewTrial?"هذه تجربة مجانية لنشاط الفريق. الرصيد هنا تجريبي ولا يؤثر في حفظك أو رصيد Pi.":trial?"الشراء هنا محاكاة مجانية. لا تُخصم Pi ولا تنتقل المشتريات إلى حفظك الأساسي.":"اضغط حزمة لفتح Pi Wallet. لا تُخصم أي Pi قبل تأكيدك داخل المحفظة."}</p>
   <section class="pi-shelf" aria-labelledby="piGearTitle"><h3 id="piGearTitle">العتاد</h3>${bowCard}<div class="pi-packs pi-packs-gear">${cards(PRODUCTS.filter(p=>GEAR.has(p.id)))}</div></section>
   <section class="pi-shelf" aria-labelledby="piCrewTitle"><h3 id="piCrewTitle">الفريق</h3><div class="pi-packs">${cards(PRODUCTS.filter(p=>p.id==="crewboost"))}</div></section>
   <section class="pi-shelf" aria-labelledby="piSupplyTitle"><h3 id="piSupplyTitle">الإمدادات</h3><div class="pi-packs">${cards([PRODUCTS.find(p=>p.id===COIN_PACK),...PRODUCTS.filter(p=>!GEAR.has(p.id)&&p.id!=="crewboost"&&p.id!==COIN_PACK)])}</div></section>
  </div>
  <footer class="facility-footer pi-shop-footer">
   <p id="piSummary" aria-live="polite">${initial.name} · ${quote(initial)}</p>
   <div class="building-actions">${trial?`<button type="button" class="primary" id="piPay" aria-describedby="piNotice">${img("armory.svg")} شراء تجريبي</button>`:""}
   ${!trial&&typeof openTest==="function"?`<button type="button" class="secondary" id="piShopTest">${testLabel(initial.id)}</button>`:""}
   ${!trial&&typeof openCrewTest==="function"?'<button type="button" class="secondary" id="piCrewTest">جرّب نشاط الفريق</button>':""}
   ${typeof openCoinSupply==="function"?`<button type="button" class="secondary" id="piCoinSupply">${img("coin.svg")} تموين بالعملات</button>`:""}
   ${typeof openGems==="function"?'<button type="button" class="secondary gem-shop-entry" id="piGems">💎 متجر الجواهر</button>':""}
   <button type="button" class="secondary" id="piShopClose">${img("close.webp")} إغلاق</button></div>
  </footer>
 </div>`);
 const $=id=>modalRoot.querySelector("#"+id);
 const buttons=[...modalRoot.querySelectorAll(".pi-pack")],summary=$("piSummary"),pay=$("piPay"),loadout=$("piShopLoadout"),body=$("piShopBody");
 const test=$("piShopTest"), noticeText=$("piNotice");
 const notice=()=>{
  if(test)test.textContent=testLabel(selected.id);
  const gear=getGear(),crew=getCrew();
  if(loadout&&crewTrial)loadout.textContent=(crew?.boostActive?"النشاط الكلي مفعّل":`${crew?.credits??0} رصيد تجريبي`)+` · ${crew?.coins??0} عملات الملجأ`;
  else if(loadout&&gear)loadout.textContent=`${playerNames[gear.equipped]||playerNames.axe} · ${gear.ammo||0} ذخيرة`+(gearTrial?` · ${gear.credits??0} رصيد تجريبي · ${gear.coins??0} عملات الملجأ`:"");
  if(checkout&&!trial)for(const button of buttons)button.disabled=busy||checkout.running;
  if(trial&&pay){
   if(selected.id==="crewboost"&&crewTrial){
    pay.disabled=!!crew?.boostActive||(crew?.credits??0)<(crew?.price??160);
    pay.textContent=crew?.boostActive?"النشاط الكلي مفعّل":pay.disabled?"الرصيد التجريبي غير كافٍ":"شراء تجريبي";return;
   }
   const owned=gear?.owned?.[selected.id==="weapon"?"rifle":selected.id];
   const afford=(gear?.credits??0)>=(gear?.trialPrices?.[selected.id]??Infinity);
   pay.disabled=!canTry(selected)||!!owned||!afford;
   pay.textContent=owned?"تملكه في الاختبار":!canTry(selected)?"متاح للمعاينة فقط":afford?"شراء تجريبي":"الرصيد التجريبي غير كافٍ";
  }
 };
 buttons.forEach(button=>button.onclick=()=>{
  const next=PRODUCTS.find(p=>p.id===button.dataset.pack);if(!next)return;
  selected=next;
  for(const other of buttons)other.setAttribute("aria-pressed",String(other===button));
  summary.innerHTML=`${selected.name} · ${quote(selected)}`;
  notice();
  if(checkout&&!trial)void openPiWallet(next);
 });
 if(trial&&pay)pay.onclick=()=>{
  if(!canTry(selected)||pay.disabled)return;
  const result=selected.id==="crewboost"?onCrewTry():onTry(selected.id);
  if(!result?.ok){summary.textContent=result?.error||"تعذّر تنفيذ الشراء التجريبي.";notice();return;}
  summary.innerHTML=`تم الشراء التجريبي: ${selected.name}`;notice();
 };
 async function openPiWallet(product){
  if(busy||checkout.running||!product.amount)return;
  if(!checkout.enabled){
   noticeText.textContent="الدفع غير متاح الآن. انتظر لحظة ثم اضغط الحزمة مرة أخرى.";
   void checkout.refresh();
   return;
  }
  busy=true;notice();
  noticeText.textContent="جارٍ فتح Pi Wallet. لن تُخصم أي Pi قبل تأكيدك داخل المحفظة.";
  const messages={verified:"تأكد الدفع. أُرسلت الحزمة إلى حفظ حساب Pi.",recovered:"تمت معالجة الدفعة السابقة. اضغط الحزمة مرة أخرى إذا أردت شراءً جديدًا.",recorded:"تأكد الدفع وحُفظ الإيصال. أعد فتح المتجر لمزامنة الحزمة.",pending:"قد تكون الدفعة قيد التأكيد. لا تدفع مرة أخرى؛ افتح المتجر للتحقق.",cancelled:"أُلغي الشراء.",unavailable:"تعذّر البدء بالدفع. تحقّق من Pi Browser وحاول لاحقًا."};
  try{
   const result=await checkout.buy(product,onReceipt||(()=>{}));
   if(modalRoot.contains(noticeText))noticeText.textContent=messages[result]||messages.unavailable;
  }catch{
   if(modalRoot.contains(noticeText))noticeText.textContent=messages.unavailable;
  }finally{
   busy=false;
   if(modalRoot.contains(noticeText))notice();
  }
 }
 if(checkout&&!trial){
  const stop=checkout.onChange(()=>{if(!modalRoot.contains(noticeText)){stop();return;}notice();});
  void checkout.refresh();
 }
 if(test)test.onclick=()=>openTest(canSandbox(selected.id)?selected.id:"pistol");
 const crewTest=$("piCrewTest");if(crewTest)crewTest.onclick=()=>openCrewTest();
 const gearTab=$("piShopGear"),crewTab=$("piShopCrew"),crewTitle=$("piCrewTitle"),suppliesTab=$("piShopSupplies"),supplyTitle=$("piSupplyTitle");
 if(gearTab)gearTab.onclick=()=>{body.scrollTop=0;};
 if(crewTab)crewTab.onclick=()=>{body.scrollTop=crewTitle.offsetTop-4;};
 if(suppliesTab)suppliesTab.onclick=()=>{body.scrollTop=supplyTitle.offsetTop-4;};
 if(body){
  bindScroll?.(body);
  if(initial.id==="crewboost"&&crewTitle)body.scrollTop=crewTitle.offsetTop-4;
  else if(initial.id===COIN_PACK&&supplyTitle)body.scrollTop=supplyTitle.offsetTop-4;
 }
 if($("piBowOffer"))$("piBowOffer").onclick=bowOffer.open;
 if($("piCoinSupply"))$("piCoinSupply").onclick=openCoinSupply;
 if($("piGems"))$("piGems").onclick=openGems;
 $("piShopClose").onclick=onClose;
 notice();
}
window.LastShelterShop=Object.freeze({show,products:PRODUCTS});
})();
