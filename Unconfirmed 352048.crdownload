/* LayerQuote offline support. Network first, so updates always show when you are online. */
const V='layerquote-v1';
const CORE=['./','./index.html','./icon.png','./manifest.webmanifest'];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(V).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
function timeout(ms){return new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))}
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    e.respondWith(
      Promise.race([fetch(r),timeout(4000)]).then(res=>{
        if(res&&res.ok){const c=res.clone();caches.open(V).then(ca=>ca.put(r,c))}
        return res;
      }).catch(()=>caches.match(r).then(m=>m||caches.match('./index.html')))
    );
  }else if(u.hostname==='cdnjs.cloudflare.com'){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{
      const c=res.clone();caches.open(V).then(ca=>ca.put(r,c));return res;
    })));
  }
});
