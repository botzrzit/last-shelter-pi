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

test('new ammo purchases grant 30 rounds at the same cost and legacy ammo remains recoverable at 60',async()=>{
 const oldItems=["ammo"];let buys=0;
 const old=createGemHandler({authenticate:async()=>"pi_"+"a".repeat(64),run:async(op)=>{
  if(op==="buy")buys++;
  return {gems:90,result:"ok",items:oldItems};
 }});
 const owned=await (await old(request('/buy',{sku:'ammo30'}),env)).json();
 assert.equal(owned.result,"owned");assert.equal(owned.ammoPackRounds,30);assert.equal(owned.receipts[0].grants.ammo,60);
 assert.equal((await old(request('/buy',{sku:'ammo'}),env)).status,409);assert.equal(buys,0);
 const fresh=createGemHandler({authenticate:async()=>"pi_"+"b".repeat(64),run:async(op,owner,sku,cost)=>{
  if(op==="status")return {gems:90,result:"ok",items:[]};
  assert.equal(sku,"ammo30");assert.equal(cost,35);return {gems:55,result:"ok",items:[sku]};
 }});
 const receipt=await (await fresh(request('/buy',{sku:'ammo30'}),env)).json();
 assert.equal(receipt.gems,55);assert.equal(receipt.receipts[0].grants.ammo,30);
});
