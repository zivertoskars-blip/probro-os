// PROBRO OS — input: Gamepad API (Xbox / PlayStation / MFi controllers), keyboard, touch.
// Emits logical actions: up down left right a b x y lb rb lt rt view menu ls rs home.
import { store } from './store.js';

const DIRS = new Set(['up', 'down', 'left', 'right']);
const NAMES = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'ls', 'rs', 'home', 'up', 'down', 'left', 'right'];
const REPEAT = { relaxed: [460, 140], normal: [340, 95], fast: [250, 60] };
const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  Enter: 'a', ' ': 'a', Escape: 'b', Backspace: 'b',
  x: 'x', y: 'y', q: 'lb', e: 'rb', m: 'menu', h: 'view',
};

const actionSubs = new Set();
const statusSubs = new Set();
const pad = {};
const key = {};
const rep = {};
const stick = { up: false, down: false, left: false, right: false };
let axes = { lx: 0, ly: 0, rx: 0, ry: 0, ltv: 0, rtv: 0 };
let polling = false;

export const Input = {
  source: 'touch',
  pad: null,            // { id, index, name } of the controller in use, or null
  hasVibration: false,
  mode: 'ui',
  state: Object.fromEntries([...NAMES.map(k => [k, false]), ['lx', 0], ['ly', 0], ['rx', 0], ['ry', 0], ['ltv', 0], ['rtv', 0]]),

  onAction(fn) { actionSubs.add(fn); return () => actionSubs.delete(fn); },
  onStatus(fn) { statusSubs.add(fn); return () => statusSubs.delete(fn); },

  setSource(s) {
    if (this.source === s) return;
    this.source = s;
    document.documentElement.dataset.input = s;
    status('source');
  },

  rumble(ms = 120, strong = 0.5, weak = 0.5) {
    if (!store.settings.vibration) return;
    const gp = getPad();
    const act = gp && gp.vibrationActuator;
    if (act && typeof act.playEffect === 'function') {
      act.playEffect('dual-rumble', { startDelay: 0, duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {});
    }
  },

  start() {
    document.documentElement.dataset.input = this.source;
    addEventListener('gamepadconnected', () => { ensurePolling(); });
    addEventListener('gamepaddisconnected', () => { setTimeout(ensurePolling, 30); });
    // iOS reports a controller only after one of its buttons is pressed; check now and then.
    setInterval(() => { if (!polling && getPad()) ensurePolling(); }, 1200);
    ensurePolling();
    addEventListener('keydown', onKeyDown, true);
    addEventListener('keyup', onKeyUp, true);
    addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || !this.pad) this.setSource('touch'); }, true);
    addEventListener('blur', () => { for (const k of NAMES) key[k] = false; sync(); });
  },
};

function emit(name, info) {
  for (const fn of [...actionSubs]) {
    try { fn(name, info); } catch (e) { console.error(e); }
  }
}
function status(kind) {
  for (const fn of [...statusSubs]) {
    try { fn(kind); } catch (e) { console.error(e); }
  }
}
function sync() {
  const s = Input.state;
  for (const k of NAMES) s[k] = !!(pad[k] || key[k]);
  Object.assign(s, axes);
}

function getPad() {
  if (!navigator.getGamepads) return null;
  let list;
  try { list = navigator.getGamepads(); } catch { return null; }
  let first = null;
  for (const p of list || []) {
    if (!p || p.connected === false) continue;
    if (Input.pad && p.index === Input.pad.index) return p;
    if (!first) first = p;
  }
  return first;
}

export function padName(id = '') {
  const n = String(id)
    .replace(/^[0-9a-f]{1,4}-[0-9a-f]{1,4}-/i, '')
    .replace(/\(.*?\)/g, '')
    .replace(/extended gamepad|standard gamepad|vendor:.*$/ig, '')
    .replace(/\s+/g, ' ')
    .trim();
  return n || 'Controller';
}

function deadzone(x, y, d) {
  const m = Math.hypot(x, y);
  if (m < d) return [0, 0];
  const s = Math.min(1, (m - d) / (1 - d)) / m;
  return [x * s, y * s];
}

