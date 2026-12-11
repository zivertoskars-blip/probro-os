// PROBRO OS — Game Library: every launchable item in a grid, with filters.
import { el, btn } from '../ui.js';
import { Focus } from '../focus.js';
import { store } from '../store.js';
import { coverURL } from '../art.js';
import { setAmbient } from '../ambient.js';
import { allItems, groupLabel } from '../catalog.js';
import { detailsSheet, itemOptions, editCustom } from '../actions.js';

const FILTERS = [['all', 'All'], ['roblox', 'Roblox'], ['minecraft', 'Minecraft'], ['remote', 'Remote'], ['offline', 'Offline'], ['custom', 'Yours']];
let saved = 'all';

function matches(it, f) {
  if (f === 'all') return true;
  if (f === 'custom') return it.group === 'custom';
  if (f === 'remote') return it.group === 'cloud' || it.group === 'remote' || (it.group === 'custom' && it.hub === 'remote');
  return it.hub === f;
}

export function library(container) {
  let filter = saved;
  const chips = el('div', { class: 'chips', 'data-zone': 'filters' });
  const addBtn = btn('Add', { icon: 'plus', small: true, onClick: () => editCustom(null, 'library') });
  const head = el('div', { class: 'lib-head' }, el('h1', { class: 'lib-title', text: 'Game Library' }), chips, addBtn);
  const grid = el('div', { class: 'lib-grid', 'data-scroll': 'y', 'data-zone': 'grid' });
  container.append(el('div', { class: 'lib' }, head, grid));

  const chipEls = FILTERS.map(([id, label]) => {
    const c = el('button', { type: 'button', class: `chip f${id === filter ? ' on' : ''}`, text: label });
    c.addEventListener('click', () => {
      if (filter === id) return;
      filter = saved = id;
      chipEls.forEach(x => x.classList.toggle('on', x === c));
      render();
    });
    return c;
  });
  chips.append(...chipEls);

  function render() {
    const list = allItems().filter(it => matches(it, filter));
    grid.scrollTop = 0;
    if (!list.length) {
      grid.replaceChildren(el('div', { class: 'lib-empty' },
        el('p', { text: filter === 'custom' ? 'Add any app link, website or iOS Shortcut to make it yours.' : 'Nothing here yet.' }),
        filter === 'custom' ? btn('Add to PROBRO', { icon: 'plus', primary: true, onClick: () => editCustom(null, 'library') }) : null));
      return;
    }
    grid.replaceChildren(...list.map(it => {
      const t = el('button', { type: 'button', class: 'tile f', 'aria-label': it.title },
        el('span', { class: 'tile-art' }, el('img', { src: coverURL(it), alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' })),
        el('span', { class: 'tile-name', text: it.title }),
        el('span', { class: 'tile-sub', text: groupLabel(it) }));
      t.addEventListener('click', () => detailsSheet(it));
      t._x = () => itemOptions(it);
      t._onFocus = () => setAmbient(coverURL(it));
      return t;
    }));
  }

  render();
  const off = store.on(topic => { if (topic !== 'settings') render(); });

  return {
    focus() {
      const first = grid.querySelector('.tile');
      if (first) Focus.set(first); else Focus.first(container);
    },
    destroy() { off(); },
    hints: [['a', 'Open'], ['b', 'Back'], ['x', 'Options'], [['lb', 'rb'], 'Sections']],
  };
}
