// Optional, noncompetitive leaderboard. Scores are self-reported by the single
// player client; do not use them to award coins, prizes or permissions.
const BASE="/api/shelter-ranks/", DEFAULT_ORIGIN="https://last-shelter-playtest.momb-5003.chatgpt.site";
const enc=new TextEncoder(), compact=/^[a-f0-9]{64}$/;
const caps={level:1000,kills:100000000,coins:1000000000};
const sortColumns={level:"level DESC,kills DESC,coins DESC,alias,actor_key",
 kills:"kills DESC,level DESC,coins DESC,alias,actor_key",
 coins:"coins DESC,level DESC,kills DESC,alias,actor_key"};
const table="shelter_ranks.entries";
const selectOwn="SELECT alias,level,kills,coins FROM "+table+" WHERE provider=$1 AND actor_key=$2";
const insert="INSERT INTO "+table+
 "(provider,actor_key,alias,level,kills,coins) VALUES($1,$2,$3,$4::integer,$5::integer,$6::integer)"+
 " ON CONFLICT(provider,actor_key) DO UPDATE SET level=EXCLUDED.level,kills=EXCLUDED.kills,coins=EXCLUDED.coins,updated_at=clock_timestamp()"+
 " WHERE entries.updated_at <= clock_timestamp() - interval '45 seconds' RETURNING alias,level,kills,coins";
const update="UPDATE "+table+" SET level=$4::integer,kills=$5::integer,coins=$6::integer,updated_at=clock_timestamp()"+
 " WHERE provider=$1 AND actor_key=$2 AND alias=$3 AND updated_at <= clock_timestamp() - interval '45 seconds' RETURNING alias,level,kills,coins";
const remove="DELETE FROM "+table+" WHERE provider=$1 AND actor_key=$2 RETURNING actor_key";
const headers={"Cache-Control":"private, no-store, max-age=0","Pragma":"no-cache","X-Content-Type-Options":"nosniff",
 "Cross-Origin-Resource-Policy":"same-origin","Vary":"Origin, Cookie"};
