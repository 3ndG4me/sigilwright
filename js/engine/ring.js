// The ring round a sigil: what it says, in which script, and where every letter stands.
import { NAMES, toHebrew } from './hebrew.js';
import { BY_CHAR, cleanHebrew, foldFinals, isHebrew } from './letters.js';

/** of: the letters a script stands for. Hebrew scripts take the Hebrew spelling; the others take Latin letters. rtl: read from right to left. */
export const SCRIPTS = [
  { id: 'hebrew', name: 'Hebrew', of: 'hebrew', rtl: true, about: 'The letters the names are written in.' },
  { id: 'theban', name: 'Theban', of: 'latin', swap: { J: 'I', V: 'U', W: 'U' }, about: 'Trithemius printed it in 1518 and credited Honorius of Thebes. It stands for Latin letters. I serves for J, and U for V and W.' },
  { id: 'celestial', name: 'Celestial', of: 'hebrew', rtl: true, about: 'Agrippa’s Celestial Writing, 1533. One sign for each Hebrew letter.' },
  { id: 'malachim', name: 'Malachim', of: 'hebrew', rtl: true, about: 'Agrippa’s Writing of the Angels, 1533. One sign for each Hebrew letter.' },
  { id: 'river', name: 'Passing the River', of: 'hebrew', rtl: true, about: 'Printed by Abraham de Balmes in 1523, and by Agrippa in 1533. One sign for each Hebrew letter.' },
  { id: 'magi', name: 'Alphabet of the Magi', of: 'hebrew', rtl: true, about: 'Printed by Theseus Ambrosius in 1539. One sign for each Hebrew letter; Teth and Mem look alike.' },
  { id: 'enochian', name: 'Enochian', of: 'latin', rtl: true, swap: { J: 'I', V: 'U', W: 'U', K: 'C' }, about: 'From John Dee’s manuscript, 1583, read from right to left. C serves for K, and U for V and W.' },
  { id: 'plain', name: 'As typed', of: 'plain', about: 'Latin, Greek or Hebrew letters, as you write them.' },
];
export const script = (id) => SCRIPTS.find((s) => s.id === id) || (() => { throw new Error(`There is no script called "${id}". Use one of: ${SCRIPTS.map((s) => s.id).join(', ')}.`); })();

let glyphs = null;
/** Load the letter shapes. Needed before spelling a ring; the sigils themselves do not use them. */
export async function loadScripts() { glyphs = glyphs || (await import('./glyphs.js')).GLYPHS; return glyphs; }
export const glyph = (id, char) => glyphs?.[id]?.[char];

const POWER = (c) => ({ ו: 'V', י: 'Y', ע: 'O', ח: 'CH', צ: 'TZ', ש: 'SH', ת: 'TH' }[c] || BY_CHAR[c].power[0]);
const toLatin = (he) => (NAMES.find((n) => n.he === he)?.names[0] ?? [...he].map((c) => (c === ' ' ? ' ' : POWER(foldFinals(c)))).join(''));
const CROSS = 'M-130 -130Q-60 -300 -210 -460L210 -460Q60 -300 130 -130Q300 -60 460 -210L460 210Q300 60 130 130Q60 300 210 460L-210 460Q-60 300 -130 130Q-300 60 -460 210L-460 -210Q-300 -60 -130 -130Z';
const DOT = 'M-95 0Q-95 -95 0 -95Q95 -95 95 0Q95 95 0 95Q-95 95 -95 0Z';

/**
 * Spell words for a ring. Names apart by a comma or + are set apart by a dot or a small cross.
 * Returns { script, text, words: [[{ char, width, d }]], between: ['dot' | 'cross'], lost: [characters with no letter in the script] }.
 */
