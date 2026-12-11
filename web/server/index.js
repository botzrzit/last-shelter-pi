// Site/Worker entry point only. A separately deployed Neon Function owns all account/payment state.
const allowed=p=>/^\/api\/(?:shelter-save\/pi(?:\/(?:session|config))?|shelter-ranks\/pi(?:\/[a-z-]+)?|pi\/(?:config|orders|approve|complete|receipts))$/.test(p);
const json=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
export default {async fetch(req,env){
 const url=new URL(req.url);
 if(!url.pathname.startsWith('/api/')){
  if(req.method!=='GET'&&req.method!=='HEAD')return json(405,{error:'method'});
  const target=url.pathname==='/'?new URL('/index.html',url):url;
  return env.ASSETS.fetch(new Request(target,req));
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
  const response=await fetch(new URL(url.pathname+url.search,backend),{method:req.method,body:req.body,headers,duplex:'half',
   redirect:'error',signal:AbortSignal.timeout(26000)});
  return response;
 }catch{return json(503,{error:'backend_unavailable'});}
}};
