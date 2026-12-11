// Authentication-only Pi Mainnet save service. Distinct from Sites identity and
// from the Testnet payment experiment; no wallet, payments or Pi API-key access.
const PATH="/api/shelter-save/pi", COOKIE="__Host-LastShelterPiFrame", LEGACY_COOKIE="__Host-LastShelterPi";
const ME="https://api.minepi.com/v2/me";
const MAX_SESSION_MS=8*60*60*1000, MAX_ENVELOPE=950030, MAX_BODY=MAX_ENVELOPE+160;
const enc=new TextEncoder(), hashPattern=/^[a-f0-9]{64}$/;
const PROGRESS="shelter_pi.progress", SESSIONS="shelter_pi.sessions";
const getSession="SELECT owner_key,username FROM "+SESSIONS+" WHERE token_hash=$1 AND expires_at>clock_timestamp()";
const removeSession="DELETE FROM "+SESSIONS+" WHERE token_hash=$1 RETURNING token_hash";
const issueSession="SELECT shelter_pi.issue_session($1,$2,$3,$4,$5::timestamptz)";
const getSave="SELECT revision,envelope,updated_at FROM "+PROGRESS+" WHERE owner_key=$1";
const newSave="INSERT INTO "+PROGRESS+"(owner_key,revision,envelope) VALUES($1,1,$2) ON CONFLICT(owner_key) DO NOTHING RETURNING revision,updated_at";
const updateSave="UPDATE "+PROGRESS+" SET revision=revision+1,envelope=$2,updated_at=clock_timestamp() WHERE owner_key=$1 AND revision=$3::integer RETURNING revision,updated_at";
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");
const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const SHA=async value=>hex(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(value))));
const fail=(status,code)=>Object.assign(new Error(code),{status,code});
const headerBase={
 "Cache-Control":"private, no-store, max-age=0","Pragma":"no-cache","X-Content-Type-Options":"nosniff",
 "Cross-Origin-Resource-Policy":"same-origin","Vary":"Cookie, Origin"
};
const reply=(data,status=200,extras=[])=>{
 const headers=new Headers(headerBase);
 if(Array.isArray(extras)){for(const value of extras) headers.append("Set-Cookie",value);}
 else for(const [name,value] of Object.entries(extras)) headers.set(name,value);
 return Response.json(data,{status,headers});
};
const cookie=(token,age)=>COOKIE+"="+token+"; Path=/; Secure; HttpOnly; SameSite=None; Partitioned; Max-Age="+age;
const expireLegacy=LEGACY_COOKIE+"=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0";
export const isPiCloudPath=path=>path===PATH||path===PATH+"/session"||path===PATH+"/config";

