// Saving: a picture (SVG, PNG) or a 3D print (STL), each shown as the file will have it.
import { toSVG } from '../engine/index.js';
import { h } from './dom.js';
import { BLACK, contrast, discFor, finisher, groundFor, palette, SWATCHES, WHITE } from './finish.js';

const download = (blob, name) => { const a = h('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
const DISCS = [[BLACK, 'Black'], [WHITE, 'White'], ...SWATCHES.filter(([c]) => c !== BLACK && c !== WHITE)];
/** A row of choices where one is always pressed. */
const choice = (label, list, now, set) => { const bs = list.map(([v, x]) => h('button', { type: 'button', 'aria-pressed': String(now === v), onclick: (e) => { bs.forEach((b) => b.setAttribute('aria-pressed', b === e.currentTarget)); set(v); } }, x)); return h('div', { class: 'switch', role: 'group', 'aria-label': label }, bs); };

/** get() gives what the sigil is now: { st, made, sigil, ring }. finish(x) changes its colour, ring or letters, here and on the page. */
export function saveSigil({ t, get, finish, text, room }) {
  const name = `sigil-${(text || 'traced').normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40)}`;
  let kind = 'picture', ground = 'room', disc = !!get().ring, width = 80, bed = null, print = null, plastic = null; // plastic: the disc's colour, once one is chosen
  const line = () => get().st.color || room.sigil, paper = () => (ground === 'room' ? groundFor(room, get().st.color) || room.bg : ground);
  const face = h('div', { class: 'preview' }), plate = h('div', { class: 'preview plate', hidden: true }), faint = h('p', { class: 'note strong', hidden: true }, 'The line is hard to see on this ground.');
  const about = h('p', { class: 'note', role: 'status' });
  const svg = (size) => { const { st, made } = get(); return toSVG(made.finished, { size, color: line(), background: paper(), ring: st.ring || '', ringScript: st.script, title: text ? `Sigil of ${text}` : 'Traced sigil' }); };
  async function show() {
    const three = kind === 'print';
    for (const [x, on] of [[face, !three], [plate, three], [picture, !three], [solid, three]]) x.hidden = !on;
    if (!three) { plates.hidden = true; faint.textContent = 'The line is hard to see on this ground.'; face.innerHTML = svg(600); face.classList.toggle('clear', !paper()); faint.hidden = !paper() || contrast(line(), paper()) >= 1.75; return; }
    if (!bed) { const { printBed } = await import('./print3d.js'); if (!box.open) return; bed = bed || printBed(plate); }
    const { sigil, ring } = get(), under = plastic || discFor(line()), back = groundFor(room, disc ? under : get().st.color) || room.bg;
    plates.hidden = !disc; faint.hidden = !disc || contrast(line(), under) >= 1.75; faint.textContent = 'The sigil is hard to see on a disc of this colour.';
    shade.textContent = shades.show(DISCS, under)?.[1] || under;
    plate.style.background = back;
    print = bed.show(sigil, ring, { width, disc, color: line(), under, ink: contrast('#f3efe6', back) > 3 ? '#f3efe6' : '#111111' });
    const what = disc ? `The sigil${ring ? ', ring and letters stand' : ' stands'} in relief on a solid disc, in one piece.` : ring ? 'Only the sigil, the circles and the letters. They print as separate pieces.' : 'Only the sigil’s line.';
    about.textContent = `${what} ${print.size.map((x) => x.toFixed(x < 10 ? 1 : 0)).join(' × ')} mm. Each square of the bed is 10 mm.${disc ? ` An STL file holds no colours: to print in two, change the plastic at ${print.top.toFixed(1)} mm, where the disc ends.` : ''}`;
  }
  const shades = palette('Disc colour', (c) => { plastic = c; show(); }), shade = h('p', { class: 'hue' }), plates = h('section', { hidden: true }, h('h3', null, 'Disc colour'), shades.el, shade);
  const touches = finisher(t, get, async (x) => { await finish(x); touches.update(); show(); });
  const png = async () => {
    const im = new Image(), url = URL.createObjectURL(new Blob([svg(2048)], { type: 'image/svg+xml' }));
    im.src = url; await im.decode();
    const c = h('canvas', { width: 2048, height: 2048 });
    c.getContext('2d').drawImage(im, 0, 0); URL.revokeObjectURL(url);
    c.toBlob((b) => download(b, `${name}.png`));
  };
  const link = async (e) => { const b = e.currentTarget; try { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; } catch { prompt('Copy this link', location.href); } };
  const button = (label, onclick) => h('button', { type: 'button', class: 'plain', onclick }, label);
  let wait = 0;
  const size = h('input', { type: 'number', min: 20, max: 400, step: 5, value: width, 'aria-label': 'Width in millimetres', oninput: () => { clearTimeout(wait); wait = setTimeout(() => { width = Math.min(400, Math.max(20, +size.value || 80)); show(); }, 300); }, onchange: () => { size.value = Math.min(400, Math.max(20, +size.value || 80)); } });
  const picture = h('div', { class: 'way' }, choice('Ground', [['room', t.kind === 'square' ? room.name : 'Night'], [null, 'Clear'], ['#ffffff', 'White'], ['#000000', 'Black']], ground, (v) => { ground = v; show(); }),
    h('div', { class: 'files' }, button('Save SVG', () => download(new Blob([svg(1000)], { type: 'image/svg+xml' }), `${name}.svg`)), button('Save PNG', png)));
  const solid = h('div', { class: 'way', hidden: true }, choice('How to print it', [[false, 'As modelled'], [true, 'On a disc']], disc, (v) => { disc = v; show(); }), h('label', { class: 'across' }, size, ' mm across'), about,
    h('div', { class: 'files' }, button('Save STL', () => { clearTimeout(wait); width = Math.min(400, Math.max(20, +size.value || 80)); show().then(() => print && download(new Blob([print.file], { type: 'model/stl' }), `${name}.stl`)); })));
  const box = h('dialog', { class: 'saver', 'aria-label': 'Save the sigil', onclose: () => { bed?.dispose(); bed = null; box.remove(); }, onclick: (e) => { if (e.target === box) box.close(); } },
    h('div', { class: 'saver-in' }, h('div', { class: 'saver-face' }, choice('What to save', [['picture', 'Picture'], ['print', '3D print']], kind, (v) => { kind = v; show(); }), face, plate, faint, picture, solid,
      h('div', { class: 'files' }, button('Copy link', link), h('button', { type: 'button', class: 'shut', onclick: () => box.close() }, 'Close'))),
    h('div', { class: 'options' }, touches.el)));
  document.querySelector('.room').append(box);
  touches.el.firstElementChild.after(plates); // beside the sigil's own colour
  touches.update(); show(); box.showModal();
}
