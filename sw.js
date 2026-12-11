// PROBRO OS service worker: keeps the whole console available offline.
// Bump VERSION (and VERSION in js/version.js) whenever any file changes.
const VERSION = '1.1.0';
const CACHE = `probro-${VERSION}`;
const ICONS = 'probro-icons'; // official app icons; kept across updates (see js/covers.js)
const ICON_HOSTS = /(^|\.)(mzstatic\.com|play\.xbox\.com|play\.geforcenow\.com)$/;

const ASSETS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/app.css',
  'js/main.js',
  'js/version.js',
  'js/store.js',
  'js/icons.js',
  'js/art.js',
  'js/covers.js',
  'js/sound.js',
  'js/input.js',
  'js/focus.js',
  'js/ui.js',
  'js/ambient.js',
  'js/nav.js',
  'js/catalog.js',
  'js/forms.js',
  'js/launch.js',
  'js/actions.js',
  'js/pwa.js',
  'js/boot.js',
  'js/views/shelf.js',
  'js/views/hubs.js',
  'js/views/library.js',
  'js/views/settings.js',
  'js/views/profile.js',
  'js/games/kit.js',
  'js/games/runner.js',
  'js/games/trail.js',
  'js/games/shatter.js',
  'js/games/drift.js',
  'icons/icon.svg',
  'icons/games/trail.svg',
  'icons/games/shatter.svg',
  'icons/games/drift.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/splash-2532x1170.png',
  'icons/splash-1170x2532.png',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(a => new Request(a, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('probro-') && key !== CACHE && key !== ICONS) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'skip-waiting') self.skipWaiting();
  if (event.data && Array.isArray(event.data.icons)) event.waitUntil(Promise.allSettled(event.data.icons.map(iconResponse)));
});

async function iconResponse(url) {
  const cache = await caches.open(ICONS);
  const hit = await cache.match(url);
  if (hit) return hit;
  const res = await fetch(url, { mode: 'no-cors', credentials: 'omit' });
  if (res.ok || res.type === 'opaque') await cache.put(url, res.clone());
  return res;
}

const isIcon = (req, url) => req.destination === 'image' && url.protocol === 'https:'
  && (ICON_HOSTS.test(url.hostname) || url.pathname === '/apple-touch-icon.png');

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) {
    if (isIcon(req, url)) event.respondWith(iconResponse(req.url).catch(() => Response.error()));
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match('index.html');
      if (hit) return hit;
      try { return await fetch(req); } catch { return new Response('PROBRO OS is offline and not cached yet.', { status: 503, headers: { 'Content-Type': 'text/plain' } }); }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') cache.put(req, res.clone());
      return res;
    } catch {
      return new Response('', { status: 504 });
    }
  })());
});
