const CACHE = 'leao-conferencia-v9';
const ASSETS = ['./', './index.html', './app.js?v=9', './manifest.json', './icon.png', './vendor/zxing-browser.min.js'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await caches.delete('leao-conferencia-v2');
    await caches.delete('leao-conferencia-v3');
    await caches.delete('leao-conferencia-v4');
    await caches.delete('leao-conferencia-v5');
    await caches.delete('leao-conferencia-v6');
    await caches.delete('leao-conferencia-v7');
    await caches.delete('leao-conferencia-v8');
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  const scope = self.registration.scope;
  if (request.method !== 'GET' || !url.href.startsWith(scope)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate') {
      try {
        return await fetch(request);
      } catch {
        return cache.match(new URL('./index.html', scope));
      }
    }
    return (await cache.match(request)) || fetch(request);
  })());
});
