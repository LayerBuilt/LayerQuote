/* LayerBuilt Shop: keeps a copy of the app on this device so it opens with no signal.
   Online it always uses the newest files; offline it uses the saved copy. Your shop data is not in here. */
const NAME = 'layerbuilt-shop-2026.12.28n';
const FILES = ['./', 'index.html', 'studio.js', 'vendor.js', 'qr.js', 'cad.js', 'cad-engine.js', 'cad-solid.js', 'cad-starters.jpg', 'cad-starters2.jpg', 'scan.js', 'icon.png', 'manifest.webmanifest'];
const HOME = new URL('./', self.location).href;
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(NAME).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('layerbuilt-shop-') && k !== NAME).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || !r.url.startsWith(HOME)) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), saved = await c.match(r, { ignoreSearch: true }) || (r.mode === 'navigate' ? await c.match('index.html') : undefined);
    const net = fetch(r).then(x => { if (x.ok && x.status === 200) c.put(r, x.clone()).catch(() => {}); return x; });
    if (!saved) return net;
    const late = new Promise(k => setTimeout(k, 4000, saved)); net.catch(() => {});
    try { const x = await Promise.race([net, late]); return x.ok ? x : saved; } catch (err) { return saved; }
  })());
});
