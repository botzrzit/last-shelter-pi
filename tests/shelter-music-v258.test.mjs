import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {test} from 'node:test';
const root=new URL('../web/client/',import.meta.url);
const source=f=>fs.readFileSync(new URL(f,root));
const flush=async()=>{for(let i=0;i<10;i++)await new Promise(r=>setImmediate(r));};
const track='assets/soundscape-v124/music_safe-1.wav';
function setup({suspended=false,mix={}}={}){
 const requests=[],starts=[],stops=[],gains=[],local={lastShelterSoundMixV1:JSON.stringify(mix)};
 const param=(v=0)=>({value:v,cancelAndHoldAtTime(){},cancelScheduledValues(){},setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v}});
 let allowResume;const resumed=new Promise(resolve=>{allowResume=resolve;});
 const audio={state:suspended?'suspended':'running',currentTime:0,destination:{},
  resume(){return suspended?resumed:Promise.resolve()},
  createGain(){const g={gain:param(),connect(){},disconnect(){}};gains.push(g);return g;},
  decodeAudioData(b){return Promise.resolve({duration:30,bytes:b.byteLength})},
  createBufferSource(){const src={playbackRate:param(1),connect(){},disconnect(){},start(){starts.push({bytes:this.buffer.bytes,loop:this.loop})},stop(){stops.push(this.buffer.bytes)}};return src;}
 };
 const window={localStorage:{getItem:k=>local[k],setItem:(k,v)=>local[k]=v}};
 const context=vm.createContext({window,document:{body:{dataset:{originalAudit:'2'}}},performance:{now:()=>0},Response,fetch:async url=>{requests.push(url);return new Response(source(url));}});
 for(const f of ['js/soundscape-catalog.js','js/soundscape-director.js','js/game-audio.js'])vm.runInContext(source(f).toString(),context);
 return {m:window.LastShelterGameAudio,audio,requests,starts,stops,gains,local,unlock(){audio.state='running';allowResume();}};
}
test('approved shelter music plays in actual audited Mainnet gameplay and retains natural ambient plan',async()=>{
 const {m,audio,requests,starts,stops}=setup();
 m.attach(audio,{uiOnly:true});m.scene({zone:'shelter',campfire:true});await flush();
 assert(requests.includes(track));
 assert(requests.includes('assets/soundscape-v124/fire-1.wav'));
 assert(starts.some(s=>s.loop&&s.bytes===source(track).length));
 m.scene({zone:'forest',night:false});await flush();
 assert(stops.includes(source(track).length));
 assert(requests.includes('assets/soundscape-v124/birds-1.wav'));
});
test('home menu cue requested while suspended starts only after audio actually resumes',async()=>{
 const e=setup({suspended:true});
 e.m.menu(true);
 e.m.attach(e.audio,{uiOnly:true});e.m.menu(true);
 await flush();assert(!e.requests.includes(track));assert.equal(e.starts.length,0);
 e.unlock();await flush();
 assert(e.requests.includes(track));
 assert.equal(e.starts.filter(s=>s.bytes===source(track).length).length,1);
 e.m.menu(true);await flush();assert.equal(e.starts.filter(s=>s.bytes===source(track).length).length,1);
});
test('leaving home, muting, and saved zero music volume remain respected',async()=>{
 const e=setup({suspended:true,mix:{music:0,master:.5}});
 e.m.menu(true);e.m.attach(e.audio,{uiOnly:true});e.m.menu(false);
 e.unlock();await flush();assert(!e.requests.includes(track));
 e.m.setMuted(true);e.m.menu(true);await flush();assert(!e.requests.includes(track));
 e.m.setMuted(false);e.m.menu(true);await flush();
 assert(e.requests.includes(track));assert.equal(e.m.snapshot().music,0);assert.equal(e.m.snapshot().master,.5);
 // Director's music bus is indexed after master and the ambience bus.
 assert.equal(e.gains[2].gain.value,0);
 assert.equal(JSON.parse(e.local.lastShelterSoundMixV1).music,0);
 e.m.setMuted(true);await flush();assert(e.stops.includes(source(track).length));
});
test('real entry wires main-menu music to trusted gestures and shelter interiors, never autoplaying unconditionally',()=>{
 const game=source('js/game.js').toString();
 assert.match(game,/if\(!event\.isTrusted\|\|!sound\)return;[\s\S]*?if\(homeMusicReady\(\)&&audio\?\.state!=="running"\)unlockSound\(true\)/);
 assert.match(game,/if\(id==="home"&&sound\)window\.LastShelterGameAudio\?\.menu\?\.\(true\)/);
 assert.match(game,/g\.homeRoom\?\.plan\?\.source==="shelter"\|\|inShelterLootZone/);
 const manifest=JSON.parse(source('assets/pi-entry-files-v258.json'));
 assert(manifest.includes(track));assert(manifest.includes('js/game-audio.js?v=258'));
});
