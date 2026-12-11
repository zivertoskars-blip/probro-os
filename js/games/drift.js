// Drift — weave through shards, collect light. Original PROBRO offline game.
import { circle, clamp, rand, hud, banner, startHint } from './kit.js';

export default {
  title: 'Drift',
  create(api) {
    let B, k, ship, shards, orbs, parts, stars, t, score, state, spawnT, orbT, deathT, drag = null, reported = false;

    function layout() {
      const s = api.safe();
      k = api.k;
      B = { l: s.left + 18 * k, r: api.w - s.right - 18 * k, t: s.top + 46 * k, b: api.h - Math.max(s.bottom, 8) - 12 * k };
    }

    function init() {
      layout();
      ship = { x: B.l + (B.r - B.l) * 0.18, y: (B.t + B.b) / 2, vx: 0, vy: 0 };
      shards = []; orbs = []; parts = [];
      t = 0; score = 0; state = 'ready'; spawnT = 0.5; orbT = 1.6; deathT = 0;
      stars = Array.from({ length: 70 }, () => ({ x: Math.random() * api.w, y: Math.random() * api.h, z: 0.15 + Math.random() * 0.85 }));
    }

    function begin() {
      if (state !== 'ready') return;
      state = 'play';
      api.sfx('start');
    }

    function die() {
      state = 'dead';
      deathT = 0;
      api.sfx('hit');
      api.rumble(320, 1, 0.7);
      for (let i = 0; i < 28; i++) {
        const a = Math.random() * Math.PI * 2, v = rand(60, 260) * k;
        parts.push({ x: ship.x, y: ship.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 1.1), max: 1.1, c: i % 4 === 0 ? api.accent : '#ffffff' });
      }
    }

    init();

    return {
      resize() {
        layout();
        ship.x = clamp(ship.x, B.l + 10, B.r - 10);
        ship.y = clamp(ship.y, B.t + 10, B.b - 10);
      },
      update(dt) {
        const st = api.input;
        let ax = st.lx, ay = st.ly;
        if (st.left) ax = -1;
        if (st.right) ax = 1;
        if (st.up) ay = -1;
        if (st.down) ay = 1;
        const diff = 1 + t / 30;
        const drift = state === 'play' ? diff : 0.4;
        for (const s of stars) {
          s.x -= (30 + 150 * s.z) * drift * k * dt;
          if (s.x < -4) { s.x = api.w + 4; s.y = Math.random() * api.h; }
        }
        for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.985; p.vy *= 0.985; p.life -= dt; }
        parts = parts.filter(p => p.life > 0);

        if (state === 'ready') {
          if (api.pressed('a') || Math.hypot(ax, ay) > 0.4 || drag) begin(); else return;
        }
        if (state === 'dead') {
          deathT += dt;
          if (deathT > 1.1 && !reported) { reported = true; api.gameOver(Math.floor(score)); }
          return;
        }

        t += dt;
        const max = 330 * k;
        if (drag && drag.target) {
          ship.vx = (drag.target.x - ship.x) * 14;
          ship.vy = (drag.target.y - ship.y) * 14;
        } else {
          const m = Math.hypot(ax, ay);
          if (m > 1) { ax /= m; ay /= m; }
          ship.vx += (ax * max - ship.vx) * Math.min(1, dt * 9);
          ship.vy += (ay * max - ship.vy) * Math.min(1, dt * 9);
        }
        ship.x = clamp(ship.x + ship.vx * dt, B.l + 10 * k, B.r - 10 * k);
        ship.y = clamp(ship.y + ship.vy * dt, B.t + 10 * k, B.b - 10 * k);

        spawnT -= dt;
        if (spawnT <= 0) {
          spawnT = Math.max(0.16, 0.74 / diff) * rand(0.6, 1.4);
          const r = rand(8, 22) * k;
          shards.push({ x: B.r + r + 10, y: rand(B.t, B.b), r, vx: -rand(170, 310) * diff * k, vy: rand(-20, 20) * k, a: Math.random() * 6.28, va: rand(-2.5, 2.5), shade: rand(0.55, 0.95) });
        }
        orbT -= dt;
        if (orbT <= 0) {
          orbT = rand(1.5, 3.1);
          orbs.push({ x: B.r + 20, y: rand(B.t + 20, B.b - 20), vx: -150 * k * Math.min(diff, 1.8), ph: Math.random() * 6 });
        }

        for (const s of shards) { s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt; }
        for (const o of orbs) { o.x += o.vx * dt; o.ph += dt * 5; }
        shards = shards.filter(s => s.x > -60);
        orbs = orbs.filter(o => o.x > -30 && !o.got);

        for (const s of shards) {
          if (Math.hypot(s.x - ship.x, s.y - ship.y) < s.r * 0.8 + 6 * k) { die(); return; }
        }
        for (const o of orbs) {
          if (Math.hypot(o.x - ship.x, o.y - ship.y) < 18 * k) {
            o.got = true;
            score += 25;
            api.sfx('point');
            api.rumble(40, 0, 0.4);
            for (let i = 0; i < 8; i++) {
              const a = Math.random() * Math.PI * 2, v = rand(40, 120) * k;
              parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45, max: 0.45, c: api.accent });
            }
          }
        }
        score += dt * 10 * diff;
      },
      draw(ctx) {
        ctx.fillStyle = '#06070a';
        ctx.fillRect(0, 0, api.w, api.h);
        for (const s of stars) {
          ctx.fillStyle = `rgba(255,255,255,${(0.12 + s.z * 0.4).toFixed(3)})`;
          const sz = 0.8 + s.z * 1.6;
          ctx.fillRect(s.x, s.y, sz * (1 + s.z * 2), sz);
        }
        for (const o of orbs) {
          ctx.fillStyle = api.accentA(0.18);
          circle(ctx, o.x, o.y, (12 + Math.sin(o.ph) * 2) * k);
          ctx.fillStyle = api.accent;
          circle(ctx, o.x, o.y, 5 * k);
        }
        for (const s of shards) {
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.a);
          ctx.fillStyle = `rgba(255,255,255,${s.shade.toFixed(2)})`;
          ctx.beginPath();
          ctx.moveTo(s.r, 0);
          ctx.lineTo(-s.r * 0.6, s.r * 0.75);
          ctx.lineTo(-s.r * 0.45, -s.r * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        for (const p of parts) {
          ctx.globalAlpha = Math.max(0, p.life / p.max);
          ctx.fillStyle = p.c;
          ctx.fillRect(p.x - 1.5 * k, p.y - 1.5 * k, 3 * k, 3 * k);
        }
        ctx.globalAlpha = 1;
        if (state !== 'dead') {
          const sz = 13 * k;
          ctx.fillStyle = api.accentA(0.5 + Math.random() * 0.3);
          ctx.beginPath();
          ctx.moveTo(ship.x - sz * 0.55, ship.y - sz * 0.32);
          ctx.lineTo(ship.x - sz * (1.05 + Math.random() * 0.35), ship.y);
          ctx.lineTo(ship.x - sz * 0.55, ship.y + sz * 0.32);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(ship.x + sz, ship.y);
          ctx.lineTo(ship.x - sz * 0.7, ship.y - sz * 0.62);
          ctx.lineTo(ship.x - sz * 0.35, ship.y);
          ctx.lineTo(ship.x - sz * 0.7, ship.y + sz * 0.62);
          ctx.closePath();
          ctx.fill();
        }
        hud(ctx, api, Math.floor(score), 'DRIFT', `BEST ${Math.max(api.best, Math.floor(score))}`);
        if (state === 'ready') banner(ctx, api, 'Drift', startHint(api, 'Press Ⓐ or move to start', 'Drag anywhere to fly'));
      },
      pointer(type, x, y) {
        if (type === 'down') {
          drag = { sx: ship.x, sy: ship.y, px: x, py: y, target: null };
          begin();
          return;
        }
        if (!drag) return;
        if (type === 'move') {
          drag.target = {
            x: clamp(drag.sx + (x - drag.px) * 1.25, B.l + 10 * k, B.r - 10 * k),
            y: clamp(drag.sy + (y - drag.py) * 1.25, B.t + 10 * k, B.b - 10 * k),
          };
        }
        if (type === 'up') drag = null;
      },
    };
  },
};
