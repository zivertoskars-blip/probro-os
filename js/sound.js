// PROBRO OS — all sound is synthesized live with Web Audio (original, no audio files).
// iOS only allows audio after a touch, and Web Audio follows the iPhone's silent switch.
import { store } from './store.js';

let ctx = null, out = null, bus = null, wet = null, noiseBuf = null, lastMove = 0;
let fails = 0, lastFail = 0;

const vol = () => {
  const v = Number(store.settings.volume);
  return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) * 0.9 : 0.6;
};

function setup() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try { ctx = new AC({ latencyHint: 'interactive' }); } catch { try { ctx = new AC(); } catch { return false; } }
  out = ctx.createGain();
  out.gain.value = vol();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3;
  comp.attack.value = 0.004; comp.release.value = 0.25;
  out.connect(comp);
  comp.connect(ctx.destination);
  bus = ctx.createGain();
  bus.connect(out);
  const verb = ctx.createConvolver();
  verb.buffer = impulse(2.6, 3.2);
  wet = ctx.createGain();
  wet.connect(verb);
  const ret = ctx.createGain();
  ret.gain.value = 0.5;
  verb.connect(ret);
  ret.connect(out);
  return true;
}

function impulse(sec, decay) {
  const rate = ctx.sampleRate, len = Math.floor(rate * sec), buf = ctx.createBuffer(2, len, rate);
  const fade = rate * 0.008;
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < fade ? i / fade : 1);
  }
  return buf;
}

function noise() {
  if (!noiseBuf) {
    const len = Math.floor(ctx.sampleRate * 1.5);
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  return s;
}

function voice({ type = 'sine', f, f2, t, a = 0.005, hold = 0, d = 0.2, g = 0.1, send = 0, dest, detune = 0 }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + hold + d * 0.7);
  if (detune) o.detune.setValueAtTime(detune, t);
  const v = ctx.createGain();
  v.gain.setValueAtTime(0.0001, t);
  v.gain.exponentialRampToValueAtTime(g, t + a);
  if (hold) v.gain.setValueAtTime(g, t + a + hold);
  v.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
  o.connect(v);
  v.connect(dest || bus);
  if (send) {
    const s = ctx.createGain();
    s.gain.value = send;
    v.connect(s);
    s.connect(wet);
  }
  o.start(t);
  o.stop(t + a + hold + d + 0.05);
}

const live = () => !!ctx && ctx.state === 'running';
const ui = () => live() && store.settings.uiSounds && vol() > 0;

