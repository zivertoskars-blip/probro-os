// PROBRO OS — small UI toolkit: elements, buttons, modals, toasts, hints, launch overlay.
import { Focus } from './focus.js';
import { Sound } from './sound.js';
import { icon } from './icons.js';

export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k.startsWith('_')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) {
    if (c == null || c === false) continue;
    e.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return e;
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function btn(label, o = {}) {
  const cls = ['btn', 'f', o.primary && 'primary', o.danger && 'danger', o.small && 'small', o.iconOnly && 'icon-only', o.cls].filter(Boolean).join(' ');
  const b = el('button', { type: 'button', class: cls, 'aria-label': o.title || label || null });
  b.innerHTML = (o.icon ? icon(o.icon) : '') + (label && !o.iconOnly ? `<span>${esc(label)}</span>` : '');
  if (o.onClick) b.addEventListener('click', () => { Sound.select(); o.onClick(); });
  return b;
}

const GLYPH = { a: 'A', b: 'B', x: 'X', y: 'Y', lb: 'LB', rb: 'RB', lt: 'LT', rt: 'RT', left: '◀', right: '▶', up: '▲', down: '▼' };
export function glyph(n) {
  if (n === 'menu' || n === 'view') return `<span class="gl gl-icon">${icon(n)}</span>`;
  const t = GLYPH[n] || n.toUpperCase();
  return `<span class="gl${t.length > 1 ? ' gl-wide' : ''}">${t}</span>`;
}

export function setHints(list = []) {
  const h = document.getElementById('hints');
  if (!h) return;
  h.innerHTML = list.map(([g, t]) => `<span class="hint">${[].concat(g).map(glyph).join('')}<span>${esc(t)}</span></span>`).join('');
}

// Touch drags on shelves must not turn into taps.
let blockUntil = 0;
export function suppressClicks(ms = 350) { blockUntil = performance.now() + ms; }
export function clicksSuppressed() { return performance.now() < blockUntil; }

export function openModal({ title, sub, content, actions = [], className = '', onClose, focus, backClose = true, trap } = {}) {
  let closed = false;
  const panel = el('div', { class: `panel ${className}`.trim(), role: 'dialog', 'aria-modal': 'true', 'data-scroll': 'y' });
  if (title) panel.append(el('h2', { class: 'panel-title', text: title }));
  if (sub) panel.append(el('p', { class: 'panel-sub', text: sub }));
  if (content) panel.append(content);
  const err = el('p', { class: 'panel-error', hidden: true, role: 'alert' });
  panel.append(err);
  const api = {
    panel,
    get closed() { return closed; },
    close,
    error(msg) {
      err.textContent = msg || '';
      err.hidden = !msg;
      if (msg) Sound.error();
    },
  };
  const list = actions.filter(Boolean);
  if (list.length) {
    panel.append(el('div', { class: 'panel-actions' }, list.map(a => {
      const b = btn(a.label, { icon: a.icon, primary: a.primary, danger: a.danger, iconOnly: a.iconOnly });
      b.addEventListener('click', () => {
        Sound.select();
        a.run?.(api);
        if (a.close !== false) close();
      });
      return b;
    })));
  }
  const wrap = el('div', { class: 'modal' }, el('div', { class: 'modal-scrim', onclick: () => { if (backClose) close(); } }), panel);
  document.getElementById('layers').append(wrap);
  const layer = Focus.pushLayer(wrap, {
    trap,
    onBack: () => { if (backClose) { Sound.back(); close(); } },
  });
  requestAnimationFrame(() => wrap.classList.add('open'));
  const target = (focus && panel.querySelector(focus)) || panel.querySelector('.btn.primary');
  if (target) Focus.set(target); else Focus.first(wrap);

  function close() {
    if (closed) return;
    closed = true;
    Focus.popLayer(layer);
    wrap.classList.remove('open');
    wrap.classList.add('closing');
    setTimeout(() => wrap.remove(), 280);
    onClose?.();
  }
  return api;
}

export function confirmModal({ title, sub, confirm = 'Confirm', danger = false, run }) {
  return openModal({
    title, sub,
    actions: [
      { label: confirm, primary: !danger, danger, run },
      { label: 'Cancel' },
    ],
    focus: danger ? '.btn:last-child' : null,
  });
}

let toastAction = null;
export function toast(text, { sub, action, duration = 3400 } = {}) {
  const root = document.getElementById('toasts');
  if (!root) return () => {};
  const t = el('div', { class: 'toast', role: 'status' },
    el('div', { class: 'toast-text' }, el('strong', { text }), sub ? el('span', { text: sub }) : null));
  let timer = 0;
  const dismiss = () => {
    clearTimeout(timer);
    if (toastAction && toastAction.t === t) toastAction = null;
    t.classList.remove('show');
    setTimeout(() => t.remove(), 320);
  };
  if (action) {
    const run = () => { dismiss(); action.run(); };
    const b = el('button', { type: 'button', class: 'toast-btn', onclick: run });
    b.innerHTML = `${glyph('y')}<span>${esc(action.label)}</span>`;
    t.append(b);
    toastAction = { t, run };
  }
  while (root.children.length >= 3) root.firstElementChild.remove();
  root.append(t);
  requestAnimationFrame(() => t.classList.add('show'));
  timer = setTimeout(dismiss, action ? duration + 2600 : duration);
  Sound.notify();
  return dismiss;
}

export function runToastAction() {
  if (!toastAction) return false;
  toastAction.run();
  return true;
}

export function showLaunch(item, cover) {
  const o = document.getElementById('launching');
  if (!o) return;
  o.querySelector('.lc-art').style.backgroundImage = cover ? `url("${cover}")` : '';
  o.querySelector('.lc-title').textContent = item ? item.title : '';
  o.classList.add('show');
}

export function hideLaunch() {
  document.getElementById('launching')?.classList.remove('show');
}

export function avatarEl(p, cls = '') {
  const a = el('span', { class: `avatar ${cls}`.trim(), 'aria-hidden': 'true' });
  if (p.photo) a.append(el('img', { src: p.photo, alt: '' }));
  else {
    const h = Number(p.hue) || 220;
    a.style.background = `linear-gradient(145deg, hsl(${h},52%,58%), hsl(${(h + 36) % 360},58%,28%))`;
    a.textContent = (p.name || 'P').trim().charAt(0).toUpperCase() || 'P';
  }
  return a;
}
