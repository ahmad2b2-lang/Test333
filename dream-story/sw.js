// Dream Story: keeps a copy of the app on the device so it opens without internet.
const C = 'ds-app-v1';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const FONTS = 'https://cdn.jsdelivr.net/npm/@fontsource-variable/';

self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ds-app-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

const keep = async (req, res) => { if (res.ok) { const c = await caches.open(C); await c.put(req, res); } };

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  // Lettering: saved copy first.
  if (e.request.url.startsWith(FONTS)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { keep(e.request, r.clone()).catch(() => {}); return r; })));
    return;
  }
  if (u.origin !== location.origin || !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  // App files: newest first, saved copy when offline or when the connection is very slow.
  const net = fetch(e.request).then(r => { keep(e.request, r.clone()).catch(() => {}); return r; });
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const saved = () => caches.match(e.request, { ignoreSearch: true }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined));
    const slow = new Promise(r => setTimeout(r, 3500)).then(saved);
    try { return (await Promise.race([net, slow])) || (await net); }
    catch { return (await saved()) || Response.error(); }
  })());
});
