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
const json=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
async function parseSmall(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')||!req.body)throw Error('invalid');
 const rd=req.body.getReader(),decoder=new TextDecoder();let bytes=0,out='';
 while(true){const {done,value}=await rd.read();if(done)break;if((bytes+=value.byteLength)>1200){await rd.cancel();throw Error('large');}out+=decoder.decode(value,{stream:true});}
 return JSON.parse(out+decoder.decode());
}
export function createGemHandler({authenticate,run,fetcher=fetch,now=Date.now}){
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
   if(op==='attempt')attempt=crypto.randomUUID();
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
     if(typeof item!=='string'||!/^[A-Za-z0-9_.~+/=-]{1,256}$/.test(item))return json(400,{error:'invalid_ad'});
     let resp,check;try{
      resp=await fetcher(api+encodeURIComponent(item),{redirect:'error',signal:AbortSignal.timeout(6000),headers:{Authorization:'Key '+env.PI_SERVER_API_KEY}});
      if(!resp.ok)return json(resp.status===404?409:503,{error:resp.status===404?'not_rewarded':'ad_verification_unavailable'});
      check=await resp.json();
     }catch{return json(503,{error:'ad_verification_unavailable'});}
     const at=grantedAt=Date.parse(check?.mediator_granted_at||'');
     if(check?.identifier!==item||check?.mediator_ack_status!=='granted'||check?.mediator_revoked_at!=null||
      !Number.isFinite(at)||at>now()+60000||at<now()-15*60000)return json(409,{error:'not_rewarded'});
     // If Pi supplies a user UID, require the same Pi session. Current official DTO does not guarantee it.
     const uid=check.user_uid??check.uid;
     if(uid!==undefined&&(typeof uid!=='string'||await authenticate(req,env,uid)!==owner))return json(403,{error:'ad_owner'});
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
