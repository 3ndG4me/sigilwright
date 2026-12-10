// The way in: four doors, each a room with its template drawing on its own.
import { makeSigil, template } from '../engine/index.js';
import { h, still } from './dom.js';
import { enter, ROOMS, SQUARES, titleOf, TRY } from './rooms.js';
import { drawWheel } from './wheel.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export function chooser(root) {
  const doors = ['golden-dawn-rose', 'fundamental-magick-rose', 'ritual-rose', null].map((fixed, n) => {
    const name = h('h2'), about = h('p'), box = h('div', { class: 'door-wheel' });
    const door = h('a', { class: 'door' }, box, h('div', { class: 'door-words' }, name, about));
    const hang = (id) => {
      const w = drawWheel(template(id));
      enter(door, id);
      door.href = `#/${id}`;
      name.textContent = fixed ? titleOf(id) : 'The seven planetary squares';
      about.textContent = ROOMS[id].about;
      box.replaceChildren(w.svg);
      return w;
    };
    (async () => {
      const first = n === 3 ? 'square-sun' : fixed;
      let id = first, w = hang(id), k = 0;
      await wait(500 + n * 420);
      for (;;) {
        const word = TRY[id][k % TRY[id].length];
        const done = await w.play(makeSigil(id, word).onTemplate, { ms: 2600 });
        if (!done || still()) return;
        await wait(1900);
        if (!door.isConnected) return;
        if (fixed) k++; else if (!door.matches(':hover, :focus-visible')) { id = SQUARES[(SQUARES.indexOf(id) + 1) % SQUARES.length]; w = hang(id); } else k++;
        await wait(250);
      }
    })();
    return door;
  });
  root.replaceChildren(h('div', { class: 'chooser' },
    h('header', { class: 'title' }, h('h1', null, 'Sigilwright'), h('p', null, 'Choose a template. Type a word to get its sigil, or trace a line and read what it says.')),
    h('nav', { class: 'doors', 'aria-label': 'Templates' }, ...doors)));
  document.title = 'Sigilwright';
}