export function spellRing(text, scriptId = 'hebrew') {
  const s = script(scriptId);
  if (!glyphs) throw new Error('Call loadScripts() before spelling a ring.');
  const out = { script: s.id, rtl: !!s.rtl, text: '', words: [], between: [], lost: [], translation: [] }, said = [];
  for (const [, phrase, mark] of text.matchAll(/([^,+·✠]*)([,+·✠]|$)/g)) {
    const p = phrase.trim();
    if (p) {
      let w = p;
      if (s.of === 'hebrew') { const tr = toHebrew(p); w = tr.hebrew; out.translation.push(tr); } else if (s.of === 'latin' && isHebrew(p)) w = toLatin(cleanHebrew(p));
      if (s.of !== 'hebrew') w = w.normalize('NFD').replace(/[̀-֑ͯ-ׇ]/g, '').toUpperCase().replace(/Œ/g, 'OE').replace(/Æ/g, 'AE').replace(/ς/g, 'Σ');
      else if (s.id !== 'hebrew') w = foldFinals(w);
      said.push(w);
      for (const bit of w.split(/[\s-]+/).filter(Boolean)) {
        const letters = [];
        for (const c of bit) {
          const g = glyph(s.id, s.swap?.[c] || c) || (s.id === 'plain' && glyph('hebrew', c));
          if (g) letters.push({ char: c, width: g[0], d: g[1] }); else if (/[\p{L}\p{N}]/u.test(c)) out.lost.push(c);
        }
        if (letters.length) { out.words.push(letters); out.between.push('gap'); }
      }
      if (isHebrew(w)) out.rtl = true;
    }
    if (out.between.length) out.between[out.between.length - 1] = mark === '+' || mark === '✠' ? 'cross' : mark ? 'dot' : out.between.at(-1);
  }
  // between words of one name, nothing but room; where the ring closes on itself, a dot, unless it says one word
  if (out.words.length > 1 && out.between.at(-1) === 'gap') out.between[out.between.length - 1] = 'dot';
  out.text = said.join(', ');
  return out;
}

export const RING = { inner: 0.705, outer: 0.96, letter: 0.148, sigil: 0.625 };
/**
 * Set a spelled ring on a circle of radius 1. Returns [{ d, at: [x, y], turn, scale }]: draw `d` scaled, turned by `turn` degrees
 * (clockwise) and moved to `at`. Letters stand upright at the top, and run clockwise, or the other way for scripts read from the right.
 */
export function setRing(spelled) {
  const r = (RING.inner + RING.outer) / 2, way = spelled.rtl ? -1 : 1, items = [];
  if (!spelled.words.length) return [];
  const put = (item, angle, scale) => { const a = (way * angle * Math.PI) / 180; return { d: item.d, at: [Math.sin(a) * r, -Math.cos(a) * r], turn: way * angle, scale }; };
  if (spelled.words.length === 1 && spelled.words[0].length <= 12 && spelled.between[0] === 'gap') { // one short name: its letters evenly round the circle
    const w = spelled.words[0], k = Math.min(RING.letter / 1000, (2 * Math.PI * r) / (w.reduce((a, g) => a + g.width + 260, 0)));
    return w.map((g, i) => put(g, (360 * i) / w.length, k));
  }
  spelled.words.forEach((w, i) => {
    items.push(...w.map((g) => ({ ...g, room: g.width + 230 })));
    const b = spelled.between[i];
    items.push(b === 'gap' ? { width: 0, room: 520 } : { width: 0, d: b === 'cross' ? CROSS : DOT, room: b === 'cross' ? 1500 : 900 });
  });
  const total = items.reduce((a, g) => a + g.room, 0), full = (2 * Math.PI * r) / (RING.letter / 1000), k = (RING.letter / 1000) * Math.min(1, full / total), spare = Math.max(0, full - total) / items.length;
  const turn = 360 / Math.max(total, full), first = items[0].room / 2, out = [];
  let x = -first - spare / 2;
  for (const g of items) { const w = g.room + spare; if (g.d) out.push(put(g, (x + w / 2) * turn, k)); x += w; }
  return out;
}
/** How a ring's words are best shown: how many full turns a long text would need at full size. Above 1 the letters shrink. */
export const crowded = (spelled) => spelled.words.flat().reduce((a, g) => a + g.width + 230, 0) / ((Math.PI * (RING.inner + RING.outer)) / (RING.letter / 1000));
