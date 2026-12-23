(()=>{
"use strict";
const base="/api/pi", tokenPattern=/^[A-Za-z0-9_.~+/=-]{16,4096}$/;
let token=null, running=false, enabled=false, refreshJob=null;
const recovery=new Map(), confirmed=new Set(), listeners=new Set();
const gate=()=>window.LastShelterPiLogin;
const publish=()=>{for(const cb of listeners)cb();};
async function api(path,{body,accessToken}={}){
 const opts={credentials:"same-origin",mode:"same-origin",redirect:"error",cache:"no-store",signal:AbortSignal.timeout(30000),headers:{Accept:"application/json"}};
 if(body){opts.method="POST";opts.body=JSON.stringify(body);opts.headers["Content-Type"]="application/json";}
 if(accessToken)opts.headers.Authorization="Bearer "+accessToken;
 const res=await fetch(base+path,opts);
 if(!res.ok||!res.headers.get("content-type")?.includes("application/json"))throw Error("pi");
 return res.json();
}
async function refresh(){
 if(!gate()?.isVerified())return false;
 if(!refreshJob)refreshJob=api("/config").then(r=>enabled=r.enabled===true&&r.network==="mainnet",()=>enabled=false)
 .finally(()=>{refreshJob=null;publish();});
 return refreshJob;
}
const onIncomplete=p=>{
 if(typeof p?.identifier==="string"&&typeof p?.transaction?.txid==="string"&&!confirmed.has(p.identifier))recovery.set(p.identifier,p.transaction.txid);
};
async function complete(paymentId,txid){
 const r=await api("/complete",{body:{paymentId,txid},accessToken:token});
 if(r.state!=="verified"||r.network!=="mainnet")throw Error("receipt");
 recovery.delete(paymentId);confirmed.add(paymentId);return r;
}
async function authorize(){
 const pi=await gate().getSDK();
 if(!token){
  const login=await pi.authenticate(["username","payments"],onIncomplete);
  if(typeof login?.accessToken!=="string"||!tokenPattern.test(login.accessToken))throw Error("login");
  token=login.accessToken;
 }
 return pi;
}
async function buy(product,onReceipt){
 if(running||!enabled||!gate()?.isVerified()||!product?.amount||!navigator.onLine)return "unavailable";
 running=true;publish();
 try{
  const pi=await authorize();
  // Reconcile a previous signed charge before opening another checkout.
  if(recovery.size){
   for(const [id,txid] of recovery){onReceipt(await complete(id,txid));}
   return "recovered";
  }
  const order=await api("/orders",{body:{sku:product.id},accessToken:token});
  if(order.network!=="mainnet"||order.paymentData?.amount!==Number(product.amount))throw Error("price");
  return await new Promise(resolve=>{
   let done=false,completion=null,approval=null;
   const timeout=setTimeout(()=>finish("pending"),240000);
   function finish(result){if(done)return;done=true;clearTimeout(timeout);resolve(result);}
   try{
    const launched=pi.createPayment(order.paymentData,{
     onReadyForServerApproval:id=>{if(done||approval)return;approval=api("/approve",{body:{paymentId:id},accessToken:token})
      .then(r=>{if(r.state!=="approved")throw Error("approve");}).catch(()=>finish("unavailable"));},
     onReadyForServerCompletion:(id,txid)=>{
      if(completion||confirmed.has(id))return;
      recovery.set(id,txid);
      completion=complete(id,txid).then(r=>{const delivered=onReceipt(r);finish(delivered===false?"recorded":"verified");},()=>finish("pending"));
     },
     onCancel:()=>finish("cancelled"),
     onError:(_error,p)=>{
      onIncomplete(p);finish(p?.transaction?.txid?"pending":"unavailable");
     }
    });
    Promise.resolve(launched).catch(()=>finish("unavailable"));
   }catch{finish("unavailable");}
  });
 }catch{token=null;return recovery.size?"pending":"unavailable";}
 finally{running=false;publish();}
}
async function recover(onReceipt){
 if(!gate()?.isVerified())return;
 let cursor=null;
 do{
  const r=await api("/receipts"+(cursor?"?after="+encodeURIComponent(cursor):""));
  if(!Array.isArray(r.receipts)||!gate()?.isVerified())return;
  r.receipts.forEach(onReceipt);cursor=r.next;
 }while(typeof cursor==="string"&&/^[0-9]{1,16}$/.test(cursor));
}
window.LastShelterPiCheckout=Object.freeze({
 buy,recover,refresh,get enabled(){return enabled;},get running(){return running;},
 onChange(listener){listeners.add(listener);return ()=>listeners.delete(listener);}
});
void refresh();
})();
