// Finishing touches: the sigil's colour, the ring round it, and the ring's letters. One panel, used beside the sigil and when saving.
import { crowded, glyph, isHebrew, readyFor, script, SCRIPTS, spellRing, setRing } from '../engine/index.js';
import { h, s } from './dom.js';
import { ROOMS } from './rooms.js';

/** Near black and off white, the two plain discs. */
export const BLACK = '#111111', WHITE = '#f3efe6';
export const SWATCHES = [['#f3efe6', 'White'], ['#f2c14e', 'Gold'], ['#cfd6df', 'Silver'], ['#d98a5b', 'Copper'], ['#e0201b', 'Red'], ['#ff8a1f', 'Orange'], ['#ffd21f', 'Yellow'], ['#12a45c', 'Green'], ['#2f6bff', 'Blue'], ['#5646d6', 'Indigo'], ['#9340dc', 'Violet'], ['#111111', 'Black']];
/** The divine name of each planet's Sephirah, which the Golden Dawn uses in the planet's hexagram. */
const PLANET = { saturn: 'YHVH Elohim', jupiter: 'El', mars: 'Elohim Gibor', sun: 'YHVH Eloah Vedaath', venus: 'YHVH Tzabaoth', mercury: 'Elohim Tzabaoth', moon: 'Shaddai El Chai' };

