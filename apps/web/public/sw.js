const CACHE = 'boxit-v2';
const ASSETS = ['/box', '/logo-light.png', '/logo-dark.png', '/favicon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => {
    const clone = r.clone();
    caches.open(CACHE).then((c) => c.put(e.request, clone));
    return r;
  }).catch(() => caches.match(e.request)));
});

self.addEventListener('push', (e) => {
  const data = e.data?.json() || { title: 'boxit', body: 'New message' };
  e.waitUntil(self.registration.showNotification(data.title, {
    body: data.body,
    icon: '/logo-light.png',
    badge: '/logo-light.png',
    data: { url: data.url || '/box' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data?.url || '/box'));
});
