// PROBRO OS — everything the console can launch.
// App Store IDs were checked against apps.apple.com. Apps without a public URL scheme
// (scheme: null) launch through an iOS Shortcut that the user creates once.
import { store, stat } from './store.js';

const APPSTORE = {
  roblox: '431946152',
  minecraft: '479516143',
  steamlink: '1246969117',
  moonlight: '1000551566',
  psremote: '1436192460',
  xbox: '736179781',
  windowsapp: '714464092',
};

export const BUILTIN = [
  {
    id: 'roblox', icon: 'roblox', kind: 'app', group: 'app', hub: 'roblox', title: 'Roblox', verb: 'Play',
    scheme: 'roblox://', storeId: APPSTORE.roblox, appName: 'Roblox',
    desc: 'Open the Roblox app. Save favorite experiences in the Roblox tab to join them directly.',
    art: { c1: '#cf4a3f', c2: '#3d0d12', motif: 'stack', glyph: 'figure', seed: 3 },
  },
  {
    id: 'minecraft', icon: 'minecraft', kind: 'app', group: 'app', hub: 'minecraft', title: 'Minecraft', verb: 'Play',
    scheme: 'minecraft://', storeId: APPSTORE.minecraft, appName: 'Minecraft',
    desc: 'Open Minecraft (Bedrock Edition). Save servers in the Minecraft tab to join them in one step.',
    art: { c1: '#5d8c3d', c2: '#18230f', motif: 'blocks', glyph: 'cube', seed: 7 },
  },
  {
    id: 'xcloud', icon: 'xcloud', kind: 'web', group: 'cloud', hub: 'remote', title: 'Xbox Cloud Gaming', verb: 'Play',
    url: 'https://www.xbox.com/play',
    desc: 'Stream Game Pass games from the cloud. Opens xbox.com/play in Safari, where your controller works. Needs Game Pass Ultimate.',
    art: { c1: '#2f8a5f', c2: '#0a2016', motif: 'arcs', glyph: 'cloud', seed: 11 },
  },
  {
    id: 'gfn', icon: 'gfn', kind: 'web', group: 'cloud', hub: 'remote', title: 'GeForce NOW', verb: 'Play',
    url: 'https://play.geforcenow.com/',
    desc: 'Stream PC games you own from NVIDIA’s cloud. Opens in Safari. A free tier is available.',
    art: { c1: '#7b9636', c2: '#15190b', motif: 'arcs', glyph: 'cloud', seed: 13 },
  },
  {
    id: 'steamlink', icon: 'steamlink', kind: 'app', group: 'remote', hub: 'remote', title: 'Steam Link', verb: 'Open',
    scheme: null, storeId: APPSTORE.steamlink, appName: 'Steam Link',
    desc: 'Stream games from your PC running Steam over home Wi-Fi. Starts through an iOS Shortcut you set up once.',
    art: { c1: '#2d5b8c', c2: '#0b1526', motif: 'rings', glyph: 'stream', seed: 17 },
  },
  {
    id: 'moonlight', icon: 'moonlight', kind: 'app', group: 'remote', hub: 'remote', title: 'Moonlight', verb: 'Open',
    scheme: null, storeId: APPSTORE.moonlight, appName: 'Moonlight',
    desc: 'Low-latency streaming from a PC running Sunshine. Starts through an iOS Shortcut you set up once.',
    art: { c1: '#5a4b9e', c2: '#120e26', motif: 'moon', glyph: 'moon', seed: 19 },
  },
  {
    id: 'psremote', icon: 'psremote', kind: 'app', group: 'remote', hub: 'remote', title: 'PS Remote Play', verb: 'Open',
    scheme: null, storeId: APPSTORE.psremote, appName: 'PS Remote Play',
    desc: 'Play your PS5 or PS4 on this iPhone. Starts through an iOS Shortcut you set up once.',
    art: { c1: '#2c55b8', c2: '#0a122c', motif: 'rings', glyph: 'console', seed: 23 },
  },
  {
    id: 'xboxapp', icon: 'xboxapp', kind: 'app', group: 'remote', hub: 'remote', title: 'Xbox Remote Play', verb: 'Open',
    scheme: null, storeId: APPSTORE.xbox, appName: 'Xbox', shortcutTitle: 'Xbox',
    desc: 'Stream from your own Xbox console with the Xbox app. Starts through an iOS Shortcut you set up once.',
    art: { c1: '#3e6d57', c2: '#0e1a15', motif: 'arcs', glyph: 'pad', seed: 29 },
  },
  {
    id: 'windowsapp', icon: 'windowsapp', kind: 'rdp', group: 'remote', hub: 'remote', title: 'Windows App', verb: 'Connect',
    scheme: 'rdp://', storeId: APPSTORE.windowsapp, appName: 'Windows App',
    desc: 'Microsoft’s Remote Desktop client. Save your PC’s address to connect straight to its desktop.',
    art: { c1: '#2a72c0', c2: '#09182c', motif: 'window', glyph: 'windows', seed: 31 },
  },
];

