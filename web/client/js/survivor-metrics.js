/* Mesh-free art calibration for the Original player. Source measurements are
 * inferred standing anatomy (head/torso/boots), excluding tools and muzzle
 * effects. A family never changes scale between action keys. */
(()=>{
"use strict";
const standing=46,foot=5;
const sourceAnatomy=Object.freeze({
 idle:100,front:108,side:103,rear:107,east:101,diagonal:85,
 pistol:86,rifle:86,bow:87,axe:99,axeFallback:91,
 chop:100,build:73,trench:99,pair:105,pairFallback:96,
 teamFallback:96,legacyFallback:85
});
function size(family,fallback,enabled=true){
 const units=sourceAnatomy[family];
 return enabled&&units?standing/units:fallback;
}
// Scale an offset around the same world foot, not around the camera or the
// top edge of a frame. Keeps in-flight decoration at its calibrated grip/muzzle.
function offset(x,y,family,oldScale,enabled=true){
 const q=size(family,oldScale,enabled)/oldScale;
 return {x:x*q,y:foot+(y-foot)*q};
}
window.LastShelterSurvivorMetrics=Object.freeze({standing,foot,sourceAnatomy,size,offset});
})();