function ensurePolling() {
  if (polling) return;
  polling = true;
  requestAnimationFrame(poll);
}

function poll() {
  const gp = getPad();
  if (!gp) {
    polling = false;
    if (Input.pad) {
      Input.pad = null;
      Input.hasVibration = false;
      for (const k of NAMES) pad[k] = false;
      axes = { lx: 0, ly: 0, rx: 0, ry: 0, ltv: 0, rtv: 0 };
      sync();
      status('pad');
    }
    return;
  }
  requestAnimationFrame(poll);

  if (!Input.pad || Input.pad.index !== gp.index || Input.pad.id !== gp.id) {
    Input.pad = { id: gp.id, index: gp.index, name: padName(gp.id) };
    Input.hasVibration = !!(gp.vibrationActuator && gp.vibrationActuator.playEffect);
    status('pad');
  }

  const b = gp.buttons || [];
  const btn = i => { const x = b[i]; return !!x && (x.pressed || x.value > 0.5); };
  const swap = !!store.settings.swapAB;
  const dz = Math.max(0.05, Math.min(0.6, Number(store.settings.deadzone) || 0.25));
  const [lx, ly] = deadzone(gp.axes[0] || 0, gp.axes[1] || 0, dz);
  const [rx, ry] = deadzone(gp.axes[2] || 0, gp.axes[3] || 0, dz);
  axes = { lx, ly, rx, ry, ltv: b[6] ? b[6].value : 0, rtv: b[7] ? b[7].value : 0 };

  // Analog stick acts like a d-pad for menus, with hysteresis so it doesn't flicker.
  stick.left = stick.left ? lx < -0.3 : lx < -0.55;
  stick.right = stick.right ? lx > 0.3 : lx > 0.55;
  stick.up = stick.up ? ly < -0.3 : ly < -0.55;
  stick.down = stick.down ? ly > 0.3 : ly > 0.55;

  const next = {
    a: btn(swap ? 1 : 0), b: btn(swap ? 0 : 1), x: btn(2), y: btn(3),
    lb: btn(4), rb: btn(5), lt: btn(6), rt: btn(7), view: btn(8), menu: btn(9),
    ls: btn(10), rs: btn(11), home: btn(16),
    up: btn(12) || stick.up, down: btn(13) || stick.down, left: btn(14) || stick.left, right: btn(15) || stick.right,
  };

  const now = performance.now();
  const [delay, interval] = REPEAT[store.settings.repeat] || REPEAT.normal;
  let pressed = false;
  for (const k of NAMES) {
    const v = next[k];
    if (v && !pad[k]) {
      pad[k] = true;
      pressed = true;
      if (DIRS.has(k)) rep[k] = now + delay;
      sync();
      Input.setSource('pad');
      emit(k, { repeat: false, source: 'pad' });
    } else if (!v && pad[k]) {
      pad[k] = false;
    } else if (v && DIRS.has(k) && now >= rep[k]) {
      rep[k] = now + interval;
      emit(k, { repeat: true, source: 'pad' });
    }
  }
  if (!pressed) sync();
}

function isTyping(t) {
  return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
}

function onKeyDown(e) {
  if (isTyping(e.target)) {
    const t = e.target;
    if (e.key === 'Escape') { t.blur(); return; }
    // Up/Down leave a one-line field so the keyboard can move between fields.
    if (t.tagName !== 'INPUT' || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    t.blur();
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = KEYS[e.key] || KEYS[(e.key || '').toLowerCase()];
  if (!k) return;
  e.preventDefault();
  Input.setSource('key');
  if (e.repeat) {
    if (DIRS.has(k)) emit(k, { repeat: true, source: 'key' });
    return;
  }
  key[k] = true;
  sync();
  emit(k, { repeat: false, source: 'key' });
}

function onKeyUp(e) {
  const k = KEYS[e.key] || KEYS[(e.key || '').toLowerCase()];
  if (!k) return;
  key[k] = false;
  sync();
}
