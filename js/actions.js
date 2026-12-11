// PROBRO OS — per-item actions, options menu, and add/edit forms.
import { el, btn, openModal, toast, confirmModal } from './ui.js';
import { store, uid } from './store.js';
import { launch, launchMethod, shortcutGuide, openStore, editPcHost } from './launch.js';
import { groupLabel, metaLine, isOnHome, toggleHome } from './catalog.js';
import { textField, segField, formModal, pickImage } from './forms.js';
import { coverURL } from './art.js';

export function itemActions(it) {
  if (!it) return [];
  if (it.kind === 'add' || it.kind === 'link') return [{ label: it.action || it.title, icon: it.icon || 'plus', run: it.run }];
  const play = { label: it.verb || 'Play', icon: 'play', run: () => launch(it) };
  const more = { label: 'Options', icon: 'more', iconOnly: true, run: () => itemOptions(it) };
  switch (it.kind) {
    case 'offline': return [play, { label: 'How to play', icon: 'info', run: () => howTo(it) }, more];
    case 'app': return [play, it.storeId && { label: 'App Store', icon: 'store', run: () => openStore(it.storeId) }, more].filter(Boolean);
    case 'rdp': return [play, { label: store.data.pcHost ? 'PC address' : 'Set PC address', icon: 'edit', run: () => editPcHost() }, more];
    default: return [play, it.editable && { label: 'Edit', icon: 'edit', run: () => editItem(it) }, more].filter(Boolean);
  }
}

export function itemOptions(it) {
  if (!it || it.kind === 'add' || it.kind === 'link') return;
  const list = el('div', { class: 'opt-list' });
  let m = null;
  const add = (label, ic, run, danger) => list.append(btn(label, { icon: ic, danger, cls: 'opt', onClick: () => { m.close(); run(); } }));

  const onHome = isOnHome(it.id);
  add(onHome ? 'Remove from Home' : 'Add to Home', 'home', () => {
    toggleHome(it);
    toast(onHome ? `${it.title} removed from Home` : `${it.title} added to Home`);
  });
  if ((it.kind === 'app' && it.scheme) || it.kind === 'rdp') {
    const seg = segField({
      label: 'Launch with',
      options: [
        { value: 'direct', label: it.kind === 'rdp' ? 'PC address' : 'Direct link' },
        { value: 'shortcut', label: 'iOS Shortcut' },
      ],
      value: launchMethod(it),
      onChange: v => { store.data.launch.method[it.id] = v; store.save(); store.emit('items'); },
    });
    list.append(seg.el);
  }
  if (it.kind === 'app' || it.kind === 'rdp') add('Shortcut setup', 'shortcut', () => shortcutGuide(it, false));
  if (it.storeId) add('View in App Store', 'store', () => openStore(it.storeId));
  if (it.editable) {
    add('Edit', 'edit', () => editItem(it));
    add('Remove', 'trash', () => removeItem(it), true);
  }
  if (it.kind === 'offline' && store.data.scores[it.id]) {
    add('Reset best score', 'refresh', () => confirmModal({
      title: 'Reset best score?', sub: `${it.title}’s best score of ${store.data.scores[it.id]} will be cleared.`,
      confirm: 'Reset', danger: true,
      run: () => { delete store.data.scores[it.id]; store.save(); store.emit('stats'); toast('Best score reset'); },
    }));
  }
  m = openModal({ title: it.title, sub: groupLabel(it), content: list, actions: [{ label: 'Close' }], className: 'options' });
}

export function detailsSheet(it) {
  let m = null;
  const acts = itemActions(it).map((a, i) => btn(a.label, {
    icon: a.icon, primary: i === 0, iconOnly: a.iconOnly,
    onClick: () => { m.close(); a.run(); },
  }));
  const content = el('div', { class: 'sheet' },
    el('img', { class: 'sheet-art', src: coverURL(it), alt: '' }),
    el('div', { class: 'sheet-body' },
      el('div', { class: 'd-eyebrow' }, groupLabel(it), metaLine(it) ? el('span', { class: 'meta', text: `· ${metaLine(it)}` }) : null),
      el('h2', { class: 'sheet-title', text: it.title }),
      el('p', { class: 'sheet-desc', text: it.desc || '' }),
      el('div', { class: 'panel-actions' }, acts),
    ),
  );
  m = openModal({ content, className: 'wide sheet-panel' });
}