const response=(data,status=200,extra={})=>Response.json(data,{status,headers:{...headers,...extra}});
const hex=bytes=>Array.from(bytes,v=>v.toString(16).padStart(2,"0")).join("");
const kind=path=>path===BASE+"sites"?"sites":path===BASE+"pi"?"pi":null;
export const isLeaderboardPath=path=>kind(path)!==null;
const limits={GET:15,PUT:8,DELETE:10}, windowMs=30000;
function throttle(clock){
 const slots=new Map();
 return (key,method)=>{
  const at=clock(),id=method+":"+key;
  let s=slots.get(id);
  if(!s||at-s.at>=windowMs){
   for(const [slot,item] of slots){if(at-item.at>=windowMs)slots.delete(slot);}
   if(slots.size>=2000)return 30;
   s={at,count:0};slots.set(id,s);
  }
  return ++s.count>limits[method]?Math.max(1,Math.ceil((windowMs-(at-s.at))/1000)):0;
 };
}
async function pseudonym(secret,provider,identity){
 const key=await crypto.subtle.importKey("raw",enc.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const mac=async use=>hex(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode("last-shelter/ranks/v1:"+provider+":"+use+":"+identity))));
 const [actor,publicKey]=await Promise.all([mac("index"),mac("alias")]);
 return {actor,alias:"Shelter-"+publicKey.slice(0,12).toUpperCase()};
}
const parsed=row=>row?{alias:row[0],level:Number(row[1]),kills:Number(row[2]),coins:Number(row[3])}:null;
const invalid=(status,message)=>Object.assign(new Error(message),{status});
function validate(q){
 return q&&typeof q==="object"&&!Array.isArray(q)&&typeof q.optIn==="boolean"&&Object.keys(q).length===4&&
  Object.entries(caps).every(([k,max])=>Number.isInteger(q[k])&&q[k]>= (k==="level"?1:0)&&q[k]<=max);
}
async function boundedJSON(req){
 if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get("Content-Type")||""))throw invalid(415,"type");
 const len=req.headers.get("Content-Length");
 if(len!==null&&(!/^\d+$/.test(len)||Number(len)>256))throw invalid(413,"size");
 const stream=req.body?.getReader();
 if(!stream)throw invalid(400,"body");
 const buffer=new Uint8Array(256);let n=0;
 for(;;){
  const c=await stream.read();if(c.done)break;
  if(n+c.value.byteLength>buffer.length){await stream.cancel();throw invalid(413,"size");}
  buffer.set(c.value,n);n+=c.value.byteLength;
 }
 try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(buffer.subarray(0,n)))}
 catch{throw invalid(400,"body")}
}
function queryTable(sort){
 // sort is resolved exclusively through the server-owned allowlist above.
 return "WITH board AS (SELECT row_number() OVER(ORDER BY "+sort+") AS rank,actor_key,alias,level,kills,coins"+
  " FROM "+table+" WHERE provider=$1 ORDER BY "+sort+" LIMIT 30) "+
  "SELECT jsonb_build_object('rows',COALESCE((SELECT jsonb_agg(jsonb_build_object('rank',rank,'alias',alias,'level',level,'kills',kills,'coins',coins,'mine',actor_key=$2) ORDER BY rank) FROM board),'[]'::jsonb),"+
  " 'participant',(SELECT jsonb_build_object('alias',alias,'level',level,'kills',kills,'coins',coins) FROM "+table+" WHERE provider=$1 AND actor_key=$2))";
}
export function createLeaderboardHandler({query,authenticatePi,sitesOrigin=DEFAULT_ORIGIN,now=Date.now}={}){
 const limited=throttle(now);
 return {async fetch(req,env){
  const url=new URL(req.url),provider=kind(url.pathname);
  if(!provider)return new Response(null,{status:404});
  const allowed=provider==="sites"?sitesOrigin:env.PI_SAVE_ORIGIN;
  const supplied=req.headers.get("Origin"),site=req.headers.get("Sec-Fetch-Site");
  if(url.origin!==allowed||supplied!==null&&supplied!==allowed||site&&site!=="same-origin"&&site!=="none")return response({error:"origin"},403);
  if(!Object.hasOwn(limits,req.method))return response({error:"method"},405,{Allow:"GET, PUT, DELETE"});
  if(req.method!=="GET"&&supplied!==allowed)return response({error:"origin"},403);
  if(typeof query!=="function"||typeof env.LS_RANKS_DATABASE!=="string"||!env.LS_RANKS_DATABASE||typeof env.LS_RANKS_SEED!=="string"||env.LS_RANKS_SEED.length<43)return response({error:"unavailable"},503);
  const run=(q,args)=>query({...env,SHELTER_ACCOUNT_DATABASE:env.LS_RANKS_DATABASE},q,args);
  try{
   const raw=provider==="sites"?req.headers.get("oai-authenticated-user-id"):await authenticatePi?.(req,env);
   if(provider==="sites"&&(!raw||!/^[^\p{C}]{1,400}$/u.test(raw))||provider==="pi"&&(!raw||!/^pi_[a-f0-9]{64}$/.test(raw)))return response({error:"signin"},401);
   const {actor,alias}=await pseudonym(env.LS_RANKS_SEED,provider,raw);
   if(!compact.test(actor))throw new Error("identity");
   const wait=limited(actor,req.method);
   if(wait)return response({error:"wait"},429,{"Retry-After":String(wait)});
   if(req.method==="DELETE"){
    await run(remove,[provider,actor]);
    return response({participant:null,clientReported:true});
   }
   if(req.method==="PUT"){
    const b=await boundedJSON(req);
    if(!validate(b))throw invalid(400,"stats");
    if(!b.optIn&&req.headers.get("X-Shelter-Rank-Alias")!==alias)throw invalid(403,"account_changed");
    const saved=await run(b.optIn?insert:update,[provider,actor,alias,b.level,b.kills,b.coins]);
    if(saved)return response({participant:parsed(saved),clientReported:true});
    if(!b.optIn&&!await run(selectOwn,[provider,actor]))return response({error:"not_enrolled"},409);
    return response({error:"wait"},429,{"Retry-After":"45"});
   }
   const sort=url.searchParams.get("sort")??"level";
   if(!Object.hasOwn(sortColumns,sort))throw invalid(400,"sort");
   const json=await run(queryTable(sortColumns[sort]),[provider,actor]);
   const data=typeof json?.[0]==="string"?JSON.parse(json[0]):json?.[0];
   if(!data||!Array.isArray(data.rows))throw new Error("rows");
   return response({...data,clientReported:true});
  }catch(err){return response({error:err.status?err.message:"unavailable"},err.status??503)}
 }};
}
