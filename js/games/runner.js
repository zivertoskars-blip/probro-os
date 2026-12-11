// PROBRO OS — runs the offline games full screen inside the console, with pause and scores.
import { Input } from '../input.js';
import { Sound } from '../sound.js';
import { store, addPlayTime } from '../store.js';
import { el, openModal } from '../ui.js';
import { icon } from '../icons.js';
import { hexA, banner } from './kit.js';
import trail from './trail.js';
import shatter from './shatter.js';
import drift from './drift.js';

export const GAMES = { trail, shatter, drift };

const STEP = 1 / 120;
let S = null;

export const Game = {
  get active() { return !!S && !S.suspended; },
  // Id of a game left running in the background with the Xbox button, or null.
  get suspended() { return S && S.suspended ? S.id : null; },
  get id() { return S ? S.id : null; },
  get title() { return S ? S.def.title : ''; },
  suspend,
  resume: resumeSuspended,
  input(name, info) {
    if (!S) return;
    if (name === 'menu' || name === 'b' || name === 'view') {
      if (!info.repeat) pause();
      return;
    }
    S.presses.add(name);
  },
};

function readSafe() {
  const p = document.getElementById('safe-probe');
  if (!p) return { top: 0, right: 0, bottom: 0, left: 0 };
  const cs = getComputedStyle(p);
  return {
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
    left: parseFloat(cs.paddingLeft) || 0,
  };
}

