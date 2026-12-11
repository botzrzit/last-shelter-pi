/* Local, animated story scenes. The parent owns mode, save and modal navigation. */
(() => {
 "use strict";
 const scenes=Object.freeze({
  intro:{title:"إشارة في الظلام",chapter:"المشهد الأول",label:"مستقبِل الراديو · التردد 07",beats:[
   ["في الملجأ","وسط صمت الليل، يضيء الراديو المنسي على الطاولة.",3200,["repair",{gain:.16,rate:1.7}]],
   ["الصوت عبر الراديو","«الحارس 07، افتح بوابة الجنوب حين تسمعني.»",3900,["uiClick",{gain:.27,rate:.86}]],
   ["الناجي","ينتهي التسجيل. ثم تأتي ثلاث نبضات في الصمت، لم تكن جزءًا منه.",3800]
  ]},
  reveal:{title:"صوت من وراء الضجيج",chapter:"المشهد الثاني",label:"مستودع الشحن · إشارة حيّة",beats:[
   ["التسجيل","«الحارس 07، افتح بوابة الجنوب حين تسمعني.»",3500,["repair",{gain:.16,rate:1.5}]],
   ["الناجي","هذا صوتي من تجربة طريق الإخلاء. جهاز قديم يعيد بث التسجيل تلقائيًا.",3800],
   ["ليلى · بث حي","«لا تفتح البوابة. نحن عند المعبر، ونحتاج طريقًا لا يجلب الحشد.»",4200,["pickup",{gain:.20,rate:.84}]]
  ]},
  beacon:{title:"منارة فوق الملجأ",chapter:"الخاتمة · المنارة",label:"المنارة مفعّلة",beats:[
   ["الناجي","تبث المنارة على فترات منتظمة. الآن يستطيع من في المعبر أن يجدنا.",3800,["gateOpen",{gain:.19,rate:1.16}]],
   ["عبر اللاسلكي","«التقطنا الإشارة. معنا خشب وخردة لإصلاح السور.»",3900,["pickup",{gain:.19,rate:.87}]],
   ["مع الفجر","وصلت المجموعة إلى الملجأ. لكن الناجين ليسوا وحدهم من سمع النداء.",4100]
  ]},
  quiet:{title:"طريق بلا ضجيج",chapter:"الخاتمة · العلامات",label:"مسار العلامات الصامتة",beats:[
   ["الناجي","نبعث إشارة ضيّقة ثم نطفئ البث. العلامات على الطريق تتولّى الباقي.",4000,["wood",{gain:.15,rate:1.12}]],
   ["على الطريق","علامة عند الشجرة، وأخرى فوق الحجر. يتتبّعها القادمون واحدًا بعد آخر.",4200],
   ["مع الفجر","وصل الناجون بهدوء ومعهم أدوية. ظلّ الطريق ساكنًا حتى الفجر.",4200,["pickup",{gain:.16,rate:.83}]]
  ]}
 });
 const svg=(body,top=0)=>`<svg class="ls-cinematic-svg" viewBox="0 ${top} 640 ${360-top}" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">${body}</svg>`;
 const signal=(prefix,x,y)=>`<g class="ls-signal" transform="translate(${x} ${y})" color="#e9d58f">
  <circle class="ls-ring ls-ring-one" r="26"/><circle class="ls-ring ls-ring-two" r="26"/>
  <circle class="ls-ring ls-ring-three" r="26"/><circle class="ls-signal-core" r="5" fill="#fff0b7"/>
  </g>`;
 const backdrop=(id)=>`<rect width="640" height="360" fill="#1d251d"/><image href="assets/world-art/story-scene-${id}.webp" width="640" height="360" preserveAspectRatio="none"/>`;
 const dawn=()=>'<defs><radialGradient id="lsPaintDawn"><stop stop-color="#fff0bc" stop-opacity=".36"/><stop offset="1" stop-color="#f6d293" stop-opacity="0"/></radialGradient></defs><ellipse class="ls-daybreak" cx="420" cy="55" rx="180" ry="130" fill="url(#lsPaintDawn)"/>';
 const arts={
  intro:()=>svg(`${backdrop("intro")}
   <path class="ls-waveform" fill="none" stroke="#d9e499" stroke-width="2.5" stroke-linecap="round" d="M384 166h10l7-5 6 6 6-13 8 23 8-25 7 19 5-4 5 2h21"/>
   <circle class="ls-led" cx="463" cy="188" r="2.5" fill="#efbd56"/>`,64),
  reveal:()=>svg(`${backdrop("reveal")}
   <g class="ls-remote-call">${signal("r",506,112)}</g>
   <g class="ls-local-call">${signal("l",177,127)}</g>`),
  beacon:()=>svg(`${backdrop("beacon")}${dawn()}
   <g class="ls-beacon-light">
    <path fill="#f1cc79" d="M471 36L136-10v79zm0 0L640-8v104z" opacity=".22"/>
   </g>
   <g class="ls-beacon-ring">${signal("b",471,36)}</g>`),
  quiet:()=>svg(`${backdrop("quiet")}${dawn()}
   <path class="ls-marker ls-marker-one" fill="none" stroke="#fde4ac" stroke-width="2" stroke-linecap="round" opacity=".4" d="M184 153h31m-7-5 7 5-7 5"/>`,48)
 };
 function html(id,scene){return `
  <section id="lsStoryCinematic" class="ls-cinematic ls-cinema-${id}" data-scene="${id}" data-beat="0" dir="rtl"
      role="dialog" aria-modal="true" aria-labelledby="cinematicHeading" tabindex="-1">
   <header class="ls-cinematic-header">
    <div><small>النداء الأخير · ${scene.chapter}</small><h2 id="cinematicHeading">${scene.title}</h2></div>
    <button type="button" class="ls-cinematic-button ls-cinematic-skip" id="cinematicSkip">تخطّي المشهد</button>
   </header>
   <div class="ls-cinematic-art" aria-hidden="true">${arts[id]()}<span class="ls-cinematic-artlabel">${scene.label}</span></div>
   <div class="ls-cinematic-caption" aria-live="polite" aria-atomic="true">
    <span id="lsCinematicSpeaker"></span><p id="lsCinematicLine"></p>
   </div>
   <footer class="ls-cinematic-footer">
    <div class="ls-cinematic-track" aria-hidden="true"><i id="lsCinematicProgress"></i></div>
    <button type="button" class="ls-cinematic-button ls-cinematic-next" id="cinematicNext">التالي</button>
   </footer>
  </section>`;}
 let active=null;
 function play({id,showModal,onDone,playSfx}={}){
  if(!Object.hasOwn(scenes,id)||typeof showModal!=="function")return null;
  if(active)active.cancel();
  const scene=scenes[id];
  showModal(html(id,scene));
  const el=document.getElementById("lsStoryCinematic");
  if(!el)return null;
  const skip=el.querySelector("#cinematicSkip"),next=el.querySelector("#cinematicNext");
  const caption=el.querySelector("#lsCinematicLine"),speaker=el.querySelector("#lsCinematicSpeaker");
  const progress=el.querySelector("#lsCinematicProgress");
  const reduce=typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  let index=-1,finished=false,timer=null,observer=null;
  function end(skipped,notify=true){
   if(finished)return false;
   finished=true;
   clearTimeout(timer);
   observer?.disconnect();
   document.removeEventListener("keydown",onKey,true);
   next.onclick=null;
   skip.onclick=null;
   if(active===controller)active=null;
   if(notify&&typeof onDone==="function")onDone({id,skipped});
   return true;
  }
  function onKey(event){
   if(!el.isConnected)return;
   if(event.key==="Escape"){
    event.preventDefault();event.stopImmediatePropagation();end(true);
   }else if(event.key==="Tab"){
    const focus=document.activeElement;
    const target=event.shiftKey?(focus===next?skip:next):(focus===skip?next:skip);
    event.preventDefault();
    target.focus({preventScroll:true});
   }
  }
  function showBeat(i){
   if(finished||!el.isConnected)return;
   clearTimeout(timer);
   index=i;
   const [who,line,ms,cue]=scene.beats[i];
   const last=i===scene.beats.length-1;
   el.dataset.beat=String(i);
   speaker.textContent=who;
   caption.textContent=line;
   next.textContent=last?"متابعة":"التالي";
   progress.style.setProperty("--ls-cinematic-ms",(reduce||last?0:ms)+"ms");
   progress.dataset.active=String(!reduce&&!last);
   // Restart the beat's visual countdown on an already-mounted view.
   if(!reduce&&!last){progress.style.animation="none";void progress.offsetWidth;progress.style.animation="";}
   if(cue&&typeof playSfx==="function"){
    try{playSfx(cue[0],cue[1]);}catch(_){}
   }
   if(!last&&!reduce)timer=setTimeout(()=>showBeat(i+1),ms);
  }
  function advance(){if(index===scene.beats.length-1)end(false);else showBeat(index+1);}
  const controller=Object.freeze({
   finish:()=>end(false),
   skip:()=>end(true),
   cancel:()=>end(true,false)
  });
  active=controller;
  next.onclick=advance;
  skip.onclick=()=>end(true);
  document.addEventListener("keydown",onKey,true);
  if(typeof MutationObserver==="function"&&el.parentNode){
   observer=new MutationObserver(()=>{if(!el.isConnected)controller.cancel();});
   observer.observe(el.parentNode,{childList:true});
  }
  showBeat(0);
  el.focus({preventScroll:true});
  return controller;
 }
 window.LastShelterCinematics=Object.freeze({play});
})();
