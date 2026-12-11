// PROBRO OS — form fields for modals. Text entry uses the iPhone keyboard (tap the field).
import { el, openModal } from './ui.js';
import { Sound } from './sound.js';

export function textField({ label, value = '', placeholder = '', inputmode, maxlength = 120, autocap = 'off', type = 'text' }) {
  const input = el('input', {
    class: 'input f', type, value, placeholder, inputmode, maxlength,
    autocomplete: 'off', autocorrect: 'off', autocapitalize: autocap, spellcheck: 'false', enterkeyhint: 'done',
  });
  input._activate = () => input.focus();
  input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
  const wrap = el('label', { class: 'field' }, el('span', { class: 'field-label', text: label }), input);
  return {
    el: wrap,
    input,
    get value() { return input.value.trim(); },
    set placeholder(v) { input.placeholder = v; },
  };
}

export function segField({ label, options, value, onChange }) {
  let v = value;
  const row = el('div', { class: 'seg', 'data-zone': `seg-${label}` });
  const btns = options.map(o => {
    const b = el('button', { type: 'button', class: `seg-btn f${o.value === v ? ' on' : ''}`, text: o.label });
    b.addEventListener('click', () => {
      if (v === o.value) return;
      v = o.value;
      btns.forEach(x => x.classList.toggle('on', x === b));
      Sound.toggle();
      onChange?.(v);
    });
    return b;
  });
  row.append(...btns);
  return {
    el: el('div', { class: 'field' }, label ? el('span', { class: 'field-label', text: label }) : null, row),
    get value() { return v; },
  };
}

export function formModal({ title, sub, fields, submit = 'Save', onSubmit, extra = [] }) {
  const content = el('div', { class: 'form' }, fields.map(f => f.el || f));
  return openModal({
    title, sub, content, className: 'form-panel',
    focus: '.input',
    actions: [
      {
        label: submit, primary: true, close: false,
        run: api => {
          const err = onSubmit(api);
          if (err) api.error(err); else api.close();
        },
      },
      ...extra,
      { label: 'Cancel' },
    ],
  });
}

// Opens the iOS photo picker (needs a tap) and returns a square JPEG data URL.
export function pickImage(size = 480) {
  return new Promise(resolve => {
    const input = el('input', { type: 'file', accept: 'image/*', style: { position: 'fixed', left: '-9999px', opacity: '0' } });
    document.body.append(input);
    input.addEventListener('change', async () => {
      const file = input.files && input.files[0];
      input.remove();
      if (!file) return resolve(null);
      try { resolve(await squareJPEG(file, size)); } catch { resolve(null); }
    }, { once: true });
    input.click();
  });
}

async function squareJPEG(file, size) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const s = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
    return c.toDataURL('image/jpeg', 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
