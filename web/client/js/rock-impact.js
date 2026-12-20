/* Original 2 pickaxe sheets and transient mining contact effects. */
(()=>{
"use strict";
const W=240,H=218,AX=120,AY=169,S=.5,FEET_Y=5;
const TIP={east:[159,169],west:[75,169]};
const images={};
for(const dir of ["east","west"]){
 const img=new Image();img.decoding="async";images[dir]=img;
 img.src="assets/survivor-impact-v230/pick-"+dir+".webp";
}
function artFor(dir){
 const opposite=dir==="east"?"west":"east";
 for(const d of [dir,opposite]){
  const img=images[d];
  if(img?.complete&&img.naturalWidth===4*W&&img.naturalHeight===2*H)return {img,dir:d,flip:d!==dir};
 }
 return null;
}
function contactFor(dir,art=artFor(dir)){
 if(!art)return null;
 const [x,y]=TIP[art.dir];
 return {x:(x-AX)*S*(art.flip?-1:1),y:FEET_Y+(y-AY)*S};
}
function goals(rock,p){
 const out=[];
 for(const dir of ["east","west"]){
  const art=artFor(dir),offset=contactFor(dir,art);
  if(!offset)continue;
  const side=dir==="east"?-1:1;
  const x=rock.x+side*(rock.hw+p.r+1.75);
  for(const off of [0,3,-3,6,-6]){
   const y=rock.y-rock.w*.23-offset.y+off;
   out.push({x,y,contact:{x:x+offset.x,y:y+offset.y},pick:{art,dir}});
  }
 }
 return out;
}
function schedule(duration,pick){
 const count=Math.max(1,Math.round(duration/.78));
 const tail=Math.min(.19,duration*.12),ratio=pick?5/8:.55;
 const period=(duration-tail)/(count-1+ratio),impact=period*ratio;
 return {count,period,impact,last:duration-tail,tail};
}
function hitsAt(t,s){
 return Math.max(0,Math.min(s.count,1+Math.floor((t-s.impact+1e-8)/s.period)));
}
function hitSince(before,t,s){
 const hits=hitsAt(t,s);
 if(hits<=hitsAt(before,s))return null;
 return {index:hits,at:s.impact+(hits-1)*s.period,final:hits===s.count};
}
function frame(t,s){
 if(t+1e-8>=s.last)return 5+Math.min(2,Math.floor(3*Math.max(0,t-s.last)/s.tail+1e-8));
 const cycle=t-Math.floor(t/s.period)*s.period;
 if(cycle+1e-8<s.impact)return Math.floor(5*cycle/s.impact);
 return 5+Math.min(2,Math.floor(3*Math.max(0,cycle-s.impact)/(s.period-s.impact)+1e-8));
}
function draw(ctx,p,j){
 if(!j.pick)return false;
 const {img,flip}=j.pick.art,f=frame(j.time,j.pickCycle);
 ctx.save();ctx.translate(p.x,p.y+FEET_Y);
 if(flip)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(img,(f%4)*W,Math.floor(f/4)*H,W,H,-AX*S,-AY*S,W*S,H*S);
 ctx.restore();
 return true;
}
function paint(ctx,fx,age,big=false){
 const life=big?.62:.24,t=age/life;
 if(!(t>=0&&t<1))return;
 const {x,y,index=1,side=1}=fx;
 ctx.save();
 for(let i=0;i<(big?11:5);i++){
  const angle=i*2.39996+index*.83;
  const speed=(big?49:32)+(i%4)*14;
  const x0=x+(Math.cos(angle)*speed+side*9)*age;
  const loft=(big?22:12)+(i%3)*7;
  const y0=y+Math.sin(angle)*speed*.26*age-4*loft*t*(1-t);
  const n=(big?1.9:1.4)+(i%4)*.55;
  ctx.globalAlpha=(1-t)*(i%3?.92:.75);
  ctx.fillStyle=["#b8ac95","#7e7465","#cec0a7","#9d9384"][i%4];
  ctx.beginPath();ctx.moveTo(x0-n,y0);ctx.lineTo(x0-(i%3),y0-n);ctx.lineTo(x0+n,y0-.4);ctx.lineTo(x0+.5,y0+n*.74);ctx.closePath();ctx.fill();
 }
 ctx.globalAlpha=Math.sin(Math.PI*Math.sqrt(t))*(big?.24:.15);
 ctx.fillStyle="#a99b80";
 for(let i=0;i<(big?4:2);i++){
  const side=i%2?1:-1;
  ctx.beginPath();ctx.ellipse(x+side*t*(11+i*4),y-2-t*(6+i*3),3+t*(5+i*1.8),2+t*(3+i),0,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
window.LastShelterRockImpact=Object.freeze({goals,contactFor,schedule,hitSince,frame,draw,paint,breakLife:.62});
})();
