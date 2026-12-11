// Trail — steer a growing line to the light. Original PROBRO offline game.
import { rr, circle, hud, banner, startHint } from './kit.js';

export default {
  title: 'Trail',
  create(api) {
    let cols = 32, rows = 15, cell = 20, ox = 0, oy = 0;
    let snake, dir, queue, food, stepT, interval, score, state, deathT, pulse, reported = false;
    let swipe = null;

    function layout(keepGrid) {
      const s = api.safe(), k = api.k;
      const top = s.top + 48 * k, bottom = Math.max(s.bottom, 8) + 12 * k;
      const left = s.left + 16 * k, right = s.right + 16 * k;
      const aw = api.w - left - right, ah = api.h - top - bottom;
      if (!keepGrid) {
        cell = Math.max(10, Math.floor(Math.min(aw / 32, ah / 15)));
        cols = Math.floor(aw / cell);
        rows = Math.floor(ah / cell);
      } else {
        cell = Math.max(6, Math.floor(Math.min(aw / cols, ah / rows)));
      }
      ox = Math.round(left + (aw - cols * cell) / 2);
      oy = Math.round(top + (ah - rows * cell) / 2);
    }

    function placeFood() {
      for (let i = 0; i < 800; i++) {
        const f = { x: Math.floor(Math.random() * cols), y: Math.floor(Math.random() * rows) };
        if (!snake.some(p => p.x === f.x && p.y === f.y)) { food = f; return; }
      }
      food = { x: 0, y: 0 };
    }

    function reset() {
      layout(false);
      const y = rows >> 1;
      snake = [{ x: 6, y }, { x: 5, y }, { x: 4, y }];
      dir = { x: 1, y: 0 };
      queue = [];
      score = 0;
      interval = 0.12;
      stepT = 0;
      state = 'ready';
      deathT = 0;
      pulse = 0;
      placeFood();
    }

    function turn(x, y) {
      if (state === 'dead') return;
      const last = queue.length ? queue[queue.length - 1] : dir;
      if (state === 'ready') { state = 'play'; api.sfx('start'); }
      if ((x === -last.x && y === -last.y) || (x === last.x && y === last.y)) return;
      if (queue.length < 3) queue.push({ x, y });
    }

    function step() {
      if (queue.length) dir = queue.shift();
      const h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      const eating = h.x === food.x && h.y === food.y;
      const body = eating ? snake : snake.slice(0, -1);
      if (h.x < 0 || h.y < 0 || h.x >= cols || h.y >= rows || body.some(p => p.x === h.x && p.y === h.y)) {
        state = 'dead';
        deathT = 0;
        api.sfx('hit');
        api.rumble(260, 0.9, 0.6);
        return;
      }
      snake.unshift(h);
      if (eating) {
        score += 1;
        pulse = 1;
        api.sfx('point');
        api.rumble(40, 0, 0.35);
        interval = Math.max(0.058, 0.12 - score * 0.0024);
        placeFood();
      } else {
        snake.pop();
      }
    }

    reset();

    return {
      resize() { layout(true); },
      update(dt) {
        if (api.pressed('up')) turn(0, -1);
        if (api.pressed('down')) turn(0, 1);
        if (api.pressed('left')) turn(-1, 0);
        if (api.pressed('right')) turn(1, 0);
        if (state === 'ready' && api.pressed('a')) { state = 'play'; api.sfx('start'); }
        pulse = Math.max(0, pulse - dt * 3);
        if (state === 'play') {
          stepT += dt;
          while (stepT >= interval && state === 'play') { stepT -= interval; step(); }
        } else if (state === 'dead') {
          deathT += dt;
          if (deathT > 0.75 && !reported) { reported = true; api.gameOver(score); }
        }
      },
      draw(ctx) {
        const W = api.w, H = api.h;
        ctx.fillStyle = '#07070a';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.025)';
        rr(ctx, ox - 6, oy - 6, cols * cell + 12, rows * cell + 12, 14);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = 'rgba(255,255,255,0.07)';
        for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) ctx.fillRect(ox + x * cell + cell / 2 - 0.75, oy + y * cell + cell / 2 - 0.75, 1.5, 1.5);

        const t = performance.now() / 1000;
        const fx = ox + food.x * cell + cell / 2, fy = oy + food.y * cell + cell / 2;
        ctx.fillStyle = api.accentA(0.16 + pulse * 0.2);
        circle(ctx, fx, fy, cell * (0.72 + 0.08 * Math.sin(t * 4)));
        ctx.fillStyle = api.accent;
        circle(ctx, fx, fy, cell * 0.3);

        const n = snake.length;
        const shake = state === 'dead' && deathT < 0.3 ? (Math.random() - 0.5) * 4 : 0;
        for (let i = n - 1; i >= 0; i--) {
          const p = snake[i];
          const a = i === 0 ? 1 : 0.92 - (i / n) * 0.55;
          ctx.fillStyle = state === 'dead' ? `rgba(255,140,140,${a})` : `rgba(255,255,255,${a})`;
          const pad = i === 0 ? 1 : 2;
          rr(ctx, ox + p.x * cell + pad + shake, oy + p.y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.3);
          ctx.fill();
        }

        hud(ctx, api, score, 'TRAIL', `BEST ${Math.max(api.best, score)}`);
        if (state === 'ready') banner(ctx, api, 'Trail', startHint(api, 'Press Ⓐ or a direction to start', 'Swipe to start · swipe to steer'));
      },
      pointer(type, x, y) {
        if (type === 'down') { swipe = { x, y }; return; }
        if (!swipe) return;
        const dx = x - swipe.x, dy = y - swipe.y;
        if (type === 'move' && Math.hypot(dx, dy) > 22) {
          if (Math.abs(dx) > Math.abs(dy)) turn(Math.sign(dx), 0); else turn(0, Math.sign(dy));
          swipe = { x, y };
        }
        if (type === 'up') {
          if (state === 'ready' && Math.hypot(dx, dy) < 10) { state = 'play'; api.sfx('start'); }
          swipe = null;
        }
      },
    };
  },
};