export const OFFLINE = [
  {
    id: 'trail', cover: 'icons/games/trail.svg', kind: 'offline', group: 'offline', hub: 'offline', title: 'Trail', verb: 'Play',
    desc: 'Guide a growing line toward the light without crossing your own path. It speeds up as it grows.',
    controls: [['Steer', 'D-pad, left stick, arrow keys or swipe'], ['Start', 'Ⓐ or a swipe'], ['Pause', 'Menu or Ⓑ']],
    art: { c1: '#d4993e', c2: '#2e1c0a', motif: 'trail', glyph: 'trail', seed: 41 },
  },
  {
    id: 'shatter', cover: 'icons/games/shatter.svg', kind: 'offline', group: 'offline', hub: 'offline', title: 'Shatter', verb: 'Play',
    desc: 'Clear the wall with a single ball. Where it meets the paddle decides the angle.',
    controls: [['Move paddle', 'Left stick, D-pad, arrow keys or drag'], ['Launch', 'Ⓐ or tap'], ['Pause', 'Menu or Ⓑ']],
    art: { c1: '#c45a77', c2: '#280c16', motif: 'bricks', glyph: 'bricks', seed: 43 },
  },
  {
    id: 'drift', cover: 'icons/games/drift.svg', kind: 'offline', group: 'offline', hub: 'offline', title: 'Drift', verb: 'Play',
    desc: 'Weave through drifting shards and collect light. The field speeds up the longer you last.',
    controls: [['Fly', 'Left stick, D-pad, arrow keys or drag anywhere'], ['Start', 'Ⓐ or move'], ['Pause', 'Menu or Ⓑ']],
    art: { c1: '#3aa6b6', c2: '#0a2328', motif: 'shards', glyph: 'ship', seed: 47 },
  },
];

