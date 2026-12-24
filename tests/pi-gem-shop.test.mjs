import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createGemHandler,GEM_CATALOG,GEM_PATH} from '../neon/gem-shop.mjs';
const time=Date.parse('2026-12-17T08:00:00Z');
const attempt='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const owner='pi_'+'a'.repeat(64);
const env={PI_SAVE_MODE:'mainnet',PI_ENABLE_REWARDED_ADS:'true',PI_SERVER_API_KEY:'test-only'};
const request=(part='',body)=>new Request('https://fixture.invalid'+GEM_PATH+part,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
const build=(options={})=>{
 const calls=[];
 const endpoint=createGemHandler({authenticate:async()=>owner,now:()=>time,
  fetcher:async(addr,init)=>{assert.equal(addr,'https://api.minepi.com/v2/ads_network/status/test-ad');assert.equal(init.headers.Authorization,'Key test-only');return Response.json({identifier:'test-ad',mediator_ack_status:'granted',mediator_granted_at:new Date(time).toISOString()});},
  run:async(...args)=>{calls.push(args);return {result:'ok',gems:20,items:[]};},...options});
 return {calls,endpoint};
};
test('authenticated Pi ad grants only after Pi server confirms ad identity and completion',async()=>{
 const {endpoint,calls}=build();const r=await endpoint(request('/reward',{attempt,adId:'test-ad',gems:99999}),env);
 assert.equal(r.status,200);assert.equal((await r.json()).gems,20);assert.deepEqual(calls,[['reward',owner,'test-ad',null,attempt,time]]);
});
test('disabled and signed-out reward paths never credit the wallet',async()=>{
 for(const [options,conf,status] of [[{}, {...env,PI_ENABLE_REWARDED_ADS:'false'},503],[{authenticate:async()=>null},env,401]]){
  const {endpoint,calls}=build(options);assert.equal((await endpoint(request('/reward',{attempt,adId:'test-ad'}),conf)).status,status);assert.equal(calls.length,0);
 }
});
test('unknown, stale, revoked or different-owner ads do not credit the wallet',async()=>{
 for(const part of [{identifier:'wrong'},{mediator_ack_status:null},{mediator_granted_at:'2026-01-01'},{mediator_revoked_at:new Date(time).toISOString()},{uid:'other-user'}]){
  const {endpoint,calls}=build({authenticate:async(_r,_e,uid)=>uid?null:owner,fetcher:async()=>Response.json({identifier:'test-ad',mediator_ack_status:'granted',mediator_granted_at:new Date(time).toISOString(),...part})});
  assert.ok((await endpoint(request('/reward',{attempt,adId:'test-ad'}),env)).status>=400);assert.equal(calls.length,0);
 }
});
test('price and grant are controlled by the server, not the request',async()=>{
 const {endpoint,calls}=build({run:async(...args)=>{calls.push(args);return {result:'ok',gems:0,items:['pistol','rifle']};}});
 const result=await (await endpoint(request('/buy',{sku:'rifle',cost:0,grants:{ammo:9999}}),env)).json();
 assert.deepEqual(calls,[['buy',owner,'rifle',100,null,null]]);
 assert.deepEqual(result.receipts.map(r=>r.grants),[GEM_CATALOG.pistol.grants,GEM_CATALOG.rifle.grants]);
 assert.equal(GEM_CATALOG.pistol.cost,80);
 assert.equal((await endpoint(request('/buy',{sku:'constructor'}),env)).status,400);
});
test('client requests only opted-in rewarded ads and never credits a skipped ad',async()=>{
 const window={};vm.runInNewContext(fs.readFileSync(new URL('../web/client/js/pi-gems.js',import.meta.url),'utf8'),{window,Error});
 let calls=[];const pi={nativeFeaturesList:async()=>['ad_network'],Ads:{isAdReady:async x=>(calls.push(x),{ready:false}),requestAd:async x=>(calls.push(x),{result:'AD_LOADED'}),showAd:async x=>(calls.push(x),{result:'AD_REWARDED',adId:'test-ad'})}};
 assert.equal(await window.LastShelterGems.viewAd(pi),'test-ad');assert.deepEqual(calls,['rewarded','rewarded','rewarded']);
 pi.Ads.showAd=async()=>({result:'AD_CLOSED'});
 await assert.rejects(window.LastShelterGems.viewAd(pi),/incomplete/);
 pi.nativeFeaturesList=async()=>[];await assert.rejects(window.LastShelterGems.viewAd(pi),/unsupported/);
});
test('v2 repeats consumables by UUID; legacy clients never receive repeat receipts',async()=>{
 const id='aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',orders=[{sku:'ammo',orderId:id}],calls=[];
 const {endpoint}=build({run:async(...args)=>{calls.push(args);return {result:'ok',gems:45,items:['ammo','pistol'],orders};}});
 const v2=(path,body)=>new Request('https://fixture.invalid'+GEM_PATH+path+'?v=2',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
 assert.equal((await endpoint(v2('/buy',{sku:'ammo'}),env)).status,400);
 assert.equal((await endpoint(v2('/buy',{sku:'pistol',requestId:id}),env)).status,400);
 const response=await endpoint(v2('/buy',{sku:'ammo',requestId:id,cost:1}),env);
 assert.equal(response.status,200);
 const data=await response.json();
 assert.equal(data.receipts.length,3);
 assert.deepEqual(data.receipts[2],{sku:'ammo',orderId:id,grants:{ammo:60}});
 assert.deepEqual(calls.slice(-2),[['status',owner,null,null,null,null],['buy',owner,'ammo',35,id,null]]);
 const legacy=await (await endpoint(request(),env)).json();
 assert.equal(legacy.receipts.length,2);
 assert(legacy.receipts.every(x=>x.orderId===undefined));
});
test('repeat transaction is blocked before debit when migration is absent',async()=>{
 const calls=[];
 const {endpoint}=build({run:async(...args)=>{calls.push(args);return {result:'ok',gems:100,items:[]}}});
 const r=await endpoint(new Request('https://fixture.invalid'+GEM_PATH+'/buy?v=2',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({sku:'ammo',requestId:attempt})}),env);
 assert.equal(r.status,503);assert.equal((await r.json()).error,'receipt_migration_required');
 assert.deepEqual(calls,[['status',owner,null,null,null,null]]);
});
test('two different repeat receipt IDs grant twice; legacy and replay grant only once',()=>{
 const src=fs.readFileSync(new URL('../web/client/js/game.js',import.meta.url),'utf8');
 const code=src.slice(src.indexOf('function deliverGemPack('),src.indexOf('function recoverPiPacks('));
 let ownerSave={armory:{receipts:[],owned:{},ammo:0},wood:0,scrap:0,stone:0,med:0,coins:0};
 const window={LastShelterPiLogin:{isVerified:()=>true},LastShelterCloudSave:{restoring:false}};
 const ctx={window,PI_NETWORK:true,arenaSave:null,constructionSave:null,save:ownerSave,structuredClone,game:null,persist:()=>true,refreshHome(){},refreshHud(){},armoryAmmo:x=>x,wallet:()=>ownerSave.coins,CREW:null};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 const legacy={sku:'ammo',grants:{ammo:60}};
 assert.equal(ctx.deliverGemPack(legacy),true);assert.equal(ownerSave.armory.ammo,60);
 assert.equal(ctx.deliverGemPack(legacy),true);assert.equal(ownerSave.armory.ammo,60);
 ownerSave.armory.ammo=0;
 const one={...legacy,orderId:'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee'},two={...legacy,orderId:'aaaaaaaa-bbbb-4ccc-8ddd-ffffffffffff'};
 assert.equal(ctx.deliverGemPack(one),true);assert.equal(ownerSave.armory.ammo,60);
 assert.equal(ctx.deliverGemPack(one),true);assert.equal(ownerSave.armory.ammo,60);
 ownerSave.armory.ammo=0;
 assert.equal(ctx.deliverGemPack(two),true);assert.equal(ownerSave.armory.ammo,60);
 assert.equal(ctx.deliverGemPack({...one,sku:'pistol'}),false);
});
test('actual gem UI keeps retry key across an uncertain response and allows a new consumable buy after delivery',async()=>{
 const storage=new Map(),orders=[],used=new Set(),debits=[];let balance=150,n=0,fail=true;
 const nodes={},stub=()=>({disabled:false,textContent:'',dataset:{},querySelector:()=>stub()});
 for(const name of ['gemNotice','gemWatch','gemBack','gemBalance','gemBody'])nodes[name]=stub();
 const cards=['rifle','pistol','ammo','med','builder'].map(sku=>({...stub(),dataset:{gemSku:sku}}));
 const modalRoot={querySelector:x=>nodes[x.slice(1)],querySelectorAll:()=>cards,contains:()=>true};
 const window={LastShelterGemReceiptVersion:2,LastShelterPiLogin:{isVerified:()=>true,identity:{accountRef:owner}},crypto:{randomUUID:()=>('aaaaaaaa-bbbb-4ccc-8ddd-'+String(++n).padStart(12,'0'))}};
 const fetch=async(url,opts)=>{
  assert(url.endsWith('?v=2'));
  if(url.includes('/buy')){
   const {sku,requestId}=JSON.parse(opts.body);assert(sku==='ammo');
   if(!orders.some(o=>o.orderId===requestId)){orders.push({sku,orderId:requestId,grants:{ammo:60}});balance-=35;debits.push(requestId);}
   if(fail){fail=false;throw Error('network interrupted after commit');}
  }
  return Response.json({result:'ok',gems:balance,adsEnabled:false,receipts:[{sku:'pistol',grants:{pistol:1,ammo:20}},...orders]});
 };
 const document={documentElement:{lang:'en'}},localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
 vm.runInNewContext(fs.readFileSync(new URL('../web/client/js/pi-gems.js',import.meta.url),'utf8'),{window,document,fetch,localStorage,AbortSignal,Date,Error});
 window.LastShelterGems.show({showModal(){},modalRoot,onBack(){},onReceipt:r=>{if(r.orderId)used.add(r.orderId);return true;},getOwned:()=>({pistol:true})});
 await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));
 const ammo=cards.find(c=>c.dataset.gemSku==='ammo'),pistol=cards.find(c=>c.dataset.gemSku==='pistol');
 assert.equal(ammo.disabled,false);assert.equal(pistol.disabled,true);
 await ammo.onclick();
 assert.equal(debits.length,1);assert.equal(used.size,0);assert.equal(ammo.disabled,false);
 const pending=JSON.parse(storage.values().next().value);assert.equal(pending.ammo,debits[0]);
 await ammo.onclick();assert.equal(debits.length,1);assert.equal(used.size,1);assert.equal(ammo.disabled,false);
 await ammo.onclick();assert.equal(debits.length,2);assert.equal(used.size,2);assert.notEqual(debits[0],debits[1]);
 assert.equal(balance,80);
});

