// Offline copy. scripts/site.mjs fills FILES with every published file and its SHA-256 when the
// site is built, so each release is stored whole or not at all and versions never mix.
const FILES = {};
const CACHE = 'oona-dev';

self.addEventListener('install', e => {
  const wanted = Object.entries(FILES).map(([path, integrity]) => new Request(path, { integrity, cache: 'reload' }));
  // A complete new copy takes over straight away; js/update.js reloads open pages at a quiet moment.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(wanted)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('oona-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Stored copy first: a slow, broken or missing network never holds up a child.
self.addEventListener('fetch', e => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin) return;
  const wanted = request.mode === 'navigate' && url.href.split(/[?#]/)[0] === self.registration.scope ? 'index.html' : request;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(wanted, { ignoreSearch: true })) ?? fetch(request)));
});
