/* Fictional enemy archetypes. Original profiles remain available unchanged. */
(()=>{
"use strict";
const list=[
 ["crawler","الزاحف","أصغر هدف وأبطأ حركة. يهاجم من مستوى منخفض.",3,24,39,9,9,.94,1010],
 ["lurker","المتسلّل","هادئ من بعيد، ويتسارع عندما يقترب منك.",4,29,44,13,11,.93,790],
 ["sprinter","العدّاء الهائج","يندفع على دفعات ثم يبطئ بين الاندفاعات.",5,31,77,14,11,.99,540],
 ["armored","المدرّع","بطيء لكن متانته أعلى وضربته أثقل.",6,86,34,24,16,1.12,1110],
 ["spore","الناشر","يلاحقك ويهاجم من قرب فقط.",7,43,47,13,12,1.01,875]
];
const lateList=[
 ["ember","المتفحّم","يهرول في المسافات المفتوحة، ثم يبطئ حين يقترب للهجوم.",8,38,58,15,11,.99,650,"runner"],
 ["warden","الحارس الصدئ","يصمد طويلًا، ويتهيّأ ببطء قبل أن يوجّه ضربة ثقيلة.",9,102,39,27,17,1.14,1060,"tank"],
 ["drifter","التائه","يتمايل بسرعة متغيّرة، وخطواته غير منتظمة حتى وهو قريب.",10,47,54,17,12,1.00,885,"walker"]
];
const frontierList=[
 ["miner","الحفّار","مصباح قديم على خوذته. متين، ويتقدّم بخطوات بطيئة ثابتة.",11,68,43,20,14,1.06,925,"tank",false],
 ["medic","المسعف","معطف طبي ممزّق. سريع الخطى، وأخف من الأنواع المدرّعة.",12,42,61,15,11,.99,700,"runner",true],
 ["ferryman","الملّاح","قبعة صوف ومعطف مطر. متين ويطاردك بوتيرة ثابتة.",13,62,50,19,13,1.03,825,"walker",true],
 ["scavenger","النبّاش","يحمل كيسًا على ظهره. خفيف الحركة لكنه أقل متانة.",14,39,63,15,11,.97,730,"runner",true],
 ["watchman","المراقب","قبعة عريضة ومعطف صدئ. أبطأ من العدّاء، وأقوى عند الاشتباك.",15,74,48,22,14,1.06,885,"tank",false],
 ["drowned","الغريق","بقايا طحلب ورقع مبللة. يتقدّم ببطء ثم يسرع قليلًا عند الاقتراب.",16,55,46,18,13,1.02,940,"walker",true],
 ["welder","اللحّام","درع وجه داكن ومئزر أزرق. هدف كبير وبطيء يصعب إسقاطه.",17,95,37,24,16,1.12,1050,"tank",false],
 ["climber","المتسلّق","يرتدي حبالًا ملفوفة. يهرول بسرعة لكنه لا يحتمل ضررًا كثيرًا.",18,44,75,16,11,.98,620,"runner",true],
 ["herder","الراعي","قبعة قش ومعطف طويل. حركته متوسطة وضربته أثقل.",19,72,51,22,14,1.05,880,"walker",false],
 ["straggler","المنفرد","لفافة فرو عريضة. يتقدّم ببطء، ويصمد طويلًا في الاشتباك.",20,91,43,25,16,1.10,1000,"tank",false]
];
const profile=([id,name,description,night,hp,speed,damage,r,scale,step,fallback,roamer])=>
 Object.freeze({id,name,description,night,hp,speed,damage,r,scale,step,...(fallback?{fallback}:{}),...(roamer?{roamer:true}:{})});
const entries=Object.freeze(list.map(profile));
const allEntries=Object.freeze([...entries,...lateList.map(profile),...frontierList.map(profile)]);
const get=id=>allEntries.find(z=>z.id===id);
const gcd=(a,b)=>b===0?a:gcd(b,a%b);
function choose(n,serial){
 if(n<3||serial%3!==0)return null;
 const active=allEntries.filter(z=>z.night<=n);
 const latest=active.length-1;
 if(latest<0)return null;
 const i=Math.floor(serial/3);
 if(n<11)return active[(latest+i)%active.length].id;
 const length=active.length,start=n<=20?latest:(n*7+Math.floor(n/5))%length;
 const stride=[7,5,3,2,1].find(k=>gcd(length,k)===1);
 return active[(start+stride*(i%length))%length].id;
}
// Live raids rotate through real archetypes, never an extra copy of an active one.
function nightTypes(n){
 const base=["walker","runner","crawler",...(n>=5?["tank"]:[])];
 const unlocked=allEntries.filter(z=>z.id!=="crawler"&&z.night<=n).map(z=>z.id);
 return unlocked.length?[unlocked.at(-1),...base,...unlocked.slice(0,-1)]:base;
}
function nextNight(n,cursor,occupied){
 const types=nightTypes(n),start=(Math.max(0,Math.trunc(cursor)||0))%types.length;
 for(let step=0;step<types.length;step++){
  const i=(start+step)%types.length;
  if(!occupied.has(types[i]))return {type:types[i],cursor:(i+1)%types.length};
 }
 return null;
}
function chooseDay(n,serial){
 if(n<12||serial%3!==2)return null;
 const active=allEntries.filter(z=>z.roamer&&z.night<=n);
 return active.length?active[(Math.floor(serial/3)+n-12)%active.length].id:null;
}
function speed(z,d,elapsed){
 if(z.type==="lurker")return z.speed*(d<142?1.52:1);
 if(z.type==="sprinter")return z.speed*((elapsed+((z.tempo||0)%2.1))%2.1<.64?1.65:.82);
 if(z.type==="ember")return z.speed*(.9+Math.min(1,Math.max(0,(d-52)/124))*.39);
 if(z.type==="warden")return z.speed*(.66+Math.min(1,Math.max(0,(d-28)/92))*.34);
 if(z.type==="drifter"){
  const pulse=(elapsed+(z.tempo||0))*Math.PI*.97;
  return z.speed*(.92+.20*Math.sin(pulse)+.105*Math.sin(pulse*2+.65));
 }
 if(z.type==="drowned"&&!z.day)return z.speed*(d<94?1.14:1);
 return z.speed;
}
function make(id,x,y,boost=1,tempo=0){
 const spec=get(id);
 return spec?{type:id,x,y,hp:spec.hp*boost,maxHp:spec.hp*boost,speed:spec.speed,damage:spec.damage*boost,r:spec.r,attack:.32,tempo}:null;
}
window.LastShelterZombieRoster=Object.freeze({entries,allEntries,get,choose,chooseDay,nightTypes,nextNight,speed,make});
})();
