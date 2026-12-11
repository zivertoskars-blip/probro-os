// PROBRO OS — the console shelf: one row of covers, the selected one large, details below.
import { el, btn, esc, suppressClicks } from '../ui.js';
import { Focus } from '../focus.js';
import { Sound } from '../sound.js';
import { coverURL, coverImg } from '../covers.js';
import { setAmbient } from '../ambient.js';
import { icon } from '../icons.js';
import { groupLabel, metaLine } from '../catalog.js';
import { itemActions, itemOptions } from '../actions.js';

const lastSelected = new Map(); // view key -> item id
export const selectOn = (key, id) => lastSelected.set(key, id);

export const SHELF_HINTS = [['a', 'Select'], ['b', 'Back'], ['x', 'Options'], [['lb', 'rb'], 'Sections']];

const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;

export function shelfView(container, { key, items: getItems, actions = itemActions, empty = 'Nothing here yet.' }) {
  const root = el('div', { class: 'hub' });
  const shelf = el('div', { class: 'shelf', 'data-zone': 'shelf' });
  const track = el('div', { class: 'shelf-track' });
  const details = el('div', { class: 'details' });
  shelf.append(track);
  root.append(shelf, details);
  container.append(root);

  let items = [];
  let cards = [];
  let index = 0;

  function build() {
    let keepId = items[index]?.id || lastSelected.get(key);
    const hadFocus = cards.includes(Focus.current);
    const prevIds = new Set(items.map(i => i.id));
    const wasAdd = items[index]?.kind === 'add';
    items = getItems().filter(Boolean);
    // Just added something from the "Add" cover: select the new entry.
    if (wasAdd) {
      const fresh = items.filter(i => !prevIds.has(i.id));
      if (fresh.length === 1) { keepId = fresh[0].id; lastSelected.set(key, keepId); }
    }
    const at = items.findIndex(i => i.id === keepId);
    index = Math.max(0, Math.min(items.length - 1, at >= 0 ? at : 0));
    cards = items.map((it, i) => card(it, i));
    track.replaceChildren(...cards);
    layout(true);
    renderDetails();
    ambient();
    if (hadFocus && cards[index] && !Focus.layers.length) Focus.set(cards[index]);
  }

  function card(it, i) {
    const ghost = it.kind === 'add' || it.kind === 'link';
    const c = el('div', { class: `card f${ghost ? ' card-ghost' : ''}`, role: 'button', tabindex: '-1', 'aria-label': it.title });
    if (ghost) c.innerHTML = `<div class="ghost-in">${icon(it.icon || 'plus')}<span>${esc(it.title)}</span></div>`;
    else c.append(coverImg(it));
    c._nav = dir => {
      if (dir !== 'left' && dir !== 'right') return false;
      const n = index + (dir === 'right' ? 1 : -1);
      if (n < 0 || n >= items.length) {
        c.classList.remove('bump-l', 'bump-r');
        void c.offsetWidth;
        c.classList.add(dir === 'right' ? 'bump-r' : 'bump-l');
        return true;
      }
      Focus.set(cards[n]);
      Sound.move();
      return true;
    };
    c._onFocus = () => select(i);
    c._x = () => itemOptions(it);
    c.addEventListener('click', () => {
      if (c._wasFocused && i === index) activate(it);
      else Focus.set(c);
    });
    return c;
  }

  function select(i) {
    if (i === index) return;
    index = i;
    lastSelected.set(key, items[i]?.id);
    layout();
    renderDetails();
    ambient();
  }

  function activate(it) {
    const first = (actions(it) || []).filter(Boolean)[0];
    if (first) { Sound.select(); first.run(); }
  }

  function layout(instant) {
    const r = remPx();
    const S = 8.8 * r, F = 12.4 * r, G = 1.2 * r;
    const x0 = parseFloat(getComputedStyle(shelf).paddingLeft) || 0;
    const W = innerWidth;
    if (instant) track.classList.add('instant');
    cards.forEach((c, i) => {
      let x, s = S / F, o = 1;
      if (i < index) { x = x0 - (index - i) * (S + G); o = i === index - 1 ? 0.3 : 0; }
      else if (i === index) { x = x0; s = 1; }
      else { x = x0 + F + G + (i - index - 1) * (S + G); if (x > W + F) o = 0; }
      c.style.transform = `translate3d(${x.toFixed(1)}px,0,0) scale(${s.toFixed(4)})`;
      c.style.opacity = String(o);
      c.classList.toggle('sel', i === index);
    });
    if (instant) { void track.offsetWidth; track.classList.remove('instant'); }
  }

  function renderDetails() {
    const it = items[index];
    if (!it) {
      details.replaceChildren(el('div', { class: 'd-box' }, el('p', { class: 'd-desc', text: empty })));
      return;
    }
    const meta = metaLine(it);
    const acts = (actions(it) || []).filter(Boolean);
    details.replaceChildren(el('div', { class: 'd-box' },
      el('div', { class: 'd-eyebrow' }, el('span', { text: groupLabel(it) }), meta ? el('span', { class: 'meta', text: meta }) : null),
      el('h1', { class: 'd-title', text: it.title }),
      it.desc ? el('p', { class: 'd-desc', text: it.desc }) : null,
      acts.length ? el('div', { class: 'd-actions', 'data-zone': 'actions' }, acts.map((a, k) => {
        const b = btn(a.label, { icon: a.icon, primary: k === 0, iconOnly: a.iconOnly, danger: a.danger, onClick: a.run });
        b._x = () => itemOptions(it);
        return b;
      })) : null,
    ));
  }

  let ambTimer = 0;
  function ambient() {
    const it = items[index];
    clearTimeout(ambTimer);
    ambTimer = setTimeout(() => setAmbient(it && it.kind !== 'add' && it.kind !== 'link' ? coverURL(it) : null, 0), 60);
  }

  // Touch: drag the row sideways; a quick tap selects, a tap on the selected cover opens it.
  let drag = null;
  shelf.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, dx: 0, moved: false, id: e.pointerId };
  });
  shelf.addEventListener('pointermove', e => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(drag.dx) > 10) {
      drag.moved = true;
      track.classList.add('dragging');
      try { shelf.setPointerCapture(drag.id); } catch {}
    }
    if (drag.moved) track.style.transform = `translate3d(${drag.dx.toFixed(1)}px,0,0)`;
  });
  const end = () => {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (!d.moved) return;
    suppressClicks();
    track.classList.remove('dragging');
    track.style.transform = '';
    const step = (8.8 + 1.2) * remPx();
    let n = Math.round(-d.dx / step);
    if (n === 0) n = d.dx < -30 ? 1 : d.dx > 30 ? -1 : 0;
    const ni = Math.max(0, Math.min(items.length - 1, index + n));
    if (ni !== index && cards[ni]) { Focus.set(cards[ni]); Sound.move(); }
  };
  shelf.addEventListener('pointerup', end);
  shelf.addEventListener('pointercancel', end);

  // Watches the shelf itself: iOS can change the notch margin without a window resize event.
  const onResize = () => layout(true);
  addEventListener('resize', onResize);
  const ro = window.ResizeObserver ? new ResizeObserver(onResize) : null;
  ro?.observe(shelf);

  build();

  return {
    focus() { if (cards[index]) Focus.set(cards[index]); else Focus.first(container); },
    refresh: build,
    get item() { return items[index]; },
    destroy() { removeEventListener('resize', onResize); ro?.disconnect(); clearTimeout(ambTimer); },
  };
}