const light = (c) => { const n = parseInt(c.slice(1), 16), f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255); };
export const contrast = (a, b) => { const x = light(a), y = light(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
/** The ground to show a colour on: the room's own, unless the line would be lost against it. */
export function groundFor(room, color) {
  if (!color || contrast(color, room.bg) >= 1.75) return null;
  return contrast(color, '#f3efe6') > contrast(color, '#0b0b0d') ? '#f3efe6' : '#0b0b0d';
}
/** The disc a print stands on, when none is chosen: black, or white under a line too dark to show on black. */
export const discFor = (line) => (contrast(line, BLACK) < 1.75 ? WHITE : BLACK);
/** A row of colours with any other colour at the end. show(list, now, plain) marks the one in use and returns its name, or null for a colour of one's own. */
export function palette(label, go) {
  const own = h('input', { type: 'color', 'aria-label': `${label}: any colour` }), el = h('div', { class: 'dots', role: 'group', 'aria-label': label });
  own.addEventListener('input', () => go(own.value));
  return {
    el,
    show(list, now, plain) {
      const named = list.find(([c]) => c === now);
      el.replaceChildren(...list.map(([c, name]) => h('button', { type: 'button', class: 'dot', style: `--c:${c || plain}`, title: name, 'aria-label': name, 'aria-pressed': String(c === now), onclick: () => go(c) })),
        h('label', { class: 'dot any', title: 'Any colour', 'data-on': named ? null : '', style: `--c:${now || '#888888'}` }, own));
      if (now) own.value = now;
      return named || null;
    },
  };
}
/** Rings that go with what is drawn: [{ ring, why, color, hue }]. */
export function ringsFor(t, made, text) {
  const he = made?.hebrew || made?.name?.he, out = [], add = (x) => { if (x.ring && !out.some((y) => y.ring.toLowerCase() === x.ring.toLowerCase())) out.push(x); };
  const planet = PLANET[t.id.replace('square-', '')];
  const ready = made ? readyFor(he, text) : [];
  if (planet) add({ ring: planet, why: `the Name for ${['Sun', 'Moon'].includes(ROOMS[t.id].name) ? 'the ' : ''}${ROOMS[t.id].name}`, auto: true });
  for (const a of ready) if (!a.template) { add({ ring: a.ring, why: a.of, color: planet ? null : a.color, hue: a.hue, auto: true }); if (a.or) add({ ring: a.or[0], why: a.or[1] }); }
  const self = made?.name?.names[0] || text;
  if (self && self.length <= 40) add({ ring: self, why: ready.length ? 'its own name' : 'the same word' });
  if (!planet && !ready.length) for (const [ring, why] of [['YHVH', 'East'], ['ADNI', 'South'], ['AHIH', 'West'], ['AGLA', 'North']]) add({ ring, why });
  return out;
}
/** The ring as marks, or null. Problems come back in `note`. */
export function makeRing(st) {
  if (!st.ring?.trim()) return { items: null, spelled: null, note: '' };
  const spelled = spellRing(st.ring, st.script), k = script(st.script), odd = spelled.translation.flatMap((x) => x.parts).filter((p) => p.method === 'sound');
  const note = [spelled.lost.length ? `${k.name} has no letter for ${[...new Set(spelled.lost)].join(' ')}.` : '', !spelled.words.length && !spelled.lost.length ? 'There are no letters in that.' : '',
    odd.length ? `No source or dictionary has ${odd.map((p) => `“${p.input}”`).join(' or ')} in Hebrew, so it is spelled by sound.` : '', crowded(spelled) > 2 ? 'That is a lot of words for one ring, so the letters are small.' : ''].filter(Boolean).join(' ');
  return { items: spelled.words.length ? setRing(spelled) : null, spelled, note };
}
const sample = (st, id) => { // the ring's first letters in another script
  let w = [];
  try { w = spellRing(st.ring || 'AGLA', id).words[0] || []; } catch { /* a script that cannot say it shows its name alone */ }
  if (!w.length && id !== 'plain') w = (script(id).of === 'hebrew' ? ['א', 'ב', 'ג'] : ['A', 'B', 'C']).map((c) => { const g = glyph(id, c); return { width: g[0], d: g[1] }; });
  w = w.slice(0, 4); if (script(id).rtl || (st.ring && isHebrew(st.ring) && id === 'plain')) w = [...w].reverse();
  let x = 0;
  const marks = w.map((g) => { const at = x + g.width / 2; x += g.width + 190; return s('path', { d: g.d, transform: `translate(${at} 0)` }); });
  return s('svg', { viewBox: `-40 -820 ${Math.max(x - 110, 100)} 1640`, class: 'sample', 'aria-hidden': 'true' }, marks);
};

/** finisher(t, get, go): get() gives { st, made }; go({ ring, script, color }) changes them. */
export function finisher(t, get, go) {
  const room = ROOMS[t.id], dots = palette('Colour', (color) => go({ color }));
  const hue = h('p', { class: 'hue' }), rings = h('div', { class: 'picks' }), letters = h('div', { class: 'scripts', role: 'group', 'aria-label': 'Letters of the ring' });
  const words = h('input', { type: 'text', 'aria-label': 'Words around the sigil', placeholder: 'Or type any words', autocomplete: 'off', spellcheck: 'false', dir: 'auto' }), about = h('p', { class: 'note' }), note = h('p', { class: 'note strong', role: 'status' });
  const scriptsBox = h('section', null, h('h3', null, 'Letters'), letters, about);
  const el = h('div', { class: 'finish' }, h('section', null, h('h3', null, 'Colour'), dots.el, hue), h('section', null, h('h3', null, 'Ring'), rings, words, note, t.kind === 'square' ? h('p', { class: 'note' }, 'Talismans traditionally carry words round the rim: names of God, with the names of angels, intelligences and spirits (Regardie, How to Make and Use Talismans).') : null), scriptsBox);
  let wait = 0;
  words.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(() => go({ ring: words.value, auto: false }), 260); });
  function update() {
    const { st, made } = get(), text = st.mode === 'type' ? st.q : '', list = ringsFor(t, made, text), mine = list.find((x) => x.color);
    const colours = [[null, 'Plain'], ...(mine ? [[mine.color, `${mine.hue}, for ${mine.why}`]] : []), ...SWATCHES.filter(([c]) => c !== mine?.color && !(c === '#f3efe6' && room.sigil === '#ffffff'))];
    const named = dots.show(colours, st.color || null, room.sigil);
    hue.textContent = named ? (named[0] ? named[1] : 'Plain: this template’s own colour') : st.color;
    const on = (st.ring || '').trim().toLowerCase();
    rings.replaceChildren(h('button', { class: 'pick', type: 'button', 'aria-pressed': String(!on), onclick: () => go({ ring: '', auto: false }) }, h('b', null, 'None')),
      ...list.map((x) => h('button', { class: 'pick', type: 'button', 'aria-pressed': String(on === x.ring.toLowerCase()), onclick: () => go({ ring: x.ring, auto: !!x.auto, ...(x.color && !st.color ? { color: x.color } : {}) }) }, h('b', null, x.ring), h('span', null, x.why))));
    if (document.activeElement !== words) words.value = st.ring || '';
    const r = makeRing(st);
    note.textContent = r.note; note.hidden = !r.note;
    scriptsBox.hidden = !on;
    if (on) {
      letters.replaceChildren(...SCRIPTS.map((x) => h('button', { type: 'button', 'aria-pressed': String(st.script === x.id), onclick: () => go({ script: x.id }) }, sample(st, x.id), h('span', null, x.name))));
      const said = r.spelled?.text;
      about.replaceChildren(...(said && isHebrew(said) ? ['Reads ', h('span', { lang: 'he', dir: 'rtl', class: 'he' }, said), '. '] : []), script(st.script).about);
    }
  }
  return { el, update };
}