export function howTo(it) {
  const rows = (it.controls || []).map(([a, b]) => el('div', { class: 'ctrl-row' }, el('span', { class: 'ctrl-k', text: a }), el('span', { class: 'ctrl-v', text: b })));
  openModal({ title: it.title, sub: it.desc, content: el('div', { class: 'ctrl-list' }, rows), actions: [{ label: 'Play', icon: 'play', primary: true, run: () => launch(it) }, { label: 'Close' }] });
}

export function editItem(it) {
  if (it.kind === 'roblox-place') return editPlace(it.id);
  if (it.kind === 'mc-server') return editServer(it.id);
  return editCustom(it.id);
}

export function removeItem(it) {
  confirmModal({
    title: `Remove ${it.title}?`, sub: 'It will be removed from PROBRO. Nothing on your iPhone is deleted.',
    confirm: 'Remove', danger: true,
    run: () => {
      const d = store.data;
      d.places = d.places.filter(x => x.id !== it.id);
      d.servers = d.servers.filter(x => x.id !== it.id);
      d.custom = d.custom.filter(x => x.id !== it.id);
      d.home.pinned = d.home.pinned.filter(x => x !== it.id);
      d.home.hidden = d.home.hidden.filter(x => x !== it.id);
      delete d.stats[it.id];
      store.save();
      store.emit('items');
      toast(`${it.title} removed`);
    },
  });
}

export function parsePlaceId(s) {
  const v = String(s || '').trim();
  const m = v.match(/(?:\/games\/|placeId=|place\?id=)(\d{3,})/i) || v.match(/^(\d{3,})$/);
  return m ? m[1] : null;
}

export function editPlace(id) {
  const p = id ? store.data.places.find(x => x.id === id) : null;
  const name = textField({ label: 'Name', value: p ? p.title : '', placeholder: 'e.g. My favorite obby', autocap: 'words', maxlength: 40 });
  const link = textField({ label: 'Experience link or Place ID', value: p ? p.placeId : '', placeholder: 'roblox.com/games/1234567890/… or 1234567890', inputmode: 'url' });
  formModal({
    title: p ? 'Edit experience' : 'Add a Roblox experience',
    sub: 'Paste the experience’s roblox.com/games/… address, or type its Place ID.',
    fields: [name, link],
    submit: p ? 'Save' : 'Add',
    onSubmit: () => {
      const placeId = parsePlaceId(link.value);
      if (!placeId) return 'That doesn’t look like a roblox.com/games/… link or a Place ID.';
      const title = name.value || `Experience ${placeId}`;
      if (p) Object.assign(p, { title, placeId });
      else {
        const nid = uid('rbx');
        store.data.places.push({ id: nid, title, placeId });
        store.data.home.pinned.unshift(nid);
      }
      store.save();
      store.emit('items');
      toast(p ? 'Experience updated' : `${title} added`);
      return null;
    },
  });
}

