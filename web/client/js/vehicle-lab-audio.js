/* Trimmed and mixed field recordings: selected ignition, 4WD diesel idle/load, one steel door close. */
(function(root){
 "use strict";
 const folder="assets/vehicle-trial/sound/";
 const files={idle:"pickup-idle-recorded.wav",load:"pickup-throttle-recorded.wav",door:"door-slam.wav",start:"pickup-ignition-selected.wav"};
 const bytes=new Map(), clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:0));
 function read(f){
  if(!bytes.has(f))bytes.set(f,fetch(folder+f).then(r=>{
   if(!r.ok)throw new Error("Vehicle audio unavailable");return r.arrayBuffer();
  }).catch(e=>{bytes.delete(f);throw e;}));
  return bytes.get(f);
 }
 function create({volume=.85,reviewed=null}={}){
  const selection={...files}, trims={};
  for(const [key,id] of [["idle","campaignVehicleIdle"],["door","campaignVehicleDoorClose"],["start","campaignIgnition"]]){
   const selected=reviewed?.[id]?.files[0];
   if(selected){selection[key]=selected;trims[key]=reviewed[id].trim??1;}
  }
  let c=null,main,engineBus,clips,dead=false,wanted=false,rpm=0,level=clamp(volume),last=-Infinity,lastDoor=-Infinity,lastStart=-Infinity;
  const motors=new Map(),shots=new Set();
  function approach(p,v,seconds,at=c.currentTime){
   p.cancelScheduledValues(at);p.setTargetAtTime(v,at,seconds);
  }
  function init(){
   if(c)return true;
   const Clock=root.AudioContext||root.webkitAudioContext;if(!Clock)return false;
   try{
    c=new Clock();main=c.createGain();main.gain.value=level;
    engineBus=c.createGain();engineBus.gain.value=1;engineBus.connect(main);main.connect(c.destination);
    return true;
   }catch(_){return false;}
  }
  function cook(){
   return clips??=Promise.all(Object.keys(files).map(async key=>{
    try{
     let trim=trims[key]??1;
     const selected=selection[key];
     const pending=selected===files[key]?read(selected):window.LastShelterReviewedAudioBytes(selected);
     const b=await pending.catch(()=>{trim=1;return read(files[key]);});if(dead)return;
     const sample=await c.decodeAudioData(b.slice(0));if(dead)return;
     if(key==="door"||key==="start"){motors.set(key,{sample,trim});return;}
     const gain=c.createGain();gain.gain.value=0;gain.connect(engineBus);
     motors.set(key,{sample,gain,trim,source:null});if(wanted)shape(true);
    }catch(_){/* optional sounds never block playing the test */}
   }));
  }
  function unlock(){
   if(dead||!init())return Promise.resolve(false);
   const resume=c.state==="running"?Promise.resolve():c.resume();
   const covered=cook();
   return Promise.all([resume,covered]).then(()=>{if(wanted)shape(true);return c.state==="running";}).catch(()=>false);
  }
  function track(v){
   if(v.source)return;
   const src=c.createBufferSource();src.buffer=v.sample;src.loop=true;src.connect(v.gain);
   v.source=src;src.onended=()=>{if(v.source===src)v.source=null;};src.start();
  }
  function shape(force=false){
   if(!wanted||!c||c.state!=="running"||dead)return;
   const now=c.currentTime;if(!force&&now-last<.034)return;last=now;
   const x=rpm, blend=clamp((x-.08)/.67), id=motors.get("idle"), power=motors.get("load");
   if(id){track(id);approach(id.source.playbackRate,.92+.46*x,.105);approach(id.gain.gain,(power?.gain?(.64-.62*blend):.76)*id.trim,.13);}
   if(power){track(power);approach(power.source.playbackRate,.78+.42*x,.100);approach(power.gain.gain,id?.gain?(.015+.89*blend):(.54+.32*x),.13);}
  }
  function stopMotor(){
   if(!c)return;
   for(const q of motors.values())if(q.source){
    const src=q.source;q.source=null;const now=c.currentTime;
    approach(q.gain.gain,0,.031,now);try{src.stop(now+.16);}catch(_){}
   }
   last=-Infinity;
  }
  function engine(speed,running=true){
   const next=Boolean(running);rpm=clamp(Math.abs(speed));
   if(!next){if(wanted){wanted=false;stopMotor();}return;}
   const first=!wanted;wanted=true;shape(first);
  }
  function event(name){
   if((name!=="door-close"&&name!=="ignition")||dead||!c||c.state!=="running")return false;
   const door=name==="door-close",loc=motors.get(door?"door":"start"),now=c.currentTime;
   if(!loc?.sample||now-(door?lastDoor:lastStart)<(door?.22:1.0))return false;
   if(door)lastDoor=now;else lastStart=now;
   const src=c.createBufferSource(), gain=c.createGain();
   gain.gain.value=(door?.94:.98)*loc.trim;src.buffer=loc.sample;src.connect(gain);gain.connect(main);
   if(door){
    // A brief dip preserves the sharp door accent if the engine is still fading.
    engineBus.gain.cancelScheduledValues(now);engineBus.gain.setTargetAtTime(.36,now,.006);
    engineBus.gain.setTargetAtTime(1,now+.105,.055);
   }
   shots.add(src);src.onended=()=>shots.delete(src);src.start(now);return true;
  }
  function stop(){
   wanted=false;stopMotor();
   for(const s of shots)try{s.stop();}catch(_){}
   shots.clear();lastDoor=lastStart=-Infinity;
  }
  function destroy(){
   stop();dead=true;return c?Promise.resolve(c.close?.()).catch(()=>{}):Promise.resolve();
  }
  function setVolume(n){level=clamp(n);if(c&&main)approach(main.gain,level,.04);}
  return Object.freeze({unlock,engine,event,stop,destroy,setVolume});
 }
 root.VehicleLabAudio=Object.freeze({create});
})(typeof window==="object"?window:globalThis);
