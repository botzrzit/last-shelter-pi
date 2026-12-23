(()=>{
"use strict";
const $=id=>document.getElementById(id),gate=$("piLoginGate");
if(!gate)return;
const action=$("piLoginContinue"),out=$("piLoginStatus"),shell=$("app"),alternate=$("piLoginFirstRetry");
const loginFirstKey="last-shelter-pi-login-first";
function loginFirst(){try{return sessionStorage.getItem(loginFirstKey)==="1";}catch{return false;}}
const holdFiles=loginFirst();
const root="/api/shelter-save/pi",sdkSource="https://sdk.minepi.com/pi-sdk.js";
const accountFormat=/^pi_[a-f0-9]{48,64}$/;
let active=null,inProgress=false,sdkLoad=null,config=null,readyPi=null,started=false,loaded=false,loading=false;
const messages={
 ready:"Tap Continue with Pi to sign in.",
 connection:"The sign-in server couldn’t be reached. Tap Continue with Pi to reconnect.",
 session:"Pi responded, but the game couldn’t confirm your session. Try signing in again.",
 storage:"Your Pi account was verified, but the browser couldn’t keep the session. Open the game in Pi Browser and try again.",
 loading:"Connecting to Pi…",
 waiting:"Approve sign-in in Pi Browser.",
 browser:"Open the game in Pi Browser, then try signing in.",
 consent:"Sign-in didn’t finish. Tap Continue with Pi to try again.",
 piDenied:"Pi sign-in was cancelled or denied. Tap Continue with Pi to try again. (PI-01)",
 piTimeout:"Pi Browser didn’t reply in time. Return to the game and try again. (PI-02)",
 piRejected:"Pi Browser couldn’t authorize this game. Tap Continue with Pi to try again. (PI-03)",
 piNoToken:"Pi Browser replied without a sign-in token. Tap Continue with Pi to try again. (PI-04)",
 piBridge:"PiNet did not offer this sign-in method in the current view. (PI-05)",
 piConsentService:"Pi Browser could not check or save sign-in consent. (PI-06)",
 piIdentityService:"Pi Browser could not confirm your Pi identity. (PI-07)",
 unavailable:"Pi sign-in is unavailable at this address.",
 loadingAssets:"Signed in. The shelter will open when the game files are ready.",
 loadingWorld:"Signed in. Checking your saved progress…",
 legal:"Review the terms and privacy notice before playing.",
 restarting:"Your Pi session ended. Refresh to sign in again."
};
function status(key){
 const fallback=messages[key]||messages.consent;
 if(window.LastShelterPiLocale)window.LastShelterPiLocale.status(key,fallback);
 else out.textContent=fallback;
 if(alternate){
  alternate.hidden=!(holdFiles&&key==="ready")&&!["piTimeout","piRejected","piNoToken","piBridge","piConsentService","piIdentityService"].includes(key);
  alternate.textContent=holdFiles?"Resume normal loading":"Try sign-in before loading files";
 }
}
alternate?.addEventListener("click",()=>{
 if(inProgress||started)return;
 try{
  if(holdFiles)sessionStorage.removeItem(loginFirstKey);
  else sessionStorage.setItem(loginFirstKey,"1");
  location.reload();
 }catch{out.textContent="This browser could not switch the loading test."; }
});
function deadline(promise,ms){
 return new Promise((resolve,reject)=>{
  const t=setTimeout(()=>reject(Object.assign(Error("timeout"),{shelterDeadline:true})),ms);
  Promise.resolve(promise).then(v=>{clearTimeout(t);resolve(v);},e=>{clearTimeout(t);reject(e);});
 });
}
async function call(path,options={}){
 const response=await fetch(root+path,{credentials:"same-origin",mode:"same-origin",cache:"no-store",redirect:"error",
  signal:AbortSignal.timeout(path==="/session"&&options.method==="POST"?25000:12000),...options});
 if(response.status===401)return null;
 if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))throw Error("backend");
 return response.json();
}
function script(url){
 return new Promise((resolve,reject)=>{
  const el=document.createElement("script");el.src=url;el.async=false;el.referrerPolicy="no-referrer";
  let timer;
  const finish=(err)=>{clearTimeout(timer);el.onload=null;el.onerror=null;if(err){el.remove();reject(err)}else resolve()};
  el.onload=()=>finish();el.onerror=()=>finish(Error("script"));
  timer=setTimeout(()=>finish(Error("script")),12500);document.head.append(el);
 });
}
function sdk(){
 if(!sdkLoad)sdkLoad=(async()=>{
  if(!window.Pi)await script(sdkSource);
  if(typeof window.Pi?.authenticate!=="function"||typeof window.Pi?.init!=="function")throw Error("browser");
  window.Pi.init({version:"2.0",sandbox:config?.sdkSandbox===true});
  return readyPi=window.Pi;
 })().catch(error=>{sdkLoad=null;throw error});
 return sdkLoad;
}
async function openGame(account){
 if(started)return;
 if(account?.authenticated!==true||!accountFormat.test(account.accountRef))throw Error("identity");
 started=true;active=Object.freeze({accountRef:account.accountRef,username:account.username});
 if(holdFiles){
  try{sessionStorage.removeItem(loginFirstKey);}catch{}
  void window.LastShelterAssetLoader?.start();
 }
 if(window.LastShelterLegal&&!window.LastShelterLegal.mount()){
  status("legal");return;
 }
 await loadGame();
}
async function loadGame(){
 if(!active||loaded||loading||window.LastShelterLegal&&!window.LastShelterLegal.ready())return;
 if(!window.LastShelterAssetLoader?.ready){status("loadingAssets");return;}
 loading=true;status("loadingWorld");
 // No game scripts (or reads of a player's local save) run before verification.
 try{
  await script("js/cloud-save.js?v=130");
  await deadline(window.LastShelterCloudSave?.ready||Promise.resolve(),13000).catch(()=>{});
  if(window.LastShelterCloudSave?.restoring)return;
  await script("js/shelter-leaderboard.js?v=113");
  await script("js/pi-checkout.js?v=130");
  await script("js/game.js?v=258");
  await script("js/first-run-guide.js?v=3");
 }catch(e){lock();return;}
 loaded=true;shell.hidden=false;shell.inert=false;gate.hidden=true;
 $("continueBtn")?.focus();
}
function lock(){
 if(!started)return;
 active=null;shell.hidden=true;shell.inert=true;gate.hidden=false;
 status("restarting");action.hidden=false;action.disabled=false;
}
window.LastShelterPiLogin=Object.freeze({get identity(){return active;},isVerified:()=>!!active,getSDK:sdk,lock});
function configReady(){return config?.loginEnabled===true&&config.network==="mainnet"&&config.sdkSandbox===false}
async function prepare(){
 if(inProgress||started)return;
 inProgress=true;action.disabled=true;status("loading");
 try{
  config=await call("/config");
  if(!configReady()){status("unavailable");return;}
  const current=await call("/session");
  if(current?.authenticated===true){await openGame(current);return;}
  try{await sdk();}catch{status("browser");return;}
  status("ready");
 }catch{status("connection");}
 finally{inProgress=false;action.disabled=false;}
}
async function requestLogin(){
 if(started){if(!active)location.reload();else if(!loaded&&window.LastShelterLegal&&!window.LastShelterLegal.ready())window.LastShelterLegal.open();return;}
 if(inProgress)return;
 if(!configReady()||!readyPi){void prepare();return;}
 inProgress=true;action.disabled=true;status("waiting");
 let phase="pi";
 try{
  // Invoke the official SDK inside the actual click, before any await.
  const login=await deadline(readyPi.authenticate(["username"],()=>{}),90000);
  if(typeof login?.accessToken!=="string"||!/^[A-Za-z0-9_.~+/=-]{16,4096}$/.test(login.accessToken)){status("piNoToken");return;}
  phase="session";
  const account=await call("/session",{method:"POST",headers:{Authorization:"Bearer "+login.accessToken,"Content-Type":"application/json"},body:"{}"});
  if(!account?.authenticated){status("session");return;}
  const confirmed=await call("/session");
  if(!confirmed?.authenticated||confirmed.accountRef!==account.accountRef){status("storage");return;}
  await openGame(confirmed);
 }catch(error){
  if(phase!=="pi"){status("session");return;}
  // Categorize locally; do not display or report raw SDK messages, tokens or account data.
  const code=typeof error?.code==="string"?error.code:"";
  const name=typeof error?.name==="string"?error.name:"";
  const msg=typeof error?.message==="string"?error.message:typeof error==="string"?error:"";
  const reason=(code+" "+name+" "+msg).slice(0,512);
  if(error?.shelterDeadline===true||/timeout|timed.out|time.limit/i.test(reason)){status("piTimeout");return;}
  if(/cancel|reject.*permission|permission.*denied|user.*denied|consent.*denied/i.test(reason)){status("piDenied");return;}
  if(/method unsupported in pinet|pinet_unsupported/i.test(reason)){status("piBridge");return;}
  if(/consent_(?:check|record)_failed|failed to (?:check previous consent scopes|record user consent)/i.test(reason)){status("piConsentService");return;}
  if(/^authentication failed\.?$/i.test(msg.trim())){status("piIdentityService");return;}
  status("piRejected");
 }
 finally{inProgress=false;action.disabled=false;}
}
window.addEventListener("shelterlegalaccepted",()=>void loadGame());
window.addEventListener("shelterassetsready",()=>void loadGame());
action.addEventListener("click",()=>void requestLogin());
// Never silently keep playing through an invalidated or switched Pi session.
let checking=false;
async function verifyPage(){
 if(!started||!active||checking||document.visibilityState!=="visible")return;
 checking=true;
 try{const state=await call("/session");if(state?.authenticated!==true||state.accountRef!==active?.accountRef)lock();}
 catch{/* a transient network failure does not change an existing verified identity */}
 finally{checking=false;}
}
document.addEventListener("visibilitychange",()=>void verifyPage());
void prepare();
})();
