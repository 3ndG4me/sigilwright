// "Begin with": every ready-made sigil, in a list that can be searched and opened set by set, beside the template.
import { ANGELS, makeSigil, toSVG } from '../engine/index.js';
import { h } from './dom.js';
import { READY, ROOMS, TRY } from './rooms.js';

export const plain = (x) => x.toLowerCase().normalize('NFD').replace(/[^a-z0-9א-ת ]+/g, '').trim();
const index = (a, set) => plain(`${a.name} ${a.he} ${a.of} ${a.ring} ${set}`).split(' ');
/** Whether every word of a search begins a word of the entry. */
export const finds = (words, q) => plain(q).split(/\s+/).filter(Boolean).every((w) => words.some((f) => f.startsWith(w)));
/** A small drawing of a ready-made sigil. */
export function picture(a, on, options = {}) {
  const english = on.startsWith('rose-english'), m = makeSigil(on, a.name, { hebrew: english ? undefined : a.he });
  return toSVG(m.finished, { color: a.color || ROOMS[on].sigil, title: '', ...options }).replace('role="img"', 'aria-hidden="true"');
}
const kept = { q: '', open: new Set() }; // what was searched and opened stays so from one template to the next

/** pick(angel, template) is called with the one chosen. go({ q }) types a word. */
export function picker(t, pick, go) {
  const rose = t.kind === 'rose' ? t.id : 'rose-hebrew', on = (a) => a.template || rose, own = `own-${t.id}`;
  const groups = ANGELS.map((s) => ({ id: s.id, name: s.name, items: s.angels.map((a) => ({ a, find: index(a, s.name) })) }));
  if (t.kind === 'square') groups.unshift({ id: own, name: `On this square`, items: groups.find((g) => g.id === 'planets').items.filter((x) => x.a.template === t.id) });
  const first = groups[0].id;
  const row = ({ a }) => {
    const face = h('span', { class: 'mini', style: `background:${a.template ? ROOMS[a.template].bg : '#101014'}` });
    face.innerHTML = picture(a, on(a), { size: 96, width: 0.05 });
    return h('li', null, h('button', { type: 'button', onclick: () => { box.open = false; pick(a, on(a)); } }, face, h('b', null, a.name), h('span', { class: 'he', lang: 'he', dir: 'rtl' }, a.he), h('span', null, `${a.of}. Ring: ${a.ring}`)));
  };
  for (const g of groups) {
    g.list = h('ul'); g.count = h('span', null, String(g.items.length));
    g.el = h('details', { ontoggle: () => { if (g.el.open) fill(g); if (!kept.q) kept.open[g.el.open ? 'add' : 'delete'](g.id); } }, h('summary', null, g.name, ' ', g.count), g.list);
  }
  const shown = (g) => (kept.q ? g.items.filter((x) => finds(x.find, kept.q)) : g.items);
  function fill(g) { const key = kept.q; if (g.filled === key) return; g.filled = key; g.list.replaceChildren(...shown(g).map(row)); }
  const none = h('p', { class: 'note', role: 'status' });
  const search = h('input', { type: 'search', value: kept.q, placeholder: 'Search names, signs, planets', 'aria-label': 'Search the ready-made sigils', autocomplete: 'off', spellcheck: 'false', oninput: () => { kept.q = search.value.trim(); sift(); },
    onkeydown: (e) => { if (e.key !== 'Enter') return; e.preventDefault(); const g = kept.q && groups.find((x) => shown(x).length); if (g) { const { a } = shown(g)[0]; box.open = false; pick(a, on(a)); } } });
  function sift() {
    let n = 0;
    for (const g of groups) {
      const k = shown(g).length;
      if (g.id !== own) n += k; // the square's own list repeats part of the planets
      g.el.hidden = !k || (!!kept.q && g.id === own); g.count.textContent = String(k);
      g.el.open = kept.q ? k > 0 : kept.open.has(g.id) || (!kept.open.size && g.id === first);
      if (g.el.open) fill(g);
    }
    none.hidden = n > 0; none.textContent = n ? '' : `Nothing ready made matches “${kept.q}”. Any word can still be typed below.`;
  }
  const label = h('span', null, 'Begin with'), about = h('p', { class: 'lead' }, ROOMS[t.id].about);
  const words = h('div', { class: 'picks' }, TRY[t.id].map((w) => h('button', { class: 'pick', type: 'button', onclick: () => go({ q: w }) }, h('b', null, w))));
  const box = h('details', { class: 'begin' }, h('summary', null, label), words, search, none, h('div', { class: 'sets' }, groups.map((g) => g.el)), h('a', { class: 'all', href: '#/names' }, `Open the ${READY}`));
  sift();
  let was = null;
  return {
    el: h('div', { class: 'picker' }, about, box),
    /** fresh: nothing is drawn yet, so the list stands open. */
    update(fresh) { about.hidden = !fresh; label.textContent = fresh ? 'Begin with' : 'Begin with another'; if (fresh !== was) box.open = fresh; was = fresh; },
  };
}
