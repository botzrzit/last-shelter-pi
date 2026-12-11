// Per-art, front-elevation calibration. Distances are native sprite pixels, not canvas pixels.
(()=>{
"use strict";
const frontHeights={
 hq:[39,37,35,34,31,30,30,29,28,28,28,28,27,27,27,26,26,26,26,26],
 scavenger:[44,42,49,47,47,47,46,46,46,45],
 restaurant:[37,36,36,35,35,35,34,34,34,33,33,33,32,32,32,32,32,32,32,32],
 bench:[48],workshop:[48],health:[47],sentinel:[63],sawmill:[45],mason:[53],cistern:[93],"produce-store":[104]
};
const natural={
 hq:[204,130],scavenger:[230,179],restaurant:[309,165],bench:[208,176],workshop:[208,176],
 health:[208,164],sentinel:[140,198],sawmill:[208,184],mason:[187,198],cistern:[350,348],"produce-store":[350,242]
};
// The player is 46 world pixels tall. Permit a little door headroom without distorting aspect ratio.
const FRONT=47;
function size(id,level,w,h){
 const i=Math.max(0,Math.trunc(level)-1)||0,n=natural[id]||[200,170],ref=frontHeights[id]||[48];
 const scale=FRONT/ref[Math.min(ref.length-1,i)];
 return {w:(w||n[0])*scale,h:(h||n[1])*scale};
}
function bounds(f,level,w,h){
 if(!level)return {w:f.hw*2,h:f.hh*2,y:f.y-f.hh};
 const d=size(f.id,level,w,h);
 return {...d,y:f.y+f.hh+2-d.h};
}
function burst(x,y,halfWidth,strong,random=Math.random,reduced=false){
 const spread=Math.min(94,Math.max(9,halfWidth));
 const count=reduced?6:strong?27:18,particles=[];
 for(let i=0;i<count;i++){
  const grain=!reduced&&i>=count*.72,side=random()*2-1;
  particles.push({x:x+side*spread*.9,y:y+random()*7-4,vx:side*(12+random()*38),vy:-(12+random()*(grain?68:36)),
   r:grain?1+random()*2.1:5+random()*10,life:(.48+random()*.48)*(reduced?.68:1),age:0,grain,color:i%3});
 }
 return particles;
}
function tick(list,dt){
 for(const p of list)p.age+=dt;
 return list.filter(p=>p.age<p.life);
}
function draw(ctx,list){
 ctx.save();
 for(const p of list){
  const a=p.age,u=a/p.life,x=p.x+p.vx*a,y=p.y+p.vy*a+(p.grain?95:11)*a*a;
  const r=p.r*(p.grain?1:1+u*.9);
  ctx.globalAlpha=(p.grain?.85:.43)*(1-u)**1.6;
  ctx.fillStyle=(p.grain?["#755738","#a28257","#b09264"]:["#ba9d72","#d3b98c","#a68861"])[p.color];
  ctx.beginPath();ctx.ellipse(x,y,r,r*(p.grain?.73:.59),p.grain?a*5:0,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();
}
window.LastShelterFacilityVisuals=Object.freeze({bounds,burst,tick,draw,FRONT});
})();