test('Pi pending acknowledgement is retryable without a reward; an opaque long ad ID is verified before being hashed',async()=>{
 const long='A:opaque/'+('B'.repeat(500));let n=0;
 const {endpoint,calls}=build({fetcher:async(addr)=>{
  assert.equal(addr,'https://api.minepi.com/v2/ads_network/status/'+encodeURIComponent(long));
  return Response.json({identifier:long,mediator_ack_status:++n===1?null:'granted',mediator_granted_at:new Date(time).toISOString()});
 }});
 assert.equal((await (await endpoint(request('/reward',{attempt,adId:long}),env)).json()).error,'ad_pending');
 assert.equal(calls.length,0);
 const r=await endpoint(request('/reward',{attempt,adId:long}),env);
 assert.equal(r.status,200);assert.match(calls[0][2],/^sha256:[0-9a-f]{64}$/);
});
test('completed ad with no provider ID is never confused with a skipped ad or awarded',async()=>{
 const window={};vm.runInNewContext(fs.readFileSync(new URL('../web/client/js/pi-gems.js',import.meta.url),'utf8'),{window,Error});
 const pi={nativeFeaturesList:async()=>['ad_network'],Ads:{isAdReady:async()=>({ready:true}),showAd:async()=>({result:'AD_REWARDED'})}};
 await assert.rejects(window.LastShelterGems.viewAd(pi),/missing_ad_id/);
});
test('reward completion is persisted and automatically retried; reload recovers without another ad',async()=>{
 const storage=new Map(),nodes={};
 const stub=()=>({disabled:false,textContent:'',dataset:{},querySelector:()=>stub()});
 for(const x of ['gemNotice','gemWatch','gemBack','gemBalance','gemBody'])nodes[x]=stub();
 const cards=['rifle','pistol','ammo','med','builder'].map(s=>({...stub(),dataset:{gemSku:s}}));
 const modalRoot={querySelector:x=>nodes[x.slice(1)],querySelectorAll:()=>cards,contains:()=>true};
 let shows=0,attempts=0,rewardRequests=0,balance=0,ready=false,sounds=0;const received=new Set();
 const fetch=async(url,opts)=>{
  let result='ok',data={};
  if(url.includes('/attempt')){attempts++;data.attempt=attempt;}
  if(url.includes('/reward')){rewardRequests++;const b=JSON.parse(opts.body);assert.equal(b.attempt,attempt);assert.equal(b.adId,'rewarded-ad');if(!ready)return Response.json({error:'ad_pending'},{status:409});if(!received.has(b.adId)){received.add(b.adId);balance+=20}else result='already_claimed';}
  return Response.json({result,gems:balance,adsEnabled:true,receipts:[],...data});
 };
 const ls={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 const newClient=()=>{const window={LastShelterGameAudio:{play:(name)=>{assert.equal(name,"coins");sounds++}},LastShelterGemReceiptVersion:2,LastShelterPiLogin:{isVerified:()=>true,identity:{accountRef:owner}},Pi:{nativeFeaturesList:async()=>['ad_network'],Ads:{isAdReady:async()=>({ready:true}),showAd:async()=>{shows++;return {result:'AD_REWARDED',adId:'rewarded-ad'}}}}};
  vm.runInNewContext(fs.readFileSync(new URL('../web/client/js/pi-gems.js',import.meta.url),'utf8'),{window,document:{documentElement:{lang:'en'}},fetch,localStorage:ls,AbortSignal,Date,Error,setTimeout:f=>{f();return 1}});
  return window.LastShelterGems;
 };
 const open=async client=>{client.show({showModal(){},modalRoot,onBack(){},onReceipt:()=>true,getOwned:()=>({})});await new Promise(r=>setImmediate(r));await new Promise(r=>setImmediate(r));};
 let client=newClient();await open(client);await nodes.gemWatch.onclick();
 assert.equal(shows,1);assert.equal(attempts,1);assert.equal(rewardRequests,4);assert.equal(balance,0);assert.equal(sounds,0);
 assert.match(nodes.gemWatch.textContent,/Check ad reward/);
 assert.equal(JSON.parse(storage.get('lastShelterGemAdPendingV1:'+owner)).adId,'rewarded-ad');
 // A new JS runtime represents closing and reopening the game.
 ready=true;client=newClient();await client.recover(()=>true);await open(client);
 assert.equal(balance,20);assert.equal(sounds,1);assert.equal(shows,1);assert.equal(attempts,1);assert.equal(rewardRequests,5);
 assert.equal(storage.has('lastShelterGemAdPendingV1:'+owner),false);
 assert.equal(nodes.gemBalance.textContent,'20');
});
test('SDK failure can record the original attempt without creating another or touching balance',async()=>{
 const events=[],calls=[];
 const {endpoint}=build({audit:async(...args)=>events.push(args),run:async(...args)=>{calls.push(args);return {result:'ok',gems:0,items:[],orders:[]}}});
 const r=await endpoint(request('/attempt',{attempt,event:'missing_ad_id'}),env);
 assert.equal(r.status,200);assert.equal((await r.json()).result,'recorded');
 assert.deepEqual(events,[[owner,attempt,'rejected','missing_ad_id']]);
 assert.equal(calls[0][0],'status');
 assert.equal((await endpoint(request('/attempt',{attempt,event:'granted'}),env)).status,400);
 assert.equal(events.length,1);
});
