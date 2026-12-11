// PROBRO OS — persistent state, saved to localStorage on this device.

const KEY = 'probro.os.v1';

export const DEFAULTS = {
  settings: {
    accent: 'blue',
    reduceMotion: false,
    ambient: true,
    clock24: false,
    bootMode: 'full',     // full | quick | off
    bootSound: true,
    uiSounds: true,
    volume: 0.7,
    swapAB: false,
    deadzone: 0.25,
    repeat: 'normal',     // relaxed | normal | fast
    vibration: true,
  },
  profile: { name: 'Player', hue: 220, photo: null, created: 0 },
  home: { pinned: ['roblox', 'minecraft', 'xcloud', 'gfn', 'trail', 'shatter', 'drift'], hidden: [] },
  stats: {},     // id -> { n: launches, last: timestamp, time: ms played (offline games only) }
  scores: {},    // offline game id -> best score
  places: [],    // Roblox experiences { id, title, placeId }
  servers: [],   // Minecraft servers { id, title, host, port }
  custom: [],    // user-added { id, title, type: web|scheme|shortcut, value, cover, hub }
  launch: { method: {}, shortcutReady: {} },
  pcHost: '',
};

const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const clone = o => JSON.parse(JSON.stringify(o));

function merge(base, saved) {
  if (!isObj(saved)) return base;
  for (const k of Object.keys(saved)) {
    if (isObj(base[k]) && isObj(saved[k])) merge(base[k], saved[k]);
    else if (saved[k] !== undefined) base[k] = saved[k];
  }
  return base;
}

function load(raw) {
  let saved = null;
  try { saved = raw !== undefined ? raw : JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { saved = null; }
  const d = merge(clone(DEFAULTS), saved);
  if (!d.profile.created) d.profile.created = Date.now();
  for (const k of ['places', 'servers', 'custom']) if (!Array.isArray(d[k])) d[k] = [];
  return d;
}

let data = load();
let timer = 0;
const subs = new Set();

function write() {
  clearTimeout(timer);
  timer = 0;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch (e) {
    console.warn('PROBRO: save failed', e);
    return false;
  }
}

export const store = {
  get data() { return data; },
  get settings() { return data.settings; },
  save(now = false) {
    if (now) return write();
    clearTimeout(timer);
    timer = setTimeout(write, 200);
    return true;
  },
  flush() { if (timer) write(); },
  on(fn) { subs.add(fn); return () => subs.delete(fn); },
  emit(topic) { for (const fn of [...subs]) { try { fn(topic); } catch (e) { console.error(e); } } },
  setSetting(key, value) {
    data.settings[key] = value;
    this.save();
    this.emit('settings');
  },
  exportJSON() {
    return JSON.stringify({ app: 'PROBRO OS', format: 1, exported: new Date().toISOString(), data }, null, 2);
  },
  importJSON(text) {
    const parsed = JSON.parse(text);
    const incoming = parsed && isObj(parsed.data) ? parsed.data : parsed;
    if (!isObj(incoming) || !isObj(incoming.settings)) throw new Error('This file is not a PROBRO OS backup.');
    data = load(incoming);
    write();
    this.emit('all');
  },
  reset() {
    try { localStorage.removeItem(KEY); } catch {}
    data = load(null);
    write();
    this.emit('all');
  },
  sizeKB() {
    try { return Math.max(1, Math.round(((localStorage.getItem(KEY) || '').length * 2) / 1024)); } catch { return 0; }
  },
};

addEventListener('pagehide', () => store.flush());
document.addEventListener('visibilitychange', () => { if (document.hidden) store.flush(); });

export function stat(id) {
  return data.stats[id] || { n: 0, last: 0, time: 0 };
}

export function recordLaunch(id) {
  const s = data.stats[id] || (data.stats[id] = { n: 0, last: 0, time: 0 });
  s.n += 1;
  s.last = Date.now();
  data.home.hidden = data.home.hidden.filter(x => x !== id);
  store.save(true);
  store.emit('stats');
}

export function addPlayTime(id, ms) {
  if (!(ms > 0)) return;
  const s = data.stats[id] || (data.stats[id] = { n: 0, last: 0, time: 0 });
  s.time = (s.time || 0) + Math.round(ms);
  store.save(true);
}

export function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
