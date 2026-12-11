// PROBRO OS — Settings (every option here changes real behavior) and the controller tester.
import { el, openModal, toast, confirmModal, esc } from '../ui.js';
import { Focus } from '../focus.js';
import { Sound } from '../sound.js';
import { Input } from '../input.js';
import { store } from '../store.js';
import { icon } from '../icons.js';
import { VERSION, ACCENTS } from '../version.js';
import { BUILTIN } from '../catalog.js';
import { launchMethod, shortcutGuide, editPcHost, isStandalone } from '../launch.js';
import { refreshAmbient } from '../ambient.js';
import { checkForUpdate, offlineStatus } from '../pwa.js';

const SECTIONS = [
  ['display', 'Display', 'display'],
  ['sound', 'Sound', 'sound'],
  ['controller', 'Controller', 'pad'],
  ['launch', 'Launching', 'link'],
  ['system', 'System', 'sliders'],
  ['about', 'About', 'info'],
];
let savedSection = 'display';

// ---- row builders -------------------------------------------------------------------------

function shell(tag, label, desc) {
  const r = el(tag, { class: 'row f', type: tag === 'button' ? 'button' : null });
  r.append(el('span', { class: 'row-text' },
    el('span', { class: 'row-label', text: label }),
    desc ? el('span', { class: 'row-desc', text: desc }) : null));
  return r;
}

function toggle(label, desc, key, after) {
  const r = shell('button', label, desc);
  const sw = el('span', { class: 'switch', 'aria-hidden': 'true' });
  r.append(sw);
  const sync = () => { sw.classList.toggle('on', !!store.settings[key]); r.setAttribute('aria-pressed', String(!!store.settings[key])); };
  sync();
  r.addEventListener('click', () => {
    store.setSetting(key, !store.settings[key]);
    sync();
    Sound.toggle();
    after?.();
  });
  return r;
}

function choice(label, desc, options, get, set) {
  const r = shell('div', label, desc);
  r.setAttribute('role', 'button');
  const val = el('span', { class: 'row-value choice' });
  r.append(val);
  const sync = () => {
    const o = options.find(x => x[0] === get()) || options[0];
    val.innerHTML = `<span class="ch-l">${icon('chevron', 'flip')}</span><span class="ch-v">${o[2] ? `<i class="swatch" style="background:${o[2]}"></i>` : ''}${esc(o[1])}</span><span class="ch-r">${icon('chevron')}</span>`;
  };
  const step = d => {
    const i = Math.max(0, options.findIndex(x => x[0] === get()));
    set(options[(i + d + options.length) % options.length][0]);
    sync();
    Sound.toggle();
  };
  r._nav = dir => {
    if (dir === 'left') { step(-1); return true; }
    if (dir === 'right') { step(1); return true; }
    return false;
  };
  r.addEventListener('click', e => step(e.target.closest('.ch-l') ? -1 : 1));
  sync();
  return r;
}

function slider(label, desc, { min, max, step, get, set, fmt, after }) {
  const r = shell('div', label, desc);
  const bar = el('span', { class: 'slider' });
  const fill = el('i');
  const knob = el('b');
  bar.append(fill, knob);
  const val = el('span', { class: 'row-value num' });
  r.append(bar, val);
  const sync = () => {
    const p = ((get() - min) / (max - min)) * 100;
    fill.style.width = `${p}%`;
    knob.style.left = `${p}%`;
    val.textContent = fmt(get());
  };
  const setV = v => {
    v = Math.round(Math.min(max, Math.max(min, v)) / step) * step;
    v = Number(v.toFixed(3));
    if (v === get()) return;
    set(v);
    sync();
    after?.(v);
  };
  r._nav = dir => {
    if (dir !== 'left' && dir !== 'right') return false;
    setV(get() + (dir === 'right' ? step : -step));
    Sound.toggle();
    return true;
  };
  const fromX = x => {
    const b = bar.getBoundingClientRect();
    setV(min + ((x - b.left) / b.width) * (max - min));
  };
  bar.addEventListener('pointerdown', e => {
    e.stopPropagation();
    try { bar.setPointerCapture(e.pointerId); } catch {}
    fromX(e.clientX);
    const mv = ev => fromX(ev.clientX);
    const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
    bar.addEventListener('pointermove', mv);
    bar.addEventListener('pointerup', up);
    bar.addEventListener('pointercancel', up);
  });
  sync();
  return r;
}

