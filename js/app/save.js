import { toSVG } from '../engine/index.js';
import { h } from './dom.js';
import { contrast, finisher, groundFor } from './finish.js';

const download = (blob, name) => { const a = h('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };

/** get() gives what the sigil is now: { st, made, sigil, ring }. finish(x) changes its colour, ring or letters, here and on the page. */
export function saveSigil({ t, get, finish, text, room }) {
  const name = `sigil-${(text || 'traced').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}`;
  let ground = 'room', disc = !!get().ring, width = 80;
  const line = () => get().st.color || room.sigil, paper = () => (ground === 'room' ? groundFor(room, get().st.color) || room.bg : ground);
  const face = h('div', { class: 'preview' }), faint = h('p', { class: 'note strong', hidden: true }, 'The line is hard to see on this ground.');
  const svg = (size, back = paper()) => { const { st, made } = get(); return toSVG(made.finished, { size, color: line(), background: back, ring: st.ring || '', ringScript: st.script, title: text ? `Sigil of ${text}` : 'Traced sigil' }); };
  const show = () => { tell(); face.innerHTML = svg(600); face.classList.toggle('clear', !paper()); faint.hidden = !paper() || contrast(line(), paper()) >= 1.75; };
  const touches = finisher(t, get, async (x) => { await finish(x); touches.update(); show(); });
  const choose = (label, list, now, set, ...more) => { const bs = list.map(([v, x]) => h('button', { type: 'button', 'aria-pressed': String(now === v), onclick: (e) => { set(v); bs.forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); show(); } }, x)); return h('section', null, h('h3', null, label), h('div', { class: 'switch', role: 'group', 'aria-label': label }, bs), ...more); };
  const about = h('p', { class: 'note' }), tell = () => { about.textContent = disc ? `The sigil${get().ring ? ', ring and letters stand' : ' stands'} in relief on a solid round plate, all in one piece.` : get().ring ? 'Only the sigil, the circles and the letters, as the 3D view shows them. They are separate pieces.' : 'Only the sigil’s line, as the 3D view shows it.'; };
  const size = h('input', { type: 'number', min: 20, max: 400, step: 5, value: width, oninput: () => { width = Math.min(400, Math.max(20, +size.value || 80)); } });
  const png = async () => {
    const im = new Image(), url = URL.createObjectURL(new Blob([svg(2048)], { type: 'image/svg+xml' }));
    im.src = url; await im.decode();
    const c = h('canvas', { width: 2048, height: 2048 });
    c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(url);
    c.toBlob((b) => download(b, `${name}.png`));
  };
  const solid = async () => { const [T, { stl }] = await Promise.all([import('../../vendor/three.js'), import('./solid.js')]), { sigil, ring } = get(); download(new Blob([stl(T, sigil, ring, { width, disc })], { type: 'model/stl' }), `${name}.stl`); };
  const link = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; } catch { prompt('Copy this link', location.href); } };
  const box = h('dialog', { class: 'saver', 'aria-label': 'Save the sigil', onclose: () => box.remove(), onclick: (e) => { if (e.target === box) box.close(); } },
    h('div', { class: 'saver-in' }, h('div', { class: 'saver-face' }, face, faint,
      h('div', { class: 'files' }, h('button', { type: 'button', class: 'plain', onclick: () => download(new Blob([svg(1000)], { type: 'image/svg+xml' }), `${name}.svg`) }, 'SVG'), h('button', { type: 'button', class: 'plain', onclick: png }, 'PNG'),
        h('button', { type: 'button', class: 'plain', onclick: solid }, 'STL for 3D printing'), h('button', { type: 'button', class: 'plain', onclick: link }, 'Copy link')),
      choose('3D print', [[false, 'As modelled'], [true, 'On a disc']], disc, (v) => { disc = v; }, h('label', { class: 'across' }, size, ' mm across'), about),
      h('button', { type: 'button', class: 'shut', onclick: () => box.close() }, 'Close')),
    h('div', { class: 'options' }, choose('Ground', [['room', t.kind === 'square' ? room.name : 'Night'], [null, 'None'], ['#ffffff', 'White'], ['#000000', 'Black']], ground, (v) => { ground = v; }), touches.el)));
  document.querySelector('.room').append(box);
  touches.update(); show(); box.showModal();
}
