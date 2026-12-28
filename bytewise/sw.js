// Bytewise: keeps the app on the phone for offline reading, and shows the 7:00 am topic.
const C='bw-app-v3',FILES=['./','app.js','manifest.json','icon-192.png','icon-512.png','badge-96.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>Promise.all(FILES.map(f=>c.add(f).catch(()=>{})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('bw-app-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Newest version first, saved copy when offline.
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin||!u.pathname.startsWith(new URL(self.registration.scope).pathname))return;
  const key=e.request.mode==='navigate'?new URL('./',self.registration.scope).href:e.request;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&!r.redirected){const x=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(key,x)))}return r}).catch(()=>caches.match(key,{ignoreSearch:true}).then(r=>r||Response.error())));
});
const abs=p=>new URL(p||'./',self.registration.scope).href;
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){}
  const o={body:d.body||'Something new to read.',tag:d.tag||'bw',renotify:true,icon:'icon-192.png',badge:'badge-96.png',data:{url:abs(d.url)}};
  if(d.image)o.image=d.image;
  e.waitUntil(self.registration.showNotification(d.title||'Bytewise',o));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=(e.notification.data||{}).url||abs(),t=new URL(url).searchParams.get('t');
  e.waitUntil((async()=>{
    for(const c of await self.clients.matchAll({type:'window',includeUncontrolled:true}))
      if(c.url.startsWith(abs())&&'focus'in c){await c.focus();if(t)c.postMessage({open:t});return}
    return self.clients.openWindow(url);
  })());
});
