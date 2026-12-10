// English to Hebrew, in a fixed order of trust:
//   sourced     the Hebrew is printed in a source for this name or idea (names.js): always the same answer
//   dictionary  the best match in Wiktionary's English-Hebrew tables, with the other matches kept
//   sound       no match: spelled by the Golden Dawn's letter powers (Regardie, p. 52)
import { NAMES } from './names.js';
import { BY_ID, cleanHebrew, isHebrew, write } from './letters.js';
import { distance } from './distance.js';

const key = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘]/g, "'").replace(/[^a-z' ]+/g, ' ').replace(/ +/g, ' ').trim();
const byName = new Map(), byMeaning = new Map();
for (const n of NAMES) {
  for (const x of n.names) if (!byName.has(key(x))) byName.set(key(x), n);
  for (const x of n.means || []) if (!byMeaning.has(x)) byMeaning.set(x, n);
}

let lexicon = null; // { word: [[hebrew, sense, translit], ...] }, best first
export const setLexicon = (data) => { lexicon = new Map(Object.entries(data)); };
export const getLexicon = () => lexicon;

const DROPPED = new Set('a an the of my your our his her their its i me we you is am are be to and for in on with by at from that this'.split(' '));

const TWO = { ch: 'cheth', tz: 'tzaddi', ts: 'tzaddi', sh: 'shin', th: 'tau', kh: 'kaph', gh: 'gimel', ph: 'peh', dh: 'daleth', rh: 'resh', ck: 'kaph', qu: 'qoph' };
const ONE = { a: 'aleph', b: 'beth', d: 'daleth', f: 'peh', g: 'gimel', h: 'heh', i: 'yod', j: 'yod', k: 'kaph', l: 'lamed', m: 'mem', n: 'nun', o: 'vau', p: 'peh', q: 'qoph', r: 'resh', s: 'samekh', t: 'teth', u: 'vau', v: 'vau', w: 'vau', y: 'yod', z: 'zayin' };
/** Letters that could equally stand for the same sound. */
export const SOUNDS_LIKE = { teth: ['tau'], tau: ['teth'], kaph: ['qoph', 'cheth'], qoph: ['kaph'], cheth: ['kaph', 'heh'], samekh: ['shin'], shin: ['samekh'], vau: ['beth'], beth: ['vau'], heh: ['cheth'], aleph: ['ayin'], ayin: ['aleph'], yod: ['gimel'] };

/** Spell a word by sound. E is written only when it opens the word, because the table has no letter for it. */
export function bySound(word) {
  const s = key(word).replace(/[^a-z]/g, ''), ids = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i], two = TWO[s.slice(i, i + 2)];
    if (two) { ids.push(two); i++; } else if (c === s[i - 1] && !'aeiou'.includes(c)) continue;
    else if (c === 'e') { if (i === 0) ids.push('aleph'); } else if (c === 'c') ids.push(/[eiy]/.test(s[i + 1] || '') ? 'samekh' : 'kaph');
    else if (c === 'x') ids.push('kaph', 'samekh');
    else ids.push(ONE[c]);
  }
  return write(ids.length ? ids : ['aleph']);
}

const asOption = (n) => ({ hebrew: n.he, meaning: `${n.names[0]}: ${n.gloss}`, source: n.source });
const sourced = (n, input) => {
  const k = key(input), twins = NAMES.filter((x) => x !== n && x.names.some((y) => key(y) === k)); // one English name, two Hebrew ones
  return { input, hebrew: n.he, method: 'sourced', meaning: n.gloss, source: n.source, name: n, ...(twins.length ? { options: twins.map(asOption) } : {}) };
};

