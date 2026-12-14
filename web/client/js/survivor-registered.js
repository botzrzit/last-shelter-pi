/* Whole-body diagonal registration for the Pi player. Whole-body registration shared by game and visual QA. */
(()=>{
"use strict";
const width=144,height=140,ground=120,scale=.5,foot=5;
const path="assets/sprites/survivor-motion-registered.webp";
let motion;
function preload(){const cached=window.LastShelterAssetLoader?.image?.(path);if(cached?.complete&&cached.naturalWidth)return cached;if(!motion){motion=new Image();motion.decoding="async";motion.src=path;}return motion;}
function ready(){const a=preload();return a.complete&&a.naturalWidth===17*width&&a.naturalHeight===8*height;}
function draw(ctx,p,{row=3,gait="idle",phase=0,heading}={}){
 if(!Number.isFinite(p?.x)||!Number.isFinite(p?.y)||!ready())return false;
 const dir=Number.isInteger(heading)&&heading>=0&&heading<8?heading:([0,4,6,2][row]??2);
 const f=Math.floor((((Number.isFinite(phase)?phase:0)%1+1)%1)*8);
 const col=gait==="idle"?0:(gait==="run"?9:1)+f;
 ctx.save();ctx.translate(p.x,p.y+foot);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 ctx.drawImage(motion,col*width,dir*height,width,height,-width/2*scale,-ground*scale,width*scale,height*scale);
 ctx.restore();return true;
}
// Pairs are [ground of the supporting boot, anatomy reference]. Tools,
// swipes, hair tilt and crouching don't define the size of the character.
const records=Object.freeze({
 bow:[
  [[112,87],[112,87],[111,86],[112,86],[111,85]],
  [[112,86],[111,85],[112,86],[111,85],[112,86]],
  [[112,83],[111,82],[112,83],[112,82],[112,83]],
  [[112,84],[111,83],[112,84],[111,83],[111,84]],
  [[111,88],[112,88],[112,89],[112,89],[111,89]]
 ],
 axe:[
  [[144,99],[144,100],[144,101],[144,99],[142,98]],
  [[144,98],[144,98],[143,100],[144,99],[143,97]],
  [[144,98],[143,101],[144,101],[143,101],[143,98]],
  [[143,98],[142,96],[143,97],[143,99],[143,97]]
 ],
 chop:[[[120,96],[122,96],[123,97],[122,99],[121,99],[121,99],[122,99],[124,99]]],
 build:[
  [[80,73],[79,71],[80,72],[80,73],[80,72],[81,72],[78,71],[81,73],[79,72]],
  [[77,71],[75,70],[75,72],[81,73],[81,73],[81,73],[81,73],[83,73]],
  [[78,71],[77,73],[79,74],[79,74],[76,74],[77,74],[77,73],[77,74]]
 ],
 trench:[
  [[143,98],[142,97],[143,97],[143,98]],
  [[144,98],[143,101],[144,101],[144,98]],
  [[143,105],[143,105],[143,105],[143,106]],
  [[143,105],[143,105],[143,105],[143,106]]
 ]
});
function fit(key,row,col,ax,ay,s){
 const record=records[key]?.[row]?.[col];
 return record?{x:ax,y:record[0],s:46/record[1]}:{x:ax,y:ay,s};
}
window.LastShelterSurvivorRegistered=Object.freeze({draw,preload,ready,fit});
})();