export function editServer(id) {
  const s = id ? store.data.servers.find(x => x.id === id) : null;
  const name = textField({ label: 'Name', value: s ? s.title : '', placeholder: 'e.g. Friends’ server', autocap: 'words', maxlength: 40 });
  const host = textField({ label: 'Server address', value: s ? s.host : '', placeholder: 'play.example.net or 192.168.1.30', inputmode: 'url' });
  const port = textField({ label: 'Port', value: s ? String(s.port) : '19132', placeholder: '19132', inputmode: 'numeric', maxlength: 5 });
  formModal({
    title: s ? 'Edit server' : 'Add a Minecraft server',
    sub: 'Bedrock Edition servers only (the version Minecraft uses on iPhone). The default port is 19132.',
    fields: [name, host, port],
    submit: s ? 'Save' : 'Add',
    onSubmit: () => {
      const h = host.value.replace(/^[a-z]+:\/\//i, '').replace(/\/.*$/, '');
      if (!/^[A-Za-z0-9.-]+$/.test(h) || h.length < 3) return 'Enter a server address such as play.example.net.';
      const p = Number(port.value || 19132);
      if (!Number.isInteger(p) || p < 1 || p > 65535) return 'The port must be a number from 1 to 65535.';
      const title = name.value || h;
      if (s) Object.assign(s, { title, host: h, port: p });
      else {
        const nid = uid('mc');
        store.data.servers.push({ id: nid, title, host: h, port: p });
        store.data.home.pinned.unshift(nid);
      }
      store.save();
      store.emit('items');
      toast(s ? 'Server updated' : `${title} added`);
      return null;
    },
  });
}

const TYPE_HELP = {
  web: ['Web address', 'https://…', 'Opens in Safari. Good for cloud gaming services and browser games.'],
  scheme: ['App link', 'appname://', 'Opens an installed app through its link (URL scheme), if the app has one.'],
  shortcut: ['Shortcut name', 'Exact name in the Shortcuts app', 'Runs one of your iOS Shortcuts, which can open any app.'],
};

export function editCustom(id, hub = 'library') {
  const c = id ? store.data.custom.find(x => x.id === id) : null;
  let type = c ? c.type : (hub === 'remote' ? 'web' : 'scheme');
  let cover = c ? c.cover : null;
  const name = textField({ label: 'Name', value: c ? c.title : '', placeholder: 'Game or service name', autocap: 'words', maxlength: 40 });
  const value = textField({ label: TYPE_HELP[type][0], value: c ? c.value : '', placeholder: TYPE_HELP[type][1], inputmode: type === 'shortcut' ? 'text' : 'url' });
  const help = el('p', { class: 'field-help', text: TYPE_HELP[type][2] });
  const seg = segField({
    label: 'Type',
    options: [{ value: 'scheme', label: 'App link' }, { value: 'web', label: 'Website' }, { value: 'shortcut', label: 'Shortcut' }],
    value: type,
    onChange: v => {
      type = v;
      value.el.querySelector('.field-label').textContent = TYPE_HELP[v][0];
      value.placeholder = TYPE_HELP[v][1];
      value.input.inputMode = v === 'shortcut' ? 'text' : 'url';
      help.textContent = TYPE_HELP[v][2];
    },
  });
  const preview = el('span', { class: 'cover-preview' });
  const showCover = () => { preview.style.backgroundImage = cover ? `url("${cover}")` : ''; preview.classList.toggle('empty', !cover); };
  showCover();
  const coverBtn = btn('Choose cover', { icon: 'image', small: true, onClick: async () => { const img = await pickImage(); if (img) { cover = img; showCover(); } } });
  const clearBtn = btn('Use default', { small: true, onClick: () => { cover = null; showCover(); } });
  const coverRow = el('div', { class: 'field' }, el('span', { class: 'field-label', text: 'Cover (optional)' }), el('div', { class: 'cover-row' }, preview, coverBtn, clearBtn));

  formModal({
    title: c ? 'Edit' : 'Add to PROBRO',
    fields: [seg, name, value, help, coverRow],
    submit: c ? 'Save' : 'Add',
    onSubmit: () => {
      const title = name.value;
      let v = value.value;
      if (!title) return 'Give it a name.';
      if (type === 'web') {
        if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
        try { const u = new URL(v); if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw 0; } catch { return 'Enter a full web address, like https://example.com.'; }
      } else if (type === 'scheme') {
        if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) return 'An app link starts with the app’s scheme, like appname://';
        if (/^(javascript|data|vbscript|file|blob):/i.test(v)) return 'That kind of link isn’t allowed.';
      } else if (!v) return 'Enter the shortcut’s exact name.';
      if (c) Object.assign(c, { title, type, value: v, cover });
      else {
        const nid = uid('my');
        store.data.custom.push({ id: nid, title, type, value: v, cover, hub });
        store.data.home.pinned.unshift(nid);
      }
      if (!store.save(true)) return 'Storage is full. Try a smaller cover or remove something first.';
      store.emit('items');
      toast(c ? 'Saved' : `${title} added`);
      return null;
    },
  });
}