/** The sourced names closest in spelling to a text that is not one of them: "Micheal" gives Michael. */
export function nearNames(text) {
  const k = key(text), max = k.length > 12 ? 3 : k.length > 5 ? 2 : 1, out = [];
  if (k.length < 4) return out;
  for (const n of NAMES) for (const x of n.names) { const off = distance(k, key(x), max); if (off && off <= max) out.push({ name: x, hebrew: n.he, meaning: n.gloss, off }); }
  return out.sort((a, b) => a.off - b.off).filter((x, i, all) => all.findIndex((y) => y.hebrew === x.hebrew) === i).slice(0, 4);
}
function stems(w) {
  const out = [];
  for (const [end, adds] of [['ies', ['y']], ['ing', ['', 'e']], ['ied', ['y']], ['ed', ['', 'e']], ['es', ['', 'e']], ['s', ['']], ['ness', ['']], ['ful', ['']], ['ly', ['']]]) {
    if (w.endsWith(end) && w.length - end.length > 2) {
      const base = w.slice(0, -end.length);
      for (const a of adds) out.push(base + a);
      if (/([b-df-hj-np-tv-z])\1$/.test(base)) out.push(base.slice(0, -1));
    }
  }
  return out;
}
function lookUp(w) {
  const name = byName.get(w) || byMeaning.get(w);
  if (name) return { name };
  for (const k of [w, ...stems(w)]) {
    if (k !== w && byMeaning.has(k)) return { name: byMeaning.get(k), from: k };
    const hit = lexicon && lexicon.get(k);
    if (hit) return { hit, from: k === w ? undefined : k };
  }
  return null;
}
function one(w) {
  const r = lookUp(w);
  if (r && r.name) {
    const out = { ...sourced(r.name, w), ...(r.from ? { from: r.from } : {}) };
    const more = lexicon && lexicon.get(r.from || w);
    if (more) out.options = [...(out.options || []), ...more.filter((o) => o[0] !== out.hebrew).map(([hebrew, meaning, sound]) => ({ hebrew, meaning, sound, source: 'Wiktionary' }))];
    return out;
  }
  if (r) {
    const options = r.hit.map(([hebrew, meaning, sound, source = 'Wiktionary']) => ({ hebrew, meaning, sound, source }));
    return { input: w, ...options[0], method: 'dictionary', from: r.from, options: options.slice(1) };
  }
  return { input: w, hebrew: bySound(w), method: 'sound', meaning: 'spelled by sound', source: 'letter powers: Regardie, The Golden Dawn, p. 52' };
}

/**
 * Turn what someone typed into Hebrew. Hebrew passes through untouched.
 * Returns { input, hebrew, parts: [{ input, hebrew, method, meaning, source, options? }], dropped: [word], certain }.
 * `certain` is true only when every part comes from a source or was typed in Hebrew.
 */
export function toHebrew(input) {
  const text = input.trim();
  if (!text) return { input, hebrew: '', parts: [], dropped: [], certain: true };
  if (isHebrew(text) && /[a-z]/i.test(text)) { // both scripts: the Hebrew stays as typed and the rest is translated
    const parts = text.split(/\s+/).map((w) => toHebrew(w)).filter((x) => x.hebrew), all = parts.flatMap((x) => x.parts);
    return { input, hebrew: parts.map((x) => x.hebrew).join(' '), parts: all, dropped: [], certain: all.every((p) => p.method === 'sourced' || p.method === 'typed') };
  }
  if (isHebrew(text)) {
    const he = cleanHebrew(text), known = NAMES.find((n) => n.he === he);
    return { input, hebrew: he, parts: [known ? sourced(known, text) : { input: text, hebrew: he, method: 'typed', meaning: '' }], dropped: [], certain: true };
  }
  const k = key(text), whole = lookUp(k);
  let parts, dropped = [];
  if (whole) parts = [one(k)];
  else {
    const words = k.split(' ').filter((w) => /[a-z]/.test(w));
    if (!words.length) return { input, hebrew: '', parts: [], dropped: [], certain: false };
    parts = [];
    for (let i = 0; i < words.length;) { // the longest known run of words first
      let n = Math.min(words.length - i, 6);
      while (n > 1 && !lookUp(words.slice(i, i + n).join(' '))) n--;
      const w = words.slice(i, i + n).join(' ');
      if (n === 1 && DROPPED.has(w) && words.length > 1) dropped.push(w); else parts.push(one(w));
      i += n;
    }
    if (!parts.length) { parts = words.map(one); dropped = []; }
  }
  return { input, hebrew: parts.map((p) => p.hebrew).join(' '), parts, dropped, certain: parts.every((p) => p.method === 'sourced') };
}
export const DISCLAIMER = 'English and Hebrew rarely match one to one. This is the closest word in the dictionary we use (built from Wiktionary), with the traditional spelling wherever a source gives one. Use it to create freely; for the most exact sigil, type the Hebrew yourself.';
export { NAMES, byName as NAME_INDEX, key as nameKey, BY_ID };
