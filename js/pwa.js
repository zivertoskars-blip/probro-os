// PROBRO OS — service worker registration, offline status and updates.
import { toast } from './ui.js';

let registration = null;
let waiting = null;
let reloading = false;

export function registerSW() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  navigator.serviceWorker.register('sw.js').then(reg => {
    registration = reg;
    if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const sw = reg.installing;
      if (!sw) return;
      sw.addEventListener('statechange', () => {
        if (sw.state !== 'installed') return;
        if (navigator.serviceWorker.controller) offerUpdate(sw);
        else toast('Ready for offline use', { sub: 'PROBRO now opens without an internet connection.' });
      });
    });
  }).catch(err => console.warn('PROBRO: service worker failed', err));

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!waiting || reloading) return;
    reloading = true;
    location.reload();
  });
}

function offerUpdate(sw) {
  waiting = sw;
  toast('Update ready', { sub: 'Restart PROBRO to use the new version.', action: { label: 'Restart', run: applyUpdate }, duration: 6000 });
}

export function applyUpdate() {
  if (waiting) waiting.postMessage('skip-waiting');
  else location.reload();
}

export async function checkForUpdate() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return 'Updates need PROBRO to be opened from its https:// address.';
  try {
    const reg = registration || await navigator.serviceWorker.getRegistration();
    if (!reg) return 'Not installed for offline use yet.';
    await reg.update();
    if (reg.installing || reg.waiting) return 'Downloading the new version…';
    return 'PROBRO is up to date.';
  } catch {
    return 'Couldn’t check right now. Are you online?';
  }
}

export async function offlineStatus() {
  if (!('serviceWorker' in navigator)) return ['Not supported', 'This browser can’t keep PROBRO offline.'];
  if (!isSecureContext) return ['Needs HTTPS', 'Open PROBRO from its https:// address to enable offline mode.'];
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg || !reg.active) return ['Preparing…', 'PROBRO is saving itself for offline use.'];
    const hit = await caches.match('index.html');
    return hit ? ['Ready', 'The console opens and offline games run without internet.'] : ['Preparing…', 'Still downloading files.'];
  } catch {
    return ['Unknown', null];
  }
}
