const prefix = 'anran-demo:' + self.registration.scope + ':';
const cacheName = prefix + '38ee9a0a-v2';
const files = ['index.html', 'launch.js', 'report.38ee9a0a.bin'].map(file => new URL(file, self.registration.scope).href);
const entry = files[0];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(files.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const navigation = request.mode === 'navigate' && [self.registration.scope, entry].includes(request.url.split('?')[0]);
  if (!navigation && !files.includes(request.url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const hit = await cache.match(navigation ? entry : request.url);
    return hit || fetch(request);
  })());
});
