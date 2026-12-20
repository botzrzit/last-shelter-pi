/* Original 2 wildlife one-shots. All variants are custom ElevenLabs generations. */
(()=>{
"use strict";
if(document.body?.dataset.originalAudit!=="2")return;
const specs=Object.freeze({
 wolfHowl: ["wolf-howl",[1,2,3,4],.79,950],
 wolfGrowl:["wolf-growl",[1,2,3,4],.91,500],
 wolfAttack:["wolf-attack",[2,3,4],.9,390],
 wolfInjury:["wolf-injury",[1,2,3,4],.83,410],
 crowCall:["crow-call",[1,2,3,4],.425,650],
 crowWing:["crow-wing",[1,2,3,4],.40,430],
 deerAlarm:["deer-alarm",[1,2,3,4],.76,430]
});
const levels=id=>specs[id];
const catalog=Object.freeze(Object.fromEntries(Object.entries(specs).map(([id,[base,variants,trim]])=>
 [id,Object.freeze({group:"sfx",loop:false,trim,files:Object.freeze(variants.map(i=>"wildlife-v227/"+base+"-"+i+".mp3"))})])));
let getListener=()=>null;
function listen(fn){if(typeof fn==="function")getListener=fn;}
function play(id,position){
 if(!Object.prototype.hasOwnProperty.call(specs,id))return false;
 const listener=getListener(),range=levels(id)[3];
 if(!listener||![position?.x,position?.y,listener.x,listener.y].every(Number.isFinite))return false;
 const dx=position.x-listener.x,dy=position.y-listener.y,d=Math.hypot(dx,dy);
 if(d>=range)return false;
 // Keep the near cue audible at takeoff and fade progressively toward its horizon.
 const distance=Math.max(0,d-65), hearing=Math.max(1,range-65);
 return window.LastShelterGameAudio?.play(id,{gain:Number.isFinite(position.gain)?Math.max(0,Math.min(1,position.gain)):1,distance,range:hearing,pan:Math.max(-.72,Math.min(.72,dx/(range*.65))),maxDelay:.42})??false;
}
window.LastShelterWildlifeCatalog=catalog;
window.LastShelterWildlifeAudio=Object.freeze({listen,play});
})();