export function startGame(id) {
  if (S) quitGame();
  const def = GAMES[id];
  if (!def) return;
  const layer = document.getElementById('game');
  const canvas = el('canvas', { 'aria-label': def.title });
  const pauseBtn = el('button', { type: 'button', class: 'game-pause', 'aria-label': 'Pause', html: icon('pause') });
  pauseBtn.addEventListener('click', () => pause());
  layer.replaceChildren(canvas, pauseBtn);
  const ctx = canvas.getContext('2d', { alpha: false });
  const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#5b8cff';
  const presses = new Set();
  let W = innerWidth, H = innerHeight, insets = readSafe();

  const api = {
    get w() { return W; },
    get h() { return H; },
    get k() { return Math.max(0.6, Math.min(W / 844, H / 390)); },
    safe: () => insets,
    input: Input.state,
    pressed: n => presses.has(n),
    accent,
    accentA: a => hexA(accent, a),
    best: store.data.scores[id] || 0,
    source: () => Input.source,
    sfx: n => Sound.game(n),
    rumble: (ms, s, w) => Input.rumble(ms, s, w),
    gameOver: score => over(score),
  };

  S = { id, def, ctx, canvas, layer, api, presses, inst: null, paused: false, suspended: false, over: false, menu: null, hold: 0, raf: 0, last: performance.now(), acc: 0, playMs: 0 };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; insets = readSafe();
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (S && S.inst && S.inst.resize) S.inst.resize();
  };
  S.resize = resize;
  addEventListener('resize', resize);
  resize();
  S.inst = def.create(api);

  const pointer = type => e => {
    if (!S || S.paused || S.over) return;
    e.preventDefault();
    if (type === 'down') { try { canvas.setPointerCapture(e.pointerId); } catch {} }
    if (S.inst.pointer) S.inst.pointer(type, e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerdown', pointer('down'));
  canvas.addEventListener('pointermove', pointer('move'));
  canvas.addEventListener('pointerup', pointer('up'));
  canvas.addEventListener('pointercancel', pointer('up'));

  layer.classList.add('open');
  Input.mode = 'game';
  document.documentElement.classList.add('in-game');
  S.raf = requestAnimationFrame(frame);
}

function frame(now) {
  if (!S) return;
  S.raf = requestAnimationFrame(frame);
  let dt = (now - S.last) / 1000;
  S.last = now;
  if (dt > 0.1) dt = 0.1;
  if (S.hold > 0) {
    S.hold -= dt; // a moment to get ready after coming back to the game
    S.presses.clear();
  } else if (!S.paused && !S.over) {
    S.playMs += dt * 1000;
    S.acc += dt;
    let n = 0;
    while (S.acc >= STEP && n < 16) {
      S.inst.update(STEP);
      S.presses.clear();
      S.acc -= STEP;
      n++;
      if (!S || S.over) break;
    }
  }
  if (!S) return;
  S.inst.draw(S.ctx);
  if (S.hold > 0) {
    S.ctx.fillStyle = 'rgba(7,7,10,0.72)';
    S.ctx.fillRect(0, 0, S.api.w, S.api.h);
    banner(S.ctx, S.api, 'Get ready', '');
  }
}

function pause() {
  if (!S || S.paused || S.over) return;
  S.paused = true;
  Sound.back();
  S.menu = openModal({
    title: 'Paused',
    sub: S.def.title,
    className: 'game-menu',
    actions: [
      { label: 'Resume', icon: 'play', primary: true, run: resume },
      { label: 'Restart', icon: 'refresh', run: restart },
      { label: 'Quit', icon: 'power', run: () => quitGame() },
    ],
    onClose: () => { if (S && S.paused && !S.suspended) resume(); },
  });
}

// The Xbox button: leave the game exactly as it is and hide it, so the same button can bring it back.
function suspend() {
  if (!S || S.suspended) return false;
  if (S.over) { const m = S.menu; quitGame(); m?.close(); return false; }
  S.suspended = true;
  S.paused = true;
  S.menu?.close();
  S.menu = null;
  cancelAnimationFrame(S.raf);
  keepBest(S);
  S.layer.classList.remove('open');
  Input.mode = 'ui';
  document.documentElement.classList.remove('in-game');
  store.emit('stats');
  return true;
}

function resumeSuspended() {
  if (!S || !S.suspended) return;
  S.suspended = false;
  S.layer.classList.add('open');
  Input.mode = 'game';
  document.documentElement.classList.add('in-game');
  S.resize();
  resume();
  S.hold = 1;
  S.raf = requestAnimationFrame(frame);
}

// A score reached before leaving still counts as a best (the HUD already showed it as one).
function keepBest(s) {
  if (s.over || !(s.api.score > (store.data.scores[s.id] || 0))) return;
  store.data.scores[s.id] = s.api.score;
  store.save(true);
}

function resume() {
  if (!S) return;
  S.paused = false;
  S.last = performance.now();
  S.acc = 0;
  S.presses.clear();
}

function restart() {
  if (!S) return;
  S.inst = S.def.create(S.api);
  S.over = false;
  resume();
  Sound.game('start');
}

function over(score) {
  if (!S || S.over) return;
  S.over = true;
  const id = S.id;
  const prev = store.data.scores[id] || 0;
  const isBest = score > prev;
  if (isBest) store.data.scores[id] = score;
  S.api.best = Math.max(prev, score);
  store.save(true);
  store.emit('stats');
  Sound.game(isBest && score > 0 ? 'best' : 'over');
  setTimeout(() => {
    if (!S || !S.over) return;
    S.menu = openModal({
      title: isBest && score > 0 ? 'New best' : 'Game over',
      sub: `Score ${score}   ·   Best ${Math.max(prev, score)}`,
      className: 'game-menu',
      actions: [
        { label: 'Play again', icon: 'refresh', primary: true, run: restart },
        { label: 'Quit', icon: 'power', run: () => quitGame() },
      ],
      onClose: () => { if (S && S.over) quitGame(); },
    });
  }, 250);
}

export function quitGame() {
  if (!S) return;
  const s = S;
  S = null;
  cancelAnimationFrame(s.raf);
  removeEventListener('resize', s.resize);
  addPlayTime(s.id, s.playMs);
  keepBest(s);
  s.layer.classList.remove('open');
  Input.mode = 'ui';
  document.documentElement.classList.remove('in-game');
  setTimeout(() => { if (!S) s.layer.replaceChildren(); }, 450);
  store.emit('stats');
}

document.addEventListener('visibilitychange', () => { if (document.hidden && S) { keepBest(S); pause(); } });
