// The Book of Names: every ready-made sigil, its sigil with the Name that goes round it, in its colour. Choose one to open it on its template.
import { ANGELS, loadScripts, SCRIPTS } from '../engine/index.js';
import { h } from './dom.js';
import { finds, picture, plain } from './picker.js';
import { READY, ROOMS } from './rooms.js';
import { toHash } from './route.js';

const short = { quarters: 'Quarters', sephiroth: 'Sephiroth', choirs: 'Choirs', elements: 'Elements', planets: 'Planets', zodiac: 'Zodiac', signs: 'Signs', houses: 'Houses', decans: 'Decans', triplicities: 'Triplicities', shem: 'Seventy-two' };
export function gallery(root, first) {
  let st = { ...first }, wait = 0;
  const on = (a) => a.template || st.on, href = (a) => toHash({ template: on(a), q: a.name, he: on(a).startsWith('rose-english') ? null : a.he, view: 'sigil', ring: a.ring, script: st.script, color: a.color });
  const draw = (tile) => {
    const { a, face } = tile, room = ROOMS[on(a)], key = `${on(a)} ${st.script}`;
    if (tile.drawn === key) return;
    tile.drawn = key;
    face.style.background = a.template ? room.bg : '';
    face.innerHTML = picture(a, on(a), { size: 300, width: 0.03, ring: a.ring, ringScript: st.script });
  };
  const tiles = new Map(), seen = new IntersectionObserver((es) => es.forEach((e) => { const t = tiles.get(e.target); t.near = e.isIntersecting; if (t.near) draw(t); }), { rootMargin: '500px' });
  const groups = ANGELS.map((g) => {
    const list = h('ul', { class: 'tiles' }, g.angels.map((a) => {
      const face = h('div', { class: 'tile-face' }), link = h('a', null, face, h('b', null, a.name), h('span', { class: 'he', lang: 'he', dir: 'rtl' }, a.he), h('span', null, a.of), h('span', null, `ringed with ${a.ring}`)), li = h('li', null, link);
      tiles.set(li, { a, face, link, li, find: plain(`${a.name} ${a.he} ${a.of} ${a.ring} ${g.name}`).split(' ') }); seen.observe(li);
      return li;
    }));
    return { g, list, el: h('section', { class: 'group', id: `set-${g.id}` }, h('h2', null, g.name), h('p', null, g.why), list) };
  });
  const search = h('input', { type: 'search', placeholder: 'Find a name, a sign or a planet', 'aria-label': 'Find a name', autocomplete: 'off', spellcheck: 'false', oninput: () => { clearTimeout(wait); wait = setTimeout(() => set({ ...st, q: search.value }), 150); } });
  const choice = (label, items, key) => { const x = h('select', { 'aria-label': label, onchange: () => set({ ...st, [key]: x.value }) }, items.map(([v, n]) => h('option', { value: v }, n))); return h('label', { class: 'pickone' }, h('span', null, label), x); };
  const letters = choice('Ring letters', SCRIPTS.filter((s) => s.id !== 'plain').map((s) => [s.id, s.name]), 'script'), rose = choice('Rose', [['rose-hebrew', 'Hebrew'], ['rose-english-order', 'English'], ['rose-english', 'English (Kraig)']], 'on');
  const none = h('p', { class: 'lead', hidden: true }), jump = h('nav', { class: 'jump', 'aria-label': 'Sets' }, groups.map(({ g, el }) => h('button', { type: 'button', onclick: () => el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }, short[g.id])));
  const page = h('div', { class: 'gallery' }, h('header', { class: 'gallery-top' }, h('a', { class: 'back', href: '#/' }, 'Sigilwright'), h('h1', null, READY), h('div', { class: 'gallery-tools' }, search, letters, rose), jump), none, groups.map((g) => g.el));
  function set(next) {
    st = { ...st, ...next };
    const o = new URLSearchParams();
    if (st.q.trim()) o.set('q', st.q.trim()); if (st.script !== 'hebrew') o.set('script', st.script); if (st.on !== 'rose-hebrew') o.set('on', st.on);
    const hash = `#/names${[...o].length ? `?${o}` : ''}`;
    if (hash !== location.hash) history.replaceState(null, '', hash);
    if (search.value !== st.q && document.activeElement !== search) search.value = st.q;
    letters.lastChild.value = st.script; rose.lastChild.value = st.on;
    let any = 0;
    for (const t of tiles.values()) { t.li.hidden = !finds(t.find, st.q); any += !t.li.hidden; t.link.href = href(t.a); if (t.near) draw(t); }
    for (const { el, list } of groups) el.hidden = ![...list.children].some((li) => !li.hidden);
    none.hidden = any > 0; none.textContent = any ? '' : `Nothing here matches “${st.q.trim()}”. Any name can still be typed on the Rose.`;
  }
  document.title = `${READY} · Sigilwright`;
  loadScripts().then(() => { root.replaceChildren(page); scrollTo(0, gallery.at || 0); set(st); if (first.set) groups.find((x) => x.g.id === first.set)?.el.scrollIntoView(); });
  return { id: 'names', set: (r) => set(r), refresh() {}, close() { gallery.at = scrollY; seen.disconnect(); } };
}
