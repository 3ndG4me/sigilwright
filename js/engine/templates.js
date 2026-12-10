// The templates. Each knows its places (petals or cells), how written letters reach them, and its marks.
// Unit space: the template's outer edge is at distance 1 from the centre [0, 0]; y grows downwards.
import { LETTERS, BY_CHAR, charValue, write } from './letters.js';
import { polar } from './geometry.js';

const ringOf = (list, ring, start, step) => list.map((x, k) => ({ x, ring, angle: start + step * k, span: Math.abs(step) }));
function rose({ rings, outer, middle, inner, idOf, labelOf }) {
  return [...outer, ...middle, ...inner].map(({ x, ring, angle, span }) => {
    const [r0, r1] = rings[ring];
    return { id: idOf(x), label: labelOf(x), ring, angle, span, r0, r1, at: polar((r0 + r1) / 2, angle) };
  });
}

// ---- The Golden Dawn Rose: Regardie, Diagram 20, p. 313; petals in the King scale (p. 99), letters in the complement (p. 479)
const heb = Object.fromEntries(LETTERS.map((l) => [l.id, l]));
const gdPlaces = rose({
  rings: { outer: [0.78, 1], middle: [0.51, 0.78], inner: [0.28, 0.51] },
  outer: ringOf(['heh', 'vau', 'zayin', 'cheth', 'teth', 'yod', 'lamed', 'nun', 'samekh', 'ayin', 'tzaddi', 'qoph'], 'outer', -90, -30),
  middle: ringOf(['daleth', 'beth', 'resh', 'peh', 'tau', 'kaph', 'gimel'], 'middle', 90, 360 / 7),
  inner: ringOf(['aleph', 'shin', 'mem'], 'inner', -90, 120),
  idOf: (x) => x, labelOf: (x) => heb[x].char,
});
const PETAL = {
  aleph: ['#fff7a8', '#9a4dff'], beth: ['#ffd21f', '#9a4dff'], gimel: ['#2a5cff', '#ff8c1a'], daleth: ['#00b36b', '#e3261f'],
  heh: ['#ff2a1a', '#22b04b'], vau: ['#ff5a1f', '#16b394'], zayin: ['#ff8c1a', '#2a5cff'], cheth: ['#ffbf00', '#5638c8'],
  teth: ['#d4e830', '#c71585'], yod: ['#a6d932', '#dc143c'], kaph: ['#9a4dff', '#d8c14a'], lamed: ['#00b36b', '#e3261f'],
  mem: ['#1838c8', '#ff8c1a'], nun: ['#109fb8', '#ff5a1f'], samekh: ['#2a5cff', '#ff8c1a'], ayin: ['#5638c8', '#e09a00'],
  peh: ['#ff2a1a', '#22b04b'], tzaddi: ['#9a4dff', '#d8c14a'], qoph: ['#dc143c', '#a6d932'], resh: ['#ff8c1a', '#2a5cff'],
  shin: ['#ff4d12', '#109fb8'], tau: ['#5638c8', '#e09a00'],
};
for (const p of gdPlaces) [p.fill, p.ink] = PETAL[p.id];

// ---- The two English Roses
const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const english = (rings, outer, middle, middleStart, inner) => rose({
  rings, outer: ringOf(outer, 'outer', -90, 30), middle: ringOf(middle, 'middle', middleStart, 360 / 7),
  inner: ringOf(inner, 'inner', -90, 120), idOf: slug, labelOf: (x) => x,
});
// Erdmann, Fundamental Magick, Figure 14, p. 170
const fmPlaces = english({ outer: [247 / 340, 1], middle: [160 / 340, 247 / 340], inner: [93 / 340, 160 / 340] },
  ['H', 'K, Q', 'Tz', 'A, O', 'S', 'N', 'L', 'Y, I, J', 'T', 'Ch', 'Z', 'V, O, U'],
  ['K, Kh', 'T, Th', 'G, Gh', 'D, Dh', 'B, V', 'R, Rh', 'P, Ph, F'], -90 + 360 / 14, ['A, E', 'S, Sh', 'M']);
