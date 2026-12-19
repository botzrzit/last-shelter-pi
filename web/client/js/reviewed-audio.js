/* Last Shelter Pi original game cue map, sound tiers and runtime decoding. */
(()=>{
"use strict";
const catalog={
 "eventFoundationPlace": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/025-1.mp3"
  ],
  "trim": 0.6752
 },
 "build": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/026-1.mp3"
  ],
  "trim": 1.0
 },
 "eventWallDown": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/027-1.mp3"
  ],
  "trim": 0.8586
 },
 "zombieWallImpact": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/028-1.mp3"
  ],
  "trim": 0.6816
 },
 "horde_far": {
  "group": "ambience",
  "loop": true,
  "files": [
   "reviewed-ls-dec19/001-1.mp3"
  ],
  "trim": 0.678
 },
 "eventCraft": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/022-1.mp3"
  ],
  "trim": 1.1552
 },
 "eventStorageClose": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/023-1.mp3"
  ],
  "trim": 0.7277
 },
 "bearGrowl": {
  "group": "voices",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/045-1.mp3"
  ],
  "trim": 1.0
 },
 "deerSnort": {
  "group": "voices",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/046-1.mp3"
  ],
  "trim": 1.0
 },
 "harvest": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/019-1.mp3"
  ],
  "trim": 1.4125
 },
 "farmSow": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/020-1.mp3"
  ],
  "trim": 5.6234
 },
 "farmTill": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/021-1.mp3"
  ],
  "trim": 1.4125
 },
 "eventLeader": {
  "group": "voices",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/029-1.mp3"
  ],
  "trim": 0.6995
 },
 "zombieDeathVoice": {
  "group": "voices",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/030-1.mp3"
  ],
  "trim": 0.7144
 },
 "zombieHit": {
  "group": "voices",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/031-1.mp3"
  ],
  "trim": 1.0
 },
 "zombieAttack": {
  "group": "voices",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/032-1.mp3"
  ],
  "trim": 1.1682
 },
 "zombieGrowl": {
  "group": "voices",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/033-1.mp3"
  ],
  "trim": 1.0
 },
 "zombieAlert": {
  "group": "voices",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/102-1.mp3"
  ],
  "trim": 0.7296
 },
 "campaignVehicleIdle": {
  "group": "vehicle",
  "loop": true,
  "files": [
   "reviewed-ls-dec19/004-2.mp3"
  ],
  "trim": 1.8008
 },
 "campaignVehicleImpact": {
  "group": "vehicle",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/013-1.mp3"
  ],
  "trim": 1.2514
 },
 "campaignGravel": {
  "group": "vehicle",
  "loop": true,
  "files": [
   "reviewed-ls-dec19/014-1.mp3"
  ],
  "trim": 1.9254
 },
 "campaignIgnitionFail": {
  "group": "vehicle",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/015-1.mp3"
  ],
  "trim": 1.4125
 },
 "campaignIgnition": {
  "group": "vehicle",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/098-1.mp3"
  ],
  "trim": 1.0
 },
 "campaignVehicleDoorClose": {
  "group": "vehicle",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/017-1.mp3"
  ],
  "trim": 0.7801
 },
 "stoneImpact": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/034-1.mp3"
  ],
  "trim": 5.6234
 },
 "eventEmpty": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/035-1.mp3"
  ],
  "trim": 1.0
 },
 "rifle": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/037-1.mp3"
  ],
  "trim": 0.7923
 },
 "pistol": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/038-1.mp3"
  ],
  "trim": 1.0
 },
 "bow": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/039-1.mp3"
  ],
  "trim": 2.679
 },
 "eventBowDraw": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/040-1.mp3"
  ],
  "trim": 5.6234
 },
 "eventLocked": {
  "group": "ui",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/009-1.mp3"
  ],
  "trim": 1.4125
 },
 "eventLevelUp": {
  "group": "ui",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/010-1.mp3"
  ],
  "trim": 1.3948
 },
 "mission": {
  "group": "ui",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/011-1.mp3"
  ],
  "trim": 1.0
 },
 "eventMissionStart": {
  "group": "ui",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/012-1.mp3"
  ],
  "trim": 3.2722
 },
 "eventSurvived": {
  "group": "ui",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/099-1.mp3"
  ],
  "trim": 1.0001
 },
 "eventMedkitOpen": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/018-1.mp3"
  ],
  "trim": 1.4125
 },
 "inventoryFull": {
  "group": "ui",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/047-1.mp3"
  ],
  "trim": 1.4125
 },
 "survivorFall": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/049-1.mp3"
  ],
  "trim": 1.4125
 },
 "survivorRecovery": {
  "group": "sfx",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/050-1.mp3"
  ],
  "trim": 1.4125
 },
 "run_dirt": {
  "group": "steps",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/052-1.mp3"
  ],
  "trim": 0.7453
 },
 "step_water": {
  "group": "steps",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/053-1.mp3"
  ],
  "trim": 1.2775
 },
 "step_mud": {
  "group": "steps",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/054-1.mp3"
  ],
  "trim": 1.4125
 },
 "step_wood": {
  "group": "steps",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/055-1.mp3"
  ],
  "trim": 0.9923
 },
 "step_hard": {
  "group": "steps",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/056-1.mp3"
  ],
  "trim": 1.0
 },
 "step_grass": {
  "group": "steps",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/057-1.mp3"
  ],
  "trim": 2.9811
 },
 "step_dirt": {
  "group": "steps",
  "loop": false,
  "files": [
   "reviewed-ls-dec19/103-1.mp3"
  ],
  "trim": 2.5373
 }
};
const offsets={"reviewed-ls-dec19/025-1.mp3":[21,25389],"reviewed-ls-dec19/026-1.mp3":[25410,25389],"reviewed-ls-dec19/027-1.mp3":[50799,25389],"reviewed-ls-dec19/028-1.mp3":[76188,25389],"reviewed-ls-dec19/001-1.mp3":[101577,82989],"reviewed-ls-dec19/022-1.mp3":[184566,25389],"reviewed-ls-dec19/023-1.mp3":[209955,25389],"reviewed-ls-dec19/045-1.mp3":[235344,25389],"reviewed-ls-dec19/046-1.mp3":[260733,25389],"reviewed-ls-dec19/019-1.mp3":[286122,25389],"reviewed-ls-dec19/020-1.mp3":[311511,25389],"reviewed-ls-dec19/021-1.mp3":[336900,25389],"reviewed-ls-dec19/029-1.mp3":[362289,25389],"reviewed-ls-dec19/030-1.mp3":[387678,25389],"reviewed-ls-dec19/031-1.mp3":[413067,25389],"reviewed-ls-dec19/032-1.mp3":[438456,25389],"reviewed-ls-dec19/033-1.mp3":[463845,25389],"reviewed-ls-dec19/102-1.mp3":[489234,25389],"reviewed-ls-dec19/004-2.mp3":[514623,107181],"reviewed-ls-dec19/013-1.mp3":[621804,25389],"reviewed-ls-dec19/014-1.mp3":[647193,25389],"reviewed-ls-dec19/015-1.mp3":[672582,25389],"reviewed-ls-dec19/098-1.mp3":[697971,25389],"reviewed-ls-dec19/017-1.mp3":[723360,25389],"reviewed-ls-dec19/034-1.mp3":[748749,25389],"reviewed-ls-dec19/035-1.mp3":[774138,25389],"reviewed-ls-dec19/037-1.mp3":[799527,25389],"reviewed-ls-dec19/038-1.mp3":[824916,25389],"reviewed-ls-dec19/039-1.mp3":[850305,25389],"reviewed-ls-dec19/040-1.mp3":[875694,25389],"reviewed-ls-dec19/009-1.mp3":[901083,25389],"reviewed-ls-dec19/010-1.mp3":[926472,25389],"reviewed-ls-dec19/011-1.mp3":[951861,25389],"reviewed-ls-dec19/012-1.mp3":[977250,25389],"reviewed-ls-dec19/099-1.mp3":[1002639,25389],"reviewed-ls-dec19/018-1.mp3":[1028028,25389],"reviewed-ls-dec19/047-1.mp3":[1053417,25389],"reviewed-ls-dec19/049-1.mp3":[1078806,25389],"reviewed-ls-dec19/050-1.mp3":[1104195,25389],"reviewed-ls-dec19/052-1.mp3":[1129584,25389],"reviewed-ls-dec19/053-1.mp3":[1154973,25389],"reviewed-ls-dec19/054-1.mp3":[1180362,25389],"reviewed-ls-dec19/055-1.mp3":[1205751,25389],"reviewed-ls-dec19/056-1.mp3":[1231140,25389],"reviewed-ls-dec19/057-1.mp3":[1256529,25389],"reviewed-ls-dec19/103-1.mp3":[1281918,25389]};
let bank;
function read(cueFile){
 const span=offsets[cueFile];
 if(!span)return Promise.reject(new Error("Unavailable game cue"));
 if(!bank)bank=fetch("assets/ls-audio-runtime-v171.dat").then(r=>{
  if(!r.ok)throw new Error("Last Shelter audio bank is unavailable");
  return r.arrayBuffer();
 }).catch(error=>{bank=null;throw error;});
 return bank.then(bytes=>{
  const [from,len]=span;
  if(bytes.byteLength<from+len)throw new Error("Incomplete Last Shelter game audio bank");
  return bytes.slice(from,from+len);
 });
}
window.LastShelterReviewedAudio=Object.freeze(catalog);
window.LastShelterReviewedAudioBytes=read;
})();
