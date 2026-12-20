/* A repeatable Ironworks encounter. State belongs to the trial, never the campaign. */
(()=>{
"use strict";
const P=Object.freeze(Object.fromEntries(Object.entries({
 camp:[900,727],radio:[900,666],kit:[817,689],gate:[900,802],
 start:[31657,12604],clue:[31796,12501],door:[32002,12286],quiet:[31902,12283],power:[32120,12296],
 workerQuiet:[31920,12271],workerPower:[32004,12270],cart:[32042,12295],cover:[31844,12407],exit:[31674,12555]
}).map(([k,[x,y]])=>[k,Object.freeze({x,y})])));
const bounds=Object.freeze({left:31590,top:12170,right:32580,bottom:12745});
const campBounds=Object.freeze({left:470,top:325,right:1310,bottom:855});
const inCamp=s=>["camp","brief1","brief2","prep","depart","travel"].includes(s.stage);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b,d)=>distance(a,b)<=d;
const beats=[.21,.69,1.42];
const texts={
 title:["الصوت خلف الباب","The Sound Behind the Door"],
 tag:["مجمع الحديد · تحدٍّ مستقل","Ironworks · Standalone challenge"],
 teaser:["ثلاث طرقات من داخل مستودع مهجور. أمامك باب خدمة هادئ، أو مصراع كهربائي يوقظ المنطقة كلها.","Three knocks from inside an abandoned warehouse. A quiet service door, or a powered shutter that wakes the whole yard."],
 camp:["ليلٌ عند الملجأ. يقطع صمتَ الساحة بثّ قصير من جهاز اللاسلكي. اقترب واستمع.","Nightfall at the shelter. A broken radio transmission cuts through the yard. Go and listen."],
 brief1:["يونس: «سامر تأخر. سمعت ثلاث طرقات على تردّده قبل أن ينقطع. آخر إشارة كانت من مستودع التحميل.»","Younes: “Samer is overdue. Three knocks came through before his radio cut out. The last signal was from the loading warehouse.”"],
 brief2:["ندى: «قال قبل انقطاع البث إن عارضة سقطت على ساقه. خذ حقيبة الإسعاف. سأضيء مصباح الإخلاء قرب السكة.»","Neda: “Before the signal died, he said a beam struck his leg. Take the medical kit. I’ll light the extraction lamp by the tracks.”"],
 prep:["خذ حقيبة ندى من قرب المقر. لن تضطر إلى إنفاق إسعافاتك من القصة.","Pick up Neda’s field kit by headquarters. This won’t cost your campaign supplies."],
 depart:["اتجه إلى بوابة الملجأ للانطلاق نحو مجمع الحديد.","Head to the shelter gate to leave for Ironworks."],
 travel:["بعد عبور الطريق القديم… جارٍ تجهيز المستودع والمشهد.","Across the old road… preparing the warehouse and rescue scene."],
 loadError:["لم تكتمل صور المستودع أو الشخصية. أعد تحميل المشهد دون خسارة هذه المرحلة.","The warehouse or character art did not finish loading. Retry without losing this stage."],
 trace:["عند سكة الخدمة ينقطع أثر سامر. اقترب من صندوق الأدوات المفتوح لتفحصه.","Samer’s trail breaks at the service track. Inspect the open tool crate."],
 approach:["اتبع الإشارة إلى مستودع التحميل. الراديو صامت منذ وصولك.","Follow the marker to the loading warehouse. The radio has gone quiet."],
 listen:["[طرقات متقطّعة من داخل المستودع]","[Uneven knocks from inside the warehouse]"],
 choice:["سامر عبر الراديو: «أنا خلف الباب. أخرجني من باب الخدمة واترك المولّد… أو ارفع المصراع ونأخذه. لكن الإنذار سيشتغل.»","Samer on the radio: “I’m behind the door. Get me out through the service door and leave the generator… or lift the shutter and we take it. But the alarm will sound.”"],
 hand:["اذهب إلى باب الخدمة على اليسار. انزع المزلاج دون تشغيل الكهرباء.","Go to the service door on the left. Release the latch without restoring power."],
 power:["اذهب إلى لوحة الكهرباء على اليمين. بعد رفع المصراع، خذ المولّد من الرصيف.","Go to the power panel on the right. Once the shutter rises, collect the generator from the dock."],
 openQuiet:["[ينفتح باب الخدمة] سامر: «لا أقدر أقف… الساق تحتها جرح.»","[The service door opens] Samer: “I can’t stand… my leg is hurt.”"],
 aid:["سامر مصاب عند الباب. اقترب وثبّت الرباط قبل محاولة نقله.","Samer is hurt by the door. Get close and bandage his leg before moving him."],
 treating:["ثبّت الرباط وأبقِ سامر خلف ساتر الباب.","Secure the bandage. Keep Samer behind the doorway."],
 cover:["أوصل سامر إلى الساتر الأول. امشِ معه؛ يعرج ولا يستطيع مجاراة الجري.","Guide Samer to the first cover point. He’s limping and can’t keep up if you sprint."],
 signal:["نادِ ندى عند مصباح الإخلاء. يجب أن يصل سامر معك.","Call Neda at the extraction lamp. Samer needs to be there with you."],
 hold:["ندى تفتح ممر الإخلاء. ابقَ مع سامر حتى تُعطي الإشارة.","Neda is clearing the exit. Stay with Samer until she signals."],
 radioCall:["استمع للنداء","Listen to the call"],
 nextBeat:["أكمل الاتصال","Continue the call"],
 packKit:["خذ حقيبة ندى","Take Neda’s kit"],
 departGate:["غادر إلى مجمع الحديد","Leave for Ironworks"],
 retryLoad:["أعد تحميل المشهد","Retry loading"],
 inspect:["افحص الصندوق","Inspect the crate"],
 bandage:["ضمّد ساق سامر","Bandage Samer’s leg"],
 signalNeda:["نادِ ندى للإخلاء","Call Neda for extraction"],
 mute:["كتم صوت التحدي","Mute challenge sound"],
 unmute:["تشغيل صوت التحدي","Enable challenge sound"],
 openLoud:["[إنذار التحميل] سامر: «سمعونا! خذ المولّد من الرصيف.»","[Loading alarm] Samer: “They heard us! Grab the generator from the dock.”"],
 cart:["سامر: «المولّد على العربة. اسحبها إلى نقطة الإخلاء. نمشي أبطأ، لكن ما نترك بعض.»","Samer: “It’s on the trolley. Pull it to extraction. We’ll move slower, but we stick together.”"],
 escapeQuiet:["الوصول إلى إشارة الإخلاء مع سامر. خفّف السرعة إذا تأخر خلفك.","Reach the extraction marker with Samer. Slow down if he falls behind."],
 wait:["سامر ما زال خلفك. اقترب منه أو انتظره هنا.","Samer is still behind you. Go back for him or wait here."],
 wonQuiet:["خرج سامر سالمًا. المولّد بقي في المستودع، ولم يشتغل الإنذار.","Samer made it out. The generator stayed behind and the alarm never sounded."],
 wonLoud:["خرجتَ مع سامر والمولّد. دوّى الإنذار، لكن صوت المحرّك عاد إلى الملجأ عند الفجر.","You got Samer and the generator out. The alarm rang, but by dawn the shelter heard its engine again."],
 fail:["لم يصل الناجي إلى الإخلاء. يمكن إعادة تجربة الطريقين؛ حفظ القصة لم يتغيّر.","The survivor didn’t reach extraction. Retry either route; your campaign save is unchanged."],
 selectQuiet:["اختر باب الخدمة","Choose the service door"],
 selectPower:["اختر المصراع الكهربائي","Choose the powered shutter"],
 unlatch:["افتح المزلاج","Release latch"],
 switch:["شغّل لوحة الكهرباء","Restore power"],
 load:["خذ المولّد","Take generator"],
 leave:["العودة للتحديات","Back to challenges"],
 pause:["الوقت متوقف. لا يتحرك سامر أو الزومبي أثناء التوقف.","Paused. Samer and the zombies don’t move while the game is paused."],
 restart:["إعادة التحدي","Retry challenge"],
 resume:["متابعة","Resume"]
};
const text=(key,ar)=>texts[key]?.[ar?0:1]??"";
const create=()=>({stage:"camp",route:null,age:0,knock:0,actor:null,trail:[],cart:false,alarm:false,spawn:0,threatTime:0,gateAge:0,events:[],assetState:"idle",quietSpawn:0,injury:100});
function stage(s,id){s.stage=id;s.age=0;}
function target(s){return ({
 camp:P.radio,brief1:P.radio,brief2:P.radio,prep:P.kit,depart:P.gate,
 trace:P.clue,approach:P.door,listen:P.door,choice:P.door,manual:P.quiet,panel:P.power,
 aid:s.actor,pickup:P.cart,cover:P.cover,escape:P.exit,hold:P.exit
})[s.stage]||null;}
function actions(s,p){
 if(s.stage==="camp"&&near(p,P.radio,53))return ["radioCall"];
 if(s.stage==="brief1"||s.stage==="brief2")return s.age>=1.1?["nextBeat"]:[];
 if(s.stage==="prep"&&near(p,P.kit,52))return ["packKit"];
 if(s.stage==="depart"&&near(p,P.gate,52))return ["departGate"];
 if(s.stage==="travel"&&s.assetState==="failed")return ["retryLoad"];
 if(s.stage==="trace"&&near(p,P.clue,55))return ["inspect"];
 if(s.stage==="aid"&&s.actor&&near(p,s.actor,60))return ["bandage"];
 if(s.stage==="escape"&&near(p,P.exit,61)&&near(s.actor,P.exit,93))return ["signalNeda"];

 if(s.stage==="choice"&&near(p,P.door,95))return ["selectQuiet","selectPower"];
 if(s.stage==="manual"&&near(p,P.quiet,61))return ["unlatch"];
 if(s.stage==="panel"&&near(p,P.power,64))return ["switch"];
 if(s.stage==="pickup"&&near(p,P.cart,64))return ["load"];
 return [];
}
function action(s,p,id){
 if(!actions(s,p).includes(id))return false;
 if(id==="radioCall"){s.events.push("radio");stage(s,"brief1");}
 else if(id==="nextBeat"){s.events.push("radio");stage(s,s.stage==="brief1"?"brief2":"prep");}
 else if(id==="packKit"){s.events.push("load");stage(s,"depart");}
 else if(id==="departGate"||id==="retryLoad"){stage(s,"travel");s.assetState="pending";}
 else if(id==="inspect"){s.events.push("load");stage(s,"approach");}
 else if(id==="bandage"){s.events.push("heal");stage(s,"treating");}
 else if(id==="signalNeda"){s.events.push("radio");stage(s,"hold");}
 else if(id==="selectQuiet"||id==="selectPower"){
  s.route=id==="selectQuiet"?"quiet":"loud";stage(s,s.route==="quiet"?"manual":"panel");
 }else if(id==="unlatch"||id==="switch"){
  s.alarm=id==="switch";s.gateAge=0;s.threatTime=0;
  const point=s.alarm?P.workerPower:P.workerQuiet;
  s.actor={...point,id:"builder",r:11,dx:0,dy:1,action:"idle",moveSpeed:0,away:true,doorInjured:true};
  s.events.push(s.alarm?"power":"latch");
  stage(s,"opening");
 }else if(id==="load"){
  s.cart=true;s.trail=[];s.events.push("load");stage(s,"cover");
 }
 return true;
}
function tick(s,p,dt,health){
 if(s.stage==="win"||s.stage==="fail")return;
 if(health<=0||s.injury<=0){stage(s,"fail");return;}
 s.age+=dt;
 if(s.alarm)s.threatTime+=dt;
 if(s.actor)s.gateAge+=dt;
 if(s.stage==="approach"&&near(p,P.door,145))stage(s,"listen");
 if(s.stage==="listen"){
  while(s.knock<beats.length&&s.age>=beats[s.knock]){s.knock++;s.events.push("knock");}
  if(s.age>=2){s.events.push("radio");stage(s,"choice");}
 }
 if(s.stage==="opening"&&s.age>=(s.alarm?1.65:1.04)){
  s.actor.away=false;stage(s,"aid");
 }
 if(s.stage==="treating"&&s.age>=3.8&&near(p,s.actor,68)){
  s.actor.doorInjured=false;stage(s,s.alarm?"pickup":"cover");
 }
 if(s.stage==="cover"&&near(p,P.cover,60)&&near(s.actor,P.cover,93)){s.events.push("radio");stage(s,"escape");}
 if(s.stage==="hold"&&s.age>=(s.alarm?15:6)&&near(p,P.exit,69)&&near(s.actor,P.exit,91)&&(!s.cart||near(s.trolley,P.exit,105)))stage(s,"win");
}
function dialogue(s,p){
 if(s.stage==="travel")return s.assetState==="failed"?"loadError":"travel";
 if(s.stage==="escape")return "signal";
 if(s.stage==="pickup")return "openLoud";
 if(s.stage==="manual")return "hand";
 if(s.stage==="panel")return "power";
 if(s.stage==="opening")return s.alarm?"openLoud":"openQuiet";
 return s.stage;
}
function drawCart(c,q){
 if(!q)return;const {x,y}=q;c.save();c.translate(x,y);
 c.fillStyle="#15130d70";c.beginPath();c.ellipse(1,2,18,8,0,0,Math.PI*2);c.fill();
 c.fillStyle="#202926";for(const w of [-11,12]){c.beginPath();c.arc(w,3,4,0,Math.PI*2);c.fill();}
 c.strokeStyle="#c6a579";c.lineWidth=2;c.strokeRect(-15,-15,30,17);
 c.fillStyle="#947443";c.fillRect(-13,-14,26,13);
 c.fillStyle="#5b655b";c.fillRect(-15,-19,30,5);
 c.fillStyle="#332e25";c.fillRect(-8,-11,11,7);c.fillStyle="#b54d35";c.fillRect(7,-11,4,4);
 c.strokeStyle="#977a53";c.beginPath();c.moveTo(15,1);c.lineTo(22,-6);c.lineTo(25,-6);c.stroke();
 c.restore();
}
function markers(c,s,t,reduced=false){
 c.save();
 const q=target(s);
 if(q){
  const k=reduced?1:.86+.14*Math.sin(t*4);
  c.fillStyle="#b79a465c";c.strokeStyle="#ffe7a9";c.lineWidth=1.6;
  c.beginPath();c.ellipse(q.x,q.y+4,20*k,8*k,0,0,Math.PI*2);c.fill();c.stroke();
  c.beginPath();c.moveTo(q.x,q.y-15);c.lineTo(q.x-5,q.y-23);c.lineTo(q.x+5,q.y-23);c.closePath();c.fillStyle="#ffeeae";c.fill();
 }
 if(s.actor&&s.alarm&&!s.cart&&s.gateAge>1.55)drawCart(c,P.cart);
 if(s.cart)drawCart(c,s.trolley??P.cart);
 c.restore();
}
let injured=null;
function preloadInjured(retry=false){
 if(retry&&injured?.complete&&!injured.naturalWidth)injured=null;
 if(!injured){injured=new Image();injured.decoding="async";injured.src="assets/crew/samer-door-injured.webp";}
 return injured;
}
function injuryReady(){const a=preloadInjured();return !!(a.complete&&a.naturalWidth);}
function drawInjured(c,q){
 const im=preloadInjured();
 if(!injuryReady())return false;
 const h=35,w=h*im.naturalWidth/im.naturalHeight;
 c.save();
 c.fillStyle="#171b19a1";c.beginPath();c.ellipse(q.x,q.y,16,5,0,0,Math.PI*2);c.fill();
 c.drawImage(im,q.x-w*.50,q.y-h+4,w,h);c.restore();return true;
}
function campLight(c){
 const {x,y}=P.radio,g=c.createRadialGradient(x,y,1,x,y,130);
 g.addColorStop(0,"#efbd7080");g.addColorStop(.54,"#e5ab4846");g.addColorStop(1,"#e5ab4800");
 c.save();c.fillStyle=g;c.fillRect(x-130,y-130,260,260);c.restore();
}
function dock(c,s,row){
 if(!s.actor||row.id!=="industrial-loading")return;
 // Apertures match the pixels of the existing Ironworks warehouse, at its own world scale.
 const k=row.w/775,originX=row.x-row.w/2,originY=row.y-626*k;
 const box=s.alarm?[301,433,120,112]:[148,468,49,77];
 const top=originY+box[1]*k,bottom=top+box[3]*k,x=originX+box[0]*k,w=box[2]*k;
 const ratio=Math.max(0,Math.min(1,s.gateAge/(s.alarm?1.55:.96)));
 const eased=ratio*ratio*(3-2*ratio),lift=(bottom-top)*eased;
 if(lift<.2)return;
 c.save();
 const aperture=c.createLinearGradient(x,bottom-lift,x,bottom);
 aperture.addColorStop(0,"#171818");aperture.addColorStop(1,s.alarm?"#443729":"#302f25");
 c.fillStyle=aperture;c.fillRect(x,bottom-lift,w,lift);
 c.fillStyle="#aa896e";c.globalAlpha=.72;c.fillRect(x,bottom-lift,w,1.3);
 c.globalAlpha=1;c.fillStyle="#966347";c.fillRect(x,bottom-1.6,w,1.6);
 c.restore();
}
function light(c,s){
 if(!s.actor)return;
 // An amber sliver from the open door and a red warning lamp, not screen flashes.
 const xy=s.alarm?P.workerPower:P.workerQuiet,x=xy.x,y=xy.y-23;
 const g=c.createRadialGradient(x,y,1,x,y,60);
 g.addColorStop(0,s.alarm?"#df542a9c":"#ffd18599");g.addColorStop(1,"#eba95000");
 c.save();c.fillStyle=g;c.fillRect(x-61,y-61,122,122);c.restore();
}
window.LastShelterBehindDoor=Object.freeze({P,bounds,campBounds,inCamp,create,target,actions,action,tick,text,dialogue,markers,dock,light,near,preloadInjured,injuryReady,drawInjured,campLight});
})();