export const Sound = {
  get running() { return live(); },

  // Must be called from a finger-up (touchend/click) or key handler: iOS does not let a finger-down
  // or a controller press start audio. Resolves true once audio can play.
  unlock(wait = 900) {
    // After switching apps iOS can leave the audio engine stuck; start a fresh one.
    if (ctx && (ctx.state === 'closed' || (fails >= 2 && ctx.state !== 'running'))) {
      try { if (ctx.state !== 'closed') ctx.close().catch(() => {}); } catch {}
      ctx = null; noiseBuf = null; fails = 0;
    }
    if (!ctx && !setup()) return Promise.resolve(false);
    if (ctx.state === 'running') { fails = 0; return Promise.resolve(true); }
    const c = ctx;
    try {
      const b = ctx.createBuffer(1, 1, 22050);
      const s = ctx.createBufferSource();
      s.buffer = b; s.connect(ctx.destination); s.start(0);
    } catch {}
    return Promise.race([
      c.resume().then(() => c.state === 'running', () => false),
      new Promise(r => setTimeout(() => r(c.state === 'running'), wait)),
    ]).then(ok => {
      if (ok) fails = 0;
      else if (performance.now() - lastFail > 600) { fails++; lastFail = performance.now(); }
      return ok;
    });
  },

  // Coming back from another app: try to pick the audio up again (the next touch retries).
  wake() { if (ctx && ctx.state !== 'running' && ctx.state !== 'closed') ctx.resume().catch(() => {}); },

  setVolume() { if (out) out.gain.setTargetAtTime(vol(), ctx.currentTime, 0.02); },

  // Startup sound: a slow A-add9 swell that opens up, then three bell tones as the P completes.
  boot() {
    if (!live() || vol() === 0) return;
    const t = ctx.currentTime + 0.05;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.Q.value = 0.5;
    lp.frequency.setValueAtTime(260, t);
    lp.frequency.exponentialRampToValueAtTime(2200, t + 1.0);
    lp.frequency.exponentialRampToValueAtTime(700, t + 3.6);
    const padSend = ctx.createGain();
    padSend.gain.value = 0.6;
    lp.connect(bus); lp.connect(padSend); padSend.connect(wet);
    for (const f of [110, 164.81, 220, 246.94, 277.18]) {
      for (const dt of [-7, 7]) voice({ type: 'triangle', f, t, a: 0.85, hold: 0.3, d: 2.6, g: 0.03, dest: lp, detune: dt });
    }
    voice({ type: 'sine', f: 55, t, a: 0.8, hold: 0.2, d: 2.2, g: 0.15 });

    const air = noise();
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 0.8;
    bp.frequency.setValueAtTime(600, t);
    bp.frequency.exponentialRampToValueAtTime(5200, t + 0.95);
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(0.0001, t);
    ag.gain.exponentialRampToValueAtTime(0.022, t + 0.85);
    ag.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    air.connect(bp); bp.connect(ag); ag.connect(bus); ag.connect(wet);
    air.start(t); air.stop(t + 1.2);

    const bell = (f, at, g) => {
      voice({ type: 'sine', f, t: at, a: 0.004, d: 2.4, g, send: 0.5 });
      voice({ type: 'sine', f: f * 2.01, t: at, a: 0.003, d: 1.2, g: g * 0.28, send: 0.5 });
      voice({ type: 'sine', f: f * 3.02, t: at, a: 0.002, d: 0.6, g: g * 0.1, send: 0.4 });
    };
    const tc = t + 0.92;
    bell(659.25, tc, 0.07);
    bell(987.77, tc + 0.12, 0.055);
    bell(1318.51, tc + 0.24, 0.035);
  },

  move() {
    if (!ui()) return;
    const now = performance.now();
    if (now - lastMove < 38) return;
    lastMove = now;
    voice({ type: 'sine', f: 1760, f2: 1480, t: ctx.currentTime, a: 0.002, d: 0.045, g: 0.026 });
  },
  select() {
    if (!ui()) return;
    const t = ctx.currentTime;
    voice({ type: 'sine', f: 1046.5, t, a: 0.003, d: 0.09, g: 0.045, send: 0.2 });
    voice({ type: 'sine', f: 1568, t: t + 0.055, a: 0.003, d: 0.16, g: 0.04, send: 0.3 });
  },
  back() {
    if (!ui()) return;
    const t = ctx.currentTime;
    voice({ type: 'sine', f: 1318.5, t, a: 0.003, d: 0.08, g: 0.04, send: 0.15 });
    voice({ type: 'sine', f: 880, t: t + 0.05, a: 0.003, d: 0.14, g: 0.035, send: 0.2 });
  },
  bump() {
    if (!ui()) return;
    voice({ type: 'sine', f: 196, t: ctx.currentTime, a: 0.004, d: 0.09, g: 0.06 });
  },
  toggle() {
    if (!ui()) return;
    voice({ type: 'sine', f: 2093, t: ctx.currentTime, a: 0.002, d: 0.05, g: 0.03 });
  },
  notify() {
    if (!ui()) return;
    const t = ctx.currentTime;
    voice({ type: 'sine', f: 1174.7, t, a: 0.004, d: 0.3, g: 0.03, send: 0.4 });
    voice({ type: 'sine', f: 1568, t: t + 0.09, a: 0.004, d: 0.4, g: 0.025, send: 0.4 });
  },
  error() {
    if (!ui()) return;
    const t = ctx.currentTime;
    voice({ type: 'triangle', f: 233, t, a: 0.004, d: 0.12, g: 0.07 });
    voice({ type: 'triangle', f: 220, t: t + 0.1, a: 0.004, d: 0.16, g: 0.06 });
  },
  launch() {
    if (!ui()) return;
    const t = ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((f, i) => voice({ type: 'sine', f, t: t + i * 0.06, a: 0.01, d: 0.7, g: 0.04, send: 0.5 }));
  },

  game(name) {
    if (!live() || vol() === 0) return;
    const t = ctx.currentTime;
    switch (name) {
      case 'point': voice({ type: 'triangle', f: 880, f2: 1320, t, a: 0.004, d: 0.12, g: 0.07, send: 0.15 }); break;
      case 'tick': voice({ type: 'sine', f: 620, t, a: 0.002, d: 0.06, g: 0.06 }); break;
      case 'wall': voice({ type: 'sine', f: 420, t, a: 0.002, d: 0.05, g: 0.035 }); break;
      case 'break': voice({ type: 'triangle', f: 960 + Math.random() * 260, t, a: 0.002, d: 0.09, g: 0.05, send: 0.1 }); break;
      case 'miss': voice({ type: 'sine', f: 300, f2: 120, t, a: 0.005, d: 0.35, g: 0.09 }); break;
      case 'start': voice({ type: 'sine', f: 660, t, a: 0.004, d: 0.12, g: 0.05 }); voice({ type: 'sine', f: 990, t: t + 0.08, a: 0.004, d: 0.2, g: 0.05, send: 0.2 }); break;
      case 'hit': {
        const s = noise();
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, t);
        lp.frequency.exponentialRampToValueAtTime(200, t + 0.4);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.16, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
        s.connect(lp); lp.connect(g); g.connect(bus);
        s.start(t); s.stop(t + 0.5);
        voice({ type: 'sine', f: 110, f2: 50, t, a: 0.004, d: 0.4, g: 0.16 });
        break;
      }
      case 'level': [660, 880, 1320].forEach((f, i) => voice({ type: 'triangle', f, t: t + i * 0.08, a: 0.004, d: 0.25, g: 0.06, send: 0.3 })); break;
      case 'best': [784, 988, 1175, 1568].forEach((f, i) => voice({ type: 'sine', f, t: t + i * 0.09, a: 0.004, d: 0.5, g: 0.055, send: 0.4 })); break;
      case 'over': [523.25, 392].forEach((f, i) => voice({ type: 'sine', f, t: t + i * 0.14, a: 0.004, d: 0.4, g: 0.055, send: 0.3 })); break;
    }
  },
};
