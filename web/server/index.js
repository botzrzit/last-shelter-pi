// Site/Worker entry point only. A separately deployed Neon Function owns all account/payment state.
const allowed=p=>/^\/api\/(?:shelter-save\/pi(?:\/(?:session|config))?|shelter-ranks\/pi(?:\/[a-z-]+)?|pi\/(?:config|orders|approve|complete|receipts|gems(?:\/(?:buy|reward|attempt))?))$/.test(p);
const json=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(!url.pathname.startsWith('/api/')){
  if(req.method!=='GET'&&req.method!=='HEAD')return json(405,{error:'method'});
  const target=url.pathname==='/'?new URL('/index.html',url):url;
  const response=await env.ASSETS.fetch(new Request(target,req));
  if(response.status!==200||!target.pathname.startsWith('/assets/')||!/\.(?:webp|png|jpe?g|svg|wav|mp3|dat)$/i.test(target.pathname))return response;
  const headers=new Headers(response.headers);
  headers.set('Cache-Control','public, max-age=3600');
  if(target.pathname.endsWith('.dat'))headers.set('Content-Type','application/octet-stream');
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
 }
 if(!allowed(url.pathname))return json(404,{error:'not_found'});
 if(req.headers.has('Origin')&&req.headers.get('Origin')!==url.origin)return json(403,{error:'origin'});
 const site=req.headers.get('Sec-Fetch-Site');
 if(site&&site!=='same-origin'&&site!=='none')return json(403,{error:'origin'});
 if(!['GET','HEAD'].includes(req.method)&&req.headers.get('Origin')!==url.origin)return json(403,{error:'origin'});
 if(!env.PI_PROXY_SECRET||env.PI_PROXY_SECRET.length<43||!env.PI_NEON_FUNCTION_URL||env.PI_GAME_ORIGIN!==url.origin){
  if(url.pathname==='/api/shelter-save/pi/config')return json(200,{loginEnabled:false,network:'mainnet',sdkSandbox:false});
  if(url.pathname==='/api/pi/config')return json(200,{enabled:false,network:'mainnet'});
  return json(503,{error:'unconfigured'});
 }
 let backend;
 try{backend=new URL(env.PI_NEON_FUNCTION_URL);
  if(backend.protocol!=='https:'||!backend.hostname.endsWith('.neon.tech')||backend.username||backend.password||backend.pathname!=='/'||backend.search||backend.hash)throw Error();
 }catch{return json(503,{error:'unconfigured'});}
 const headers=new Headers();
 for(const name of ['origin','sec-fetch-site','authorization','cookie','content-type','x-shelter-save-account','x-shelter-rank-alias']){
  if(req.headers.has(name))headers.set(name,req.headers.get(name));
 }
 headers.set('X-LS-Proxy',env.PI_PROXY_SECRET);
 try{
  const upstream=new URL(url.pathname+url.search,backend).href;
  const init={method:req.method,headers,redirect:'manual'};
  if(req.method!=='GET'&&req.method!=='HEAD'&&req.body) init.body=req.body;
  if(typeof AbortSignal.timeout==='function') init.signal=AbortSignal.timeout(url.pathname==="/api/shelter-save/pi/session"&&req.method==="POST"?22000:10500);
  const response=await fetch(upstream,init);
  if(response.status>=300&&response.status<400){
   console.warn('pi_proxy_upstream_redirect',response.status);
   return json(503,{error:'backend_unavailable'});
  }
  return response;
 }catch(e){
  const details=String(e?.message??'');
  const reason=/dns|resolve/i.test(details)?'dns':/tls|certificate/i.test(details)?'tls':/redirect/i.test(details)?'redirect':/body|stream|duplex/i.test(details)?'body':/connect|network/i.test(details)?'connection':/timeout|abort/i.test(details)?'timeout':'unknown';
  console.warn('pi_proxy_failed',reason);
  return json(503,{error:'backend_unavailable'});
 }
}};
