/* Night commanders. Only the main campaign can spawn them. Existing common enemies remain unchanged. */
(()=>{
"use strict";
// id, Arabic name, English name, atlas, armor color, crest, HP, speed, strike, beat, armor, breach, movement
const specs=[
 ["rag-captain","قائد الخِرَق","Rag Captain","walker","#e8bc76","◇",76,49,17,.94,.05,1,"steady"],
 ["night-herald","نذير الليل","Night Herald","lurker","#68b9e9","◈",86,51,16,.81,.07,1,"ambush"],
 ["ember-marshal","مارشال الجمر","Ember Marshal","ember","#f08253","▲",100,62,19,.93,.08,1,"charge"],
 ["iron-custodian","أمين الحديد","Iron Custodian","armored","#c9d0df","▣",142,32,23,1.16,.24,1.29,"stalk"],
 ["root-crawler","زاحف الجذور","Root Crawler","crawler","#b4dc73","✦",118,42,18,.58,.06,1,"feint"],
 ["river-reaver","قرصان النهر","River Reaver","ferryman","#5ed4c6","▼",139,53,23,.85,.15,1,"ambush"],
 ["rust-foreman","رئيس الصدأ","Rust Foreman","miner","#edaf58","⬟",168,38,27,1.18,.20,1.41,"stalk"],
 ["veil-doctor","طبيب الضباب","Veil Doctor","medic","#e8edcb","✚",150,61,20,.61,.11,1,"feint"],
 ["grave-torch","شعلة القبور","Grave Torch","welder","#fa9458","✹",190,43,28,.99,.22,1.43,"frenzy"],
 ["suture-queen","ملكة الندوب","Suture Queen","spore","#cda2f6","✿",176,54,25,.73,.18,1,"lurch"],
 ["flood-warden","حارس الطوفان","Flood Warden","drowned","#78dee7","▽",208,46,29,1.06,.24,1.20,"charge"],
 ["ashen-rider","فارس الرماد","Ashen Rider","sprinter","#ffce78","➤",186,68,25,.77,.10,1,"charge"],
 ["bag-baron","بارون الأكياس","Bag Baron","scavenger","#deb384","◆",220,62,27,.72,.17,1,"lurch"],
 ["veil-eye","عين الستار","Veil Eye","watchman","#c7a0ff","◎",236,51,30,.89,.22,1.35,"ambush"],
 ["rope-sergeant","رقيب الحبال","Rope Sergeant","climber","#f6db9e","⌁",216,73,27,.63,.13,1,"feint"],
 ["horned-herder","الراعي المقرّن","Horned Herder","herder","#d8db89","✧",264,50,34,1.02,.21,1.38,"frenzy"],
 ["frost-regent","وصيّ الصقيع","Frost Regent","straggler","#a9e6ff","❖",294,38,36,1.15,.27,1.53,"stalk"],
 ["crooked-oracle","العرّاف الأعوج","Crooked Oracle","drifter","#f3a9e1","◉",274,58,31,.70,.17,1,"lurch"],
 ["rust-king","ملك الصدأ","Rust King","warden","#f29c82","♜",326,44,39,1.08,.28,1.62,"frenzy"],
 ["black-dawn","ملك الفجر الأسود","Black Dawn King","tank","#ffd873","♛",370,49,41,1.00,.30,1.66,"frenzy"],
];
const entries=Object.freeze(specs.map(([id,name,en,art,color,crest,hp,speed,damage,cadence,armor,breach,pace],i)=>
 Object.freeze({id:"leader-"+id,name,en,art,color,crest,hp,speed,damage,cadence,armor,breach,pace,
  index:i+1,night:i*2+3,arrival:65+(i%6)*4,r:breach>1.25?21:17,scale:breach>1.25?1.27:1.16})));
const lookup=new Map(entries.map(p=>[p.id,p]));
const get=id=>lookup.get(id)||null;
function scheduled(n){
 return Number.isSafeInteger(n)&&n>=3&&n%2===1?entries[((n-3)/2)%entries.length]:null;
}
function make(id,x,y){
 const q=get(id);
 return q?{type:id,leader:true,leaderArt:q.art,leaderScale:q.scale,x,y,
  hp:q.hp,maxHp:q.hp,r:q.r,speed:q.speed,damage:q.damage,attack:.38,siege:q.breach>1}:null;
}
function movement(q,z,d,t){
 const phase=(t+q.index*.29);
 switch(q.pace){
  case "ambush":return z.speed*(d<135?1.37:.91);
  case "charge":return z.speed*(phase%3.1<.76&&d>33?1.61:.84);
  case "stalk":return z.speed*(d<49?.72:1.04);
  case "feint":return z.speed*(phase%1.8<.54?1.36:.88);
  case "frenzy":return z.speed*(z.hp<z.maxHp*.46?1.33:.89);
  case "lurch":return z.speed*(1+.2*Math.sin(phase*2.6));
  default:return z.speed;
 }
}
const taken=(q,damage,cause)=>damage*(1-q.armor*(cause==="axe"?.62:1));
const cadence=(q,z)=>q.cadence*(q.pace==="frenzy"&&z.hp<z.maxHp*.46?.77:1);
const arabic=()=>window.ShelterI18n?.getLanguage?.()==="ar";
const name=q=>arabic()?q.name:q.en;
const announce=q=>arabic()?("ظهر قائد الزومبي: "+q.name):("Zombie commander: "+q.en);
function ring(ctx,z,q){
 ctx.save();ctx.beginPath();ctx.ellipse(z.x,z.y+2,z.r*1.14,z.r*.46,0,0,Math.PI*2);
 ctx.fillStyle="#191512b5";ctx.fill();ctx.lineWidth=1.75;ctx.strokeStyle=q.color;ctx.stroke();ctx.restore();
}
function badge(ctx,z,q){
 const y=z.y-(q.r>18?88:81),width=70;
 ctx.save();ctx.textAlign="center";ctx.lineJoin="round";
 ctx.font="bold 12px system-ui";ctx.strokeStyle="#141313";ctx.lineWidth=3;
 const title=q.crest+" "+name(q);ctx.strokeText(title,z.x,y);ctx.fillStyle=q.color;ctx.fillText(title,z.x,y);
 ctx.fillStyle="#191513";ctx.fillRect(z.x-width/2-1,y+5,width+2,6);
 ctx.fillStyle=q.color;ctx.fillRect(z.x-width/2,y+6,width*Math.max(0,Math.min(1,z.hp/z.maxHp)),4);
 ctx.restore();
}
window.LastShelterZombieLeaders=Object.freeze({entries,get,scheduled,make,movement,taken,cadence,name,announce,ring,badge});
})();
