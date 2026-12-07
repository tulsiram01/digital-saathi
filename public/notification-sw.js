self.addEventListener('push',event=>{let id='';try{id=event.data.json().id}catch{/* generic alert */}event.waitUntil(self.registration.showNotification('Digital Saathi',{body:'नई सूचना / New notification',tag:id||'digital-saathi',data:{url:'/'}}));});
self.addEventListener('notificationclick',event=>{event.notification.close();event.waitUntil(self.clients.openWindow(new URL('./notifications',self.registration.scope).href));});

// Build replaces these placeholders with a version and exact static asset allowlist.
const CACHE = 'digital-saathi-shell-__BUILD_VERSION__';
const ASSETS = /*__PRECACHE__*/ [];
const allowed = new Set(ASSETS.map(p => new URL(p, self.registration.scope).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(p => new Request(p, {cache:'reload', credentials:'omit'})))));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith('digital-saathi-shell-') && key !== CACHE) await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('message', event => { if (event.data?.type === 'SKIP_WAITING') event.waitUntil(self.skipWaiting()); });
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin || req.headers.has('authorization')) return;
  if (req.mode === 'navigate') {
    // Never store navigation responses: they may contain private information.
    event.respondWith(fetch(req).catch(async () => (await caches.open(CACHE)).match('/offline.html').then(r => r || Response.error())));
  } else if (allowed.has(req.url)) {
    event.respondWith(caches.open(CACHE).then(async cache => (await cache.match(req.url)) || fetch(req)));
  }
});
