// The panel beside the template: what a sigil says, and where that comes from.
import { DISCLAIMER, gematria, isHebrew, LETTERS, NAMES, nearNames, readSigil, readyFor, template } from '../engine/index.js';
import { h } from './dom.js';
import { familyOf, ROOMS, TRY } from './rooms.js';
import { dictionary } from './dictionary.js';

const BY_ID = Object.fromEntries(LETTERS.map((l) => [l.id, l]));
const he = (x, cls = '') => h('span', { lang: 'he', dir: 'rtl', class: `he ${cls}` }, x);
const section = (title, ...kids) => h('section', null, h('h3', null, title), ...kids);
const pick = (label, sub, onclick, rtl) => h('button', { class: 'pick', type: 'button', onclick }, rtl ? he(label) : h('b', null, label), sub ? h('span', null, sub) : null);
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
const trim = (x, n = 64) => (x.length > n ? `${x.slice(0, n).replace(/\s+\S*$/, '').replace(/[,;:.(]+$/, '')} …` : x);

function letterRow(l, number, place, wheel) {
  return h('li', { onpointerenter: () => wheel.hint(place, true), onpointerleave: () => wheel.hint(place, false) },
    he(l.char, 'big'), h('b', null, l.name), h('span', null, l.meaning === l.attribution ? `${l.meaning}.` : `${l.meaning}. ${l.attribution}.`), h('em', null, number));
}
const numbers = (value, self) => {
  const same = NAMES.filter((n) => gematria(n.he) === value && n.he !== self).slice(0, 5);
  return section('Number', h('p', { class: 'number' }, String(value)),
    same.length ? h('p', null, 'Shares its number with ', ...same.flatMap((n, i) => [i ? ', ' : '', n.names[0], ' ', he(n.he)]), '.') : null);
};

export function opening(t, go) {
  const f = familyOf(t.id);
  return [h('p', { class: 'lead' }, ROOMS[t.id].about), section('Begin with', h('div', { class: 'picks' }, TRY[t.id].map((w) => pick(w, null, () => go({ q: w }))))),
    section('Where it comes from', h('p', null, f.origin))];
}

/** A known angel can be finished in one step, with the Name that goes round it. */
function offers(t, he, text, go) {
  const all = he ? readyFor(he, text) : [], fit = t.kind === 'square' ? all.filter((a) => a.template === t.id) : all.filter((a) => !a.template);
  const seen = fit.filter((a, i) => fit.findIndex((b) => b.ring === a.ring) === i).slice(0, 4);
  return seen.length ? section('Finish it', h('div', { class: 'picks' }, seen.map((a) => pick(`Ring it with ${a.ring}`, a.of, () => go({ view: 'sigil', ring: a.ring, color: a.color || null, auto: true })))), h('p', { class: 'note' }, seen[0].why)) : null;
}

