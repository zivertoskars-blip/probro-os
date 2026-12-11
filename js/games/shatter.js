// Shatter — one ball, one paddle, a wall to clear. Original PROBRO offline game.
import { rr, circle, clamp, hud, banner, startHint } from './kit.js';

export default {
  title: 'Shatter',
  create(api) {
    let F, k, paddle, ball, bricks, parts, lives, score, level, hits, trail, touchX = null, tap = null, reported = false;

    function layout() {
      const s = api.safe();
      k = api.k;
      F = { x: s.left + 24 * k, y: s.top + 50 * k, w: api.w - s.left - s.right - 48 * k, h: 0 };
      F.h = api.h - F.y - Math.max(s.bottom, 8) - 8 * k;
    }

    function buildBricks() {
      const cols = 12, rowsN = Math.min(4 + level, 7), gap = 5 * k, bh = 13 * k, top = F.y + 14 * k;
      const bw = (F.w - gap * (cols - 1)) / cols;
      bricks = [];
      for (let r = 0; r < rowsN; r++) {
        for (let c = 0; c < cols; c++) {
          if (level % 3 === 1 && (r + c) % 4 === 0) continue;
          if (level % 3 === 2 && c % 4 === 3 && r % 2 === 0) continue;
          const hp = level >= 1 && r === 0 ? 2 : 1;
          bricks.push({ x: F.x + c * (bw + gap), y: top + r * (bh + gap), w: bw, h: bh, hp, max: hp, row: r, flash: 0 });
        }
      }
    }

    const speed = () => (330 + level * 28) * k * (1 + Math.min(0.22, hits * 0.004));

    function resetBall() {
      ball = { x: paddle.x, y: paddle.y - 7 * k, vx: 0, vy: 0, r: 5.5 * k, stuck: true };
      trail = [];
    }

    function newGame() {
      layout();
      level = 0; score = 0; lives = 3; hits = 0; parts = [];
      paddle = { x: F.x + F.w / 2, y: F.y + F.h - 16 * k, w: 92 * k, h: 8 * k };
      buildBricks();
      resetBall();
    }

    function launch() {
      const a = (-90 + (Math.random() * 36 - 18)) * Math.PI / 180;
      ball.vx = Math.cos(a) * speed();
      ball.vy = Math.sin(a) * speed();
      ball.stuck = false;
      api.sfx('start');
    }

    function burst(x, y, color) {
      for (let i = 0; i < 7; i++) {
        const a = Math.random() * Math.PI * 2, v = (60 + Math.random() * 140) * k;
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.5, color });
      }
    }

    function sub(h) {
      ball.x += ball.vx * h;
      ball.y += ball.vy * h;
      if (ball.x - ball.r < F.x) { ball.x = F.x + ball.r; ball.vx = Math.abs(ball.vx); api.sfx('wall'); }
      if (ball.x + ball.r > F.x + F.w) { ball.x = F.x + F.w - ball.r; ball.vx = -Math.abs(ball.vx); api.sfx('wall'); }
      if (ball.y - ball.r < F.y) { ball.y = F.y + ball.r; ball.vy = Math.abs(ball.vy); api.sfx('wall'); }

      if (ball.vy > 0 && ball.y + ball.r >= paddle.y && ball.y - ball.r <= paddle.y + paddle.h && Math.abs(ball.x - paddle.x) <= paddle.w / 2 + ball.r) {
        hits++;
        const t = clamp((ball.x - paddle.x) / (paddle.w / 2), -1, 1);
        const ang = t * 62 * Math.PI / 180;
        const sp = speed();
        ball.vx = Math.sin(ang) * sp;
        ball.vy = -Math.cos(ang) * sp;
        ball.y = paddle.y - ball.r;
        api.sfx('tick');
        api.rumble(30, 0, 0.3);
      }

      for (const b of bricks) {
        if (b.hp <= 0) continue;
        const cx = clamp(ball.x, b.x, b.x + b.w), cy = clamp(ball.y, b.y, b.y + b.h);
        const dx = ball.x - cx, dy = ball.y - cy;
        if (dx * dx + dy * dy > ball.r * ball.r) continue;
        const ox = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r));
        const oy = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
        if (ox < oy) { ball.vx = -ball.vx; ball.x += Math.sign(ball.vx) * ox; }
        else { ball.vy = -ball.vy; ball.y += Math.sign(ball.vy) * oy; }
        b.hp -= 1;
        b.flash = 1;
        score += 10;
        if (b.hp <= 0) { api.sfx('break'); burst(b.x + b.w / 2, b.y + b.h / 2, b.row === 0 ? api.accent : '#ffffff'); }
        else api.sfx('wall');
        break;
      }

      if (ball.y - ball.r > F.y + F.h + 10 * k) {
        lives -= 1;
        api.sfx('miss');
        api.rumble(220, 0.7, 0.4);
        if (lives <= 0) {
          ball.stuck = true;
          ball.y = -100;
          if (!reported) { reported = true; setTimeout(() => api.gameOver(score), 400); }
        } else resetBall();
        return true;
      }
      return false;
    }

    newGame();

    return {
      resize() {
        const old = F;
        layout();
        const sx = F.w / old.w, sy = F.h / old.h;
        const map = o => { o.x = F.x + (o.x - old.x) * sx; o.y = F.y + (o.y - old.y) * sy; };
        bricks.forEach(b => { map(b); b.w *= sx; b.h *= sy; });
        map(paddle); paddle.w *= sx; paddle.y = F.y + F.h - 16 * k;
        map(ball);
      },
      update(dt) {
        if (lives <= 0) return;
        const st = api.input;
        let ax = st.lx;
        if (st.left) ax = -1;
        if (st.right) ax = 1;
        if (Math.abs(ax) > 0.05) { paddle.x += ax * 620 * k * dt; touchX = null; }
        if (touchX != null) paddle.x += (touchX - paddle.x) * Math.min(1, dt * 22);
        paddle.x = clamp(paddle.x, F.x + paddle.w / 2, F.x + F.w - paddle.w / 2);

        for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * k * dt; p.life -= dt; }
        parts = parts.filter(p => p.life > 0);
        for (const b of bricks) b.flash = Math.max(0, b.flash - dt * 5);

        if (ball.stuck) {
          ball.x = paddle.x;
          ball.y = paddle.y - ball.r - 1;
          if (api.pressed('a') || api.pressed('up') || tap) launch();
          tap = null;
          return;
        }
        const sp = Math.hypot(ball.vx, ball.vy);
        const steps = Math.max(1, Math.ceil((sp * dt) / (ball.r * 0.7)));
        for (let i = 0; i < steps; i++) if (sub(dt / steps)) break;
        trail.push({ x: ball.x, y: ball.y });
        if (trail.length > 7) trail.shift();

        if (!bricks.some(b => b.hp > 0)) {
          level += 1;
          score += 100;
          api.sfx('level');
          api.rumble(120, 0.3, 0.5);
          buildBricks();
          resetBall();
        }
      },
      draw(ctx) {
        ctx.fillStyle = '#07070a';
        ctx.fillRect(0, 0, api.w, api.h);
        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 1;
        rr(ctx, F.x - 8 * k, F.y - 8 * k, F.w + 16 * k, F.h + 16 * k, 14 * k);
        ctx.stroke();

        for (const b of bricks) {
          if (b.hp <= 0) continue;
          const base = b.row === 0 ? api.accentA(0.95) : `rgba(255,255,255,${0.9 - b.row * 0.1})`;
          ctx.fillStyle = b.flash > 0 ? '#ffffff' : base;
          rr(ctx, b.x, b.y, b.w, b.h, 3.5 * k);
          ctx.fill();
          if (b.max > 1 && b.hp > 1) {
            ctx.fillStyle = 'rgba(7,7,10,0.55)';
            rr(ctx, b.x + b.w * 0.42, b.y + b.h * 0.3, b.w * 0.16, b.h * 0.4, 2 * k);
            ctx.fill();
          }
        }
        for (const p of parts) {
          ctx.globalAlpha = Math.max(0, p.life / 0.5);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x - 1.5 * k, p.y - 1.5 * k, 3 * k, 3 * k);
        }
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#ffffff';
        rr(ctx, paddle.x - paddle.w / 2, paddle.y, paddle.w, paddle.h, paddle.h / 2);
        ctx.fill();

        trail.forEach((p, i) => { ctx.fillStyle = `rgba(255,255,255,${(i / trail.length) * 0.22})`; circle(ctx, p.x, p.y, ball.r * (0.5 + i / trail.length * 0.5)); });
        if (lives > 0) { ctx.fillStyle = '#ffffff'; circle(ctx, ball.x, ball.y, ball.r); }

        hud(ctx, api, score, '●'.repeat(Math.max(0, lives)) + '○'.repeat(Math.max(0, 3 - lives)), `LEVEL ${level + 1}`);
        if (ball.stuck && lives > 0) banner(ctx, api, level === 0 && score === 0 ? 'Shatter' : `Level ${level + 1}`, startHint(api, 'Press Ⓐ to launch', 'Drag to move · tap to launch'));
      },
      pointer(type, x, y) {
        if (type === 'down') { tap = null; touchX = x; this._down = { x, y }; return; }
        if (type === 'move') { touchX = x; return; }
        if (type === 'up' && this._down) {
          if (Math.hypot(x - this._down.x, y - this._down.y) < 12 && ball.stuck) tap = true;
          this._down = null;
        }
      },
    };
  },
};
