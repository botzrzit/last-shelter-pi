/* Earned game currency only; unrelated to Pi. */
(()=>{
"use strict";
const START=120,MAX=99999;
const read=value=>Number.isFinite(value)?Math.min(MAX,Math.max(0,Math.trunc(value))):START;
const reward=(reason,night=1)=>reason==="night"?12+2*Math.max(1,Math.min(20,Math.trunc(night)||1)):reason==="explore"?5:reason==="kill"?2:0;
function rushCost(j){
 if(!j||j.walk||!j.target||!["wall","repair","reinforce",undefined].includes(j.target.kind))return 0;
 const remaining=j.duration-j.time;
 return Number.isFinite(remaining)&&remaining>0?Math.max(2,Math.ceil(remaining*.8)):0;
}
window.LastShelterCoins=Object.freeze({read,reward,rushCost,START,MAX});
})();
