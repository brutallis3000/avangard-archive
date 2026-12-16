// Revalidate documents and campaign data. Only content-addressed files are immutable.
const CACHE_NAME = 'avangard-pwa-v24.4';
const home = new URL('./',self.registration.scope).href;
const shell = [
  './static/av/00d64188a7ac40c111d5.webp',
  './static/av/112e2828f9c7b4070dde.jpg',
  './static/av/1707f5bb53824666c035.webp',
  './static/av/1edcfd00add24ab7d3d5.woff2',
  './static/av/7607354f1c7c3affaa83.woff2',
  './static/av/9e9ef43b371c4b45c685.jpg',
  './','./sheet.html','./manifest.json','./icon-192.png?v=3','./icon-512.png?v=3'];
const keyFor = url => url.pathname==='/' || url.pathname==='/index.html' ? home :
  url.pathname==='/sheet.html' ? new URL('sheet.html',home).href : url.href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    await Promise.allSettled(shell.map(async path=>{
      const req=new Request(new URL(path,home),{cache:'force-cache',priority:'low'});
      const res=await fetch(req);
      if(res.ok)await cache.put(req,res);
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||req.headers.has('range'))return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  const immutable=url.pathname==='/assets/vendor/supabase-2.120.1.js'||/^\/static\/av\/[0-9a-f]{20}\.(jpg|webp|woff2)$/.test(url.pathname);
  const doc=req.mode==='navigate'||url.pathname.endsWith('.html');
  const db=url.pathname==='/db.json';
  if(!immutable&&!doc&&!db&&!['style','image','manifest','script','font'].includes(req.destination))return;
  const key=keyFor(url);
  const cache=caches.open(CACHE_NAME);
  const job=(async()=>{
    if(immutable){
      const hit=await cache.then(c=>c.match(key)).catch(()=>null);
      if(hit)return {response:hit};
    }
    try{
      const response=await fetch(req,doc||db||['style','script'].includes(req.destination)?{cache:'no-cache'}:{});
      if(response.ok && response.type==='basic' && !response.redirected && !/no-store/i.test(response.headers.get('cache-control')||'')){
        const copy=response.clone();
        return {response,write:cache.then(c=>c.put(key,copy)).catch(()=>{})};
      }
      return {response};
    }catch(error){
      const hit=await cache.then(c=>c.match(key)).catch(()=>null);
      if(hit)return {response:hit};
      throw error;
    }
  })();
  event.respondWith(job.then(j=>j.response));
  event.waitUntil(job.then(j=>j.write).catch(()=>{}));
});