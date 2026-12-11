// PROBRO OS — real launching on iOS.
//  - iOS apps open through their URL scheme (roblox://, minecraft://, rdp://).
//  - Apps without a public scheme open through an iOS Shortcut: shortcuts://run-shortcut?name=…
//  - Web services (cloud gaming) open in Safari.
//  - Offline games run inside PROBRO.
// iOS gives no way to check whether an app is installed, so PROBRO watches whether the page
// actually goes to the background and tells you if nothing opened.
import { store, recordLaunch } from './store.js';
import { Sound } from './sound.js';
import { el, openModal, toast, showLaunch, hideLaunch } from './ui.js';
import { coverURL } from './covers.js';
import { getItem } from './catalog.js';
import { textField, formModal } from './forms.js';
import { Game, startGame } from './games/runner.js';
import { nav } from './nav.js';

export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function isStandalone() {
  return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
}

export function shortcutName(it) {
  return `PROBRO ${it.shortcutTitle || it.title}`;
}

export function shortcutURL(name) {
  return `shortcuts://run-shortcut?name=${encodeURIComponent(name)}`;
}

export function launchMethod(it) {
  if (!it || (it.kind !== 'app' && it.kind !== 'rdp')) return null;
  if (it.kind === 'app' && !it.scheme) return 'shortcut';
  return store.data.launch.method[it.id] || 'direct';
}

export function launch(it) {
  if (!it) return;
  switch (it.kind) {
    case 'offline':
      if (Game.suspended === it.id) { Sound.launch(); return Game.resume(); }
      recordLaunch(it.id);
      Sound.launch();
      return startGame(it.id);
    case 'web':
      return openWeb(it.url, it);
    case 'app':
      return launchMethod(it) === 'shortcut' ? runShortcut(it) : openURL(it.scheme, it);
    case 'rdp': {
      if (launchMethod(it) === 'shortcut') return runShortcut(it);
      const host = store.data.pcHost;
      if (!host) return editPcHost(true);
      return openURL(`rdp://full%20address=s:${host}`, it);
    }
    case 'roblox-place':
      return openURL(`roblox://placeId=${encodeURIComponent(it.placeId)}`, it);
    case 'mc-server':
      return openURL(`minecraft://connect/?serverUrl=${encodeURIComponent(it.host)}&serverPort=${encodeURIComponent(it.port)}`, it);
    case 'scheme':
      return openURL(it.scheme, it);
    case 'shortcut':
      return openURL(shortcutURL(it.shortcut), it);
  }
}

// ---- opening iOS apps -------------------------------------------------------------------

let pending = null;

function arm(it) {
  disarm();
  pending = { it, left: false, blurred: false, timer: setTimeout(fail, 2800) };
}

function disarm() {
  if (pending) clearTimeout(pending.timer);
  pending = null;
}

function fail() {
  if (!pending) return;
  const { it } = pending;
  pending = null;
  if (document.hidden) return;
  hideLaunch();
  const sid = it && it.storeId;
  toast(it ? `${it.title} didn’t open` : 'Nothing opened', {
    sub: sid ? 'If it isn’t installed, get it from the App Store.' : 'Check the link and try again.',
    action: sid ? { label: 'App Store', run: () => openStore(sid) } : null,
    duration: 4200,
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (pending) { clearTimeout(pending.timer); pending.left = true; }
  } else {
    hideLaunch();
    pending = null;
  }
});
addEventListener('blur', () => {
  // iOS may show an "Open in …?" confirmation, which takes focus from the page.
  if (pending && !pending.left) { clearTimeout(pending.timer); pending.blurred = true; }
});
addEventListener('focus', () => {
  if (pending && pending.blurred && !pending.left) {
    setTimeout(() => {
      if (pending && !pending.left && !document.hidden) { hideLaunch(); pending = null; }
    }, 700);
  }
});

export function openURL(url, it) {
  if (it) recordLaunch(it.id);
  Sound.launch();
  if (it) showLaunch(it, coverURL(it));
  arm(it);
  nav.leaving();
  // Navigate synchronously so a tap's user activation carries over to iOS.
  window.location.href = url;
}

// ---- Safari / App Store -----------------------------------------------------------------

export function storeURL(id) {
  return isIOS ? `itms-apps://apps.apple.com/app/id${id}` : `https://apps.apple.com/app/id${id}`;
}