function hash(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function hueArt(seedStr, { motif, glyph, hueBase, hueRange = 360, sat = 50, light = 42 }) {
  const h0 = hash(seedStr);
  const h = hueBase != null ? (hueBase + (h0 % hueRange) - hueRange / 2 + 360) % 360 : h0 % 360;
  return {
    c1: `hsl(${h},${sat}%,${light}%)`,
    c2: `hsl(${(h + 24) % 360},${Math.min(80, sat + 6)}%,11%)`,
    motif, glyph, seed: h0 % 997,
  };
}

export function placeItems() {
  return store.data.places.map(p => ({
    id: p.id, icon: 'roblox', cover: p.cover || null, kind: 'roblox-place', group: 'roblox', hub: 'roblox', title: p.title, verb: 'Play',
    placeId: p.placeId, editable: true, storeId: APPSTORE.roblox, appName: 'Roblox',
    desc: `Joins this experience directly in the Roblox app (Place ID ${p.placeId}).`,
    art: hueArt(p.title + p.placeId, { motif: 'stack', glyph: 'figure', hueBase: 8, hueRange: 70, sat: 52, light: 44 }),
  }));
}

export function serverItems() {
  return store.data.servers.map(s => ({
    id: s.id, icon: 'minecraft', cover: s.cover || null, kind: 'mc-server', group: 'minecraft', hub: 'minecraft', title: s.title, verb: 'Join',
    host: s.host, port: s.port, editable: true, storeId: APPSTORE.minecraft, appName: 'Minecraft',
    desc: `${s.host}:${s.port} · Opens Minecraft (Bedrock) and connects to this server.`,
    art: hueArt(s.title + s.host, { motif: 'blocks', glyph: 'server', hueBase: 110, hueRange: 80, sat: 38, light: 40 }),
  }));
}

const siteKey = url => { try { return `site:${new URL(url).host}`; } catch { return undefined; } };

const CUSTOM_LABEL = { web: 'Website', scheme: 'App link', shortcut: 'iOS Shortcut' };

export function customItems() {
  return store.data.custom.map(c => ({
    id: c.id, icon: c.type === 'web' ? siteKey(c.value) : undefined, kind: c.type, group: 'custom', hub: c.hub || 'library', title: c.title, verb: 'Play',
    url: c.type === 'web' ? c.value : undefined,
    scheme: c.type === 'scheme' ? c.value : undefined,
    shortcut: c.type === 'shortcut' ? c.value : undefined,
    value: c.value, cover: c.cover || null, editable: true,
    desc: `${CUSTOM_LABEL[c.type] || 'Link'} · ${c.value}`,
    art: hueArt(c.title + c.value, { motif: 'dots', glyph: c.type === 'web' ? 'cloud' : c.type === 'shortcut' ? 'shortcut' : 'pad' }),
  }));
}

export function allItems() {
  return [...BUILTIN, ...placeItems(), ...serverItems(), ...customItems(), ...OFFLINE];
}

export function getItem(id) {
  return allItems().find(i => i.id === id) || null;
}

export function hubItems(hub) {
  return allItems().filter(i => i.hub === hub);
}

export function homeItems() {
  const { pinned, hidden } = store.data.home;
  const all = allItems();
  const byId = new Map(all.map(i => [i.id, i]));
  const played = all
    .filter(i => stat(i.id).n > 0 && !hidden.includes(i.id))
    .sort((a, b) => stat(b.id).last - stat(a.id).last);
  const seen = new Set(played.map(i => i.id));
  const rest = pinned.map(id => byId.get(id)).filter(i => i && !seen.has(i.id) && !hidden.includes(i.id));
  return [...played, ...rest].slice(0, 14);
}

export function isOnHome(id) {
  return homeItems().some(i => i.id === id);
}

export function toggleHome(it) {
  const h = store.data.home;
  if (isOnHome(it.id)) {
    h.pinned = h.pinned.filter(x => x !== it.id);
    if (!h.hidden.includes(it.id)) h.hidden.push(it.id);
  } else {
    h.hidden = h.hidden.filter(x => x !== it.id);
    if (!h.pinned.includes(it.id)) h.pinned.unshift(it.id);
  }
  store.save();
  store.emit('items');
}

const GROUP = {
  app: 'iOS app', cloud: 'Cloud gaming', remote: 'Remote Play', offline: 'Offline game',
  roblox: 'Roblox experience', minecraft: 'Minecraft server', custom: 'Added by you',
};

export function groupLabel(it) {
  if (!it) return '';
  if (it.kind === 'add' || it.kind === 'link') return it.eyebrow || '';
  return GROUP[it.group] || '';
}

export function ago(ts) {
  const d = (Date.now() - ts) / 1000;
  if (d < 60) return 'just now';
  if (d < 3600) return `${Math.floor(d / 60)} min ago`;
  if (d < 86400) { const h = Math.floor(d / 3600); return `${h} ${h === 1 ? 'hour' : 'hours'} ago`; }
  const days = Math.floor(d / 86400);
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function fmtDuration(ms) {
  const m = Math.round((ms || 0) / 60000);
  if (m < 1) return ms > 0 ? '< 1 min' : '0 min';
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)} h ${m % 60} min`;
}

export function metaLine(it) {
  if (!it || it.kind === 'add' || it.kind === 'link') return '';
  const s = stat(it.id);
  if (it.kind === 'offline') {
    const best = store.data.scores[it.id] || 0;
    return s.n ? `Best ${best} · ${fmtDuration(s.time)} played` : 'Not played yet';
  }
  return s.n ? `Last opened ${ago(s.last)}` : 'Not opened yet';
}
