// Read a sigil back: from the places someone traced to the words that make exactly that path.
import { BY_ID, charValue, gematria, write } from './letters.js';
import { NAMES, getLexicon, nameKey } from './hebrew.js';
import { template, WORKED } from './templates.js';
import { PRINTED } from './printed.js';
import { distance } from './distance.js';

const indexes = new Map();
const collapse = (ids) => ids.filter((p, i) => p !== ids[i - 1]);
const sig = (t, words) => words.map((w) => (t.script === 'english' ? collapse(w) : w).join('>')).join('|');
export const placesOf = (t, word) => { const ids = t.spell(word).map((x) => x.place); return t.script === 'english' ? collapse(ids) : ids; };
/** In English, a petal already on the line is usually left out: going back to it adds nothing to see (Fundamental Magick, pp. 157-158). */
export const skipRepeats = (words) => words.map((ids) => ids.filter((p, i) => ids.indexOf(p) === i));

/** On an English Rose, Ch in a Hebrew name written with Kaph goes to the K petal, as Fundamental Magick draws Michael (p. 161). */
export function englishName(n, text) { return n && /כ|ך/.test(n.he) && !/ח/.test(n.he) ? text.replace(/ch/gi, 'k') : text; }

/** Throws a plain message for a place the template does not have. */
export function checkPlaces(t, words) {
  for (const id of words.flat()) if (!t.places.some((p) => p.id === id)) throw new Error(`${t.name} has no place "${id}".`);
}

function index(t) {
  const lex = getLexicon(), id = `${t.id}:${lex ? lex.size : 0}`;
  if (indexes.has(id)) return indexes.get(id);
  const m = new Map(), words = [];
  const put = (path, entry) => {
    const k = sig(t, path);
    if (!k) return;
    const list = m.get(k);
    if (!list) { m.set(k, [entry]); words.push({ path, entry }); } else if (!list.some((e) => e.word === entry.word && e.meaning === entry.meaning)) list.push(entry);
  };
  if (t.script === 'english') {
    const both = (path, entry) => { put(skipRepeats(path), entry); put(path, entry); };
    for (const [w, x] of Object.entries(WORKED)) put([x.path], { word: w, meaning: '', source: x.source, sourced: true });
    for (const n of NAMES) for (const x of n.names) {
      both(nameKey(englishName(n, x)).split(' ').map((w) => placesOf(t, w)), { word: x, hebrew: n.he, meaning: n.gloss, source: n.source, sourced: true });
    }
    if (lex) for (const w of lex.keys()) both(w.split(' ').map((x) => placesOf(t, x.replace(/[^a-z]/g, ''))), { word: w, meaning: '', sourced: false });
  } else {
    for (const n of NAMES) put(n.he.split(' ').map((w) => placesOf(t, w)), { word: n.names[0], hebrew: n.he, meaning: n.gloss, source: n.source, sourced: true });
    for (const n of NAMES) if (PRINTED[`${t.id}:${n.he}`]) put(PRINTED[`${t.id}:${n.he}`].words, { word: n.names[0], hebrew: n.he, meaning: n.gloss, source: n.source, sourced: true });
    if (lex) for (const [w, hits] of lex) hits.forEach(([he, sense], i) => { if (i < 4) put(he.split(/[ -]/).map((x) => placesOf(t, x.replace(/[^א-ת]/g, ''))), { word: w, hebrew: he, meaning: sense, source: 'Wiktionary', sourced: false }); });
  }
  const out = { m, words };
  indexes.set(id, out);
  return out;
}

/**
 * words: list of lists of place ids. Returns:
 *   exact     words whose sigil is this very path, sourced names first
 *   near      the closest known words when nothing matches exactly (one or two places different)
 *   letters   each place with the letters it can stand for and their printed meanings
 *   hebrew, value   on the Golden Dawn Rose, the word the path spells and its number
 *   sameValue other sourced names of that number
 */
export function readSigil(templateId, words) {
  const t = template(templateId), path = words.filter((w) => w.length), { m, words: all } = index(t);
  checkPlaces(t, path);
  const rank = (a, b) => b.sourced - a.sourced;
  const exact = [...(m.get(sig(t, path)) || [])].sort(rank);
  const flat = path.flat();
  let near = [];
  if (!exact.length && flat.length > 1) {
    const max = flat.length > 4 ? 2 : 1;
    near = all.filter((w) => w.path.length === path.length).map((w) => ({ ...w.entry, off: distance(flat, w.path.flat(), max) }))
      .filter((w) => w.off <= max).sort((a, b) => a.off - b.off || rank(a, b)).slice(0, 5);
  }
  const letters = path.map((w) => w.map((id) => {
    const p = t.places.find((x) => x.id === id);
    const ids = t.kind === 'square' ? p.letters : t.script === 'hebrew' ? [id] : [];
    return { place: id, label: p.label, letters: ids.map((l) => BY_ID[l]) };
  }));
  const out = { template: t.id, exact, near, letters };
  if (t.id === 'rose-hebrew') {
    out.hebrew = path.map(write).join(' ');
    out.value = gematria(out.hebrew);
    out.sameValue = NAMES.filter((n) => gematria(n.he) === out.value && n.he !== out.hebrew).map((n) => ({ word: n.names[0], hebrew: n.he, meaning: n.gloss })).slice(0, 6);
  }
  return out;
}
export { charValue };
