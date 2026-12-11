// PROBRO OS — entry point: layout scale, top bar, router, global controller handling.
import { store } from './store.js';
import { Input } from './input.js';
import { Focus } from './focus.js';
import { Sound } from './sound.js';
import { el, btn, setHints, openModal, toast, runToastAction, clicksSuppressed, avatarEl, hideLaunch } from './ui.js';
import { initAmbient, setAmbient, refreshAmbient } from './ambient.js';
import { icon, logoSVG } from './icons.js';
import { nav } from './nav.js';
import { runBoot, bootActive } from './boot.js';
import { Game } from './games/runner.js';
import { registerSW } from './pwa.js';
import { loadIcons } from './covers.js';
import { allItems } from './catalog.js';
import { ACCENTS } from './version.js';
import { home, roblox, minecraft, remote, offline } from './views/hubs.js';
import { library } from './views/library.js';
import { settings, controllerTest } from './views/settings.js';
import { profile } from './views/profile.js';
import { selectOn } from './views/shelf.js';

const VIEWS = { home, library, roblox, minecraft, remote, offline, settings, profile };
const TABS = [['home', 'Home'], ['library', 'Library'], ['roblox', 'Roblox'], ['minecraft', 'Minecraft'], ['remote', 'Remote Play'], ['offline', 'Offline']];

const appEl = document.getElementById('app');
const viewEl = document.getElementById('view');
let current = null;
let currentName = '';
let quick = null;

// ---- scale: 1rem = 10 design px at iPhone 12 landscape (844 x 390) ----------------------
function applyScale() {
  const u = Math.max(0.72, Math.min(2.2, Math.min(innerWidth / 844, innerHeight / 390)));
  document.documentElement.style.fontSize = `${(10 * u).toFixed(3)}px`;
}

// ---- settings that affect the whole UI ----------------------------------------------------
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
function applySettings() {
  const s = store.settings;
  const accent = (ACCENTS[s.accent] || ACCENTS.blue)[1];
  document.documentElement.style.setProperty('--accent', accent);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#09090b');
  document.documentElement.classList.toggle('reduce-motion', !!s.reduceMotion || motionQuery.matches);
  Sound.setVolume();
  tickClock();
}

// ---- top bar ------------------------------------------------------------------------------
let clockEl, padEl, netEl, avatarSlot;

function buildTopbar() {
  const tb = document.getElementById('topbar');
  const tabs = el('nav', { class: 'tabs', 'data-zone': 'tabs' }, TABS.map(([id, label]) => {
    const b = el('button', { type: 'button', class: 'tab f', text: label });
    b.dataset.view = id;
    b.addEventListener('click', () => { Sound.select(); go(id); });
    return b;
  }));
  clockEl = el('span', { class: 'tb-clock' });
  padEl = el('span', { class: 'tb-pad', html: icon('pad'), title: 'Controller' });
  netEl = el('span', { class: 'tb-net', hidden: navigator.onLine, html: `${icon('wifioff')}<span>Offline</span>` });
  const setBtn = el('button', { type: 'button', class: 'tb-icon f', 'aria-label': 'Settings', html: icon('sliders') });
  setBtn.dataset.view = 'settings';
  setBtn.addEventListener('click', () => { Sound.select(); go('settings'); });
  avatarSlot = el('button', { type: 'button', class: 'tb-avatar f', 'aria-label': 'Profile' });
  avatarSlot.dataset.view = 'profile';
  avatarSlot.addEventListener('click', () => { Sound.select(); go('profile'); });
  tb.replaceChildren(
    el('div', { class: 'tb-logo', html: logoSVG() }),
    tabs,
    el('div', { class: 'tb-status' }, netEl, padEl, clockEl, setBtn, avatarSlot),
  );
  updateAvatar();
  updatePad();
  tickClock();
}

function updateAvatar() {
  if (avatarSlot) avatarSlot.replaceChildren(avatarEl(store.data.profile, 'sm'));
}

function updatePad() {
  if (!padEl) return;
  padEl.classList.toggle('on', !!Input.pad);
  padEl.title = Input.pad ? Input.pad.name : 'No controller detected';
}

function tickClock() {
  if (!clockEl) return;
  clockEl.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: !store.settings.clock24 });
}

// ---- router -------------------------------------------------------------------------------
const DEFAULT_HINTS = [['a', 'Select'], ['b', 'Back'], [['lb', 'rb'], 'Sections']];

