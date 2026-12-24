export const GEM_PATH='/api/pi/gems';
export const isGemPath=path=>[GEM_PATH,GEM_PATH+'/reward',GEM_PATH+'/attempt',GEM_PATH+'/buy'].includes(path);
export const GEM_CATALOG=Object.freeze({
 pistol:Object.freeze({cost:80,grants:Object.freeze({pistol:1,ammo:20})}),
 rifle:Object.freeze({cost:100,grants:Object.freeze({weapon:1,ammo:20})}),
 ammo:Object.freeze({cost:35,grants:Object.freeze({ammo:60})}),
 med:Object.freeze({cost:25,grants:Object.freeze({med:5})}),
 builder:Object.freeze({cost:45,grants:Object.freeze({wood:120,scrap:50,stone:30})})
});
const REPEATABLE=new Set(['ammo','med','builder']);
const REQUEST_ID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const api='https://api.minepi.com/v2/ads_network/status/';
const LEGACY_AD=/^[A-Za-z0-9_.~+/=-]{1,256}$/;
const OPAQUE_AD=/^[!-~]{1,1024}$/;
async function ledgerId(id){if(LEGACY_AD.test(id))return id;const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id));return 'sha256:'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')}
const json=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function parseSmall(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')||!req.body)throw Error('invalid');
 const rd=req.body.getReader(),decoder=new TextDecoder();let bytes=0,out='';
 while(true){const {done,value}=await rd.read();if(done)break;if((bytes+=value.byteLength)>4096){await rd.cancel();throw Error('large');}out+=decoder.decode(value,{stream:true});}
 return JSON.parse(out+decoder.decode());
}
export function createGemHandler({authenticate,run,audit=async()=>{},fetcher=fetch,now=Date.now}){
 return async (req,env)=>{
  const receiptV2=new URL(req.url).searchParams.get('v')==='2';
  const op=({[GEM_PATH]:'status',[GEM_PATH+'/attempt']:'attempt',[GEM_PATH+'/reward']:'reward',[GEM_PATH+'/buy']:'buy'})[new URL(req.url).pathname];
  const adsEnabled=env.PI_ENABLE_REWARDED_ADS==='true'&&env.PI_SAVE_MODE==='mainnet'&&!!env.PI_SERVER_API_KEY;
  if(!op||req.method!==(op==='status'?'GET':'POST'))return json(405,{error:'method'});
  try{
   const owner=await authenticate(req,env);
   if(!/^pi_[a-f0-9]{64}$/.test(owner||''))return json(401,{error:'pi_signin'});
   if((op==='reward'||op==='attempt')&&!adsEnabled)return json(503,{error:'ads_disabled'});
   let item=null,cost=null,attempt=null,grantedAt=null;
   const auditState=async(attempt,state,detail)=>{try{await audit(owner,attempt,state,detail)}catch{console.warn('gem_ad_audit_unavailable')}};
   if(op==='attempt'){
    let body;try{body=await parseSmall(req)}catch{body={}}
    if(body?.event!==undefined){
     const events=new Set(['missing_ad_id','unsupported','incomplete','pi_signin','unavailable','invalid_ad','sdk_error']);
     if(!REQUEST_ID.test(body.attempt||'')||!events.has(body.event))return json(400,{error:'invalid_attempt_event'});
     await auditState(body.attempt,'rejected',body.event);
     const row=await run('status',owner,null,null,null,null);
     if(!row||!Number.isSafeInteger(row.gems))return json(503,{error:'offline'});
     const receipts=row.items.filter(sku=>Object.hasOwn(GEM_CATALOG,sku)).map(sku=>({sku,grants:GEM_CATALOG[sku].grants}));
     if(receiptV2&&Array.isArray(row.orders))for(const entry of row.orders)if(REPEATABLE.has(entry?.sku)&&REQUEST_ID.test(entry?.orderId||''))receipts.push({sku:entry.sku,orderId:entry.orderId,grants:GEM_CATALOG[entry.sku].grants});
     return json(200,{result:'recorded',gems:row.gems,adsEnabled,receipts});
    }
    attempt=crypto.randomUUID();
   }
   if(op==='buy'||op==='reward'){
    let body;try{body=await parseSmall(req);}catch{return json(400,{error:'invalid_input'});}
    if(op==='buy'){
     item=body?.sku;
     if(typeof item!=='string'||!Object.hasOwn(GEM_CATALOG,item))return json(400,{error:'unknown_offer'});
     cost=GEM_CATALOG[item].cost;
     if(receiptV2&&REPEATABLE.has(item)){
      attempt=body?.requestId;
      if(typeof attempt!=='string'||!REQUEST_ID.test(attempt))return json(400,{error:'invalid_request_id'});
     }else if(body?.requestId!==undefined)return json(400,{error:'invalid_request_id'});
    }else{
     item=body?.adId;
     attempt=body?.attempt;
     if(typeof attempt!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(attempt))return json(400,{error:'invalid_attempt'});
     if(typeof item!=='string'||!OPAQUE_AD.test(item)){await auditState(attempt,'rejected','invalid_ad');return json(400,{error:'invalid_ad'});}
     let resp,check;try{
      resp=await fetcher(api+encodeURIComponent(item),{redirect:'error',signal:AbortSignal.timeout(6000),headers:{Authorization:'Key '+env.PI_SERVER_API_KEY}});
      if(!resp.ok){console.warn('gem_ad_verify_http',resp.status);await auditState(attempt,'pending','provider_http_'+resp.status);return json(resp.status===404?409:503,{error:resp.status===404?'ad_pending':'ad_verification_unavailable'});}
      check=await resp.json();
     }catch{await auditState(attempt,'pending','provider_unavailable');return json(503,{error:'ad_verification_unavailable'});}
     if(check?.identifier!==item){await auditState(attempt,'rejected','invalid_ad');return json(409,{error:'invalid_ad'});}
     if(check?.mediator_ack_status==='revoked'||check?.mediator_revoked_at!=null){await auditState(attempt,'rejected','ad_revoked');return json(409,{error:'ad_revoked'});}
     if(check?.mediator_ack_status==='failed'){await auditState(attempt,'rejected','ad_failed');return json(409,{error:'ad_failed'});}
     if(check?.mediator_ack_status!=='granted'){await auditState(attempt,'pending','ad_pending');return json(409,{error:'ad_pending'});}
     const at=grantedAt=Date.parse(check?.mediator_granted_at||'');
     if(!Number.isFinite(at)||at>now()+60000){await auditState(attempt,'pending','ad_pending');return json(409,{error:'ad_pending'});}
     if(at<now()-15*60000){await auditState(attempt,'expired','ad_expired');return json(409,{error:'ad_expired'});}
     // If Pi supplies a user UID, require the same Pi session. Current official DTO does not guarantee it.
     const uid=check.user_uid??check.uid;
     if(uid!==undefined&&(typeof uid!=='string'||await authenticate(req,env,uid)!==owner)){await auditState(attempt,'rejected','ad_owner');return json(403,{error:'ad_owner'});}
     item=await ledgerId(item);
    }
   }
   if(receiptV2&&op==='buy'&&REPEATABLE.has(item)){
    const ready=await run('status',owner,null,null,null,null);
    if(!Array.isArray(ready?.orders))return json(503,{error:'receipt_migration_required'});
   }
   const row=await run(op,owner,item,cost,attempt,grantedAt);
   if(!row||!Array.isArray(row.items)||!Number.isSafeInteger(row.gems))return json(503,{error:'offline'});
   if(receiptV2&&!Array.isArray(row.orders))return json(503,{error:'receipt_migration_required'});
   const receipts=row.items.filter(sku=>Object.hasOwn(GEM_CATALOG,sku)).map(sku=>({sku,grants:GEM_CATALOG[sku].grants}));
   if(receiptV2)for(const entry of row.orders){
    if(!REPEATABLE.has(entry?.sku)||!REQUEST_ID.test(entry?.orderId||''))return json(503,{error:'invalid_receipt'});
    receipts.push({sku:entry.sku,orderId:entry.orderId,grants:GEM_CATALOG[entry.sku].grants});
   }
   return json(200,{result:row.result,gems:row.gems,adsEnabled,receipts,...(op==='attempt'?{attempt}:{})});
  }catch{return json(503,{error:'offline'});}
 };
}

