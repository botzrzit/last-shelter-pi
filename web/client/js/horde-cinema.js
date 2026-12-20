/* A presentation-only director for the Original level-15 encounter. */
(()=>{
"use strict";
const waves=[
 ["الغبار يتحرّك جنوبًا","تظهر الظلال على امتداد الواجهة الجنوبية.","Dust in the south","Silhouettes emerge along the southern face."],
 ["على امتداد الواجهة","الصف ينتشر على طول الخندق الجنوبي.","Across the southern face","The advancing line stretches across the trench."],
 ["الفخاخ تحت الضغط","القادمين من الجنوب بلغوا العوائق أمام البوابة.","Traps under pressure","The southern line has reached the barriers at the gate."],
 ["لا تتركوا البوابة","الناجون يتصدّون لمن يفلت من الخندق.","Hold the gate","The crew faces whoever makes it past the trench."],
 ["الدفعة قبل الأخيرة","راقب الممر. ما زالوا يخرجون من الغبار.","The penultimate wave","Watch the lane. More are emerging through the dust."],
 ["الموجة الأخيرة","اصمدوا. بقيت الموجة السادسة.","The last wave","Hold on. The sixth wave is here."]
];
const three=[waves[0],
 ["البوابة تحت الضغط","جزء من القطيع يتجمّع أمام البوابة.","The gate is under pressure","Part of the horde is gathering at the gate."],
 ["الموجة الأخيرة","اصمدوا. وصلت الموجة الثالثة.","The last wave","Hold on. The third wave is here."]];
const current=g=>g?.horde?.format===2?three:waves;
const hush=["القطيع قادم من الجنوب","يونس: انظروا إلى الغبار على طول الواجهة الجنوبية.","The horde is coming from the south","Younes: Watch the dust along the southern front."];
const small=(v,a,b)=>Math.max(a,Math.min(b,v));
const stage=g=>!g?.horde||g.phase!=="night"?null:g.horde.sent<=0?-1:small(Math.floor((g.horde.sent-1)/(g.horde.format===2?200:50)),0,current(g).length-1);
const active=g=>stage(g)!==null&&!g.buildTrial&&!g.photoStudio&&(!g.ended);
const reduced=()=>typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
const mark=g=>g?.hordeCinema;
function hide(panel){if(panel&&!panel.hidden)panel.hidden=true;}
function tick(g,panel,ar,cue){
 if(!active(g)||g.paused){hide(panel);return;}
 const index=stage(g),count=current(g).length,final=index===count-1,t=Math.max(0,g.elapsed||0);
 let state=mark(g);
 if(!state){
  state=g.hordeCinema={index,at:t,shown:t<5?null:"loaded"};
  if(t>=5){hide(panel);return;}
 }else if(index!==state.index){state.index=index;state.at=t;state.shown=null;}
 if(t-state.at>(final?3.7:index===-1?3.2:2.8)){hide(panel);return;}
 if(state.shown==="loaded"){hide(panel);return;}
 if(panel&&(state.shown!==ar||panel.hidden)){
  const line=index<0?hush:current(g)[index],locale=ar?0:2;
  panel.dataset.last=final?"yes":"no";
  panel.querySelector("small").textContent=index<0?(ar?"تقرير يونس":"YOUNES • RADIO"):(ar?"الموجة "+(index+1)+" من "+count:"WAVE "+(index+1)+" / "+count);
  panel.querySelector("strong").textContent=line[locale];
  panel.querySelector("span").textContent=line[locale+1];
  panel.hidden=false;
 }
 if(state.shown===null)cue?.(index);
 state.shown=ar;
}
function haze(ctx,g,gate,cam,w,h){
 if(!active(g)||!gate||!ctx?.createRadialGradient)return false;
 const wave=stage(g),final=wave===current(g).length-1,t=Math.max(0,g.elapsed||0),q=mark(g),age=q?t-q.at:0;
 const pulse=small(1-age/3.1,0,1),soft=reduced(),movement=soft?0:t;
 // The lit gate stays readable; haze sits behind characters and projectiles.
 const cloud=(x,y,r,alpha,warm)=>{
  if(alpha<=.006||x+r<cam.x||y+r<cam.y||x-r>cam.x+w||y-r>cam.y+h)return;
  const grad=ctx.createRadialGradient(x,y,3,x,y,r);
  const rgb=warm?"187,135,79":"157,148,122";
  grad.addColorStop(0,"rgba("+rgb+","+alpha+")");
  grad.addColorStop(.48,"rgba("+rgb+","+(alpha*.38)+")");
  grad.addColorStop(1,"rgba("+rgb+",0)");
  ctx.fillStyle=grad;ctx.fillRect(x-r,y-r,r*2,r*2);
 };
 ctx.save();
 const gateIntensity=final?.35:.24;
 cloud(gate.x,gate.y+33,108,gateIntensity,true);
 if(wave<0||pulse>.02){
  for(let i=-3;i<=3;i++){
   const x=gate.x+i*105+Math.sin(movement*.41+i)*22;
   const y=gate.y+238+Math.abs(i)*7+Math.sin(movement*.52+i)*14;
   cloud(x,y,110,(soft?.42:1)*(.075+pulse*.084)*(1-Math.abs(i)*.075),false);
  }
 }
 const live=g.zombies.filter(z=>!z.dead&&!z.trenchFall&&z.horde).slice(0,18);
 for(let i=0;i<live.length;i++){
  const z=live[i],wind=Math.sin(movement*.86+i*2.4)*17;
  cloud(z.x-13+wind,z.y+22,57+i%3*13,(soft?.48:1)*(.15+wave*.009+pulse*.047),final||wave>=4);
 }
 if(!soft&&wave>=0&&pulse>.02){
  for(let i=0;i<22;i++){
   const u=(i*31%117)/117,x=gate.x+(i%2?1:-1)*(60+u*185)+Math.cos(i*2.399)*movement%26;
   const y=gate.y+72+(i*17)%170-((movement*10+i*7)%23);
   if(x<cam.x||x>cam.x+w||y<cam.y||y>cam.y+h)continue;
   ctx.globalAlpha=(final?.46:.27)*pulse;ctx.fillStyle=i%4===0?"#e0af76":"#a78866";
   ctx.fillRect(x,y,1.3+(i%2),1.1+(i%3)*.35);
  }
 }
 ctx.restore();return true;
}
function intensity(g,pressure){
 if(!active(g))return pressure;
 const q=stage(g);
 return q<0?0:Math.max(pressure,(g.horde.format===2?[.25,.55,.86]:[.15,.27,.41,.56,.70,.86])[q]);
}
// Keep only fixed footprints of the buried sprites, not live Actors.
const REMAIN_BINS=22;
function record(raw,ring,sector,ratio,type){
 if(!Number.isInteger(ring)||ring<0||ring>2||!Number.isInteger(sector)||sector<0||sector>4||!Number.isFinite(ratio))return raw;
 const slot=small(Math.floor(ratio*REMAIN_BINS),0,REMAIN_BINS-1);
 const key=sector*REMAIN_BINS+slot;
 if(!raw||raw.ring!==ring||!Array.isArray(raw.marks))raw={ring,marks:[]};
 const idx=raw.marks.findIndex(row=>Array.isArray(row)&&row[0]===key);
 const name=typeof type==="string"&&/^[a-z-]{1,28}$/.test(type)?type:"walker";
 if(idx<0){if(raw.marks.length<REMAIN_BINS*5)raw.marks.push([key,name,1]);}
 else raw.marks[idx]=[key,name,small((Number(raw.marks[idx][2])||1)+1,1,12)];
 return raw;
}
function remains(ctx,raw,ring,points,completed,cam,w,h,art){
 if(!ctx||raw?.ring!==ring||!Array.isArray(raw.marks)||!completed||points?.length<2)return 0;
 let count=0;
 for(const row of raw.marks.slice(0,REMAIN_BINS*5)){
  if(!Array.isArray(row)||!Number.isInteger(row[0])||row[0]<0||row[0]>=REMAIN_BINS*5)continue;
  const [key,type,quantity]=row,sector=Math.floor(key/REMAIN_BINS),a=points[sector],b=points[sector+1];
  if(sector>=completed||!a||!b)continue;
  const depth=small(Number(quantity)||1,1,12),ratio=(key%REMAIN_BINS+.5)/REMAIN_BINS;
  const x=a.x+(b.x-a.x)*ratio,y=a.y+(b.y-a.y)*ratio;
  if(x+28<cam.x||x-28>cam.x+w||y+28<cam.y||y-28>cam.y+h)continue;
  count++;
  const along=Math.atan2(b.y-a.y,b.x-a.x);
  ctx.save();ctx.translate(x,y);ctx.rotate(along);
  ctx.beginPath();ctx.rect(-19,-19,38,38);ctx.clip();
  ctx.fillStyle="#110e0d";
  ctx.globalAlpha=.37+depth*.014;
  ctx.beginPath();ctx.ellipse(0,0,10+depth*.57,6+depth*.29,-.16,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=.52;
  ctx.fillStyle=depth>5?"#705c49":"#685c4e";
  ctx.fillRect(-9-(key%4),-4,12+depth*.49,1.9);
  ctx.fillRect(2,-1,5+depth*.39,1.5);
  ctx.scale(.46,.46);ctx.globalAlpha=.45+depth*.016;
  if(typeof type==="string"&&/^[a-z-]{1,28}$/.test(type))
   art?.drawFall?.(ctx,{x:0,y:1,r:12,age:760,type,cause:"trench",flip:key%2===1});
  ctx.restore();
 }
 return count;
}
window.LastShelterHordeCinema=Object.freeze({tick,haze,intensity,stage,hide,record,remains});
})();
