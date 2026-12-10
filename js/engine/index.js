// Sigilwright's programming interface. Nothing here touches a page, so it runs the same in a browser and in Node.
//
//   import { loadLexicon, makeSigil, readSigil, toSVG, TEMPLATES } from 'sigilwright';
//   await loadLexicon();
//   const s = makeSigil('rose-hebrew', 'Michael');   // s.hebrew, s.translation, s.finished, s.onTemplate
//   toSVG(s.finished, { color: '#c00' });
//   await loadScripts(); toSVG(s.finished, { ring: 'ADNI', ringScript: 'theban' });
//   readSigil('rose-hebrew', s.words).exact[0];      // { word: 'Michael', meaning: ... }
import { template, TEMPLATES, WORKED } from './templates.js';
import { finish, fromPrint, trace } from './sigil.js';
import { PRINTED } from './printed.js';
import { DISCLAIMER, nameKey, NAME_INDEX, getLexicon, setLexicon, toHebrew, nearNames, NAMES, SOUNDS_LIKE } from './hebrew.js';
import { checkPlaces, englishName, placesOf, readSigil, skipRepeats } from './read.js';
import { cleanHebrew, gematria, isHebrew, LETTERS } from './letters.js';
import { ringScale, scaled, toSVG, strokePaths } from './svg.js';
import { crowded, glyph, loadScripts, RING, script, SCRIPTS, setRing, spellRing } from './ring.js';
import { ANGELS } from './angels.js';

/** Load the English-Hebrew dictionary (about a megabyte). Without it, only sourced names and spelling by sound work. */
export async function loadLexicon() {
  if (!getLexicon()) setLexicon((await import('./lexicon.js')).default);
  return getLexicon();
}

/**
 * Make a sigil from text, or from places already chosen.
 * makeSigil(template, 'protection')                        text: English or Hebrew
 * makeSigil(template, 'protection', { hebrew: 'הגנה' })     text, with the Hebrew chosen by the caller
 * makeSigil(template, null, { words: [['mem', 'yod']] })   places, as traced by hand
 * makeSigil('rose-english', 'harmony', { repeats: true })  draw letters already on the line again, instead of skipping them
 */
export function makeSigil(templateId, text, { hebrew, words, ends, repeats = false } = {}) {
  const t = template(templateId), out = { template: t.id, text: text || '' };
  let name = null;
  if (words) { out.words = words.filter((w) => w.length); checkPlaces(t, out.words); }
  else if (t.script === 'hebrew') {
    out.translation = toHebrew(text);
    out.hebrew = (hebrew && cleanHebrew(hebrew)) || out.translation.hebrew;
    out.value = gematria(out.hebrew);
    name = NAMES.find((n) => n.he === out.hebrew) || null;
    out.spelled = out.hebrew.split(' ').filter(Boolean).map((w) => t.spell(w));
    out.words = out.spelled.map((w) => w.map((x) => x.place));
  } else {
    if (isHebrew(text)) throw new Error('This Rose is lettered in English. Use the Hebrew Rose or a square for Hebrew.');
    name = NAME_INDEX.get(nameKey(text)) || null;
    const list = nameKey(englishName(name, text)).replace(/'/g, '').split(' ').filter(Boolean);
    out.spelled = list.map((w) => t.spell(w));
    const full = list.map((w) => placesOf(t, w)).filter((w) => w.length), short = skipRepeats(full), worked = list.length === 1 && WORKED[list[0]];
    out.repeated = full.flat().length !== short.flat().length;
    out.words = repeats ? full : short;
    if (worked) { out.words = [worked.path]; out.worked = worked.source; out.spelled = [worked.letters.map((x, i) => ({ text: x, place: worked.path[i] }))]; out.repeated = false; }
    if (name) out.name = name;
  }
  // a name whose sigil the Golden Dawn prints ends as it is printed (square sigils, pp. 498-502); otherwise a bar
  out.ends = ends || (name && name.ends && name.ends[t.id]) || 'T';
  // and a name the Golden Dawn prints a sigil for is drawn as printed, where that differs from the written rule
  const print = out.hebrew && PRINTED[`${t.id}:${out.hebrew}`];
  if (print) { out.words = print.words; out.printed = true; }
  out.onTemplate = print ? fromPrint(t, print) : trace(t, out.words, { ends: out.ends });
  out.finished = finish(t, out.words, { ends: out.ends, print });
  return out;
}

export { TEMPLATES, template, trace, finish, readSigil, toHebrew, nearNames, nameKey, NAMES, englishName, toSVG, strokePaths, ringScale, scaled, ANGELS, script, SCRIPTS, loadScripts, spellRing, setRing, crowded, glyph, RING, gematria, LETTERS, SOUNDS_LIKE, DISCLAIMER, isHebrew };

/** The ready-made sigils that go with a text on a template: [{ ...angel, set, setName, why }]. */
export function readyFor(hebrew, text = '') {
  const k = nameKey(text);
  return ANGELS.flatMap((s) => s.angels.filter((a) => (hebrew ? a.he === hebrew : nameKey(a.name) === k || NAME_INDEX.get(k)?.he === a.he)).map((a) => ({ ...a, set: s.id, setName: s.name, why: s.why })));
}
