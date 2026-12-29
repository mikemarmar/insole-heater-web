// Offline copy of the page. Online: always fetch the latest (bypassing the browser's HTTP cache, so a
// new version shows up on the next load) and keep a copy. Offline or very slow: serve the copy.
const CACHE = 'insole-heaters-v3';
const SHELL = ['./', 'index.html', 'protocol.js', 'manifest.webmanifest', 'icon.svg'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const network = fetch(e.request, { cache: 'no-cache' }).then((r) => {
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    });
    const timeout = new Promise((res) => setTimeout(res, 3000));
    try {
      const r = await Promise.race([network, timeout]);
      if (r) return r;
    } catch { /* offline */ }
    return (await cache.match(e.request, { ignoreSearch: true })) || network;
  })());
});
