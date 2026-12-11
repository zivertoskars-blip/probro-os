// PROBRO OS — original generated cover art (SVG). No external images are used.
import { ICONS } from './icons.js';

function rng(seed) {
  let s = (Math.imul(seed | 0, 2654435761) >>> 0) || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

const n = v => Math.round(v * 10) / 10;

const MOTIFS = {
  stack() {
    return [[262, 118, 160, -14, 0.15], [92, 262, 128, 10, 0.09], [300, 318, 92, 24, 0.07]]
      .map(([x, y, s, r, o]) => `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="${s * 0.2}" transform="rotate(${r} ${x} ${y})" fill="#fff" fill-opacity="${o}"/>`).join('');
  },
  blocks(r) {
    let s = '';
    const c = 40;
    for (let x = 0; x < 10; x++) {
      const h = 2 + Math.floor(r() * 4);
      for (let y = 0; y < h; y++) {
        const o = y === h - 1 ? 0.16 : 0.035 + r() * 0.07;
        s += `<rect x="${x * c + 1}" y="${400 - (y + 1) * c + 1}" width="${c - 2}" height="${c - 2}" fill="#fff" fill-opacity="${o.toFixed(3)}"/>`;
      }
    }
    return s;
  },
  arcs() {
    let s = '';
    for (let i = 0; i < 7; i++) s += `<circle cx="10" cy="400" r="${90 + i * 56}" fill="none" stroke="#fff" stroke-opacity="${(0.13 - i * 0.014).toFixed(3)}" stroke-width="${10 - i}"/>`;
    return s;
  },
  rings() {
    let s = '';
    for (let i = 0; i < 8; i++) s += `<circle cx="330" cy="72" r="${36 + i * 46}" fill="none" stroke="#fff" stroke-opacity="${(0.12 - i * 0.012).toFixed(3)}" stroke-width="3"/>`;
    return s;
  },
  moon() {
    return '<circle cx="296" cy="104" r="150" fill="#fff" fill-opacity=".07"/><circle cx="244" cy="66" r="128" fill="#000" fill-opacity=".14"/><circle cx="70" cy="330" r="3" fill="#fff" fill-opacity=".5"/><circle cx="130" cy="290" r="2" fill="#fff" fill-opacity=".4"/><circle cx="40" cy="250" r="2" fill="#fff" fill-opacity=".35"/>';
  },
  window() {
    let s = '';
    for (let i = 1; i < 8; i++) s += `<path d="M${i * 50} 0V400M0 ${i * 50}H400" stroke="#fff" stroke-opacity=".05" stroke-width="2"/>`;
    return s + '<rect x="210" y="40" width="160" height="110" rx="10" fill="#fff" fill-opacity=".08"/>';
  },
  trail(r) {
    let x = -20, y = 330, d = `M${x} ${y}`;
    for (let i = 0; i < 9; i++) {
      if (i % 2 === 0) { x += 50 + Math.floor(r() * 50); d += `H${x}`; } else { y -= 40 + Math.floor(r() * 30); d += `V${y}`; }
    }
    return `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="22" stroke-linejoin="round" stroke-linecap="round"/>`;
  },
  bricks(r) {
    let s = '';
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 6; col++) {
        if (r() < 0.22) continue;
        s += `<rect x="${col * 68 + (row % 2) * 20 - 10}" y="${26 + row * 30}" width="60" height="22" rx="5" fill="#fff" fill-opacity="${(0.05 + r() * 0.1).toFixed(3)}"/>`;
      }
    }
    return s;
  },
  shards(r) {
    let s = '';
    for (let i = 0; i < 11; i++) {
      const cx = r() * 400, cy = r() * 400, size = 14 + r() * 46, a = r() * Math.PI * 2;
      const pts = [0, 1, 2].map(k => {
        const ang = a + k * 2.1 + r() * 0.5;
        return `${n(cx + Math.cos(ang) * size)},${n(cy + Math.sin(ang) * size)}`;
      }).join(' ');
      s += `<polygon points="${pts}" fill="#fff" fill-opacity="${(0.04 + r() * 0.1).toFixed(3)}"/>`;
    }
    return s;
  },
  dots(r) {
    let s = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      if (r() < 0.35) continue;
      s += `<circle cx="${25 + x * 50}" cy="${25 + y * 50}" r="${n(2 + r() * 3)}" fill="#fff" fill-opacity=".12"/>`;
    }
    return s;
  },
};

export function coverSVG(art = {}) {
  const { c1 = '#3a3f4a', c2 = '#111318', motif = 'dots', glyph, seed = 1 } = art;
  const draw = MOTIFS[motif] || MOTIFS.dots;
  const g = glyph && ICONS[glyph]
    ? `<g transform="translate(140 140) scale(5)" color="#fff" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".96">${ICONS[glyph]}</g>`
    : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">`
    + `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`
    + `<radialGradient id="l" cx=".16" cy=".1" r=".95"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`
    + `<rect width="400" height="400" fill="url(#g)"/>${draw(rng(seed))}<rect width="400" height="400" fill="url(#l)"/>${g}</svg>`;
}

const cache = new Map();

export function coverURL(item) {
  if (!item) return '';
  if (item.cover) return item.cover;
  const key = JSON.stringify(item.art || {});
  let url = cache.get(key);
  if (!url) {
    url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(coverSVG(item.art));
    cache.set(key, url);
  }
  return url;
}