// Echols and Davis, Ritual: An Essential Grimoire, template in Part 5 (PDF p. 167)
const edPlaces = english({ outer: [0.72, 1], middle: [0.47, 0.72], inner: [0.24, 0.47] },
  ['H', 'K, Q', 'TZ', 'A, O', 'S', 'N', 'L', 'Y, I', 'T', 'CH', 'Z', 'V, O, U'],
  ['D DH', 'B, V', 'R RH', 'PH P F', 'KH K', 'TH', 'G GH'], 90, ['A, (E)', 'S SH', 'M']);

// How an English word reaches the petals. Where a letter is on two petals, the choice follows the books' own worked
// examples (Michael: M, I, K, A/E, L; and M, A, G, I, CH, K in Ritual) and the Golden Dawn's letter powers (p. 52).
// A letter with no petal goes by its sound, as Ritual says (step 5).
function englishSpeller(places, { c }) {
  const inRing = (s, ring) => places.find((p) => p.ring === ring && p.label.toUpperCase().match(/[A-Z]+/g).includes(s)).id;
  const one = {
    A: inRing('A', 'inner'), E: inRing('E', 'inner'), B: inRing('B', 'middle'), D: inRing('D', 'middle'), F: inRing('F', 'middle'),
    G: inRing('G', 'middle'), H: inRing('H', 'outer'), I: inRing('I', 'outer'), J: inRing('I', 'outer'), Y: inRing('Y', 'outer'),
    K: inRing('K', 'middle'), L: inRing('L', 'outer'), M: inRing('M', 'inner'), N: inRing('N', 'outer'), O: inRing('O', 'outer'),
    P: inRing('P', 'middle'), Q: inRing('Q', 'outer'), R: inRing('R', 'middle'), S: inRing('S', 'outer'), T: inRing('T', 'outer'),
    U: inRing('U', 'outer'), V: inRing('V', 'outer'), W: inRing('V', 'outer'), Z: inRing('Z', 'outer'),
  };
  one.O = one.U = one.V = one.W = places.find((p) => /V, O, U/.test(p.label)).id;
  const two = {
    CH: inRing('CH', 'outer'), TZ: inRing('TZ', 'outer'), TS: inRing('TZ', 'outer'), SH: inRing('SH', 'inner'), TH: inRing('TH', 'middle'),
    KH: inRing('KH', 'middle'), GH: one.G, PH: one.P, DH: one.D, RH: one.R, CK: one.K, QU: one.Q,
  };
  return (word) => {
    const s = word.toUpperCase(), out = [];
    for (let i = 0; i < s.length;) {
      const pair = s.slice(i, i + 2);
      if (two[pair] && !(pair === 'CK' && c === 'petal')) { out.push({ text: pair, place: two[pair] }); i += 2; continue; }
      const ch = s[i];
      if (ch === 'C') out.push({ text: ch, place: c === 'petal' ? two.CH : /[EIY]/.test(s[i + 1] || '') ? one.S : one.K, bySound: c !== 'petal' });
      else if (ch === 'X') out.push({ text: ch, place: one.K, bySound: true }, { text: '', place: one.S, bySound: true });
      else if (one[ch]) out.push({ text: ch, place: one[ch], bySound: ch === 'W' || (ch === 'J' && !places.some((p) => /J/.test(p.label))) });
      i += 1;
    }
    return out;
  };
}

