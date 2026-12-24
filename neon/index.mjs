import {timingSafeEqual} from 'node:crypto';
import {createPiCloudHandler,isPiCloudPath} from './pi-cloud-worker.mjs';
import {createLeaderboardHandler,isLeaderboardPath} from './shelter-ranks-worker.mjs';
import {handlePi} from './checkout.mjs';
import {createGemHandler,isGemPath} from './gem-shop.mjs';
import {ledger} from './ledger.mjs';
const isCheckout=p=>/^\/api\/pi\/(?:config|orders|approve|complete|receipts)$/.test(p);
const json=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}});
const same=(value,secret)=>{
 if(typeof value!=='string'||typeof secret!=='string'||secret.length<43||value.length!==secret.length)return false;
 const a=Buffer.from(value),b=Buffer.from(secret);
 return a.length===b.length&&timingSafeEqual(a,b);
};
async function sql(connection,query,params,arrays=false){
 const dsn=new URL(connection);
 if(!/^postgres(?:ql)?:$/.test(dsn.protocol)||!dsn.hostname.endsWith('.neon.tech'))throw Error('database');
 const host=dsn.hostname.replace(/^[^.]+\./,'api.');
 const r=await fetch('https://'+host+'/sql',{method:'POST',redirect:'error',signal:AbortSignal.timeout(8500),headers:{
  'Content-Type':'application/json','Neon-Connection-String':connection,
  'Neon-Array-Mode':String(arrays),'Neon-Raw-Text-Output':'false'},body:JSON.stringify({query,params:params.map(x=>x===null?null:String(x))})});
 const b=await r.json();
 if(!r.ok||!Array.isArray(b?.rows))throw Object.assign(Error('database'),{code:b?.code});
 return b.rows;
}
export function service(env=process.env,{query=sql,fetcher=globalThis.fetch}={}){
 const database=env.PI_RUNTIME_DATABASE||env.DATABASE_URL;
 const first=async(_e,stmt,args)=>(await query(database,stmt,args,true))[0]??null;
 const db=ledger((q,p)=>query(database,q,p));
 const auth=createPiCloudHandler({query:first,verifyFetch:fetcher});
 const rank=createLeaderboardHandler({query:first,authenticatePi:(req,e)=>auth.getRankIdentity(req,e)});
 const gems=createGemHandler({authenticate:(req,e,uid)=>auth.getRankIdentity(req,e,uid),fetcher,
  audit:async(owner,attempt,state,detail)=>query(database,`UPDATE shelter_pi.gem_ad_history SET state=$3,detail=$4,last_checked_at=clock_timestamp()
   WHERE owner_ref=$1 AND attempt_id=$2 AND state<>'granted'`,[owner,attempt,state,detail]),
  run:async(op,owner,item,cost,attempt,grantedAt)=>{
   let sqlText='SELECT shelter_pi.gem_action($1,$2,$3,$4,$5,$6) AS state';
   if(op==='attempt')sqlText=`WITH r AS MATERIALIZED (SELECT shelter_pi.gem_action($1,$2,$3,$4,$5,$6) AS state),
    audit AS (INSERT INTO shelter_pi.gem_ad_history(owner_ref,attempt_id,started_at,state) SELECT $1,$5,clock_timestamp(),'started' FROM r ON CONFLICT DO NOTHING RETURNING 1)
    SELECT state FROM r`;
   if(op==='reward')sqlText=`WITH r AS MATERIALIZED (SELECT shelter_pi.gem_action($1,$2,$3,$4,$5,$6) AS state),
    audit AS (UPDATE shelter_pi.gem_ad_history h SET state=CASE WHEN r.state->>'result'='ok' THEN 'granted'
      WHEN r.state->>'result'='invalid_attempt' THEN 'expired' WHEN r.state->>'result'='wallet_full' THEN 'wallet_full' ELSE 'rejected' END,
      detail=r.state->>'result',last_checked_at=clock_timestamp()
     FROM r WHERE h.owner_ref=$1 AND h.attempt_id=$5 AND h.state<>'granted' RETURNING 1)
    SELECT state FROM r`;
   return (await query(database,sqlText,[owner,op,item,cost,attempt,grantedAt]))[0]?.state;
  }});
 const origin=env.PI_GAME_ORIGIN;
 const config={...env,PI_SAVE_DATABASE:database,PI_SAVE_ORIGIN:origin,PI_ALLOWED_ORIGIN:origin,PI_DB:db,LS_RANKS_DATABASE:database,LS_RANKS_ORIGIN:origin};
 return {async fetch(req){
  const url=new URL(req.url),path=url.pathname;
  if(path==='/health'&&req.method==='GET'){
   try{
    const [row]=await query(database,`SELECT to_regclass('shelter_pi.orders') IS NOT NULL
      AND to_regclass('shelter_pi.sessions') IS NOT NULL AND to_regclass('shelter_pi.progress') IS NOT NULL AS ready`,[]);
    return json(row?.ready?200:503,{service:'last-shelter-pi',schemaReady:row?.ready===true});
   }catch{return json(503,{service:'last-shelter-pi',schemaReady:false});}
  }
  if(!isPiCloudPath(path)&&!isCheckout(path)&&!isLeaderboardPath(path)&&!isGemPath(path))return json(404,{error:'not_found'});
  if(!same(req.headers.get('X-LS-Proxy'),env.PI_PROXY_SECRET))return json(403,{error:'forbidden'});
  try{if(new URL(origin).origin!==origin||!origin.startsWith('https://'))return json(503,{error:'unconfigured'});}
  catch{return json(503,{error:'unconfigured'});}
  const forwarded=new Request(new URL(path+url.search,origin),req);
  if(isPiCloudPath(path))return auth.fetch(forwarded,config);
  if(isGemPath(path))return gems(forwarded,config);
  if(isLeaderboardPath(path)){
   if(!path.startsWith('/api/shelter-ranks/pi'))return json(404,{error:'not_found'});
   return rank.fetch(forwarded,config);
  }
  return handlePi(forwarded,{...config,PI_OWNER:(request,uid)=>auth.getRankIdentity(request,config,uid)},{fetcher});
 }};
}
export default service();
