/* An authored, isolated encounter on the existing Ironworks passenger platform. */
(()=>{
"use strict";
const P={
 start:{x:32231,y:12114}, guide:{x:32198,y:12148},
 distress:{x:31994,y:11716}, junction:{x:32187,y:11717}, light:{x:31987,y:11715},
 extraction:{x:32231,y:12114}, lure:{x:32490,y:11766}
};
const inbound=[{x:32362,y:12124},{x:32362,y:11721}];
const routes={
 fast:[{x:32187,y:11874},{x:32201,y:12014}],
 signal:[{x:32362,y:11856},{x:32362,y:12020},{x:32362,y:12124}]
};
const beats=[
 ["يونس","يونس إلى الملجأ. رأيت ضوءًا يومض ثلاث مرات في محطة الحديد. وبعدها وصل النداء.","Younes","Younes to shelter. I saw three flashes at Ironworks station. Then came the call."],
 ["صوت مجهول · اللاسلكي","أطفأت إنارة الرصيف. أنا قرب المقعد… لا تشغّلوا جرس المعبر وهم على السكة.","Unknown voice · radio","I cut the platform lights. I’m by the bench… Don’t ring the crossing bell while they’re on the tracks."],
 ["يونس","سأبقى عند المصباح بحقيبة الإسعاف. مفتاح التحويلة عند المفترق يشغّل جرس المعبر الشرقي. استخدمه إذا رجعتم من طريق الخدمة.","Younes","I’ll stay by the lamp with the medical kit. The junction switch rings the east crossing bell. Use it if you return on the service path."]
];
const copy={
 title:["نداء وسط الضباب","A Call Through the Fog"], subtitle:["تحديات الملجأ","Shelter challenges"],
 safe:["تجربة منفصلة. لا تغيّر حفظ القصة أو مخزونك.","Separate playtest. Your campaign and inventory are untouched."],
 blurb:["ثلاث ومضات من محطة الحديد. ناجية مصابة عند الرصيف، والضباب يبتلع طريق العودة.","Three flashes at Ironworks station. An injured survivor on the platform, and fog swallowing the way back."],
 search:["اتبع الوميض إلى مقعد رصيف المحطة","Follow the flashes to the platform bench"],
 found:["الناجية عند المقعد. اقترب وساعدها على الوقوف.","The survivor is by the bench. Get close and help her up."],
 aid:["ساعد الناجية","Help the survivor"], choose:["رافق سلمى إلى مفترق الرصيف واختر طريق العودة","Escort Salma to the platform junction and choose a route"],
 fast:["عبور مباشر · أقصر، والسكة مكشوفة","Direct crossing · shorter, exposed tracks"],
 signal:["طريق الخدمة · أطول، مع جرس للإلهاء","Service path · longer, with a diversion bell"],
 route:["اتبع علامات العبور وأبقِ سلمى قريبة","Follow the crossing markers and keep Salma close"],
 divert:["خذ ممر الخدمة. الجرس يبعد بعض الزومبي مؤقتًا.","Take the service path. The bell briefly draws some zombies away."],
 wait:["سلمى توقّفت. ارجع إليها ولا تبتعد.","Salma stopped. Go back and stay close."],
 exit:["أوصل سلمى إلى يونس عند مصباح الإخلاء","Bring Salma to Younes at the extraction lamp"],
 treat:["يونس يثبّت رباط ساق سلمى. ابقَ قربهما.","Younes is securing Salma’s bandage. Stay close."],
 won:["وصلت سلمى سالمة","Salma made it back"],
 epilogue:["سلمى: «الومضات الثلاث كانت إشارة عمال المحطة. عندي سجلّهم. غدًا أريك أين تركوا المؤن.»","Salma: “Those three flashes were the station crew’s signal. I have their log. Tomorrow I’ll show you where they left the supplies.”"],
 timeout:["انطفأ مصباح الإخلاء. لم تصلوا قبل الظلام.","The extraction light went out. You didn’t make it back before dark."],
 lost:["سقط الناجي الرئيسي. لم يكتمل الإنقاذ.","The player went down. The rescue is unfinished."],
 injured:["وصل الزومبي إلى سلمى. لم تكتمل المهمة.","The zombies reached Salma. The rescue is unfinished."]
};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const near=(a,b,r)=>distance(a,b)<=r;
const create=()=>({phase:"brief",age:0,total:0,time:150,route:null,searchPoint:0,order:0,beat:0,salma:{...P.distress,id:"guard",karima:false,r:10,hp:52,dx:1,dy:0,action:"rest",fogSalma:true,fogPose:"seated",fogTravel:0},wait:false,alert:false,spawn:0,lastCue:"",health:52});
function set(s,p){s.phase=p;s.age=0;s.wait=false;}
function begin(s){if(s.phase!=="brief")return false;set(s,"search");return true;}
function target(s){
 if(s.phase==="search")return inbound[s.searchPoint]||P.distress;
 if(s.phase==="choose")return P.junction;
 if(s.phase==="escort")return routes[s.route][s.order]||P.extraction;
 if(s.phase==="treat")return P.extraction;
 return null;
}
function can(s,p,action){
 if(action==="skip")return s.phase==="brief";
 if(action==="aid")return s.phase==="search"&&near(p,P.distress,43);
 if(action==="fast"||action==="signal")return s.phase==="choose"&&near(p,P.junction,58)&&near(s.salma,P.junction,72);
 return false;
}
function interact(s,p,action){
 if(!can(s,p,action))return false;
 if(action==="skip")return begin(s);
 if(action==="aid"){s.salma.fogPose="seated";set(s,"bandage");return true;}
 s.route=action;s.order=0;s.alert=true;set(s,"escort");return true;
}
function tick(s,p,dt,h){
 if(s.phase==="win"||s.phase==="fail")return;
 s.age+=dt;s.total+=dt;
 if(s.phase==="brief"){s.beat=s.age<3.7?0:s.age<8.3?1:2;if(s.age>=12.3)begin(s);return;}
 if(s.phase==="treat"){
  if(h.playerHealth()<=0||s.health<=0){s.result=h.playerHealth()<=0?"lost":"injured";set(s,"fail");return;}
  if(!near(p,P.extraction,78)){set(s,"escort");return;}
  if(s.age>=3.4)set(s,"win");
  return;
 }
 s.time=Math.max(0,s.time-dt);
 if(s.time<=1e-8||h.playerHealth()<=0||s.health<=0){s.result=s.time<=1e-8?"timeout":h.playerHealth()<=0?"lost":"injured";set(s,"fail");return;}
 if(s.phase==="search"&&inbound[s.searchPoint]&&near(p,inbound[s.searchPoint],40))s.searchPoint++;
 if(s.phase==="bandage"){
  if(!near(p,s.salma,60)){set(s,"search");return;}
  if(s.age>=1.7)s.salma.fogPose="brace";
  if(s.age>=2.45){s.salma.action="idle";set(s,"choose");}
 }
 if(s.phase==="choose"||s.phase==="escort"){
  const q=s.salma,gap=distance(p,q);
  if(gap>132)s.wait=true;else if(gap<=84)s.wait=false;
  const marker=target(s);
  if(!s.wait&&gap>26){
   const anchor=h.followPoint?.(q,p,marker)||p;
   h.follow(q,anchor,dt);
  } else {q.action="idle";q.fogPose="brace";}
 }
 if(s.phase==="escort"){
  const route=routes[s.route], marker=route[s.order];
  if(marker&&near(p,marker,55)&&near(s.salma,marker,64)){s.order++;h.cue("waypoint");}
  if(s.order===route.length&&near(p,P.extraction,50)&&near(s.salma,P.extraction,50)){
   s.salma.action="rest";s.salma.fogPose="seated";set(s,"treat");h.cue("heal");
  }
 }
}
const as=(x,ar)=>x[ar?0:1], txt=(k,ar)=>as(copy[k],ar);
function line(s,ar){
 if(s.phase==="brief"){const b=beats[s.beat];return ar?[b[0],b[1]]:[b[2],b[3]];}
 if(s.phase==="bandage")return ar?["الناجية","أنا سلمى. أقدر أمشي إذا ساندتني عند الوقوف. لا تسبقني كثيرًا." ]:["Injured survivor","I’m Salma. Help me stand and I can walk. Just don’t get too far ahead."];
 if(s.phase==="choose")return [ar?"سلمى":"Salma",txt(s.wait?"wait":"choose",ar)];
 if(s.phase==="escort")return [ar?"يونس":"Younes",txt(s.wait?"wait":s.order===routes[s.route].length?"exit":s.route==="signal"&&s.order===0?"divert":"route",ar)];
 if(s.phase==="search"&&s.searchPoint<inbound.length)return [ar?"يونس":"Younes",ar?"خذ الممر المعبّد شرقًا واعبر من فوق ألواح السكة.":"Take the paved approach east and cross on the timber boards."];
 if(s.phase==="treat")return [ar?"يونس":"Younes",txt("treat",ar)];
 return [ar?"يونس":"Younes",txt("search",ar)];
}
function dot(c,p,t,intensity=1){
 const g=c.createRadialGradient(p.x,p.y-10,1,p.x,p.y-10,65);
 g.addColorStop(0,"rgba(250,190,91,"+(.35*intensity)+")");g.addColorStop(1,"rgba(250,190,91,0)");
 c.fillStyle=g;c.fillRect(p.x-65,p.y-75,130,130);
 c.fillStyle="#8d704e";c.fillRect(p.x-2,p.y-10,4,12);c.fillStyle="#ffe3a3";c.fillRect(p.x-2,p.y-13,4,4);
}
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
function camera(s,p,reduced){
 if(reduced)return p;
 if(s.phase==="brief"){
  const u=smooth((s.age-.85)/2.55)*(1-smooth((s.age-8.1)/3.4));
  return {x:p.x+(P.distress.x-p.x)*u,y:p.y+(P.distress.y-p.y)*u};
 }
 if(s.phase==="treat"){
  const u=smooth(s.age/1.2)*.42;
  return {x:p.x+(P.guide.x-p.x)*u,y:p.y+(P.guide.y-p.y)*u};
 }
 return p;
}
function ground(c,s,cam,w,h,reduced){
 c.save();
 dot(c,P.extraction,s.total,s.result==="timeout"?0:s.time<22?.3+s.time/31:1);
 if(s.phase==="brief"||s.phase==="search"){const a=reduced?0:(s.total%3.8);dot(c,P.light,s.total,a<1.28&&a%.42<.22?1:.17);}
 if(s.route==="signal"&&s.age<9&&s.order<2)dot(c,P.lure,s.total,.8);
 const j=P.junction;
 c.fillStyle="#514e41";c.fillRect(j.x+15,j.y-14,4,16);
 c.fillStyle="#343a37";c.fillRect(j.x+11,j.y-21,12,9);
 c.fillStyle=s.route==="signal"?"#ffc785":"#b58056";c.fillRect(j.x+14,j.y-19,3,3);
 if(s.phase==="treat"){
  c.fillStyle="#d0c6a1";c.fillRect(P.guide.x-10,P.guide.y+4,12,8);
  c.fillStyle="#8a3c3c";c.fillRect(P.guide.x-5,P.guide.y+5,2,6);c.fillRect(P.guide.x-7,P.guide.y+7,6,2);
 }
 c.restore();
}
function veil(c,s,cam,w,h,reduced){
 c.save();c.fillStyle="#536b803b";c.fillRect(cam.x,cam.y,w,h);
 const anchor=s.phase==="brief"?{x:cam.x+w/2,y:cam.y+h/2}:s.focus??{x:cam.x+w/2,y:cam.y+h/2};
 const r=Math.max(w,h)*.68, g=c.createRadialGradient(anchor.x,anchor.y,65,anchor.x,anchor.y,r);
 g.addColorStop(0,"rgba(26,48,63,0)");g.addColorStop(.48,"rgba(86,111,123,.17)");g.addColorStop(1,"rgba(87,118,133,.61)");
 c.fillStyle=g;c.fillRect(cam.x,cam.y,w,h);
 for(let i=0;i<4;i++){
  const d=(reduced?0:s.total*(5+i*3)),y=cam.y+h*(.16+i*.24)+Math.sin(d*.055+i)*14;
  const a=c.createLinearGradient(cam.x,y-25,cam.x,y+25);a.addColorStop(0,"#9fb7c100");a.addColorStop(.5,"#a5bac423");a.addColorStop(1,"#9fb7c100");
  c.fillStyle=a;c.fillRect(cam.x,y-25,w,50);
 }
 c.restore();
}
function marker(c,p,s,ar){
 if(!p||s.phase==="brief"||s.phase==="treat")return;
 const primary=s.phase==="search"?(s.searchPoint<inbound.length?(ar?"ممر المحطة":"Station approach"):(ar?"رصيف المحطة":"Station platform")):s.phase==="choose"?(ar?"المفترق":"Junction"):s.order===routes[s.route]?.length?(ar?"الإخلاء":"Extraction"):(ar?"نقطة عبور":"Crossing point");
 c.save();c.beginPath();c.ellipse(p.x,p.y+2,18,8,0,0,2*Math.PI);c.setLineDash([4,3]);c.strokeStyle="#ffe1a0";c.lineWidth=2;c.stroke();c.setLineDash([]);
 const y=p.y-(s.phase==="search"?52:34);
 c.beginPath();c.moveTo(p.x,y+6);c.lineTo(p.x-6,y-1);c.lineTo(p.x,y-8);c.lineTo(p.x+6,y-1);c.closePath();c.fillStyle="#ffda88";c.fill();
 c.font="bold 11px system-ui";c.textAlign="center";c.lineWidth=4;c.strokeStyle="#20343e";c.strokeText(primary,p.x,y-15);c.fillStyle="#fff5d9";c.fillText(primary,p.x,y-15);c.restore();
}
window.LastShelterFogRescue=Object.freeze({P,routes,create,can,interact,begin,tick,target,line,txt,camera,ground,veil,marker,near});
})();