function go(name, { focus = true } = {}) {
  if (!VIEWS[name]) name = 'home';
  if (name === currentName && current) {
    if (focus) current.focus ? current.focus() : Focus.first(viewEl);
    return;
  }
  if (currentName && currentName !== 'home') spot = where();
  try { current?.destroy?.(); } catch (e) { console.error(e); }
  setAmbient(null, 0);
  const c = el('div', { class: `view view-${name}` });
  viewEl.replaceChildren(c);
  currentName = name;
  current = VIEWS[name](c) || {};
  document.querySelectorAll('#topbar [data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  setHints(current.hints || DEFAULT_HINTS);
  if (focus && !Focus.layers.length) current.focus ? current.focus() : Focus.first(c);
}

function cycle(d) {
  const ids = TABS.map(t => t[0]);
  let i = ids.indexOf(currentName);
  if (i < 0) i = d > 0 ? -1 : 0;
  go(ids[(i + d + ids.length) % ids.length]);
}

// ---- "back to where I was" ----------------------------------------------------------------
// The Xbox button goes Home, and pressed again it returns to the last place: same screen, same
// item, or the game that was left running. The View button does the same in case iOS keeps the
// Xbox button for itself.
let spot = null;     // last place outside Home
let gameSpot = null; // the place a suspended game was started from

const labelOf = e => (e ? (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 80) : '');

function where() {
  const at = Focus.layers.length ? Focus.layers[0].prev : Focus.current;
  const i = [...viewEl.querySelectorAll('.f')].indexOf(at);
  return { view: currentName, i, label: i < 0 ? '' : labelOf(at) };
}

function restore(s) {
  go(s.view);
  if (!s.label) return;
  const all = [...viewEl.querySelectorAll('.f')];
  const hit = labelOf(all[s.i]) === s.label ? all[s.i] : all.find(e => labelOf(e) === s.label);
  if (hit) Focus.set(hit);
}

function homeKey() {
  if (Game.active) {
    const id = Game.id;
    const from = where();
    Sound.back();
    if (Game.suspend()) {
      gameSpot = from;
      selectOn('home', id);
      toast(`${Game.title} is paused`, { sub: Input.source === 'touch' ? 'Choose Resume to go back to it.' : 'Press the same button again to go back to it.' });
    }
    go('home');
    return;
  }
  if (Focus.layers.length) {
    // Never throw away a half-filled form.
    if (Focus.layers.some(l => l.el.querySelector('.form-panel'))) { Sound.bump(); return; }
    for (let n = Focus.layers.length; n > 0 && Focus.layers.length; n--) Focus.top().onBack?.();
    if (Focus.layers.length || currentName === 'home') return;
  }
  if (currentName !== 'home') { Sound.back(); go('home'); return; }
  if (Game.suspended) { Sound.select(); if (gameSpot) restore(gameSpot); Game.resume(); return; }
  if (spot) { Sound.select(); restore(spot); return; }
  Sound.bump();
  current?.focus?.();
}

// iOS may unload PROBRO while another game is in front. Remember the place when one is opened, so
// the next start goes straight back to it instead of beginning again at the start screen.
const RETURN_KEY = 'probro-return';
const RETURN_MS = 6 * 3600 * 1000;
const forgetReturn = () => { try { localStorage.removeItem(RETURN_KEY); } catch {} };

nav.leaving = () => {
  try { localStorage.setItem(RETURN_KEY, JSON.stringify({ t: Date.now(), ...where() })); } catch {}
  setTimeout(() => { if (!document.hidden) forgetReturn(); }, 5000); // nothing opened after all
};

function takeReturn() {
  try {
    const r = JSON.parse(localStorage.getItem(RETURN_KEY) || 'null');
    forgetReturn();
    return r && VIEWS[r.view] && Date.now() - r.t < RETURN_MS ? r : null;
  } catch { return null; }
}

nav.go = go;
nav.current = () => currentName;

// ---- global input -------------------------------------------------------------------------
function back() {
  const top = Focus.top();
  if (top) { top.onBack?.(); return; }
  if (current?.onBack?.()) { Sound.back(); return; }
  if (Focus.current && Focus.current.closest('#topbar')) {
    Sound.back();
    current?.focus?.();
    return;
  }
  if (currentName !== 'home') { Sound.back(); go('home'); return; }
  current?.focus?.();
}

function quickMenu() {
  if (quick) { quick.close(); return; }
  const item = (label, ic, run) => btn(label, { icon: ic, cls: 'opt', onClick: () => { quick.close(); run(); } });
  const list = el('div', { class: 'opt-list' },
    item('Home', 'home', () => go('home')),
    item('Game Library', 'grid', () => go('library')),
    item('Profile', 'user', () => go('profile')),
    item('Settings', 'sliders', () => go('settings')),
    item('Controller test', 'pad', controllerTest),
    item('Restart PROBRO', 'refresh', () => location.reload()));
  quick = openModal({ title: 'Quick menu', content: list, className: 'quick', onClose: () => { quick = null; } });
}

function onAction(name, info) {
  if (bootActive()) return;
  const top = Focus.top();
  if (top && top.trap && top.trap(name, info)) return;
  if (name === 'home') { homeKey(); return; }
  if (Game.active && !top) { Game.input(name, info); return; }
  switch (name) {
    case 'up': case 'down': case 'left': case 'right':
      if (!Focus.move(name) && !info.repeat) Sound.bump();
      break;
    case 'a':
      if (!info.repeat) Focus.activate();
      break;
    case 'b':
      back();
      break;
    case 'x':
      if (Focus.current && Focus.current._x) { Sound.select(); Focus.current._x(); }
      break;
    case 'y':
      runToastAction();
      break;
    case 'lb': case 'rb':
      if (!Focus.layers.length) { Sound.move(); cycle(name === 'rb' ? 1 : -1); }
      break;
    case 'menu':
      if (Game.active) back(); else quickMenu();
      break;
    case 'view':
      homeKey();
      break;
  }
}

// ---- start --------------------------------------------------------------------------------
async function start() {
  applyScale();
  addEventListener('resize', () => { applyScale(); });
  addEventListener('orientationchange', () => setTimeout(applyScale, 250));
  initAmbient();
  buildTopbar();
  applySettings();
  setInterval(tickClock, 10000);

  Focus.base = appEl;
  Focus.fallback = () => { if (current && current.focus) current.focus(); else Focus.first(appEl); };

  // Touch and mouse: keep focus in sync with what was tapped.
  document.addEventListener('click', e => {
    if (clicksSuppressed()) { e.stopPropagation(); e.preventDefault(); return; }
    const f = e.target.closest && e.target.closest('.f');
    if (!f) return;
    f._wasFocused = Focus.current === f;
    if (Focus.root().contains(f)) Focus.set(f, { scroll: false });
  }, true);
  const unlock = () => { Sound.unlock(); };
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, unlock, { capture: true, passive: true });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());

  Input.start();
  Input.onAction(onAction);
  let lastPadToast = 0;
  Input.onStatus(kind => {
    if (kind !== 'pad') return;
    updatePad();
    if (Input.pad && !bootActive() && Date.now() - lastPadToast > 15000) {
      lastPadToast = Date.now();
      toast(Input.pad.name, { sub: 'Controller connected' });
    }
  });

  store.on(topic => {
    if (topic === 'settings' || topic === 'all') applySettings();
    if (topic === 'profile' || topic === 'all') updateAvatar();
    if (topic === 'all') { const n = currentName; currentName = ''; go(n); refreshAmbient(); }
  });

  const icons = () => { loadIcons(allItems()).catch(e => console.warn('PROBRO: icons', e)); };
  store.on(topic => { if (topic === 'items' || topic === 'all') icons(); });
  addEventListener('online', () => { netEl.hidden = true; icons(); });
  addEventListener('offline', () => { netEl.hidden = false; });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { forgetReturn(); hideLaunch(); tickClock(); Sound.wake(); }
  });
  document.getElementById('launching')?.addEventListener('click', hideLaunch);

  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  registerSW();
  icons();

  const back = takeReturn();
  go(back ? back.view : 'home', { focus: false });
  await runBoot(back ? 'off' : store.settings.bootMode);
  appEl.classList.remove('booting');
  if (!Focus.layers.length) { if (back) restore(back); else current?.focus?.(); }
}

start().catch(err => {
  console.error(err);
  const boot = document.getElementById('boot');
  if (boot) boot.remove();
  appEl.classList.remove('booting');
});