/** made: what makeSigil returned for typed text. go({q, he}) changes what is typed or which Hebrew is used. */
export function typed(t, made, wheel, go, st) {
  const out = [];
  if (t.script === 'hebrew') {
    const tr = made.translation, chosen = made.hebrew !== tr.hebrew, known = NAMES.find((n) => n.he === made.hebrew);
    out.push(h('p', { class: 'word', lang: 'he', dir: 'rtl' }, made.hebrew));
    if (made.printed) out.push(h('p', { class: 'note strong' }, 'Drawn as the Golden Dawn prints it.'));
    if (known) out.push(h('p', { class: 'lead' }, `${known.names[0]}. ${known.gloss}.`), h('p', { class: 'source' }, `Hebrew from ${known.source.replace(/^Hebrew: /, '')}.`));
    else if (!chosen) for (const p of tr.parts) {
      const how = { dictionary: () => [p.sound ? h('i', null, `${p.sound}. `) : null, p.meaning ? `${cap(trim(p.meaning, 90)).replace(/\.$/, '')}. ` : null, p.from ? `From “${p.from}”. ` : null],
        sound: () => [dictionary.state === 'failed' ? 'The dictionary could not be loaded, so this is spelled by sound. Reload the page to try again.' : 'Not in the dictionary, so it is spelled by sound.'], typed: () => ['As you typed it.'], sourced: () => [`${p.meaning}.`] }[p.method]();
      out.push(h('p', { class: 'lead' }, tr.parts.length > 1 ? h('b', null, `${p.input} `) : null, tr.parts.length > 1 ? he(p.hebrew) : null, tr.parts.length > 1 ? ' ' : null, ...how));
    }
    if (chosen && tr.certain && tr.parts[0]?.name !== known) out.push(h('p', { class: 'note' }, `This is Hebrew you chose. The sources write ${made.text} as `, he(tr.hebrew), '.'));
    if (known?.also) out.push(h('p', { class: 'note' }, `${known.also[1]}, prints `, he(known.also[0]), '.'));
    if (st.view === 'template') out.push(offers(t, made.hebrew, made.text, go));
    if (tr.dropped.length) out.push(h('p', { class: 'note' }, `Left out: ${tr.dropped.join(', ')}.`));
    const near = !tr.certain && !chosen ? nearNames(made.text) : [];
    if (near.length) out.push(section('Did you mean', h('div', { class: 'picks' }, near.map((n) => pick(n.name, trim(n.meaning, 44), () => go({ q: n.name }))))));
    tr.parts.forEach((p, i) => {
      const opts = [{ hebrew: p.hebrew, meaning: p.meaning }, ...(p.options || [])].filter((o, k, a) => a.findIndex((y) => y.hebrew === o.hebrew) === k);
      if (opts.length < 2) return;
      const now = made.hebrew.split(' '), from = tr.parts.slice(0, i).reduce((n, x) => n + x.hebrew.split(' ').length, 0);
      const others = opts.filter((o) => (tr.parts.length === 1 ? o.hebrew !== made.hebrew : o.hebrew !== now.slice(from, from + o.hebrew.split(' ').length).join(' ')));
      out.push(section(tr.parts.length > 1 ? `Other words for ${p.input}` : 'Other matches', h('div', { class: 'picks' }, others.map((o) => pick(o.hebrew, trim(o.meaning || '', 44), () => {
        go({ he: tr.parts.map((x, k) => (k === i ? o.hebrew : x.hebrew)).join(' ') });
      }, true)))));
    });
    if (!tr.certain && !known && !isHebrew(made.text)) out.push(h('p', { class: 'note' }, DISCLAIMER));
    out.push(section('Letters', ...made.spelled.map((w) => h('ol', { class: 'letters' }, w.map((x) => letterRow(BY_ID[x.letter], t.kind === 'square' ? (x.value === x.place ? x.value : `${x.value} → ${x.place}`) : x.value ?? BY_ID[x.letter].value, x.place, wheel))))));
    if (made.value) out.push(numbers(made.value, made.hebrew));
  } else {
    out.push(h('p', { class: 'word' }, made.text));
    if (made.name) out.push(h('p', { class: 'lead' }, `${made.name.gloss}.`), h('p', { class: 'source' }, `${made.name.names[0]}: ${made.name.source}.`));
    if (made.name && st.view === 'template') out.push(offers(t, made.name.he, made.text, go));
    if (made.worked) out.push(h('p', { class: 'note strong' }, `Drawn as its source works it through: ${made.worked}.`));
    const label = Object.fromEntries(t.places.map((p) => [p.id, p.label]));
    const rows = made.spelled.map((w) => {
      const seen = new Set();
      let prev = null;
      return h('ol', { class: 'letters petals' }, w.filter((x) => x.text).map((x) => {
        const again = seen.has(x.place), skip = x.place === prev || (again && !st.repeats);
        prev = x.place; seen.add(x.place);
        return h('li', { class: skip ? 'skip' : null, onpointerenter: () => wheel.hint(x.place, true), onpointerleave: () => wheel.hint(x.place, false) },
          h('b', null, x.text), h('span', null, skip ? 'already on the line' : `petal ${label[x.place]}${x.bySound ? ', by sound' : ''}`));
      }));
    });
    if (made.repeated) rows.push(h('div', { class: 'picks after' }, pick(st.repeats ? 'Skip repeated letters' : 'Draw repeated letters too', null, () => go({ repeats: !st.repeats }))));
    out.push(section('Letters', ...rows));
  }
  return out;
}

/** What a hand-traced line says. */
export function traced(t, words, wheel, go) {
  const path = words.filter((w) => w.length);
  if (!path.length) return [h('p', { class: 'lead' }, 'Press a petal and draw to the next. Pause or turn on each one you want; the ones you only cross are left out.'.replaceAll('petal', t.kind === 'square' ? 'number' : 'petal')),
    h('p', { class: 'note' }, 'You can also tap them one at a time. Tap the last one again to double it.')];
  const r = readSigil(t.id, path), out = [], flat = path.flat();
  if (r.exact.length) {
    const [a, ...more] = r.exact;
    out.push(h('p', { class: 'word' }, a.word), a.hebrew ? h('p', { class: 'lead' }, he(a.hebrew), ' ', a.meaning ? `${trim(a.meaning, 110)}.` : null) : null, h('p', { class: 'note' }, a.sourced ? `This is its exact line. ${a.source}.` : 'This is its exact line.'));
    if (more.length) out.push(section('The same line also says', h('div', { class: 'picks' }, more.slice(0, 8).map((x) => pick(x.word, x.hebrew ? trim(x.meaning || '', 40) : null, () => go({ q: x.word, he: x.hebrew && !x.sourced ? x.hebrew : null, mode: 'type' }))))));
  } else {
    if (r.hebrew) out.push(h('p', { class: 'word', lang: 'he', dir: 'rtl' }, r.hebrew));
    if (flat.length > 1) out.push(h('p', { class: 'lead' }, 'No word we know has this exact line. It is yours to name.'));
    if (r.near.length) out.push(section('Closest words', h('div', { class: 'picks' }, r.near.map((x) => pick(x.word, trim(x.meaning || '', 40), () => go({ q: x.word, he: x.hebrew && !x.sourced ? x.hebrew : null, mode: 'type' }))))));
  }
  out.push(section(t.script === 'hebrew' ? 'What the line carries' : 'Petals', ...r.letters.map((w) => h('ol', { class: `letters ${t.script === 'hebrew' ? '' : 'petals'}` }, w.map((p) => (t.id === 'rose-hebrew' ? letterRow(p.letters[0], p.letters[0].value, p.place, wheel)
    : h('li', { class: 'multi', onpointerenter: () => wheel.hint(p.place, true), onpointerleave: () => wheel.hint(p.place, false) }, h('b', null, p.label),
      h('span', null, p.letters.length ? p.letters.flatMap((l, i) => [i ? ' or ' : '', he(l.char), ` ${l.name}, ${l.meaning}`]) : t.kind === 'square' ? 'no letter has this number' : ''))))))));
  if (r.value && flat.length > 1) out.push(numbers(r.value, r.hebrew));
  return out;
}
export { template };
