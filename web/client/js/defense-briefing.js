/* Short in-world briefing. Lines are timed independently of the game clock. */
(()=>{
"use strict";
const cast=Object.freeze(["survivor","builder","gardener","medic","scout","guard"]);
const name={
 survivor:["الناجي","Survivor"],builder:["سامر","Samer"],gardener:["ليان","Layan"],
 medic:["ندى","Neda"],scout:["يونس","Younes"],guard:["كريمة","Karima"]
};
const gather=[
 ["scout","سمعت القطيع قبل أن أراه. الطريق خلفهم اختفى في الغبار.","I heard the horde before I saw it. The whole road behind them vanished in dust.",3.1],
 ["survivor","يا فريق، اجتمعوا عندي! ما نقدر نصدّ هذا العدد بالرصاص.","Team, with me! Ammo won't stop a horde this size.",2.8]
];
const briefing=[
 ["survivor","ما نترك للقطيع طريقًا مباشرًا للسور. نحفر حول الملجأ ونترك ممر البوابة مفتوحًا لنا.","We can't give them a straight run at the wall. Dig around the shelter, but leave our gate passage open.",4.1],
 ["builder","ثلاث فرق، شخصان لكل فريق. نبدأ من هذا الجانب ونكمل القطاع اللي يليه.","Three pairs. We start on this side, then move to the next section together.",3.4],
 ["guard","أفتح البوابة لما تجهزون. خذوا المعاول من الورشة ولا يتفرّق أحد.","I'll open the gate when you're ready. Take the hoes from the workshop and stay in pairs.",3.1]
];
const gear=[
 ["gardener","المعاول معنا. احفروا عند العلامة ولا توسّعوا الممر.","Hoes ready. Dig at the mark and leave the passage alone.",2.8],
 ["survivor","ما نترك فجوة بين قطاعين. يلا، اتبعوني.","No gaps between sections. Come on, follow me.",2.4]
];
function line(mode,t,locale){
 const i=locale==="ar"?0:1,seq=mode==="gather"?gather:mode==="brief"?briefing:mode==="collect"?gear:null;
 if(!seq)return null;
 let left=Math.max(0,t);
 for(const q of seq){if(left<q[3])return {id:q[0],speaker:name[q[0]][i],text:q[i+1]};left-=q[3];}
 return null;
}
const duration=mode=>(mode==="gather"?gather:mode==="brief"?briefing:mode==="collect"?gear:[]).reduce((n,q)=>n+q[3],0);
function group(center,stage){
 const dx=stage==="workshop"?[0,-34,-68,34,68,95]:[0,-33,-55,33,56,16];
 const dy=stage==="workshop"?[0,18,18,18,18,30]:[0,-27,3,-25,2,29];
 return Object.fromEntries(cast.map((id,i)=>[id,{x:center.x+dx[i],y:center.y+dy[i]}]));
}
window.LastShelterDefenseBriefing=Object.freeze({cast,line,duration,group});
})();
