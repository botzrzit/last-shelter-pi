/** Server-only. Never import from or deploy into the game's static asset tree. */
export const PI_CATALOG = Object.freeze({
  coins: Object.freeze({ stroops: 10_000_000, grants: Object.freeze({ coins: 250 }) }),
  starter: Object.freeze({ stroops: 1_000_000, grants: Object.freeze({ wood: 120, scrap: 48 }) }),
  pistol: Object.freeze({ stroops: 2_000_000, grants: Object.freeze({ pistol: 1, ammo: 50 }) }),
  timber: Object.freeze({ stroops: 2_000_000, grants: Object.freeze({ wood: 240, scrap: 16 }) }),
  salvage: Object.freeze({ stroops: 2_500_000, grants: Object.freeze({ wood: 40, scrap: 168 }) }),
  builder: Object.freeze({ stroops: 3_000_000, grants: Object.freeze({ wood: 340, scrap: 128, stone: 72 }) }),
  weapon: Object.freeze({ stroops: 3_000_000, grants: Object.freeze({ weapon: 1, ammo: 50 }) }),
  ammo: Object.freeze({ stroops: 3_000_000, grants: Object.freeze({ ammo: 100 }) }),
  masonry: Object.freeze({ stroops: 4_000_000, grants: Object.freeze({ wood: 96, scrap: 40, stone: 200 }) }),
  crewboost: Object.freeze({ stroops: 4_000_000, grants: Object.freeze({ crewBoostDays: 1 }) }),
  medical: Object.freeze({ stroops: 4_500_000, grants: Object.freeze({ wood: 48, scrap: 48, med: 20 }) }),
  defender: Object.freeze({ stroops: 6_000_000, grants: Object.freeze({ wood: 600, scrap: 260, stone: 192, med: 12 }) }),
  logistics: Object.freeze({ stroops: 8_000_000, grants: Object.freeze({ wood: 820, scrap: 336, stone: 280 }) }),
  shelter: Object.freeze({ stroops: 10_000_000, grants: Object.freeze({ wood: 1000, scrap: 440, stone: 340, med: 24 }) }),
});
const API = 'https://api.minepi.com/v2', NETWORK = 'Pi Network', CURRENCY = 'PI';
const ORDER_TTL_MS = 15 * 60_000, LEASE_MS = 30_000, CLOCK_SKEW_MS = 90_000;
const HEX64 = /^[0-9a-f]{64}$/i, TXID = HEX64, ORDER_ID = /^[0-9a-f]{32}$/, PAYMENT_ID = /^[a-zA-Z0-9_-]{1,160}$/;
const WALLET = /^G[A-Z2-7]{55}$/;
const ROUTES = new Set(['/api/pi/config','/api/pi/orders','/api/pi/receipts','/api/pi/approve','/api/pi/complete']);
class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}
const fail = (status, code) => { throw new HttpError(status, code); };
function json(status, data) {
  return new Response(JSON.stringify(data), {status, headers: {
    'content-type':'application/json; charset=utf-8','cache-control':'no-store, private',
    'x-content-type-options':'nosniff','content-security-policy':"default-src 'none'",'referrer-policy':'no-referrer',
  }});
}
const bytes = hex => Uint8Array.from(hex.match(/../g), v => Number.parseInt(v, 16));
const hex = bin => [...new Uint8Array(bin)].map(x => x.toString(16).padStart(2, '0')).join('');
const randomId = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const epochMillis = value => {
  const parsed=typeof value==='number'?value:
    typeof value==='string'&&/^[1-9]\d{0,15}$/.test(value)?Number(value):NaN;
  if(!Number.isSafeInteger(parsed)||parsed<=0)fail(500,'order_timestamp_invalid');
  return parsed;
};
const orderBytes = (o) => new TextEncoder().encode(JSON.stringify([
  'last-shelter.pi.mainnet.v1',o.id,o.uid,o.sku,o.amount_stroops,o.grants_json,o.memo,
  o.currency,o.network,o.recipient,epochMillis(o.issued_ms),epochMillis(o.expires_ms),
]));
const importKey = (key) => crypto.subtle.importKey('raw',bytes(key),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
const sign = async (o, key) => hex(await crypto.subtle.sign('HMAC',key,orderBytes(o)));
const verify = (o, sig, key) => typeof sig==='string' && HEX64.test(sig) &&
  crypto.subtle.verify('HMAC',key,bytes(sig),orderBytes(o));
function parseStroops(v) {
  if(typeof v!=='number'||!Number.isFinite(v)) return null;
  const m = /^(\d{1,8})(?:\.(\d{1,7}))?$/.exec(String(v));
  return m ? Number(m[1]) * 10_000_000 + Number((m[2]||'').padEnd(7,'0')) : null;
}
function safeOrigin(v) {
  try {
    const u = new URL(v);
    return u.protocol === 'https:' && u.origin === v;
  } catch { return false; }
}
function configured(env) {
  return env?.PI_PAYMENTS_MODE==='mainnet' && env.PI_ENABLE_PAID_CHECKOUT==='true' && typeof env.PI_SERVER_API_KEY==='string' &&
    /^[!-~]{20,512}$/.test(env.PI_SERVER_API_KEY) &&
    typeof env.PI_ORDER_HMAC_HEX==='string' && HEX64.test(env.PI_ORDER_HMAC_HEX) &&
    typeof env.PI_MAINNET_RECIPIENT==='string' && WALLET.test(env.PI_MAINNET_RECIPIENT) &&
    safeOrigin(env.PI_ALLOWED_ORIGIN) && typeof env.PI_DB?.create==='function' && typeof env.PI_OWNER==='function';
}
async function smallJson(req) {
  if((req.headers.get('content-type')||'').split(';')[0].trim().toLowerCase()!=='application/json') fail(415,'json_required');
  if(!req.body) fail(400,'bad_body');
  const chunks = req.body.getReader(), max = 8_192;
  const out = new Uint8Array(max); let size=0;
  try {
    while(true) {
      const {done,value} = await chunks.read();
      if(done) break;
      if(size+value.length>max){ void chunks.cancel(); fail(413,'body_too_large'); }
      out.set(value,size); size+=value.length;
    }
  } finally { chunks.releaseLock(); }
  let body;
  try { body = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(out.subarray(0,size))); }
  catch { fail(400,'bad_body'); }
  if(!body || typeof body!=='object' || Array.isArray(body)) fail(400,'bad_body');
  return body;
}
function exactKeys(body, keys) {
  if(Object.keys(body).length!==keys.length || keys.some(k=>!Object.hasOwn(body,k))) fail(400,'bad_body');
}
function bearer(req) {
  const match=/^Bearer ([A-Za-z0-9_.~+\/=-]{16,4096})$/.exec(req.headers.get('authorization')||'');
  if(!match) fail(401,'pi_auth_required');
  return match[1];
}
function platform(fetcher, apiKey) {
  return async ( path, { token, method='GET', payload }={} )=>{
    try {
      const headers = {authorization:token?'Bearer '+token:'Key '+apiKey,accept:'application/json'};
      if(payload) headers['content-type']='application/json';
      const response=await fetcher(API+path, {
        method,headers,body:payload?JSON.stringify(payload):undefined,
        signal:AbortSignal.timeout(7000),redirect:'error',cache:'no-store',
      });
      if(!response.ok) {
        if(token && [401,403].includes(response.status)) fail(401,'pi_auth_required');
        if(!token && response.status===404 && method==='GET') fail(404,'payment_not_found');
        fail(502,'pi_unavailable');
      }
      return await response.json();
    } catch (e) {
      if(e instanceof HttpError) throw e;
      fail(502,'pi_unavailable');
    }
  };
}
async function verifiedUid(api,req) {
  const me=await api('/me',{token:bearer(req)});
  if(typeof me?.uid!=='string'||!me.uid||me.uid.length>180) fail(401,'pi_auth_required');
  if(!Array.isArray(me.credentials?.scopes)||!me.credentials.scopes.includes('payments')) fail(403,'payments_scope_required');
  return me.uid;
}
async function checkPayment(p,o,pid,key) {
  if(p?.identifier!==pid || p.user_uid!==o.uid || p.direction!=='user_to_app' ||
    p.network!==o.network || p.network!==NETWORK || p.to_address!==o.recipient ||
    parseStroops(p.amount)!==o.amount_stroops || p.memo!==o.memo ||
    p.metadata?.orderId!==o.id || p.metadata?.sku!==o.sku || p.metadata?.currency!==CURRENCY ||
    !(await verify(o,p.metadata?.orderSignature,key))) fail(409,'payment_mismatch');
  // The documented U2A DTO is native Pi and has no currency field. Do not silently accept
  // an extended DTO naming another currency or a non-native asset.
  if((p.currency!==undefined && p.currency!==CURRENCY) ||
     (p.asset_code!==undefined && p.asset_code!==CURRENCY) ||
     (p.asset_type!==undefined && p.asset_type!=='native') ||
     (p.asset_issuer!==undefined && p.asset_issuer!==null)) fail(409,'payment_mismatch');
  const at=Date.parse(p.created_at),issued=epochMillis(o.issued_ms),expires=epochMillis(o.expires_ms);
  if(!Number.isFinite(at)||at<issued-CLOCK_SKEW_MS||at>expires+CLOCK_SKEW_MS) fail(409,'payment_mismatch');
  if(p.status?.cancelled!==false || p.status?.user_cancelled!==false) fail(409,'payment_cancelled_or_unknown');
  return p;
}
function completedTxn(p,txid) {
  return p.status.developer_approved===true&&p.status.developer_completed===true&&
    p.status.transaction_verified===true&&p.transaction?.verified===true&&
    typeof p.transaction.txid==='string'&&TXID.test(p.transaction.txid)&&p.transaction.txid.toLowerCase()===txid;
}
function receipt(order) {
  return {state:'verified', orderId:order.id, paymentId:order.payment_id, sku:order.sku,
    amount:order.amount_stroops/10_000_000,currency:order.currency,network:'mainnet',
    grants:JSON.parse(order.grants_json)};
}
/** Returns a Response for Pi routes, null for all other paths. No live activity occurs while off. */
export async function handlePi(request,env,{fetcher=globalThis.fetch,now=Date.now}={}) {
  const u=new URL(request.url),path=u.pathname;
  if(!ROUTES.has(path))return null;
  const enabled=configured(env) && u.origin===env.PI_ALLOWED_ORIGIN;
  try {
    if(request.method!==(['/api/pi/config','/api/pi/receipts'].includes(path)?'GET':'POST')) fail(405,'method_not_allowed');
    const from=request.headers.get('origin');
    if(from&&from!==u.origin || request.method==='POST'&&from!==u.origin) fail(403,'wrong_origin');
    if(path==='/api/pi/config') return json(200,{enabled,network:'mainnet',sdkSandbox:false});
    const db=env.PI_DB;
    if(path==='/api/pi/receipts'){
      if(!db || !safeOrigin(env.PI_ALLOWED_ORIGIN)||u.origin!==env.PI_ALLOWED_ORIGIN) fail(503,'pi_unconfigured');
      const owner=await env.PI_OWNER(request);
      if(!owner)fail(401,'pi_auth_required');
      const after=u.searchParams.get('after')??'';
      if(after&&!/^[0-9]{1,16}$/.test(after))fail(400,'cursor');
      const rows=await db.receipts(owner,after||'0');
      return json(200,{receipts:rows.slice(0,100).map(receipt),next:rows.length>100?String(rows[99].seq):null});
    }
    if(!enabled) fail(503,'pi_unconfigured');
    const body=await smallJson(request);
    const api=platform(fetcher,env.PI_SERVER_API_KEY),uid=await verifiedUid(api,request);
    const owner=await env.PI_OWNER(request,uid);
    if(!owner)fail(403,'pi_account_mismatch');
    const key=await importKey(env.PI_ORDER_HMAC_HEX);
    if(path==='/api/pi/orders'){
      exactKeys(body,['sku']);
      if(typeof body.sku!=='string'||!Object.hasOwn(PI_CATALOG,body.sku)) fail(400,'unknown_package');
      const pack=PI_CATALOG[body.sku],t=now();
      const order={id:randomId(),uid,owner,sku:body.sku,amount_stroops:pack.stroops,grants_json:JSON.stringify({...pack.grants,coins:Math.round(pack.stroops/200000)*5}),
        memo:'Last Shelter: '+body.sku,currency:CURRENCY,network:NETWORK,
        recipient:env.PI_MAINNET_RECIPIENT,issued_ms:t,expires_ms:t+ORDER_TTL_MS};
      const orderSignature=await sign(order,key);
      await db.create(order);
      return json(201,{orderId:order.id,network:'mainnet',expiresAt:order.expires_ms,
        paymentData:{amount:pack.stroops/10_000_000,memo:order.memo,
          metadata:{orderId:order.id,sku:order.sku,currency:CURRENCY,orderSignature}}});
    }
    const approve=path==='/api/pi/approve';
    exactKeys(body,approve?['paymentId']:['paymentId','txid']);
    if(typeof body.paymentId!=='string'||!PAYMENT_ID.test(body.paymentId))fail(400,'invalid_payment_id');
    if(!approve&&(typeof body.txid!=='string'||!TXID.test(body.txid)))fail(400,'invalid_txid');
    const pid=body.paymentId,txid=body.txid?.toLowerCase(),endpoint='/payments/'+encodeURIComponent(pid);
    let p=await api(endpoint),id=p?.metadata?.orderId;
    if(p?.user_uid!==uid||typeof id!=='string'||!ORDER_ID.test(id)) fail(404,'order_not_found');
    let order=await db.read(id);
    if(!order||order.uid!==uid||order.owner_key!==owner)fail(404,'order_not_found');
    if(order.recipient!==env.PI_MAINNET_RECIPIENT)fail(409,'merchant_changed');
    await checkPayment(p,order,pid,key);
    if(!order.payment_id&&approve){
      if(now()>order.expires_ms)fail(409,'order_expired');
      order=await db.bind(id,pid,now())||await db.read(id);
    }
    if(!order||order.payment_id!==pid)fail(409,'payment_not_bound');
    if(approve&&p.status.developer_approved===true){
      await db.approved(id,pid,now());
      return json(200,{state:'approved',orderId:id,paymentId:pid});
    }
    if(!approve){
      if(p.status.developer_approved!==true)fail(409,'payment_not_approved');
      if(typeof p.transaction?.txid!=='string'||!TXID.test(p.transaction.txid))fail(409,'transaction_pending');
      if(p.transaction.txid.toLowerCase()!==txid)fail(409,'transaction_mismatch');
      if(order.verified_ms!==null){
        if(order.txid!==txid||!completedTxn(p,txid))fail(409,'transaction_mismatch');
        return json(200,receipt(order));
      }
    }
    const nonce=randomId();
    if(!(await db.lease(id,pid,nonce,now())))fail(409,'payment_processing_retry');
    try {
      // Re-read under the durable lease; concurrent retries never initiate two mutations.
      p=await checkPayment(await api(endpoint),order,pid,key);
      if(approve) {
        if(p.status.developer_approved!==true) {
          p=await checkPayment(await api(endpoint+'/approve',{method:'POST'}),order,pid,key);
          if(p.status.developer_approved!==true)fail(502,'pi_approval_unconfirmed');
        }
        await db.approved(id,pid,now());
        return json(200,{state:'approved',orderId:id,paymentId:pid});
      }
      // Completion after retries/crash is reconciled from Pi's already-completed verified DTO.
      if(p.status.developer_approved!==true)fail(409,'payment_not_approved');
      if(typeof p.transaction?.txid!=='string'||!TXID.test(p.transaction.txid))fail(409,'transaction_pending');
      if(p.transaction.txid.toLowerCase()!==txid)fail(409,'transaction_mismatch');
      if(p.status.developer_completed!==true) {
        p=await checkPayment(await api(endpoint+'/complete',{method:'POST',payload:{txid}}),order,pid,key);
      }
      if(!completedTxn(p,txid))fail(409,'payment_not_verified');
      if(!(await db.approved(id,pid,now())))fail(409,'payment_not_bound');
      const verified=await db.verify(id,pid,txid,now())||await db.read(id);
      if(!verified||verified.payment_id!==pid||verified.txid!==txid||verified.verified_ms===null)fail(409,'transaction_already_used');
      return json(200,receipt(verified));
    } finally { await db.release(id,nonce); }
  } catch(e) {
    const status=e instanceof HttpError?e.status:500,code=e instanceof HttpError?e.code:'internal_error';
    if(path==='/api/pi/approve'||path==='/api/pi/complete')console.warn('pi_checkout_rejected',path,status,code);
    return json(status,{error:code});
  }
}
