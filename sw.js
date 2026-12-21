const CACHE = 'pb-tracker-4.1.1-v3';
const ASSETS = ['./','./index.html','./style.css','./core.js','./app.js','./recovery.js','./cloud-core-411.js','./extensions.js','./cloud-ui.js','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k=>k.startsWith('pb-tracker-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', event => {
  const request=event.request;
  if (request.method!=='GET'||new URL(request.url).origin!==self.location.origin) return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try {
      const response=await fetch(request,{cache:'no-cache'});
      if(response.ok && (request.mode==='navigate'||ASSETS.some(asset=>new URL(asset,self.location).href===request.url))) {
        await cache.put(request,response.clone()).catch(()=>{});
      }
      return response;
    } catch(err) {
      return (await cache.match(request))||(request.mode==='navigate'&&await cache.match('./index.html'))||Response.error();
    }
  })());
});
