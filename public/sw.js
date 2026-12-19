const VERSION = 'UNBUILT';
const FILES = /* BUILD_ASSETS */ [];
const PREFIX = 'qg-sentinel-offline:' + self.registration.scope + ':';
const CACHE = PREFIX + VERSION;
const entry = new URL('index.html', self.registration.scope).href;
const urls = FILES.map(path => new URL(path, self.registration.scope).href);
const precacheUrls = new Set(urls);

async function prepare(cache) {
  if (!urls.length) throw new Error('QG offline manifest missing');
  await cache.addAll(urls.map(url => new Request(url, {cache: 'reload'})));
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    await prepare(await caches.open(CACHE));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(PREFIX) && key !== CACHE)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (!['QG_OFFLINE_STATUS', 'QG_OFFLINE_PREPARE'].includes(event.data) || !event.ports[0]) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const isReady = async () => urls.length > 0 && (await Promise.all(urls.map(url => cache.match(url)))).every(Boolean);
    let ready = await isReady();
    if (!ready && event.data === 'QG_OFFLINE_PREPARE') {
      await prepare(cache);
      ready = await isReady();
    }
    event.ports[0].postMessage({ready});
  })().catch(() => event.ports[0].postMessage({ready: false})));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return;
  const isEntry = request.mode === 'navigate' &&
    (url.pathname === scope.pathname || url.pathname === new URL(entry).pathname);
  if (!isEntry && !precacheUrls.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(isEntry ? entry : request);
    return hit || fetch(request);
  })());
});
