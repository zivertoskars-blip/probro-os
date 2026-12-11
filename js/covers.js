// PROBRO OS — real icons. Apps and services show their official icon, loaded from Apple's App Store
// servers, Xbox and NVIDIA (PROBRO doesn't republish them). The service worker keeps a copy for
// offline use. Until an icon has loaded, or if it can't, the generated cover is shown instead.
import { coverSVG } from './art.js';
import { el } from './ui.js';
import { store } from './store.js';

const APPLE = 'https://is1-ssl.mzstatic.com/image/thumb/';
const OFFICIAL = {
  roblox: { store: '431946152', url: `${APPLE}Purple221/v4/f8/aa/f5/f8aaf5f9-fd74-689d-2173-95fb48511191/AppIcon-0-0-1x_U007epad-0-1-0-85-220.png/512x512bb.jpg` },
  minecraft: { store: '479516143', url: `${APPLE}Purple221/v4/3a/e8/95/3ae8956b-169c-e9c8-97da-7f87c889d8be/AppIcon-0-0-1x_U007emarketing-0-10-0-85-220.png/512x512bb.jpg` },
  steamlink: { store: '1246969117', url: `${APPLE}Purple211/v4/8b/f1/60/8bf16027-4f91-3fdc-5bd3-e2cdbdce528f/AppIcon-0-0-1x_U007emarketing-0-5-85-220.png/512x512bb.jpg` },
  moonlight: { store: '1000551566', url: `${APPLE}Purple112/v4/e6/4a/bc/e64abc13-7a03-3944-5d09-fcde29ccd84a/AppIcon-0-0-1x_U007emarketing-0-6-0-0-85-220.png/512x512bb.jpg` },
  psremote: { store: '1436192460', url: `${APPLE}Purple221/v4/45/35/80/453580ce-9152-1039-88cd-d7fc07b4b195/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg` },
  xboxapp: { store: '736179781', url: `${APPLE}Purple221/v4/57/ec/c3/57ecc381-d729-e437-9e06-48e7766d35de/AppIcon-1x_U007epad-0-1-85-220-0.png/512x512bb.jpg` },
  windowsapp: { store: '714464092', url: `${APPLE}Purple221/v4/f7/4c/b8/f74cb8c3-e1a4-970e-a565-fa55d3fdf3be/AppIcon-0-0-1x_U007epad-0-1-0-sRGB-85-220.png/512x512bb.jpg` },
  xcloud: { url: 'https://assets.play.xbox.com/playxbox/static/media/manifest-icon-512.8ee22594.png' },
  gfn: { url: 'https://play.geforcenow.com/mall/assets/img/GFN_logo1024_v2.png' },
};

const KEY = 'probro-icons';   // icon key -> address that has loaded successfully
const CACHE = 'probro-icons'; // same name as in ../sw.js
let ready = {};
try { ready = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify(ready)); } catch {} };

const drawn = new Map();
function generatedURL(it) {
  const key = JSON.stringify(it.art || {});
  if (!drawn.has(key)) drawn.set(key, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(coverSVG(it.art)));
  return drawn.get(key);
}

/** The best picture available right now: your own cover, the official icon, or generated art. */
export function coverURL(it) {
  if (!it) return '';
  return it.cover || ready[it.icon] || generatedURL(it);
}

export function coverImg(it, props = {}) {
  const img = el('img', { alt: '', draggable: 'false', decoding: 'async', ...props });
  if (it.icon && !it.cover) { img.dataset.icon = it.icon; img._item = it; }
  img.addEventListener('error', () => {
    const bad = img.getAttribute('src');
    if (!bad || bad.startsWith('data:')) return;
    img.src = generatedURL(it);
    if (ready[it.icon] === bad) drop(it.icon);
  });
  img.src = coverURL(it);
  return img;
}

function drop(key) {
  const url = ready[key];
  delete ready[key];
  remember();
  uncache(url);
}

// Cached copies of failed downloads can't be told apart from good ones, so remove them by hand.
function uncache(url) {
  if (url && window.caches) caches.open(CACHE).then(c => c.delete(url)).catch(() => {});
}

function loads(url, min = 64) {
  return new Promise(resolve => {
    const img = new Image();
    const done = ok => { clearTimeout(timer); if (!ok) uncache(url); resolve(ok); };
    const timer = setTimeout(() => done(false), 12000);
    img.onload = () => done(img.naturalWidth >= min);
    img.onerror = () => done(false);
    img.src = url;
  });
}

// The App Store's public lookup, used only when a saved icon address has stopped working.
async function lookup(id) {
  try {
    const res = await fetch(`https://itunes.apple.com/lookup?id=${id}`, { credentials: 'omit' });
    return (await res.json()).results[0].artworkUrl512 || null;
  } catch { return null; }
}

async function resolve(key) {
  const had = ready[key];
  const o = OFFICIAL[key];
  if (key.startsWith('site:')) {
    if (had) return false;
    const url = `https://${key.slice(5)}/apple-touch-icon.png`;
    if (!(await loads(url, 100))) return false;
    ready[key] = url;
    return true;
  }
  if (!o || (had && (had === o.url || had === o.found))) return false;
  let url = (await loads(o.url)) ? o.url : null;
  if (!url && o.store) {
    const found = await lookup(o.store);
    if (found && (await loads(found))) url = o.found = found;
  }
  if (!url || url === had) return false;
  ready[key] = url;
  return true;
}

let busy = false;
/** Finds any icons still missing, swaps them in where they are on screen, and keeps them offline. */
export async function loadIcons(items) {
  if (busy) return;
  busy = true;
  try {
    const keys = [...new Set(items.map(i => i.icon).filter(Boolean))];
    if (navigator.onLine !== false) {
      const changed = (await Promise.all(keys.map(resolve))).some(Boolean);
      if (changed) {
        remember();
        for (const img of document.querySelectorAll('img[data-icon]')) if (ready[img.dataset.icon]) img.src = ready[img.dataset.icon];
        store.emit('icons');
      }
    }
    const urls = [...keys.map(k => ready[k]), ...items.map(i => i.cover)].filter(u => /^https:/.test(u || ''));
    if (urls.length && navigator.serviceWorker) {
      const reg = await navigator.serviceWorker.ready;
      reg.active?.postMessage({ icons: [...new Set(urls)] });
    }
  } finally { busy = false; }
}

/** App Store search by name, for things you add yourself. */
export async function searchIcons(term) {
  const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&entity=software&limit=6`, { credentials: 'omit' });
  return (await res.json()).results.filter(r => r.artworkUrl512).map(r => ({ name: r.trackName, url: r.artworkUrl512 }));
}