export function openStore(id) {
  nav.leaving();
  if (isIOS) window.location.href = storeURL(id);
  else openWeb(storeURL(id));
}

export function openWeb(url, it) {
  nav.leaving();
  let w = null;
  try { w = window.open(url, '_blank'); } catch { w = null; }
  if (w) {
    try { w.opener = null; } catch {}
    if (it) { recordLaunch(it.id); Sound.launch(); }
    return;
  }
  // Safari only opens new pages from a tap; a controller press needs one tap to confirm.
  let m = null;
  const link = el('a', {
    class: 'btn f primary big', href: url, target: '_blank', rel: 'noopener',
    onclick: () => { nav.leaving(); if (it) recordLaunch(it.id); setTimeout(() => m && m.close(), 50); },
  });
  link.innerHTML = '<span>Open in Safari</span>';
  m = openModal({
    title: it ? `Open ${it.title}` : 'Open link',
    sub: 'Safari opens web pages only from a tap. Touch the button to continue.',
    content: el('div', { class: 'open-web' }, link, el('p', { class: 'muted small', text: url })),
    actions: [{ label: 'Cancel' }],
    focus: 'a.btn',
  });
}

// ---- iOS Shortcuts ----------------------------------------------------------------------

function runShortcut(it) {
  if (!store.data.launch.shortcutReady[it.id]) return shortcutGuide(it, true);
  openURL(shortcutURL(shortcutName(it)), it);
}

export function shortcutGuide(it, offerLaunch = true) {
  const name = shortcutName(it);
  const app = it.appName || it.title;
  const steps = el('ol', { class: 'steps' },
    el('li', {}, 'Open the ', el('b', { text: 'Shortcuts' }), ' app and tap ', el('b', { text: '+' }), '.'),
    el('li', {}, 'Add the action ', el('b', { text: 'Open App' }), ' and choose ', el('b', { text: app }), '.'),
    el('li', {}, 'Rename the shortcut to exactly ', el('b', { class: 'mono', text: name }), '.'),
    el('li', {}, 'Come back to PROBRO and choose ', el('b', { text: 'Launch' }), '. iOS may ask once to allow it.'),
  );
  openModal({
    title: `Set up ${it.title}`,
    sub: it.scheme
      ? `PROBRO will start ${app} through an iOS Shortcut you create once.`
      : `${app} has no public launch link, so PROBRO starts it through an iOS Shortcut you create once.`,
    content: steps,
    className: 'wide',
    actions: [
      offerLaunch && {
        label: 'Launch', icon: 'play', primary: true,
        run: () => {
          store.data.launch.shortcutReady[it.id] = true;
          store.save();
          openURL(shortcutURL(name), it);
        },
      },
      { label: 'Open Shortcuts', icon: 'shortcut', close: false, run: () => { window.location.href = 'shortcuts://'; } },
      it.storeId && { label: `Get ${app}`, icon: 'store', close: false, run: () => openStore(it.storeId) },
      { label: offerLaunch ? 'Cancel' : 'Done', primary: !offerLaunch },
    ],
  });
}

// ---- Windows App (Remote Desktop) -------------------------------------------------------

export function editPcHost(thenLaunch = false) {
  const f = textField({
    label: 'PC name or IP address', value: store.data.pcHost,
    placeholder: 'e.g. 192.168.1.20 or GAMING-PC', inputmode: 'url',
  });
  formModal({
    title: 'Your PC’s address',
    sub: 'Turn on Remote Desktop on the PC (Settings › System › Remote Desktop). Use its local IP address or PC name. Add :port only if it isn’t 3389.',
    fields: [f],
    submit: thenLaunch ? 'Save and connect' : 'Save',
    onSubmit: () => {
      const v = f.value.replace(/\s+/g, '');
      if (thenLaunch && !v) return 'Enter the PC name or IP address.';
      if (v && !/^[A-Za-z0-9.\-:[\]]+$/.test(v)) return 'Use letters, numbers, dots, dashes and an optional :port.';
      store.data.pcHost = v;
      store.save();
      store.emit('items');
      if (thenLaunch && v) openURL(`rdp://full%20address=s:${v}`, getItem('windowsapp'));
      return null;
    },
  });
}

