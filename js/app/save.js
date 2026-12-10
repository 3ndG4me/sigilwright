import { isHebrew, toSVG } from '../engine/index.js';
import { h } from './dom.js';

let font = null;
async function fontData() {
  if (!font) { const b = new Uint8Array(await (await fetch(new URL('../../fonts/FrankRuhlLibre.woff2', import.meta.url))).arrayBuffer()); let s = ''; for (const x of b) s += String.fromCharCode(x); font = `data:font/woff2;base64,${btoa(s)}`; }
  return font;
}
const download = (blob, name) => { const a = h('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

export function saveSigil({ t, made, text, room }) {
  const o = { color: room.sigil, background: room.bg, ring: 'none', words: text || '' }, name = `sigil-${(text || 'traced').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}`;
  const face = h('div', { class: 'preview' });
  const svg = async (size) => toSVG(made.finished, { size, color: o.color, background: o.background, ring: o.ring === 'none' ? '' : o.words, ringScript: o.ring, font: o.ring === 'text' ? await fontData() : '', title: text ? `Sigil of ${text}` : 'Traced sigil' });
  const show = async () => { const x = await svg(600); face.innerHTML = x; face.classList.toggle('clear', !o.background); words.parentElement.hidden = o.ring === 'none'; warn.hidden = !(o.ring === 'theban' && isHebrew(o.words)); };
  const words = h('input', { type: 'text', id: 'ring-words', value: o.words, oninput: (e) => { o.words = e.target.value; show(); } });
  const warn = h('p', { class: 'note', hidden: true }, 'Theban has no Hebrew letters. Write the words in Latin letters.');
  const choose = (label, key, list) => { const bs = list.map(([v, x]) => h('button', { type: 'button', 'aria-pressed': String(o[key] === v), onclick: (e) => { o[key] = v; bs.forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); show(); } }, x)); return h('div', { class: 'choice' }, h('span', null, label), h('div', { class: 'switch', role: 'group', 'aria-label': label }, bs)); };
  const png = async () => {
    const im = new Image(), url = URL.createObjectURL(new Blob([await svg(2048)], { type: 'image/svg+xml' }));
    im.src = url; await im.decode(); await im.decode();
    const c = h('canvas', { width: 2048, height: 2048 }), x = c.getContext('2d');
    x.drawImage(im, 0, 0); URL.revokeObjectURL(url);
    c.toBlob((b) => download(b, `${name}.png`));
  };
  const solid = async () => { const [T, { stl }] = await Promise.all([import('../../vendor/three.js'), import('./solid.js')]); download(new Blob([stl(T, made.finished)], { type: 'model/stl' }), `${name}.stl`); };
  const link = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; } catch { prompt('Copy this link', location.href); } };
  const uniq = [...new Map([[room.sigil, 'Room'], ['#111111', 'Black'], ['#ffffff', 'White'], ['#c8102e', 'Red'], ['#c9a227', 'Gold']])];
  const grounds = [...new Map([[room.bg, 'Room'], [null, 'None'], ['#ffffff', 'White'], ['#000000', 'Black']])];
  const box = h('dialog', { class: 'saver', 'aria-label': 'Save the sigil', onclose: () => box.remove(), onclick: (e) => { if (e.target === box) box.close(); } },
    h('div', { class: 'saver-in' }, face, h('div', { class: 'options' },
      choose('Line', 'color', uniq), choose('Ground', 'background', grounds), choose('Words around it', 'ring', [['none', 'None'], ['text', 'As written'], ['theban', 'Theban']]),
      h('div', { class: 'choice', hidden: true }, h('label', { for: 'ring-words' }, 'The words'), words), warn,
      h('div', { class: 'files' }, h('button', { type: 'button', class: 'plain', onclick: async () => download(new Blob([await svg(1000)], { type: 'image/svg+xml' }), `${name}.svg`) }, 'SVG'), h('button', { type: 'button', class: 'plain', onclick: png }, 'PNG'),
        h('button', { type: 'button', class: 'plain', onclick: solid }, 'STL for 3D printing'), h('button', { type: 'button', class: 'plain', onclick: link }, 'Copy link')),
      h('button', { type: 'button', class: 'shut', onclick: () => box.close() }, 'Close'))));
  document.querySelector('.room').append(box);
  show(); box.showModal();
}
