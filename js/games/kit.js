// PROBRO OS — shared helpers for the offline games.
export const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const rand = (a, b) => a + Math.random() * (b - a);

export function rr(ctx, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  ctx.fill();
}

export function hexA(hex, a) {
  const h = String(hex).replace('#', '');
  const v = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0');
  const n = parseInt(v.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// Score centered at the top, small labels at the sides (right side leaves room for pause).
export function hud(ctx, api, score, left, right) {
  api.score = score; // the runner keeps the best score if the player quits mid-run
  const s = api.safe();
  const k = api.k;
  const y = s.top + 26 * k;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.font = `650 ${Math.round(22 * k)}px ${FONT}`;
  ctx.fillText(String(score), api.w / 2, y);
  ctx.font = `600 ${Math.round(11 * k)}px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.46)';
  if (left) { ctx.textAlign = 'left'; ctx.fillText(left, s.left + 22 * k, y); }
  if (right) { ctx.textAlign = 'right'; ctx.fillText(right, api.w - s.right - 64 * k, y); }
}

export function banner(ctx, api, title, sub) {
  const k = api.k;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.font = `650 ${Math.round(20 * k)}px ${FONT}`;
  ctx.fillText(title, api.w / 2, api.h / 2 - 12 * k);
  if (sub) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `500 ${Math.round(12.5 * k)}px ${FONT}`;
    ctx.fillText(sub, api.w / 2, api.h / 2 + 16 * k);
  }
}

export function startHint(api, padText, touchText) {
  return api.source() === 'touch' ? touchText : padText;
}
