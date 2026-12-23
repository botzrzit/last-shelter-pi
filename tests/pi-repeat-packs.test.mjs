import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {handlePi} from '../neon/checkout.mjs';
const origin='https://fixture.invalid',owner='pi_'+'a'.repeat(64),uid='test-owner',token='a'.repeat(32);
const env={PI_PAYMENTS_MODE:'mainnet',PI_ENABLE_PAID_CHECKOUT:'true',PI_SERVER_API_KEY:'test-only-'.repeat(4),PI_ORDER_HMAC_HEX:'a'.repeat(64),PI_MAINNET_RECIPIENT:'G'+'A'.repeat(55),PI_ALLOWED_ORIGIN:origin,PI_OWNER:async()=>owner};
const req=(p,b)=>new Request(origin+'/api/pi/'+p,{method:'POST',headers:{'content-type':'application/json',origin,authorization:'Bearer '+token},body:JSON.stringify(b)});
test('server makes a different order ID for every authorized purchase of same Pi pack',async()=>{
 const rows=[];const e={...env,PI_DB:{create:async r=>rows.push(r)}};
 const fetcher=async u=>{assert.equal(u,'https://api.minepi.com/v2/me');return Response.json({uid,credentials:{scopes:['payments']}});};
 for(const sku of ['ammo','medical','builder','coins','crewboost']){
  const a=await handlePi(req('orders',{sku}),e,{fetcher});const b=await handlePi(req('orders',{sku}),e,{fetcher});
  assert.equal(a.status,201);assert.equal(b.status,201);
  const first=await a.json(),second=await b.json();assert.notEqual(first.orderId,second.orderId);
  assert.equal(first.paymentData.amount,second.paymentData.amount);
  assert.notEqual(first.paymentData.metadata.orderSignature,second.paymentData.metadata.orderSignature);
 }
 assert.equal(rows.length,10);
});
test('browser checkout permits same Pi pack after prior completion without double delivery',async()=>{
 let staleCallback;const counts={orders:0,payments:0,receipt:0},delivered=[],ctx={window:{},Error,AbortSignal,Set,Map,Promise,navigator:{onLine:true},setTimeout,clearTimeout};
 ctx.fetch=async(url,opts)=>({ok:true,headers:{get:()=> 'application/json'},json:async()=>{
  if(url.endsWith('/config'))return {enabled:true,network:'mainnet'};
  if(url.endsWith('/orders')){counts.orders++;return {network:'mainnet',paymentData:{amount:.3,metadata:{orderId:String(counts.orders)}}};}
  if(url.endsWith('/approve'))return {state:'approved'};
  if(url.endsWith('/complete')){const {paymentId}=JSON.parse(opts.body);counts.receipt++;return {state:'verified',network:'mainnet',orderId:paymentId,grants:{ammo:100}};}
  throw Error('unexpected endpoint');
 }});
 const pi={authenticate:async()=>({accessToken:token}),createPayment:async(data,cbs)=>{
  counts.payments++;const id=data.metadata.orderId;
  cbs.onReadyForServerApproval(id);
  await new Promise(r=>setImmediate(r));
  cbs.onReadyForServerCompletion(id,'tx-'+id);
  staleCallback=()=>cbs.onReadyForServerCompletion(id,'tx-'+id);
  // duplicate SDK completion callback must not grant a second time.
  cbs.onReadyForServerCompletion(id,'tx-'+id);
 }};
 ctx.window.LastShelterPiLogin={isVerified:()=>true,getSDK:async()=>pi};
 vm.createContext(ctx);vm.runInContext(fs.readFileSync(new URL('../web/client/js/pi-checkout.js',import.meta.url),'utf8'),ctx);
 const c=ctx.window.LastShelterPiCheckout;await c.refresh();
 const p={id:'ammo',amount:'0.3'};const onReceipt=r=>(delivered.push(r.orderId),true);
 assert.equal(await c.buy(p,onReceipt),'verified');staleCallback();assert.equal(await c.buy(p,onReceipt),'verified');
 assert.deepEqual(delivered,['1','2']);assert.deepEqual(counts,{orders:2,payments:2,receipt:2});
});
