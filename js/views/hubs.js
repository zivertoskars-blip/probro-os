// PROBRO OS — Home, Roblox, Minecraft, Remote Play and Offline views (all built on the shelf).
import { shelfView, SHELF_HINTS } from './shelf.js';
import { store } from '../store.js';
import { nav } from '../nav.js';
import { homeItems, hubItems, getItem } from '../catalog.js';
import { editPlace, editServer, editCustom } from '../actions.js';

function shelfPage(container, key, items) {
  const view = shelfView(container, { key, items });
  const off = store.on(topic => { if (topic !== 'settings') view.refresh(); });
  return {
    focus: () => view.focus(),
    destroy() { off(); view.destroy(); },
    hints: SHELF_HINTS,
  };
}

export function home(container) {
  return shelfPage(container, 'home', () => [
    ...homeItems(),
    {
      id: '__library', kind: 'link', title: 'Game Library', icon: 'grid', eyebrow: 'Library',
      desc: 'Everything you can play from PROBRO, in one place.', action: 'Open Game Library',
      run: () => nav.go('library'),
    },
  ]);
}

export function roblox(container) {
  return shelfPage(container, 'roblox', () => [
    getItem('roblox'),
    ...hubItems('roblox').filter(i => i.id !== 'roblox'),
    {
      id: '__addplace', kind: 'add', title: 'Add experience', icon: 'plus', eyebrow: 'Roblox',
      desc: 'Save an experience by its roblox.com link or Place ID to jump straight into it from here.',
      action: 'Add experience', run: () => editPlace(),
    },
  ]);
}

export function minecraft(container) {
  return shelfPage(container, 'minecraft', () => [
    getItem('minecraft'),
    ...hubItems('minecraft').filter(i => i.id !== 'minecraft'),
    {
      id: '__addserver', kind: 'add', title: 'Add server', icon: 'plus', eyebrow: 'Minecraft',
      desc: 'Save a Bedrock server address to join it in one step.',
      action: 'Add server', run: () => editServer(),
    },
  ]);
}

export function remote(container) {
  return shelfPage(container, 'remote', () => [
    ...hubItems('remote'),
    {
      id: '__addremote', kind: 'add', title: 'Add a service', icon: 'plus', eyebrow: 'Remote Play',
      desc: 'Add another cloud gaming website, app link or iOS Shortcut.',
      action: 'Add a service', run: () => editCustom(null, 'remote'),
    },
  ]);
}

export function offline(container) {
  return shelfPage(container, 'offline', () => hubItems('offline'));
}