function action(label, desc, run, { value, danger } = {}) {
  const r = shell('button', label, desc);
  if (danger) r.classList.add('danger');
  const v = el('span', { class: 'row-value' });
  if (value) v.append(el('span', { text: value }));
  v.insertAdjacentHTML('beforeend', icon('chevron'));
  r.append(v);
  r.addEventListener('click', () => { Sound.select(); run(); });
  return r;
}

function info(label, value, desc) {
  const r = shell('div', label, desc);
  r.classList.add('info');
  r.append(el('span', { class: 'row-value', text: value || '' }));
  return r;
}

// ---- sections -----------------------------------------------------------------------------

const BUILD = {
  display: () => [
    choice('Accent color', 'Used sparingly for highlights.',
      Object.entries(ACCENTS).map(([k, [name, color]]) => [k, name, color]),
      () => store.settings.accent, v => store.setSetting('accent', v)),
    toggle('Ambient background', 'Soft, blurred color from the selected game behind the dashboard.', 'ambient', refreshAmbient),
    toggle('Reduce motion', 'Shorter, simpler animations.', 'reduceMotion'),
    toggle('24-hour clock', null, 'clock24'),
  ],

  sound: () => [
    toggle('Startup sound', 'Plays with the boot animation.', 'bootSound'),
    toggle('Interface sounds', 'Soft clicks when you move and select.', 'uiSounds'),
    slider('Volume', 'The iPhone’s silent switch and volume buttons also apply.', {
      min: 0, max: 1, step: 0.05,
      get: () => store.settings.volume,
      set: v => { store.settings.volume = v; store.save(); },
      fmt: v => `${Math.round(v * 100)}%`,
      after: () => { Sound.setVolume(); Sound.select(); },
    }),
    action('Play startup sound', null, async () => { await Sound.unlock(); Sound.boot(); }),
  ],

  controller: () => {
    const p = Input.pad;
    return [
      info('Status', p ? 'Connected' : 'Not detected',
        p ? p.name : 'Press any button on your controller. To pair a new one, use iOS Settings › Bluetooth.'),
      action('Test controller', 'See every button and stick respond live.', controllerTest),
      action('Xbox button', 'Goes Home, then back to where you were. Set up iOS so it also works from other games.', xboxButtonGuide),
      toggle('Swap Ⓐ and Ⓑ', 'Use Ⓑ to select and Ⓐ to go back.', 'swapAB'),
      slider('Stick dead zone', 'Raise it if the stick drifts on its own.', {
        min: 0.1, max: 0.5, step: 0.05,
        get: () => store.settings.deadzone,
        set: v => { store.settings.deadzone = v; store.save(); },
        fmt: v => `${Math.round(v * 100)}%`,
      }),
      choice('Menu repeat speed', 'How quickly holding a direction scrolls.',
        [['relaxed', 'Relaxed'], ['normal', 'Normal'], ['fast', 'Fast']],
        () => store.settings.repeat, v => store.setSetting('repeat', v)),
      Input.hasVibration
        ? toggle('Vibration', 'Rumble in offline games.', 'vibration')
        : info('Vibration', 'Not available', p ? 'This browser doesn’t offer vibration for this controller.' : 'Connect a controller to check.'),
    ];
  },

  launch: () => [
    info('How launching works', '', 'Apps with a public link open directly. Others start through an iOS Shortcut you create once in the Shortcuts app.'),
    ...BUILTIN.filter(i => i.kind === 'app' || i.kind === 'rdp').map(it => {
      if (it.kind === 'app' && !it.scheme) {
        return action(it.title, 'Starts through an iOS Shortcut', () => shortcutGuide(it, false),
          { value: store.data.launch.shortcutReady[it.id] ? 'Set up' : 'Needs setup' });
      }
      return choice(it.title, 'Launch with',
        [['direct', it.kind === 'rdp' ? 'PC address' : 'Direct link'], ['shortcut', 'iOS Shortcut']],
        () => launchMethod(it),
        v => { store.data.launch.method[it.id] = v; store.save(); store.emit('items'); });
    }),
    action('Windows App: PC address', 'Used to connect straight to your PC.', () => editPcHost(), { value: store.data.pcHost || 'Not set' }),
  ],

  system: () => {
    const off = info('Offline mode', 'Checking…');
    offlineStatus().then(([v, d]) => {
      off.querySelector('.row-value').textContent = v;
      const t = off.querySelector('.row-text');
      if (d && !t.querySelector('.row-desc')) t.append(el('span', { class: 'row-desc', text: d }));
    });
    return [
      choice('Startup', 'What happens when PROBRO opens.',
        [['full', 'Animation + sound'], ['quick', 'Animation only'], ['off', 'Skip']],
        () => store.settings.bootMode, v => store.setSetting('bootMode', v)),
      off,
      action('Check for updates', null, async () => toast(await checkForUpdate())),
      action('Back up data', 'Save your games, servers and settings to a file.', exportData),
      action('Restore from backup', 'Tap to choose a PROBRO backup file.', importData),
      info('Storage used', `${store.sizeKB()} KB`, 'Saved only on this iPhone.'),
      action('Reset PROBRO OS', 'Erase everything PROBRO saved on this iPhone.', resetAll, { danger: true }),
    ];
  },

  about: () => [
    info('Version', VERSION),
    info('Running as', isStandalone() ? 'Home Screen app' : 'Browser tab',
      isStandalone() ? null : 'Add PROBRO to your Home Screen for full screen and offline use.'),
    info('Screen', `${innerWidth} × ${innerHeight} pt · ${devicePixelRatio}x`),
    info('Controller support', 'getGamepads' in navigator ? 'Available' : 'Not available', 'Uses the browser Gamepad API (Xbox, PlayStation and MFi controllers).'),
    info('Privacy', 'Stays on this device', 'No account and no tracking. Your data never leaves this iPhone unless you back it up. App icons come from Apple, Xbox and NVIDIA, and from websites you add.'),
  ],
};

