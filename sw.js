// Offline copy. scripts/site.mjs fills FILES with every published file and its SHA-256 when the
// site is built, so each release is stored whole or not at all and versions never mix.
const FILES = {};
const CACHE = 'oona-dev';
// Colouring pages a child has opened. Kept from one release to the next: their address changes when they do.
const PAGES = 'coloring-pages-v1';

self.addEventListener('install', e => {
  const wanted = Object.entries(FILES).map(([path, integrity]) => new Request(path, { integrity, cache: 'reload' }));
  // No skipWaiting: a page that is open keeps the version it started with.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(wanted)));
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
  const home = { [self.registration.scope]: 'index.html', [`${self.registration.scope}coloring/`]: 'coloring/index.html' };
  const wanted = (request.mode === 'navigate' && home[url.href.split(/[?#]/)[0]]) || request;
  const picture = url.href.startsWith(`${self.registration.scope}images/home/`);
  const page = url.href.startsWith(`${self.registration.scope}coloring/pages/`);
  e.respondWith(caches.open(CACHE).then(async c => {
    const hit = await c.match(wanted, { ignoreSearch: true });
    if (hit) return hit;
    const pages = page && await caches.open(PAGES);
    const opened = pages && await pages.match(request);
    if (opened) return opened;
    const fresh = await fetch(request);
    // Front page pictures are not in FILES: they are kept once they have been seen.
    if (picture && fresh.status === 200) e.waitUntil(c.put(request, fresh.clone()).catch(() => { /* disk full */ }));
    if (page && fresh.status === 200) e.waitUntil(pages.put(request, fresh.clone()).catch(() => { /* disk full */ }));
    return fresh;
  }));
});
