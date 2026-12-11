// PROBRO OS — soft blurred background taken from the selected item's art (two layers, crossfaded).
import { store } from './store.js';

let layers = [];
let front = 0;
let cur = null;
let timer = 0;

export function initAmbient() {
  layers = [...document.querySelectorAll('#bg .bg-layer')];
}

export function setAmbient(url, delay = 90) {
  clearTimeout(timer);
  timer = setTimeout(() => apply(url || null), delay);
}

export function refreshAmbient() {
  const u = cur;
  cur = undefined;
  apply(u);
}

function apply(url) {
  if (!layers.length) return;
  if (!store.settings.ambient) url = null;
  if (url === cur) return;
  cur = url;
  const next = layers[1 - front];
  const prev = layers[front];
  if (url) next.style.backgroundImage = `url("${url}")`;
  next.classList.toggle('show', !!url);
  prev.classList.remove('show');
  front = 1 - front;
}
