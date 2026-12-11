// The way in: three doors, each drawing on its own, with its versions close at hand.
import { ANGELS, loadScripts, makeSigil, ringScale, scaled, setRing, spellRing, template } from '../engine/index.js';
import { h, still } from './dom.js';
import { enter, FAMILIES, READY, ROOMS, TRY } from './rooms.js';
import { drawWheel } from './wheel.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const templates = (f) => ({
  name: f.name, about: f.about, choose: f.choose, ids: f.ids, label: f.label, signs: !!ROOMS[f.ids[0]].sign, start: f.ids.includes('square-sun') ? 'square-sun' : f.ids[0], href: (id) => `#/${id}`,
  hang: (door, id) => { enter(door, id); return drawWheel(template(id)); },
  async draw(door, box, id, k, w) { return w.play(makeSigil(id, TRY[id][k % TRY[id].length]).onTemplate, { ms: 2600 }); },
});
const set = (id) => ANGELS.find((s) => s.id === id).angels;
const book = {
  name: READY, about: `${ANGELS.reduce((n, s) => n + s.angels.length, 0)} finished sigils of angels and spirits, each circled by the divine name it’s paired with.`, choose: 'Sets', ids: ['quarters', 'planets', 'zodiac', 'shem'], start: 'quarters',
  label: (id) => ({ quarters: 'Quarters', planets: 'Planets', zodiac: 'Zodiac', shem: 'The 72' }[id]), href: (id) => `#/names${id === 'quarters' ? '' : `?set=${id}`}`,
  hang: () => null,
  async draw(door, box, id, k) {
    await loadScripts();
    // quarters: Uriel first. The long sets are stepped through widely, so each turn shows something new.
    const list = set(id), a = list[(id === 'quarters' ? k + 3 : k * 5) % list.length], on = a.template || 'rose-hebrew', m = makeSigil(on, a.name, { hebrew: a.he }), w = drawWheel(template(on));
    w.svg.classList.add('lifted');
    box.replaceChildren(w.svg, h('p', { class: 'door-name' }, h('b', null, a.name), ` ${a.ring}`));
    w.ring(setRing(spellRing(a.ring, 'hebrew')));
    return w.play(scaled(m.finished, ringScale(m.finished)), { ms: 2200, places: false });
  },
};

function door(d, n) {
  const box = h('div', { class: 'door-wheel' }), main = h('a', { class: 'door-main' }, d.name), turns = {};
  const links = d.ids.map((id) => h('a', { href: d.href(id), 'data-id': id, 'aria-label': `${d.name}: ${d.label(id)}` }, d.signs ? ROOMS[id].sign : d.label(id)));
  const el = h('section', { class: `door${d === book ? ' book' : ''}`, 'aria-label': d.name }, box, h('div', { class: 'door-words' }, h('h2', null, main), h('p', null, d.about), h('nav', { class: `versions${d.signs ? ' signs' : ''}`, 'aria-label': d.choose }, links)));
  let id, w, run = 0;
  const show = (next) => {
    id = next; w = d.hang(el, id); main.href = d.href(id);
    links.forEach((a) => a.toggleAttribute('data-on', a.dataset.id === id));
    if (w) box.replaceChildren(w.svg);
  };
  show(d.start);
  links.forEach((a) => a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && a.dataset.id !== id) { show(a.dataset.id); play(); } }));
  async function play() {
    const mine = ++run;
    for (;;) {
      const k = turns[id] = (turns[id] ?? -1) + 1, done = await d.draw(el, box, id, k, w);
      if (!done || still() || mine !== run) return;
      await wait(1900);
      if (!el.isConnected || mine !== run) return;
      if (!el.matches(':hover, :focus-within')) show(d.ids[(d.ids.indexOf(id) + 1) % d.ids.length]);
      await wait(250);
      if (mine !== run) return;
    }
  }
  setTimeout(play, 500 + n * 600);
  return el;
}
export function chooser(root) {
  root.replaceChildren(h('div', { class: 'chooser' }, h('header', { class: 'title' }, h('h1', null, 'Sigilwright')), h('div', { class: 'doors' }, ...[templates(FAMILIES.rose), templates(FAMILIES.squares), book].map(door))));
  document.title = 'Sigilwright';
}