// ---- The seven planetary squares: Regardie, pp. 498-502
const SQUARES = {
  saturn: [[4, 9, 2], [3, 5, 7], [8, 1, 6]],
  jupiter: [[4, 14, 15, 1], [9, 7, 6, 12], [5, 11, 10, 8], [16, 2, 3, 13]],
  mars: [[11, 24, 7, 20, 3], [4, 12, 25, 8, 16], [17, 5, 13, 21, 9], [10, 18, 1, 14, 22], [23, 6, 19, 2, 15]],
  sun: [[6, 32, 3, 34, 35, 1], [7, 11, 27, 28, 8, 30], [19, 14, 16, 15, 23, 24], [18, 20, 22, 21, 17, 13], [25, 29, 10, 9, 26, 12], [36, 5, 33, 4, 2, 31]],
  venus: [[22, 47, 16, 41, 10, 35, 4], [5, 23, 48, 17, 42, 11, 29], [30, 6, 24, 49, 18, 36, 12], [13, 31, 7, 25, 43, 19, 37], [38, 14, 32, 1, 26, 44, 20], [21, 39, 8, 33, 2, 27, 45], [46, 15, 40, 9, 34, 3, 28]],
  mercury: [[8, 58, 59, 5, 4, 62, 63, 1], [49, 15, 14, 52, 53, 11, 10, 56], [41, 23, 22, 44, 45, 19, 18, 48], [32, 34, 35, 29, 28, 38, 39, 25], [40, 26, 27, 37, 36, 30, 31, 33], [17, 47, 46, 20, 21, 43, 42, 24], [9, 55, 54, 12, 13, 51, 50, 16], [64, 2, 3, 61, 60, 6, 7, 57]],
  moon: [[37, 78, 29, 70, 21, 62, 13, 54, 5], [6, 38, 79, 30, 71, 22, 63, 14, 46], [47, 7, 39, 80, 31, 72, 23, 55, 15], [16, 48, 8, 40, 81, 32, 64, 24, 56], [57, 17, 49, 9, 41, 73, 33, 65, 25], [26, 58, 18, 50, 1, 42, 74, 34, 66], [67, 27, 59, 10, 51, 2, 43, 75, 35], [36, 68, 19, 60, 11, 52, 3, 44, 76], [77, 28, 69, 20, 61, 12, 53, 4, 45]],
};
/** Aiq Bkr, the Qabalah of Nine Chambers (p. 497): a number too large for the square drops to its tens or units. */
export function reduce(v, cells) { while (v > cells) v = Math.floor(v / 10); return v; }

function square(planet, name, color) {
  const rows = SQUARES[planet], n = rows.length, c = 2 / n;
  const places = rows.flatMap((row, r) => row.map((v, k) => ({ id: v, label: String(v), row: r, col: k, size: c, at: [(k + 0.5) * c - 1, (r + 0.5) * c - 1] })));
  for (const p of places) p.letters = LETTERS.filter((l) => reduce(l.value, n * n) === p.id || (l.final && reduce(l.finalValue, n * n) === p.id)).map((l) => l.id);
  return {
    id: `square-${planet}`, kind: 'square', planet, name: `Square of ${name}`, script: 'hebrew', n, color, places,
    source: 'Regardie, The Golden Dawn, pp. 497–502',
    spell: (word) => [...word].map((ch) => ({ text: ch, letter: BY_CHAR[ch].id, value: charValue(ch, true), place: reduce(charValue(ch, true), n * n) })),
  };
}

const spellHebrew = (word) => [...word].map((ch) => ({ text: ch, letter: BY_CHAR[ch].id, place: BY_CHAR[ch].id }));

export const TEMPLATES = [
  { id: 'golden-dawn-rose', kind: 'rose', name: 'Golden Dawn Rose', script: 'hebrew', rules: 'golden-dawn', places: gdPlaces, centre: 0.28,
    color: '#ffcf33', source: 'Regardie, The Golden Dawn, Diagram 20, p. 313; pp. 482–485', spell: spellHebrew },
  { id: 'fundamental-magick-rose', kind: 'rose', name: 'Fundamental Magick Rose', script: 'english', rules: 'plain', omitRepeats: true, places: fmPlaces, centre: 93 / 340,
    color: '#ff4a3d', source: 'Erdmann, Fundamental Magick, pp. 157–170', spell: englishSpeller(fmPlaces, { c: 'sound' }) },
  { id: 'ritual-rose', kind: 'rose', name: 'Ritual Rose', script: 'english', rules: 'plain', places: edPlaces, centre: 0.24,
    color: '#111111', source: 'Echols and Davis, Ritual: An Essential Grimoire, Part 5', spell: englishSpeller(edPlaces, { c: 'petal' }) },
  square('saturn', 'Saturn', '#1b1a17'), square('jupiter', 'Jupiter', '#9a4dff'), square('mars', 'Mars', '#e3261f'), square('sun', 'the Sun', '#ff8c1a'),
  square('venus', 'Venus', '#00b36b'), square('mercury', 'Mercury', '#ffd21f'), square('moon', 'the Moon', '#2a5cff'),
];
export const template = (id) => {
  const t = TEMPLATES.find((x) => x.id === id || x.planet === id);
  if (!t) throw new Error(`No template "${id}". Templates: ${TEMPLATES.map((x) => x.id).join(', ')}`);
  return t;
};
export { write };
