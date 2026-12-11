// PROBRO OS — spatial focus engine shared by controller, keyboard and touch.
// Focusable elements carry the class "f". Layers (modals) trap focus.
import { Sound } from './sound.js';

const memory = new WeakMap(); // [data-zone] element -> last focused element inside it

export function isFocusable(e) {
  if (!e || !e.isConnected || e.disabled) return false;
  if (e.closest('[hidden],[inert]')) return false;
  const r = e.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return false;
  const cs = getComputedStyle(e);
  if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) < 0.05) return false;
  return true;
}

function candidates(root) {
  return [...root.querySelectorAll('.f')].filter(isFocusable);
}

function gap(a1, a2, b1, b2) {
  return b2 < a1 ? a1 - b2 : b1 > a2 ? b1 - a2 : 0;
}

function reveal(el) {
  const sc = el.closest('[data-scroll]');
  if (!sc) return;
  const pad = 18;
  const a = sc.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  const behavior = document.documentElement.classList.contains('reduce-motion') ? 'auto' : 'smooth';
  if (sc.dataset.scroll === 'x') {
    if (b.left < a.left + pad) sc.scrollBy({ left: b.left - a.left - pad, behavior });
    else if (b.right > a.right - pad) sc.scrollBy({ left: b.right - a.right + pad, behavior });
  } else {
    // Keep the item above the faded strip at the bottom (the container's bottom padding).
    const bottom = a.bottom - Math.max(pad, (parseFloat(getComputedStyle(sc).paddingBottom) || 0) - 4);
    if (b.top < a.top + pad) sc.scrollBy({ top: b.top - a.top - pad, behavior });
    else if (b.bottom > bottom) sc.scrollBy({ top: b.bottom - bottom, behavior });
  }
}

export const Focus = {
  base: document.body,
  layers: [],
  current: null,
  fallback: null, // called when focus is lost on the base layer

  root() { return this.layers.length ? this.layers[this.layers.length - 1].el : this.base; },
  top() { return this.layers[this.layers.length - 1] || null; },

  pushLayer(el, opts = {}) {
    const layer = { el, prev: this.current, ...opts };
    this.layers.push(layer);
    this.blur();
    return layer;
  },

  popLayer(layer) {
    const i = this.layers.indexOf(layer);
    if (i < 0) return;
    this.layers.splice(i, 1);
    if (i < this.layers.length) {
      // A lower layer closed underneath another one: hand its return point upward.
      const above = this.layers[i];
      if (above.prev && layer.el.contains(above.prev)) above.prev = layer.prev;
      return;
    }
    this.blur();
    const p = layer.prev;
    if (p && this.root().contains(p) && isFocusable(p)) this.set(p, { scroll: false });
    else if (!this.layers.length && this.fallback) this.fallback();
    else this.first();
  },

  blur() {
    if (this.current) this.current.classList.remove('is-focus');
    this.current = null;
  },

  set(el, { scroll = true } = {}) {
    if (!el) return;
    if (this.current !== el) {
      if (this.current) this.current.classList.remove('is-focus');
      this.current = el;
    }
    el.classList.add('is-focus');
    const z = el.closest('[data-zone]');
    if (z) memory.set(z, el);
    if (scroll) reveal(el);
    // With a hardware keyboard, a focused text field takes typing straight away.
    if (el.tagName === 'INPUT' && document.documentElement.dataset.input === 'key' && document.activeElement !== el) {
      el.focus({ preventScroll: true });
    }
    if (el._onFocus) el._onFocus();
  },

  first(scope) {
    const list = candidates(scope || this.root());
    const pick = list.find(e => e.hasAttribute('data-autofocus')) || list[0];
    if (pick) this.set(pick);
    return pick || null;
  },

  move(dir) {
    const root = this.root();
    const cur = this.current;
    if (!cur || !cur.isConnected || !root.contains(cur)) {
      if (!this.layers.length && this.fallback) this.fallback(); else this.first();
      return !!this.current;
    }
    if (cur._nav && cur._nav(dir)) return true;

    const r = cur.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let best = null, bestScore = Infinity;
    for (const c of candidates(root)) {
      if (c === cur) continue;
      const q = c.getBoundingClientRect();
      const qx = q.left + q.width / 2, qy = q.top + q.height / 2;
      let main, cross;
      if (dir === 'right') {
        if (qx <= cx + 1 || q.right <= r.right - 1) continue;
        main = Math.max(0, q.left - r.right); cross = gap(r.top, r.bottom, q.top, q.bottom);
      } else if (dir === 'left') {
        if (qx >= cx - 1 || q.left >= r.left + 1) continue;
        main = Math.max(0, r.left - q.right); cross = gap(r.top, r.bottom, q.top, q.bottom);
      } else if (dir === 'down') {
        if (qy <= cy + 1 || q.bottom <= r.bottom - 1) continue;
        main = Math.max(0, q.top - r.bottom); cross = gap(r.left, r.right, q.left, q.right);
      } else {
        if (qy >= cy - 1 || q.top >= r.top + 1) continue;
        main = Math.max(0, r.top - q.bottom); cross = gap(r.left, r.right, q.left, q.right);
      }
      // From a wide element (a text field) down to a row of buttons, start at the left edge.
      const align = dir === 'left' || dir === 'right' ? Math.abs(qy - cy)
        : r.width > q.width * 1.6 ? Math.abs(q.left - r.left) : Math.abs(qx - cx);
      const s = main + cross * 3 + align * 0.15;
      if (s < bestScore) { bestScore = s; best = c; }
    }
    if (!best) return false;
    const z = best.closest('[data-zone]');
    if (z && z !== cur.closest('[data-zone]')) {
      const m = memory.get(z);
      if (m && m !== best && root.contains(m) && isFocusable(m)) best = m;
    }
    this.set(best);
    Sound.move();
    return true;
  },

  activate() {
    const el = this.current;
    if (!el || !el.isConnected) { this.first(); return; }
    if (el._activate) el._activate(); else el.click();
  },
};
