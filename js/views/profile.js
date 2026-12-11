// PROBRO OS — local profile with real stats from this device.
import { el, btn, avatarEl, toast } from '../ui.js';
import { Focus } from '../focus.js';
import { store } from '../store.js';
import { coverURL } from '../art.js';
import { setAmbient } from '../ambient.js';
import { allItems, OFFLINE, fmtDuration } from '../catalog.js';
import { launch } from '../launch.js';
import { textField, formModal, pickImage } from '../forms.js';

function editName() {
  const p = store.data.profile;
  const f = textField({ label: 'Name', value: p.name, placeholder: 'Player', autocap: 'words', maxlength: 20 });
  formModal({
    title: 'Your name', fields: [f],
    onSubmit: () => {
      p.name = f.value || 'Player';
      store.save();
      store.emit('profile');
      return null;
    },
  });
}

async function choosePhoto() {
  const img = await pickImage(256);
  if (!img) return;
  store.data.profile.photo = img;
  if (!store.save(true)) { store.data.profile.photo = null; toast('Couldn’t save the photo', { sub: 'Storage is full.' }); return; }
  store.emit('profile');
}

export function profile(container) {
  const wrap = el('div', { class: 'profile' });
  container.append(wrap);
  setAmbient(null);

  function render() {
    const p = store.data.profile;
    const stats = store.data.stats;
    const all = allItems();
    const played = all.filter(i => stats[i.id] && stats[i.id].n);
    const total = played.reduce((s, i) => s + stats[i.id].n, 0);
    const most = [...played].sort((a, b) => stats[b.id].n - stats[a.id].n)[0];
    const offMs = OFFLINE.reduce((s, g) => s + ((stats[g.id] && stats[g.id].time) || 0), 0);
    const recent = [...played].sort((a, b) => stats[b.id].last - stats[a.id].last).slice(0, 7);
    const focusedIdx = [...wrap.querySelectorAll('.f')].indexOf(Focus.current);

    const stat = (k, v) => el('div', { class: 'pf-stat' }, el('span', { class: 'pf-stat-k', text: k }), el('b', { class: 'pf-stat-v', text: String(v) }));

    const left = el('div', { class: 'pf-card' },
      avatarEl(p, 'xl'),
      el('h1', { class: 'pf-name', text: p.name }),
      el('p', { class: 'pf-since', text: `Member since ${new Date(p.created).toLocaleDateString([], { month: 'long', year: 'numeric' })}` }),
      el('div', { class: 'pf-actions', 'data-zone': 'pfa' },
        btn('Edit name', { icon: 'edit', small: true, onClick: editName }),
        p.photo
          ? btn('Remove photo', { icon: 'trash', small: true, onClick: () => { p.photo = null; store.save(); store.emit('profile'); } })
          : btn('Color', { icon: 'refresh', small: true, onClick: () => { p.hue = ((Number(p.hue) || 220) + 47) % 360; store.save(); store.emit('profile'); } }),
        btn(p.photo ? 'Change photo' : 'Photo', { icon: 'image', small: true, onClick: choosePhoto })));

    const right = el('div', { class: 'pf-main' },
      el('div', { class: 'pf-stats' },
        stat('Launches', total),
        stat('Most played', most ? most.title : '—'),
        stat('Offline play time', fmtDuration(offMs)),
        stat('In your library', all.length)),
      el('h3', { class: 'pf-h', text: 'Best scores' }),
      el('div', { class: 'pf-scores' }, OFFLINE.map(g => el('div', { class: 'pf-score' },
        el('img', { src: coverURL(g), alt: '' }),
        el('span', { text: g.title }),
        el('b', { text: String(store.data.scores[g.id] || 0) })))),
      el('h3', { class: 'pf-h', text: 'Recently played' }),
      recent.length
        ? el('div', { class: 'pf-recent', 'data-zone': 'pfr' }, recent.map(it => {
          const t = el('button', { type: 'button', class: 'mini f', 'aria-label': it.title }, el('img', { src: coverURL(it), alt: '' }));
          t.addEventListener('click', () => launch(it));
          t._onFocus = () => setAmbient(coverURL(it));
          return t;
        }))
        : el('p', { class: 'muted', text: 'Games you open from PROBRO show up here.' }));

    wrap.replaceChildren(left, right);
    if (focusedIdx >= 0 && !Focus.layers.length) {
      const fs = [...wrap.querySelectorAll('.f')];
      if (fs.length) Focus.set(fs[Math.min(focusedIdx, fs.length - 1)], { scroll: false });
    }
  }

  render();
  const off = store.on(t => { if (t !== 'settings') render(); });

  return {
    focus() { Focus.first(wrap); },
    destroy() { off(); },
    hints: [['a', 'Select'], ['b', 'Back'], [['lb', 'rb'], 'Sections']],
  };
}
