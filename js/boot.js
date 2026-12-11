// PROBRO OS — startup: "press to start" (needed so iOS allows sound), then the logo sequence.
import { Sound } from './sound.js';
import { Input } from './input.js';
import { store } from './store.js';

let active = false;
export const bootActive = () => active;

export function runBoot(mode) {
  const boot = document.getElementById('boot');
  if (!boot) return Promise.resolve();
  if (mode === 'off') {
    boot.remove();
    return Promise.resolve();
  }
  active = true;
  const startEl = boot.querySelector('.boot-start');
  const anim = boot.querySelector('.boot-anim');
  const path = boot.querySelector('.boot-mark path');
  try { boot.style.setProperty('--len', String(Math.ceil(path.getTotalLength()) + 2)); } catch {}

  return new Promise(resolve => {
    let started = false;
    let offAction = null;

    const cleanup = () => {
      if (offAction) offAction();
      removeEventListener('touchend', onTap, true);
      removeEventListener('click', onTap, true);
      removeEventListener('keydown', onKey, true);
    };

    const play = withSound => {
      if (withSound && store.settings.bootSound) Sound.boot();
      anim.classList.add('play');
      setTimeout(() => {
        boot.classList.add('out');
        active = false;
        resolve();
      }, document.documentElement.classList.contains('reduce-motion') ? 900 : 2350);
      setTimeout(() => boot.remove(), 3200);
    };

    const start = wait => {
      if (started) return;
      started = true;
      cleanup();
      startEl.classList.remove('show');
      // Unlock inside the gesture, then start the sequence once audio is ready (or not).
      Sound.unlock(wait).then(ok => play(ok));
    };

    const onTap = e => { e.preventDefault(); start(900); };
    const onKey = e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); start(900); } };

    if (mode === 'quick') {
      startEl.remove();
      setTimeout(() => play(false), 120);
      return;
    }

    requestAnimationFrame(() => startEl.classList.add('show'));
    // Finger-up, not finger-down: iOS only lets these start audio.
    addEventListener('touchend', onTap, { capture: true, passive: false });
    addEventListener('click', onTap, true);
    addEventListener('keydown', onKey, true);
    offAction = Input.onAction(name => { if (['a', 'b', 'x', 'y', 'menu', 'view'].includes(name)) start(250); });
  });
}
