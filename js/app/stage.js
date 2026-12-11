// One template, full screen: type or trace, read, lift the sigil off, turn it in 3D, save it.
import { loadScripts, makeSigil, ringScale, scaled } from '../engine/index.js';
import { h, still } from './dom.js';
import { enter, familyOf, ROOMS, titleOf } from './rooms.js';
import { dictionary } from './dictionary.js';
import { drawWheel, K } from './wheel.js';
import { opening, traced, typed } from './reading.js';
import { traceOn } from './trace_input.js';
import { toHash } from './route.js';
import { picker } from './picker.js';
import { finisher, groundFor, makeRing, ringsFor } from './finish.js';

const switcher = (label, items, onpick) => {
  const bs = items.map(([id, text]) => h('button', { type: 'button', 'data-id': id, onclick: () => onpick(id) }, text));
  const box = h('div', { class: 'switch', role: 'group', 'aria-label': label }, ...bs);
  return { box, set: (id, off = []) => bs.forEach((b) => { b.setAttribute('aria-pressed', b.dataset.id === id); b.disabled = off.includes(b.dataset.id); }) };
};

export function stage(root, t, first) {
  const family = familyOf(t.id), known = (words) => words.every((w) => w.every((id) => t.places.some((p) => p.id === id)));
  const take = (r) => ({ ...r, template: t.id, words: known(r.words) ? r.words.map((w) => [...w]) : [], lost: !known(r.words) });
  let st = { ...take(first), auto: true }, made = null, scripts = false, hand = null, solid = null, timer = 0, run = 0, cursor = null;
  const wheel = drawWheel(t), thing = t.kind === 'square' ? 'square' : 'Rose';
  const board = h('div', { class: 'board' }, wheel.svg), says = h('div', { class: 'says' }), touches = finisher(t, () => ({ st, made }), (x) => finish(x)), begin = picker(t, choose, (x) => go(x)), reading = h('aside', { class: 'reading', 'aria-label': 'Reading' }, begin.el, touches.el, says);
  const input = h('input', { type: 'text', id: 'word', dir: 'auto', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: 'Type a word or a name' });
  const modes = switcher('How to make the sigil', [['type', 'Type'], ['trace', 'Trace']], (mode) => go({ mode }));
  const views = switcher('View', [['template', [h('span', { class: 'wide' }, 'On the '), h('span', { class: 'cap' }, thing)]], ['sigil', 'Sigil'], ['3d', '3D']], (view) => go({ view }));
  const tool = (text, onclick) => h('button', { type: 'button', class: 'plain', onclick }, text);
  const undo = tool('Undo', () => back()), gap = tool('New word', () => { if (st.words.at(-1)?.length) { st.words.push([]); draw(); } }), wipe = tool('Clear', () => { st.words = []; go({ view: 'template' }); });
  const tools = h('div', { class: 'tools' }, undo, gap, wipe);
  const save = h('button', { type: 'button', class: 'save', onclick: async () => { if (!scripts) { await loadScripts(); scripts = true; } (await import('./save.js')).saveSigil({ t, get: () => ({ st, made, ...look() }), finish, room: ROOMS[t.id], text: st.mode === 'type' ? st.q : '' }); } }, 'Save');
  const el = h('div', { class: 'room' },
    h('header', { class: 'bar' }, h('a', { class: 'back', href: '#/' }, 'Sigilwright'), h('h1', null, titleOf(t.id)),
      h('nav', { class: `planets${ROOMS[t.id].sign ? '' : ' letters-nav'}`, 'aria-label': family.choose }, ...family.ids.map((id) => h('a', { 'data-id': id, href: toHash({ template: id }), 'aria-current': id === t.id ? 'page' : null, 'aria-label': family.label(id) }, ROOMS[id].sign ? h('span', { 'aria-hidden': 'true' }, ROOMS[id].sign) : null, h('b', null, family.label(id)))))),
    board, reading,
    h('form', { class: 'desk', onsubmit: (e) => { e.preventDefault(); input.blur(); } }, modes.box, h('div', { class: 'entry' }, h('label', { for: 'word', class: 'sr' }, 'Word, name or phrase'), input, tools), views.box, save));
  enter(el, t.id);
  root.replaceChildren(el);
  document.title = `${titleOf(t.id)} · Sigilwright`;

  /** What the finished sigil looks like now: its line, its ring and its colour. */
  function look() {
    const ring = scripts && st.ring ? makeRing(st).items : null, key = `${st.ring}|${st.script}`;
    if (look.made !== made || look.key !== key || look.had !== !!ring) Object.assign(look, { made, key, had: !!ring, value: { ring, sigil: ring ? scaled(made.finished, ringScale(made.finished)) : made.finished } });
    return { ...look.value, color: st.color || ROOMS[t.id].sigil };
  }
  /** Take a ready-made sigil, with its ring and colour, in the view and the letters already in use. */
  function choose(a, on) {
    location.hash = toHash({ template: on, q: a.name, he: on.startsWith('rose-english') ? null : a.he, view: st.view, ring: a.ring, script: st.script, color: a.color });
  }
  async function finish(next) {
    st = { ...st, ...next };
    if (st.ring && !scripts) { await loadScripts(); scripts = true; }
    draw({ touched: true });
  }
  const full = () => st.words.filter((w) => w.length);
  function go(next) {
    const was = st;
    st = { ...st, ...next, lost: false };
    if ('q' in next && !('he' in next)) st.he = null;
    if ('q' in next && !('mode' in next)) st.mode = 'type';
    if ('q' in next && st.q !== was.q && st.auto && was.ring) { const fit = ringsFor(t, build(), st.q).find((x) => x.auto); st.ring = fit?.ring || ''; st.color = fit?.color || null; st.waits = !fit; } // the ring belonged to the last name
    else if ('q' in next && st.waits && st.auto && !st.ring) { const fit = ringsFor(t, build(), st.q).find((x) => x.auto && x.color); if (fit) Object.assign(st, { ring: fit.ring, color: fit.color, waits: false }); }
    if (next.mode === 'type' && was.mode === 'trace' && st.view === 'template' && !('q' in next)) wheel.clear();
    if (next.mode === 'trace' && was.mode !== 'trace') st.view = 'template';
    draw({ replay: st.q !== was.q || st.he !== was.he || st.mode !== was.mode || st.repeats !== was.repeats, from: was.view });
  }
  const remember = () => {
    const hash = toHash({ ...st, words: full() });
    if (hash !== location.hash) history.replaceState(null, '', hash);
    el.querySelectorAll('.planets a').forEach((a) => { a.href = toHash({ template: a.dataset.id, ...(t.kind === 'rose' ? { ring: st.ring, script: st.script, color: st.color, view: st.view } : {}), q: st.mode === 'type' ? st.q : '', he: st.mode === 'type' && t.kind === 'square' ? st.he : null, ...(t.kind === 'rose' && st.mode === 'trace' && full().length ? { mode: 'trace', words: full() } : {}) }); });
  };
  function build() {
    if (st.mode === 'trace') return full().length ? makeSigil(t.id, '', { words: full() }) : null;
    if (!st.q.trim()) return null;
    try {
      const m = makeSigil(t.id, st.q, { hebrew: st.he || undefined, repeats: st.repeats });
      if (dictionary.state === 'loading' && m.translation?.parts.some((p) => p.method === 'sound')) return { error: 'Opening the dictionary…' };
      return m.words.flat().length ? m : { error: 'There are no letters in that to draw.' };
    } catch (e) { return { error: e.message }; }
  }
  function read(all) {
    const body = made?.error ? [h('p', { class: 'lead' }, made.error)] : st.mode === 'trace' ? traced(t, full(), wheel, go) : made ? typed(t, made, wheel, go, st) : opening(t, go);
    if (st.lost) body.unshift(h('p', { class: 'lead' }, 'This link names a place this template does not have, so its line could not be drawn.'));
    says.replaceChildren(...body.filter(Boolean));
    if (all) reading.scrollTop = 0;
  }
  async function draw({ replay = false, from = st.view, touched = false } = {}) {
    const mine = ++run;
    if (!touched) made = build();
    remember();
    const ok = made && !made.error, view = ok ? st.view : 'template';
    modes.set(st.mode); views.set(view, ok ? [] : ['sigil', '3d']);
    save.disabled = !ok;
    el.dataset.mode = st.mode; el.dataset.view = view;
    undo.disabled = wipe.disabled = !st.words.length; gap.disabled = !st.words.at(-1)?.length;
    if (input.value !== st.q) input.value = st.q;
    if (!touched) read(replay);
    begin.update(!made && st.mode === 'type');
    touches.el.hidden = view === 'template';
    if (view !== 'template') {
      if (!scripts) { await loadScripts(); scripts = true; if (mine !== run) return; }
      touches.update();
    }
    const ground = view === 'template' ? null : groundFor(ROOMS[t.id], st.color);
    board.style.background = ground || ''; board.classList.toggle('grounded', !!ground);
    if (view === 'sigil' && st.color) wheel.svg.style.setProperty('--sigil', st.color); else wheel.svg.style.removeProperty('--sigil');
    wheel.ring(view === 'sigil' ? look().ring : null);
    if (st.mode === 'trace' && view === 'template') hand = hand || traceOn(wheel, t, { add: addPlace, last: () => st.words.at(-1)?.at(-1) ?? null });
    else { hand?.stop(); hand = null; }
    wheel.svg.toggleAttribute('tabindex', st.mode === 'trace'); if (st.mode === 'trace') wheel.svg.setAttribute('tabindex', '0');
    if (view !== '3d' && solid) { solid.dispose(); solid = null; }
    const lift = wheel.lift;
    if (!ok) { lift.removeAttribute('style'); wheel.svg.classList.remove('lifted'); wheel.clear(); return; }
    if (view === '3d') {
      const { mount } = await import('./view3d.js');
      if (mine !== run) return;
      if (solid) solid.update(look(), replay); else solid = mount(board, look());
      return;
    }
    if (view === 'sigil') {
      const done = look().sigil;
      if (from === 'template' && !still()) { // the line lifts off the template and grows to its finished size
        wheel.show(made.onTemplate);
        const a = made.onTemplate.bounds, b = done.bounds, mid = (v) => [(v.x0 + v.x1) / 2 * K, (v.y0 + v.y1) / 2 * K], size = (v) => Math.max(v.x1 - v.x0, v.y1 - v.y0);
        const k = size(a) > 0.01 ? size(b) / size(a) : 1, [ax, ay] = mid(a), [bx, by] = mid(b);
        lift.getBoundingClientRect();
        wheel.svg.classList.add('lifted');
        lift.style.setProperty('--k', k);
        lift.style.transform = `translate(${bx}px,${by}px) scale(${k}) translate(${-ax}px,${-ay}px)`;
        await new Promise((r) => setTimeout(r, 900));
        if (mine !== run) return;
      }
      wheel.svg.classList.add('lifted');
      lift.style.transition = 'none'; lift.style.transform = ''; lift.style.removeProperty('--k');
      if (replay && from === 'sigil') wheel.play(done, { places: false }); else wheel.show(done);
      requestAnimationFrame(() => lift.removeAttribute('style'));
      return;
    }
    wheel.svg.classList.remove('lifted'); lift.removeAttribute('style');
    if (replay && st.mode === 'type') wheel.play(made.onTemplate); else wheel.show(made.onTemplate);
  }
  function addPlace(id) {
    if (!st.words.length) st.words.push([]);
    const w = st.words.at(-1);
    if (t.script === 'english' && w.at(-1) === id) return;
    w.push(id); draw();
  }
  function back() { while (st.words.length && !st.words.at(-1).length) st.words.pop(); st.words.at(-1)?.pop(); if (!st.words.at(-1)?.length) st.words.pop(); draw(); }
  input.addEventListener('input', () => { clearTimeout(timer); const q = input.value; timer = setTimeout(() => go({ q }), 320); });
  function step(key) { // arrow keys walk the template
    const places = t.places, p = places.find((x) => x.id === cursor) || places.find((x) => x.id === st.words.at(-1)?.at(-1));
    if (!p) return places[0];
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    const score = (q) => { const dx = q.at[0] - p.at[0], dy = q.at[1] - p.at[1], d = Math.hypot(dx, dy), c = (dx * way[0] + dy * way[1]) / d; return c > 0.5 ? d * (2.2 - c) : Infinity; };
    const best = places.filter((q) => q !== p).map((q) => [score(q), q]).sort((a, b) => a[0] - b[0])[0];
    return best[0] < Infinity ? best[1] : p;
  }
  const point = (id) => { if (cursor != null) wheel.hint(cursor, false); cursor = id; if (id != null) wheel.hint(id, true); };
  wheel.svg.addEventListener('blur', () => point(null));
  wheel.svg.addEventListener('keydown', (e) => {
    if (st.mode !== 'trace') return;
    if (e.key.startsWith('Arrow')) point(step(e.key).id); else if ((e.key === 'Enter' || e.key === ' ') && cursor != null) addPlace(cursor); else if (e.key === 'Backspace') back(); else return;
    e.preventDefault();
  });
  draw({ replay: true, from: st.view });
  if (st.mode === 'type' && !st.q && matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true });
  return {
    id: t.id, close: () => { run++; hand?.stop(); solid?.dispose(); wheel.clear(); },
    set: (r) => { const from = st.view; const same = r.q === st.q && r.he === st.he && r.mode === st.mode && r.mode === 'type'; st = { ...take(r), auto: true }; draw({ replay: !same, from }); },
    refresh: () => { const was = made?.error || made?.hebrew; made = build(); if (made && was !== (made.error || made.hebrew)) draw({ replay: true }); else read(); },
  };
}
