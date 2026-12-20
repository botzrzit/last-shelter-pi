import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import vm from "node:vm";
const read = (name) => fs.readFileSync(new URL("../web/client/" + name, import.meta.url), "utf8");
const loaderVersion = Number(read("js/pi-assets-loader.js").match(/cacheRelease=(\d+)/)[1]);
const v = Number(read("js/game.js").match(/const BUILD_REV="(\d+)"/)[1]);
test("the real Pi login gate loads the new game only once a legal current Pi identity and new assets are ready", async () => {
  const loads = [];
  const signals = new Map();
  const state = {gate:{hidden:false}, shell:{hidden:true,inert:true}, action:{addEventListener(){}}, status:{}, btn:{focus(){this.focused=true;}}};
  const identity = {authenticated:true, accountRef:"pi_"+"1".repeat(48), username:"test-player"};
  const win = {addEventListener:(name,fn)=>signals.set(name,fn), LastShelterLegal:{mount:()=>true,ready:()=>true}, LastShelterAssetLoader:{ready:false}};
  const document = {
    getElementById: id => ({piLoginGate:state.gate,app:state.shell,piLoginContinue:state.action,piLoginStatus:state.status,continueBtn:state.btn})[id],
    addEventListener(){}, createElement: () => ({remove(){}}),
    head:{append: s => {loads.push(s.src); setImmediate(()=>s.onload());}}
  };
  let verified = false;
  const fetch = async path => {
    assert(path.startsWith("/api/shelter-save/pi/"));
    const data = path.endsWith("/config") ? {loginEnabled:true,network:"mainnet",sdkSandbox:false} : verified ? identity : null;
    return new Response(data?JSON.stringify(data):null,{status:data?200:401,headers:{"Content-Type":"application/json"}});
  };
  // Simulate a real pre-existing session becoming ready while the files are loading.
  verified = true;
  vm.runInNewContext(read("js/pi-login-gate.js"), {document,window:win,fetch,AbortSignal,Promise,setTimeout,clearTimeout});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(win.LastShelterPiLogin.isVerified(), true);
  assert.equal(state.gate.hidden,false);
  assert.deepEqual(loads,[]);
  win.LastShelterAssetLoader.ready=true;
  signals.get("shelterassetsready")();
  for(let i=0;i<16;i++) await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(loads,["js/cloud-save.js?v=130","js/shelter-leaderboard.js?v=113","js/pi-checkout.js?v=130","js/game.js?v="+v,"js/first-run-guide.js?v=3"]);
  assert.deepEqual([state.shell.hidden,state.shell.inert,state.gate.hidden,state.btn.focused],[false,false,true,true]);
});
test("both entry pages reference synchronized assets and use the current asset store", () => {
  const entry = read("index.html");
  const home=fs.readFileSync(new URL("../index.html", import.meta.url),"utf8");
  assert.equal(home.replace('<base href="./web/client/">','<base href="/">'),entry);
  assert.match(entry,/remote-roamers\.js/);
  assert.match(entry,/vehicle-lab\.js/);
  assert.match(entry,/place-art\.js/);
  assert.match(entry,new RegExp("pi-login-gate\\.js\\?v="+loaderVersion));
  assert.match(read("js/pi-asset-store.js"),new RegExp("version="+loaderVersion+"\\b"));
  assert.match(read("pi-static-cache.js"),new RegExp("pi-asset-store\\.js\\?v="+loaderVersion));
  for(const f of JSON.parse(read("assets/pi-entry-files-v"+loaderVersion+".json"))) assert(fs.existsSync(new URL("../web/client/"+f.split("?")[0],import.meta.url)),f);
});
