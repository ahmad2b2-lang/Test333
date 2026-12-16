// Talk Buddy service worker: install to home screen, open on a weak connection, show check-in notifications.
// Only files in /chinese/ are cached (network first). Supabase, AI and audio requests are never touched.
const CACHE = 'zh-app-v7';
const SHELL = ['./', './index.html', './tutor-art.js', './hawwii-art.js', './sounds.js', './vendor/supabase.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/badge-96.png', './icons/tutor-192.png', './icons/hawwii-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(f => c.add(f).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('zh-app-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith('/chinese/')) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html'))));
});

const scopeUrl = p => new URL(p || './', self.registration.scope).href;

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: '小月', body: e.data && e.data.text() }; }
  // Check-ins come from the tutor of the path being learned; the page keeps that path in the 'tb-meta' cache.
  const path = caches.open('tb-meta').then(c => c.match('./__path')).then(r => r ? r.text() : 'zh').catch(() => 'zh');
  e.waitUntil(Promise.all([
    path.then(p => self.registration.showNotification(d.title || (p === 'om' ? 'Hawwii' : '小月'), {
      body: d.body || '', tag: d.tag || 'zh', renotify: true,
      icon: d.icon || (p === 'om' ? 'icons/hawwii-192.png' : 'icons/tutor-192.png'), badge: 'icons/badge-96.png', vibrate: [60, 40, 60],
      data: { url: scopeUrl(d.url) },
    })),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage('refresh'))),
  ]));
});

self.addEventListener('notificationclick', e => {
  const url = (e.notification.data && e.notification.data.url) || scopeUrl();
  e.notification.close();
  e.waitUntil((async () => {
    const cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of cs) if (c.url.startsWith(scopeUrl()) && 'focus' in c) { c.postMessage(url.includes('tab=progress') ? 'progress' : 'refresh'); return c.focus(); }
    return self.clients.openWindow(url);
  })());
});
