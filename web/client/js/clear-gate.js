/* Original playtest: the entrance stays clear; the trench remains a separate defense. */
(()=>{
"use strict";
function preparation(current,total){
 if(current==null||!Number.isInteger(current.step)||current.step<2||current.step>=total)return current;
 return {...current,step:total,trenchDone:5};
}
function inPassage(gate,object){
 if(!gate||!object||![gate.x,gate.y,gate.hw,object.x,object.y].every(Number.isFinite))return false;
 const hw=Number.isFinite(object.hw)?object.hw:18,hh=Number.isFinite(object.hh)?object.hh:8;
 return Math.abs(object.x-gate.x)<Math.max(76,gate.hw-10)+hw&&object.y+hh>gate.y-54&&object.y-hh<gate.y+236;
}
window.LastShelterClearGate=Object.freeze({preparation,inPassage});
})();