async function exportData() {
  const name = `probro-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([store.exportJSON()], name, { type: 'application/json' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'PROBRO OS backup' }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = el('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
  toast('Backup created', { sub: name });
}

function importData() {
  const input = el('input', { type: 'file', accept: 'application/json,.json', style: { position: 'fixed', left: '-9999px' } });
  document.body.append(input);
  input.addEventListener('change', async () => {
    const f = input.files && input.files[0];
    input.remove();
    if (!f) return;
    try {
      store.importJSON(await f.text());
      toast('Backup restored');
    } catch (e) {
      toast('Couldn’t restore', { sub: e.message || 'The file couldn’t be read.' });
    }
  }, { once: true });
  input.click();
}

function resetAll() {
  confirmModal({
    title: 'Reset PROBRO OS?',
    sub: 'This erases your profile, saved experiences, servers, added games, scores and settings on this iPhone. Your apps are not affected.',
    confirm: 'Erase everything', danger: true,
    run: () => { store.reset(); location.reload(); },
  });
}

// ---- view ---------------------------------------------------------------------------------

export function settings(container) {
  let cur = null;
  const nav = el('nav', { class: 'set-nav', 'data-zone': 'setnav' });
  const panel = el('section', { class: 'set-panel', 'data-scroll': 'y', 'data-zone': 'setpanel' });
  container.append(el('div', { class: 'settings' }, nav, panel));

  const tabs = SECTIONS.map(([id, label, ic]) => {
    const b = el('button', { type: 'button', class: 'set-tab f', html: `${icon(ic)}<span>${label}</span>` });
    b.dataset.id = id;
    b._onFocus = () => show(id);
    b.addEventListener('click', () => {
      show(id);
      const first = panel.querySelector('.f');
      if (first && Input.source !== 'touch') Focus.set(first);
    });
    return b;
  });
  nav.append(...tabs);

  function show(id, force = false) {
    if (id === cur && !force) return;
    cur = savedSection = id;
    tabs.forEach(t => t.classList.toggle('active', t.dataset.id === id));
    const rows = [...panel.querySelectorAll('.f')];
    const at = force ? rows.indexOf(Focus.current) : -1;
    panel.replaceChildren(el('h2', { class: 'set-h', text: SECTIONS.find(s => s[0] === id)[1] }), ...BUILD[id]());
    if (!force) panel.scrollTop = 0;
    if (at >= 0) {
      const now = [...panel.querySelectorAll('.f')];
      if (now.length) Focus.set(now[Math.min(at, now.length - 1)], { scroll: false });
    }
  }

  const offStatus = Input.onStatus(kind => { if (kind === 'pad' && cur === 'controller') show('controller', true); });
  const offStore = store.on(topic => { if ((topic === 'items' && cur === 'launch') || topic === 'all') show(cur, true); });

  show(savedSection);

  return {
    focus() { Focus.set(tabs.find(t => t.dataset.id === cur) || tabs[0]); },
    onBack() {
      if (panel.contains(Focus.current)) {
        Focus.set(tabs.find(t => t.dataset.id === cur));
        return true;
      }
      return false;
    },
    destroy() { offStatus(); offStore(); },
    hints: [['a', 'Select'], ['b', 'Back'], [['left', 'right'], 'Change']],
  };
}

// ---- Xbox button --------------------------------------------------------------------------

export function xboxButtonGuide() {
  const b = t => el('b', { text: t });
  openModal({
    title: 'Xbox button',
    sub: 'In PROBRO, press it once for Home and again to go back to where you were, even into a paused game. View does the same. In other games iOS controls the button, so set it once:',
    content: el('ol', { class: 'steps' },
      el('li', {}, 'On your iPhone, open ', b('Settings'), ' › ', b('General'), ' › ', b('Game Controller'), ' › ', b('Shortcuts'), '.'),
      el('li', {}, 'Choose ', b('PROBRO'), ' as the app to open, if iOS lists it.'),
      el('li', {}, 'In a game, ', b('hold the Xbox button'), ' for about two seconds.'),
      el('li', {}, 'Not listed? Swipe right along the very bottom of the screen to go back to PROBRO.')),
    actions: [{ label: 'Test the button', icon: 'pad', run: controllerTest }, { label: 'Done', primary: true }],
  });
}

// ---- controller tester --------------------------------------------------------------------

export function controllerTest() {
  const B = {};
  const mk = (id, label, cls = '') => (B[id] = el('span', { class: `pt-b ${cls}`.trim(), text: label }));
  const trig = id => { const fill = el('i'); B[id] = el('span', { class: 'pt-trig' }, fill, el('em', { text: id.toUpperCase() })); B[id]._fill = fill; return B[id]; };
  const stick = id => { const dot = el('i'); B[id] = el('span', { class: 'pt-stick' }, dot); B[id]._dot = dot; return B[id]; };

  const content = el('div', { class: 'pt' },
    el('div', { class: 'pt-top' },
      el('div', { class: 'pt-shoulder' }, trig('lt'), mk('lb', 'LB', 'wide')),
      el('div', { class: 'pt-shoulder' }, mk('rb', 'RB', 'wide'), trig('rt'))),
    el('div', { class: 'pt-body' },
      el('div', { class: 'pt-side' },
        stick('lstick'),
        el('div', { class: 'pt-dpad' }, mk('up', '▲', 'd up'), mk('left', '◀', 'd left'), mk('right', '▶', 'd right'), mk('down', '▼', 'd down'))),
      el('div', { class: 'pt-center' }, mk('home', 'Xbox', 'wide xb'), mk('view', 'View', 'wide'), mk('menu', 'Menu', 'wide'), mk('ls', 'LS', 'wide'), mk('rs', 'RS', 'wide')),
      el('div', { class: 'pt-side' },
        el('div', { class: 'pt-face' }, mk('y', 'Y', 'f-y'), mk('x', 'X', 'f-x'), mk('b', 'B', 'f-b'), mk('a', 'A', 'f-a')),
        stick('rstick'))),
    el('p', { class: 'pt-status' }));

  let hold = 0;
  let homeSeen = false;
  const m = openModal({
    title: 'Controller test',
    sub: 'Press buttons and move the sticks. Hold Ⓑ for one second to exit.',
    content, className: 'wide tester',
    trap: () => true,
    actions: [{ label: 'Done', primary: true }],
  });
  const status = content.querySelector('.pt-status');
  const R = () => (B.lstick.clientWidth - B.lstick._dot.clientWidth) / 2;
  const loop = now => {
    if (m.closed) return;
    requestAnimationFrame(loop);
    const s = Input.state;
    for (const k of ['a', 'b', 'x', 'y', 'lb', 'rb', 'home', 'view', 'menu', 'ls', 'rs', 'up', 'down', 'left', 'right']) B[k].classList.toggle('on', !!s[k]);
    B.lt._fill.style.transform = `scaleY(${s.ltv || (s.lt ? 1 : 0)})`;
    B.rt._fill.style.transform = `scaleY(${s.rtv || (s.rt ? 1 : 0)})`;
    const r = R();
    B.lstick._dot.style.transform = `translate(${(s.lx * r).toFixed(1)}px, ${(s.ly * r).toFixed(1)}px)`;
    B.rstick._dot.style.transform = `translate(${(s.rx * r).toFixed(1)}px, ${(s.ry * r).toFixed(1)}px)`;
    B.lstick.classList.toggle('on', !!s.ls);
    B.rstick.classList.toggle('on', !!s.rs);
    if (s.home) homeSeen = true;
    status.textContent = Input.pad ? `${Input.pad.name}${Input.hasVibration ? ' · vibration available' : ''}${homeSeen ? ' · Xbox button works here' : ''}` : 'No controller detected yet — press any button on it.';
    if (s.b) {
      if (!hold) hold = now;
      else if (now - hold > 1000) { Sound.back(); m.close(); }
    } else hold = 0;
  };
  requestAnimationFrame(loop);
}
