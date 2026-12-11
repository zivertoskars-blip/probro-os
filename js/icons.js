// PROBRO OS — line icons (24x24, 1.7 stroke) and the P logo mark.

const DOT = (x, y) => `<circle cx="${x}" cy="${y}" r="1.25" fill="currentColor" stroke="none"/>`;

export const ICONS = {
  home: '<path d="M3.8 10.4 12 3.8l8.2 6.6V19a1.4 1.4 0 0 1-1.4 1.4h-4v-5.6H9.2v5.6h-4A1.4 1.4 0 0 1 3.8 19z"/>',
  grid: '<rect x="3.8" y="3.8" width="6.8" height="6.8" rx="1.6"/><rect x="13.4" y="3.8" width="6.8" height="6.8" rx="1.6"/><rect x="3.8" y="13.4" width="6.8" height="6.8" rx="1.6"/><rect x="13.4" y="13.4" width="6.8" height="6.8" rx="1.6"/>',
  play: '<path d="M8 5.3v13.4a.7.7 0 0 0 1.07.6l10.4-6.7a.7.7 0 0 0 0-1.2L9.07 4.7A.7.7 0 0 0 8 5.3z" fill="currentColor" stroke="none"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  pad: '<path d="M7.6 6.2h8.8a4.5 4.5 0 0 1 4.4 3.6l1 5.3a2.7 2.7 0 0 1-4.6 2.4l-1.9-2H8.7l-1.9 2a2.7 2.7 0 0 1-4.6-2.4l1-5.3a4.5 4.5 0 0 1 4.4-3.6z"/><path d="M7.6 9.6v3.2M6 11.2h3.2"/>' + DOT(15.6, 10.2) + DOT(17.4, 12.2),
  cube: '<path d="M12 3.2 19.8 7.6v8.8L12 20.8l-7.8-4.4V7.6z"/><path d="M4.2 7.6 12 12l7.8-4.4M12 12v8.8"/>',
  figure: '<rect x="8.6" y="3" width="6.8" height="6.2" rx="1.5"/><path d="M6.2 11.4h11.6v6H6.2zM9.2 17.4v3.6M14.8 17.4v3.6"/>',
  cloud: '<path d="M7.2 18.6h10a4.2 4.2 0 0 0 .5-8.4 5.9 5.9 0 0 0-11.4 1.3 3.6 3.6 0 0 0 .9 7.1z"/>',
  stream: '<rect x="3" y="4.6" width="18" height="12" rx="1.8"/><path d="M8.6 20h6.8M12 16.6V20"/><path d="M10.2 8.4v4.4l3.8-2.2z" fill="currentColor" stroke="none"/>',
  monitor: '<rect x="3" y="4.6" width="18" height="12" rx="1.8"/><path d="M8.6 20h6.8M12 16.6V20"/>',
  moon: '<path d="M19.6 14.4A7.8 7.8 0 0 1 9.6 4.4a7.8 7.8 0 1 0 10 10z"/>',
  windows: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M3 8.8h18"/>' + DOT(6, 6.7) + DOT(8.6, 6.7),
  console: '<rect x="7.2" y="2.8" width="9.6" height="18.4" rx="2.2"/><path d="M10 17.6h4"/><circle cx="12" cy="7.4" r="1.4"/>',
  user: '<circle cx="12" cy="8.2" r="3.9"/><path d="M4.6 20.4a7.4 7.4 0 0 1 14.8 0"/>',
  sliders: '<path d="M4 7.2h9.2M17.4 7.2H20M4 16.8h2.6M10.8 16.8H20"/><circle cx="15.2" cy="7.2" r="2"/><circle cx="8.7" cy="16.8" r="2"/>',
  store: '<path d="M5.2 8.2h13.6l-1.1 10.9a1.5 1.5 0 0 1-1.5 1.3H7.8a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 8.2V6.8a3 3 0 0 1 6 0v1.4"/>',
  more: DOT(6, 12) + DOT(12, 12) + DOT(18, 12),
  edit: '<path d="M4.2 19.8h3.9L19 8.9a2.7 2.7 0 0 0-3.9-3.9L4.2 15.9z"/><path d="M13.6 6.5l3.9 3.9"/>',
  trash: '<path d="M4.6 7h14.8M10 4h4M6.6 7l.9 12.1a1.5 1.5 0 0 0 1.5 1.4h6a1.5 1.5 0 0 0 1.5-1.4L17.4 7"/>',
  check: '<path d="M5 12.6 9.8 17.4 19.2 7.4"/>',
  link: '<path d="M10.2 13.8a4 4 0 0 0 5.6 0l3-3a4 4 0 0 0-5.6-5.6l-1 1M13.8 10.2a4 4 0 0 0-5.6 0l-3 3a4 4 0 0 0 5.6 5.6l1-1"/>',
  shortcut: '<path d="M13.4 3.2 5.8 13.2h5.6l-1 7.6 7.8-10h-5.6z"/>',
  server: '<rect x="3.6" y="4.2" width="16.8" height="6.8" rx="1.6"/><rect x="3.6" y="13" width="16.8" height="6.8" rx="1.6"/>' + DOT(7.2, 7.6) + DOT(7.2, 16.4),
  trophy: '<path d="M8 4.2h8v4.6a4 4 0 0 1-8 0zM8 6H4.6v1.2A3.2 3.2 0 0 0 8 10.4M16 6h3.4v1.2A3.2 3.2 0 0 1 16 10.4M12 12.8v3.6M8.6 20.2h6.8M9.8 16.4h4.4v3.8H9.8z"/>',
  trail: '<path d="M4 18.5h5.5V13h5V7.5H20"/>' + DOT(20, 7.5),
  bricks: '<rect x="3" y="4" width="8" height="4" rx="1"/><rect x="13" y="4" width="8" height="4" rx="1"/><rect x="8" y="10" width="8" height="4" rx="1"/><path d="M8.5 20h7"/>' + DOT(12, 17),
  ship: '<path d="M4.5 6.2 19.6 12 4.5 17.8 8 12z"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.2"/>' + DOT(12, 7.9),
  refresh: '<path d="M19.8 12a7.8 7.8 0 1 1-2.3-5.5M19.8 4.2v4.6h-4.6"/>',
  power: '<path d="M12 3.4v7.8M6.4 6.6a7.8 7.8 0 1 0 11.2 0"/>',
  download: '<path d="M12 4v11M7.2 10.4 12 15.2l4.8-4.8M5 20h14"/>',
  upload: '<path d="M12 19V8M7.2 12.6 12 7.8l4.8 4.8M5 4h14"/>',
  image: '<rect x="3.6" y="4.6" width="16.8" height="14.8" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M20.4 15.8 15.4 11l-8.8 8.4"/>',
  sound: '<path d="M4.2 9.6h3.4L12 5.8v12.4l-4.4-3.8H4.2z"/><path d="M15.6 9.2a4 4 0 0 1 0 5.6M18 6.8a7.4 7.4 0 0 1 0 10.4"/>',
  display: '<rect x="3" y="4.6" width="18" height="12" rx="1.8"/><path d="M8.6 20h6.8"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  close: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  menu: '<path d="M5 7.5h14M5 12h14M5 16.5h14"/>',
  view: '<rect x="4" y="7" width="10.5" height="10.5" rx="1.8"/><path d="M9.5 4.6h8.1a1.8 1.8 0 0 1 1.8 1.8v8.1"/>',
  wifioff: '<path d="M4 4l16 16M8.6 13.4a5 5 0 0 1 3.4-1.4M5.2 10.2A9.6 9.6 0 0 1 9 8.1M15.2 8.6a9.6 9.6 0 0 1 3.6 1.6"/>' + DOT(12, 17.6),
  chevron: '<path d="M9.5 6l6 6-6 6"/>',
};

export function icon(name, cls = '') {
  return `<svg class="ic${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

// The PROBRO mark: a single-stroke "P" whose bowl stops short of the stem.
export const LOGO_PATH = 'M32 79V33a12 12 0 0 1 12-12h7a17 17 0 0 1 0 34h-3';

export function logoSVG(cls = 'logo') {
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-label="PROBRO"><path d="${LOGO_PATH}" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
