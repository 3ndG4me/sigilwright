// The way in: two doors, each with its template drawing on its own and its versions close at hand.
import { makeSigil, template } from '../engine/index.js';
import { h, still } from './dom.js';
import { enter, FAMILIES, ROOMS, TRY } from './rooms.js';
import { drawWheel } from './wheel.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function chooser(root) {
  const doors = Object.values(FAMILIES).map((f, n) => {
    const box = h('div', { class: 'door-wheel' }), main = h('a', { class: 'door-main' }, f.name);
    const links = f.ids.map((id) => h('a', { href: `#/${id}`, 'data-id': id, 'aria-label': `${f.name}: ${f.label(id)}` }, ROOMS[id].sign || f.label(id)));
    const door = h('section', { class: 'door', 'aria-label': f.name }, box, h('div', { class: 'door-words' }, h('h2', null, main), h('p', null, f.about), h('nav', { class: `versions${ROOMS[f.ids[0]].sign ? ' signs' : ''}`, 'aria-label': f.choose }, links)));
    const hang = (id) => {
      const w = drawWheel(template(id));
      enter(door, id);
      main.href = `#/${id}`;
      links.forEach((a) => a.toggleAttribute('data-on', a.dataset.id === id));
      box.replaceChildren(w.svg);
      return w;
    };
    let id = n ? 'square-sun' : f.ids[0], w = hang(id);
    const turns = {};
    const show = (next) => { id = next; w = hang(id); };
    links.forEach((a) => a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && a.dataset.id !== id) { show(a.dataset.id); draw(); } }));
    let run = 0;
    const draw = async () => {
      const mine = ++run;
      for (;;) {
        const k = turns[id] = (turns[id] ?? -1) + 1, done = await w.play(makeSigil(id, TRY[id][k % TRY[id].length]).onTemplate, { ms: 2600 });
        if (!done || still() || mine !== run) return;
        await wait(1900);
        if (!door.isConnected || mine !== run) return;
        if (!door.matches(':hover, :focus-within')) show(f.ids[(f.ids.indexOf(id) + 1) % f.ids.length]);
        await wait(250);
        if (mine !== run) return;
      }
    };
    setTimeout(draw, 500 + n * 600);
    return door;
  });
  root.replaceChildren(h('div', { class: 'chooser' },
    h('header', { class: 'title' }, h('h1', null, 'Sigilwright'), h('p', null, 'Choose a template. Type a word to get its sigil, or trace a line and read what it says.'), h('a', { class: 'ready', href: '#/angels' }, 'Ready-made angels')),
    h('div', { class: 'doors' }, ...doors)));
  document.title = 'Sigilwright';
}
