/* Full-body movement sprites and a synchronized two-person first-aid action. */
(()=>{
"use strict";
const SW=120,SH=124,SCALE=.52,AX=60,AY=110;
const source="assets/sprites/survivor-v121.webp";
const portrait="assets/crew/survivor-portrait-v121.webp";
const PAIR_W=176,PAIR_H=124,MEDIC_X=57,PATIENT_X=111;
const pairPath="assets/crew/neda-patient-v121.webp";
const pairDistance=(PATIENT_X-MEDIC_X)*SCALE,pairLength=1.44;
let hero,pair,classicPair;
const CLASSIC_PAIR_W=220,CLASSIC_PAIR_H=160,CLASSIC_PAIR_Y=143,CLASSIC_PAIR_SCALE=.44;
const classicPairPath="assets/crew/neda-classic-pair.webp";
function load(path){const warmed=window.LastShelterAssetLoader?.image(path);if(warmed?.complete&&warmed.naturalWidth)return warmed;const a=new Image();a.decoding="async";a.src=path;return a;}
function preload(){hero??=load(source);return hero;}
function preloadPair(){classicPair??=load(classicPairPath);pair??=load(pairPath);return pair;}
function loaded(img,w,h){return !!img.complete&&img.naturalWidth===w&&img.naturalHeight===h;}
const ready=()=>loaded(preload(),SW*4,SH*9);
const classicPairReady=()=>{preloadPair();return loaded(classicPair,CLASSIC_PAIR_W*4,CLASSIC_PAIR_H);};
const pairReady=()=>classicPairReady()||loaded(preloadPair(),PAIR_W*4,PAIR_H);
const orientation=[2,3,1,0]; // existing world indices East, West, North, South
function frame(row,gait,fi){
 const heading=orientation[row]??0;
 const a=gait==="run"?5:gait==="walk"?1:0;
 if(!a)return [0,heading];
 return [a+heading,Math.max(0,Math.min(3,Math.floor((Number.isFinite(fi)?fi:0)/2)))];
}
function draw(ctx,p,{row,gait="idle",frameIndex=0,normalized=false}={}){
 if(!ctx?.drawImage||![p?.x,p?.y].every(Number.isFinite)||!ready())return false;
 const [r,c]=frame(row,gait,frameIndex);
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 const s=window.LastShelterSurvivorMetrics?.size("teamFallback",SCALE,normalized)??SCALE;
 ctx.drawImage(hero,c*SW,r*SH,SW,SH,p.x-AX*s,p.y+5-AY*s,SW*s,SH*s);
 ctx.restore();return true;
}
function fits(medic,player){
 if(![medic?.x,medic?.y,player?.x,player?.y].every(Number.isFinite))return false;
 return Math.abs(Math.abs(player.x-medic.x)-pairDistance)<=2.25&&Math.abs(player.y-medic.y)<=2.25;
}
function pairFrame(elapsed){return elapsed<.24?0:elapsed<.57?1:elapsed<1.01?2:3;}
function drawPair(ctx,medic,player,elapsed,normalized=false){
 if(!ctx?.drawImage||!Number.isFinite(elapsed)||elapsed<0||elapsed>=pairLength||!fits(medic,player)||!pairReady())return false;
 const c=pairFrame(elapsed),sign=player.x>medic.x?1:-1;
 const middle=(MEDIC_X+PATIENT_X)/2;
 ctx.save();
 ctx.translate((medic.x+player.x)/2,(medic.y+player.y)/2);
 if(sign<0)ctx.scale(-1,1);
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
 const classicS=window.LastShelterSurvivorMetrics?.size("pair",CLASSIC_PAIR_SCALE,normalized)??CLASSIC_PAIR_SCALE;
 const backupS=window.LastShelterSurvivorMetrics?.size("pairFallback",SCALE,normalized)??SCALE;
 if(classicPairReady())ctx.drawImage(classicPair,c*CLASSIC_PAIR_W,0,CLASSIC_PAIR_W,CLASSIC_PAIR_H,
  -CLASSIC_PAIR_W/2*classicS,5-CLASSIC_PAIR_Y*classicS,
  CLASSIC_PAIR_W*classicS,CLASSIC_PAIR_H*classicS);
 else ctx.drawImage(pair,c*PAIR_W,0,PAIR_W,PAIR_H,-middle*backupS,5-AY*backupS,PAIR_W*backupS,PAIR_H*backupS);
 ctx.restore();return true;
}
window.LastShelterSurvivorTeamArt=Object.freeze({preload,ready,draw,frame,portrait,source,preloadPair,pairReady,drawPair,fits,pairFrame,pairDistance,pairLength});
})();
