// The Hebrew alphabet as the Golden Dawn prints it (Regardie, The Golden Dawn, p. 52): power, value, name, meaning.
// Attributions: Liber 777, cols. II, VI and XIV.
const row = (id, char, final, power, value, finalValue, name, meaning, attribution, kind) =>
  ({ id, char, final, power, value, finalValue, name, meaning, attribution, kind });

export const LETTERS = [
  row('aleph', 'א', null, 'A', 1, null, 'Aleph', 'Ox', 'Air', 'element'),
  row('beth', 'ב', null, 'B, V', 2, null, 'Beth', 'House', 'Mercury', 'planet'),
  row('gimel', 'ג', null, 'G, Gh', 3, null, 'Gimel', 'Camel', 'Moon', 'planet'),
  row('daleth', 'ד', null, 'D, Dh', 4, null, 'Daleth', 'Door', 'Venus', 'planet'),
  row('heh', 'ה', null, 'H', 5, null, 'Heh', 'Window', 'Aries', 'sign'),
  row('vau', 'ו', null, 'O, U, V', 6, null, 'Vau', 'Pin or Hook', 'Taurus', 'sign'),
  row('zayin', 'ז', null, 'Z', 7, null, 'Zayin', 'Sword or Armour', 'Gemini', 'sign'),
  row('cheth', 'ח', null, 'Ch', 8, null, 'Cheth', 'Fence, Enclosure', 'Cancer', 'sign'),
  row('teth', 'ט', null, 'T', 9, null, 'Teth', 'Snake', 'Leo', 'sign'),
  row('yod', 'י', null, 'I, Y', 10, null, 'Yod', 'Hand', 'Virgo', 'sign'),
  row('kaph', 'כ', 'ך', 'K, Kh', 20, 500, 'Kaph', 'Fist', 'Jupiter', 'planet'),
  row('lamed', 'ל', null, 'L', 30, null, 'Lamed', 'Ox Goad', 'Libra', 'sign'),
  row('mem', 'מ', 'ם', 'M', 40, 600, 'Mem', 'Water', 'Water', 'element'),
  row('nun', 'נ', 'ן', 'N', 50, 700, 'Nun', 'Fish', 'Scorpio', 'sign'),
  row('samekh', 'ס', null, 'S', 60, null, 'Samekh', 'Prop', 'Sagittarius', 'sign'),
  row('ayin', 'ע', null, 'Aa, Ngh', 70, null, 'Ayin', 'Eye', 'Capricorn', 'sign'),
  row('peh', 'פ', 'ף', 'P, Ph', 80, 800, 'Peh', 'Mouth', 'Mars', 'planet'),
  row('tzaddi', 'צ', 'ץ', 'Tz', 90, 900, 'Tzaddi', 'Fish-hook', 'Aquarius', 'sign'),
  row('qoph', 'ק', null, 'Q', 100, null, 'Qoph', 'Ear, Back of head', 'Pisces', 'sign'),
  row('resh', 'ר', null, 'R', 200, null, 'Resh', 'Head', 'Sun', 'planet'),
  row('shin', 'ש', null, 'S, Sh', 300, null, 'Shin', 'Tooth', 'Fire', 'element'),
  row('tau', 'ת', null, 'T, Th', 400, null, 'Tau', 'Cross', 'Saturn', 'planet'),
];

export const BY_ID = Object.fromEntries(LETTERS.map((l) => [l.id, l]));
export const BY_CHAR = {};
for (const l of LETTERS) { BY_CHAR[l.char] = l; if (l.final) BY_CHAR[l.final] = l; }

const MARKS = /[֑-ֽֿ-ׇ‎‏]/g;
export const isHebrew = (s) => /[א-ת]/.test(s);

/** Hebrew letters only: no vowel points, maqaf and punctuation as spaces or nothing. */
export const cleanHebrew = (s) =>
  s.normalize('NFC').replace(MARKS, '').replace(/[-־]/g, ' ').replace(/[^א-ת ]/g, '').replace(/ +/g, ' ').trim();

/** One spelling for comparing words: final forms written as their ordinary letters. */
export const foldFinals = (s) => [...s].map((c) => (BY_CHAR[c] ? BY_CHAR[c].char : c)).join('');

/** Letter ids to a written word, with a final form at the end. */
export function write(ids) {
  return ids.map((id, i) => {
    const l = BY_ID[id];
    return i === ids.length - 1 && ids.length > 1 && l.final ? l.final : l.char;
  }).join('');
}

/** Value of one written character. `finals: true` gives final forms their own large value (as the squares use). */
export const charValue = (c, finals = false) => {
  const l = BY_CHAR[c];
  return finals && c === l.final ? l.finalValue : l.value;
};
/** Gematria of a word, final forms counted as ordinary letters. */
export const gematria = (word) => [...cleanHebrew(word)].reduce((n, c) => n + (c === ' ' ? 0 : charValue(c)), 0);