const config=env=>{
 if(env?.PI_SAVE_MODE!=="mainnet"||typeof env.PI_SAVE_SEED!=="string"||env.PI_SAVE_SEED.length<43||
    typeof env.PI_SAVE_DATABASE!=="string"||!env.PI_SAVE_DATABASE||
    typeof env.PI_SAVE_APP_ID!=="string"||!/^[A-Za-z0-9_.-]{3,120}$/.test(env.PI_SAVE_APP_ID))return null;
 try{
  const u=new URL(env.PI_SAVE_ORIGIN);
  return u.protocol==="https:"&&env.PI_SAVE_ORIGIN===u.origin?{origin:u.origin,app:env.PI_SAVE_APP_ID}:null;
 }catch{return null}
};
const tokenFor=(req,name)=>{
 const hits=(req.headers.get("Cookie")||"").split(";").map(v=>v.trim()).filter(v=>v.startsWith(name+"="));
 if(hits.length!==1)return null;
 const token=hits[0].slice(name.length+1);
 return /^[A-Za-z0-9_-]{43}$/.test(token)?token:null;
};
const credibleSessionCookie=req=>tokenFor(req,COOKIE)||tokenFor(req,LEGACY_COOKIE);
function equal(a,b){
 if(typeof a!=="string"||a.length!==b.length)return false;
 let mismatch=0;for(let i=0;i<b.length;i++)mismatch|=a.charCodeAt(i)^b.charCodeAt(i);
 return mismatch===0;
}
async function appCrypto(env,app){
 const key=await crypto.subtle.importKey("raw",enc.encode(env.PI_SAVE_SEED),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const mac=async(purpose,text)=>new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode("last-shelter/pi-mainnet/v1:"+app+":"+purpose+":"+text)));
 return {
  owner:async piUid=>hex(await mac("db",piUid)),
  sessionHash:async token=>hex(await mac("session",token)),
  reference:async lookup=>"pi_"+hex(await mac("browser",lookup)),
  code:async lookup=>"LS1-"+base64url(await mac("seal",lookup)),
 };
}
function expiration(validUntil,now){
 const numeric=validUntil?.timestamp;
 const epoch=typeof numeric==="number"&&Number.isFinite(numeric)?(numeric<10**12?numeric*1000:numeric):NaN;
 const iso=typeof validUntil?.iso8601==="string"?Date.parse(validUntil.iso8601):NaN;
 const expiries=[epoch,iso].filter(Number.isFinite);
 if(!expiries.length)return null;
 const expiration=Math.min(now+MAX_SESSION_MS,...expiries);
 if(expiration<=now+1000)return null;
 return expiration;
}
async function verifiedPi(req,request,now){
 const header=req.headers.get("Authorization"),match=header?.match(/^Bearer ([A-Za-z0-9_.~+/=-]{16,4096})$/i);
 if(!match)throw fail(401,"pi_signin");
 // UserDTO exposes an app-local UID, not an app audience claim. The registered
 // app origin and namespace must be correct, and the client uses Mainnet SDK.
 const result=await request(ME,{method:"GET",headers:{Authorization:"Bearer "+match[1],Accept:"application/json"},
  credentials:"omit",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(5900)});
 if(result.status===401||result.status===403)throw fail(401,"pi_signin");
 if(result.status===429)throw fail(429,"wait");
 if(!result.ok)throw fail(503,"pi_unavailable");
 let d;try{d=await result.json()}catch{throw fail(503,"pi_unavailable")}
 if(typeof d?.uid!=="string"||!/^[A-Za-z0-9_.:-]{1,256}$/.test(d.uid))throw fail(401,"pi_signin");
 if(!Array.isArray(d.credentials?.scopes)||!d.credentials.scopes.includes("username")||
    typeof d.username!=="string"||!/^[A-Za-z0-9_.-]{1,64}$/.test(d.username))throw fail(403,"pi_username_scope");
 const expires=expiration(d.credentials.valid_until,now);
 if(!expires)throw fail(401,"pi_signin");
 return {uid:d.uid,username:d.username,expires};
}
async function limitedBody(req){
 const n=req.headers.get("Content-Length");
 if(n!==null&&(!/^\d+$/.test(n)||Number(n)>MAX_BODY))throw fail(413,"size");
 if(!req.body)throw fail(400,"body");
 const reader=req.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});let size=0,data="";
 try{
  while(true){
   const chunk=await reader.read();if(chunk.done)break;
   size+=chunk.value.byteLength;
   if(size>MAX_BODY){await reader.cancel();throw fail(413,"size")}
   data+=decoder.decode(chunk.value,{stream:true});
  }
  return JSON.parse(data+decoder.decode());
 }catch(err){if(err.status)throw err;throw fail(400,"body")}
}
export function createPiCloudHandler({query,verifyFetch=fetch,now=Date.now}={}){
 return {async getRankIdentity(req,env,expectedUid=null){
  const setup=config(env),origin=req.headers.get("Origin"),site=req.headers.get("Sec-Fetch-Site");
  if(!setup||typeof query!=="function"||new URL(req.url).origin!==setup.origin||
     origin!==null&&origin!==setup.origin||site&&site!=="same-origin"&&site!=="none")return null;
  const token=credibleSessionCookie(req);if(!token)return null;
  const k=await appCrypto(env,setup.app);
  const session=await query({...env,SHELTER_ACCOUNT_DATABASE:env.PI_SAVE_DATABASE},getSession,[await k.sessionHash(token)]);
  if(!session||!hashPattern.test(session[0])||expectedUid!==null&&!equal(session[0],await k.owner(expectedUid)))return null;
  return k.reference(session[0]);
 },async fetch(req,env){
  const url=new URL(req.url),path=url.pathname;
  if(!isPiCloudPath(path))return new Response(null,{status:404});
  const setup=config(env),origin=req.headers.get("Origin"),site=req.headers.get("Sec-Fetch-Site");
  const enabled=!!setup&&url.origin===setup.origin&&typeof query==="function";
  if(site&&site!=="same-origin"&&site!=="none"||origin!==null&&origin!==url.origin)return reply({error:"origin"},403);
  if(path===PATH+"/config"){
   if(req.method!=="GET")return reply({error:"method"},405,{Allow:"GET"});
   return reply({loginEnabled:enabled,network:"mainnet",sdkSandbox:false,scopes:["username"]});
  }
  const sessionRoute=path===PATH+"/session";
  const methods=sessionRoute?["GET","POST","DELETE"]:["GET","PUT"];
  if(!methods.includes(req.method))return reply({error:"method"},405,{Allow:methods.join(", ")});
  if(!enabled)return reply({error:"unavailable"},503);
  if(req.method!=="GET"&&origin!==setup.origin)return reply({error:"origin"},403);
  const token=credibleSessionCookie(req);
  const run=(q,params)=>query({...env,SHELTER_ACCOUNT_DATABASE:env.PI_SAVE_DATABASE},q,params);
  try{
   const k=await appCrypto(env,setup.app);
   if(sessionRoute&&req.method==="POST"){
    const issuedAt=now(),pi=await verifiedPi(req,verifyFetch,issuedAt);
    const owner=await k.owner(pi.uid);
    const sessionToken=base64url(crypto.getRandomValues(new Uint8Array(32)));
    const maxAge=Math.floor((pi.expires-now())/1000);
    if(maxAge<1)throw fail(401,"pi_signin");
    const issued=await run(issueSession,[await k.sessionHash(sessionToken),token?await k.sessionHash(token):null,owner,pi.username,new Date(pi.expires).toISOString()]);
    if(issued?.[0]!==true&&issued?.[0]!=="t"&&issued?.[0]!=="true")throw fail(503,"offline");
    return reply({authenticated:true,accountRef:await k.reference(owner),username:pi.username},200,[cookie(sessionToken,maxAge),expireLegacy]);
   }
   if(sessionRoute&&req.method==="DELETE"){
    for(const t of new Set([tokenFor(req,COOKIE),tokenFor(req,LEGACY_COOKIE)].filter(Boolean)))await run(removeSession,[await k.sessionHash(t)]);
    return reply({authenticated:false},200,[cookie("",0),expireLegacy]);
   }
   if(!token)throw fail(401,"pi_signin");
   const session=await run(getSession,[await k.sessionHash(token)]);
   if(!session||!hashPattern.test(session[0]))throw fail(401,"pi_signin");
   const [owner,username]=session;
   if(sessionRoute)return reply({authenticated:true,accountRef:await k.reference(owner),username});
   const code=await k.code(owner);
   if(req.method==="GET"){
    const row=await run(getSave,[owner]);
    return reply(row?{code,revision:Number(row[0]),envelope:row[1],updatedAt:row[2]}:{code,revision:0,envelope:null,updatedAt:null});
   }
   if(!equal(req.headers.get("X-Shelter-Save-Account"),await SHA("last-shelter/account-bind/v1:"+code)))throw fail(403,"account");
   if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get("Content-Type")||""))throw fail(415,"type");
   const b=await limitedBody(req);
   if(!b||typeof b!=="object"||!Number.isInteger(b.revision)||b.revision<0||b.revision>2147483645||
      typeof b.envelope!=="string"||b.envelope.length>MAX_ENVELOPE||
      !/^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22,950000}$/.test(b.envelope))throw fail(400,"payload");
   const row=await run(b.revision===0?newSave:updateSave,b.revision===0?[owner,b.envelope]:[owner,b.envelope,String(b.revision)]);
   if(!row)throw fail(409,"conflict");
   return reply({revision:Number(row[0]),updatedAt:row[1]});
  }catch(err){return reply({error:err.code||"offline"},err.status??503)}
 }};
}
