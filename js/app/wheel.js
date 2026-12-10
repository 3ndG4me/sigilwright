// A template as live SVG, and a sigil drawing itself on it.
import { RING, strokePaths } from '../engine/index.js';
import { s, still } from './dom.js';
export const K = 500;
const at = (r, deg) => [r * K * Math.cos((deg * Math.PI) / 180), r * K * Math.sin((deg * Math.PI) / 180)].map((v) => +v.toFixed(2));
export function sector({ r0, r1, angle, span }) {
  const a = angle - span / 2, b = angle + span / 2, big = span > 180 ? 1 : 0;
  return `M${at(r1, a)}A${r1 * K},${r1 * K} 0 ${big} 1 ${at(r1, b)}L${at(r0, b)}A${r0 * K},${r0 * K} 0 ${big} 0 ${at(r0, a)}Z`;
}
/** A petal's bearing in degrees, clockwise from the top. */
const bearing = (p) => (Math.atan2(p.at[0], -p.at[1]) * 180) / Math.PI;
/** How far a petal's letters lean, in degrees: several letters follow the petal near the top and foot, and stand upright at the sides. */
export function labelTilt(p) {
  if (p.size || p.label.length < 2) return 0;
  const lean = ((((bearing(p) + 90) % 180) + 180) % 180) - 90;
  return Math.abs(lean) > 62 ? 0 : lean;
}
/** The largest type that stays wholly inside the place, with a little air at the edges. */
export function labelSize(p) {
  if (p.size) return p.size * K * 0.36;
  const rad = Math.PI / 180, thick = (p.r1 - p.r0) * K, mid = ((p.r0 + p.r1) / 2) * K, air = thick * 0.07, turn = (bearing(p) - labelTilt(p)) * rad, half = (p.span * rad) / 2;
  const wide = [...p.label].reduce((w, c) => w + (', ijI'.includes(c) ? 0.3 : /[a-z]/.test(c) ? 0.56 : 0.7), 0) / 2;
  const edge = [-1, -0.5, 0, 0.5, 1].flatMap((u) => [[u, 1], [u, -1], [1, u], [-1, u]]);
  const fits = (fs) => edge.every(([i, j]) => {
    const x = Math.sin(turn) * mid + i * wide * fs, y = Math.cos(turn) * mid + j * 0.35 * fs, r = Math.hypot(x, y), off = Math.atan2(x, y) - turn;
    return r > p.r0 * K + air && r < p.r1 * K - air && (half - Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))) * r > air;
  });
  let fs = thick * 0.46;
  while (fs > 6 && !fits(fs)) fs *= 0.97;
  return fs;
}

/** The Rose Cross at the centre of the Golden Dawn's Rose, in its own proportions (petal radius 250). */
export const ROSE_CROSS = {
  leaves: [[24.5, -15.3, 47.5, -47.5, 15.3, -24.5], [15.3, 24.5, 47.5, 47.5, 24.5, 15.3], [-24.5, 15.3, -47.5, 47.5, -15.3, 24.5], [-15.3, -24.5, -47.5, -47.5, -24.5, -15.3]],
  cross: [-23.3, -70, 23.3, -70, 23.3, -23.3, 70, -23.3, 70, 23.3, 23.3, 23.3, 23.3, 116.7, -23.3, 116.7, -23.3, 23.3, -70, 23.3, -70, -23.3, -23.3, -23.3],
  rose: [[0, -19.6], [18.6, -6.1], [11.5, 15.9], [-11.5, 15.9], [-18.6, -6.1]],
};
function roseCross() {
  const g = s('g', { class: 'rose-cross', transform: `scale(${K / 250})` });
  g.append(s('circle', { r: 70, fill: '#fff' }), ...ROSE_CROSS.leaves.map((p) => s('polygon', { points: p.join(' '), fill: '#22b04b' })),
    s('polygon', { points: ROSE_CROSS.cross.join(' '), fill: '#ffcf33', stroke: '#7a5a00', 'stroke-width': 1 }),
    ...ROSE_CROSS.rose.map(([cx, cy]) => s('circle', { cx, cy, r: 16.8, fill: '#e3261f', stroke: '#7a0000', 'stroke-width': 0.8 })),
    s('circle', { r: 9.3, fill: '#f2b51d', stroke: '#7a0000', 'stroke-width': 0.8 }));
  return g;
}

export function drawWheel(t) {
  const M = 512, svg = s('svg', { viewBox: `${-M} ${-M} ${2 * M} ${2 * M}`, class: `wheel ${t.kind}`, 'aria-hidden': 'true' });
  const places = s('g', { class: 'places' }), byId = new Map();
  for (const p of t.places) {
    const half = (p.size || 0) * K / 2, x = p.at[0] * K, y = p.at[1] * K;
    const cell = p.size ? s('rect', { class: 'cell', x: x - half, y: y - half, width: half * 2, height: half * 2 }) : s('path', { class: 'cell', d: sector(p), fill: p.fill });
    const g = s('g', { class: 'place', 'data-id': p.id }, cell, s('text', { x, y, 'font-size': labelSize(p).toFixed(1), fill: p.ink, dy: '.34em', ...(labelTilt(p) ? { transform: `rotate(${labelTilt(p).toFixed(1)} ${x} ${y})` } : {}) }, p.label));
    byId.set(p.id, g);
    places.append(g);
  }
  svg.append(places);
  if (t.kind === 'rose') svg.append(roseCross());
  else svg.append(s('rect', { class: 'rim', x: -K, y: -K, width: 2 * K, height: 2 * K }));
  const under = s('g', { class: 'free' }), casing = s('g', { class: 'casing' }), ink = s('g', { class: 'ink' }), pen = s('circle', { class: 'pen', r: 11, visibility: 'hidden' });
  const lift = s('g', { class: 'lift' }, casing, ink, pen), halo = s('g', { class: 'halo' });
  svg.append(under, halo, lift);
  let frame = 0;

  const light = (ids) => { const on = new Set(ids); for (const [id, g] of byId) g.classList.toggle('lit', on.has(id)); };
  function lay(sigil) {
    cancelAnimationFrame(frame);
    pen.setAttribute('visibility', 'hidden');
    const list = strokePaths(sigil, K);
    casing.replaceChildren(...list.map((p) => s('path', { d: p.d })));
    ink.replaceChildren(...list.map((p) => s('path', { d: p.d, class: p.kind })));
    return list;
  }
  /** Draw a sigil, stroke by stroke, the petals lighting as the line reaches them. Resolves true if it was not interrupted. */
  function play(sigil, { ms, places: lightPlaces = true } = {}) {
    const words = sigil.strokes.map((x) => x.places), all = words.flat();
    svg.classList.toggle('drawn', all.length > 0);
    const list = lay(sigil);
    if (still() || !list.length) { if (lightPlaces) light(all); return Promise.resolve(true); }
    const inks = [...ink.children], cases = [...casing.children], len = inks.map((p) => p.getTotalLength());
    const total = len.reduce((a, b) => a + b, 0) || 1, time = ms || Math.min(3400, 700 + 240 * all.length);
    inks.forEach((p, i) => { for (const q of [p, cases[i]]) { q.style.strokeDasharray = `${len[i]} ${len[i] + 9}`; q.style.strokeDashoffset = len[i]; q.style.visibility = 'hidden'; } });
    const starts = []; let sum = 0;
    list.forEach((p, i) => { starts.push(sum); sum += len[i]; });
    const cue = []; // when the line reaches each place: the distance along its word
    words.forEach((ids, w) => {
      const mine = list.map((p, i) => i).filter((i) => list[i].word === w), a = starts[mine[0]], b = starts[mine.at(-1)] + len[mine.at(-1)];
      const pts = ids.map((id) => byId.get(id).lastChild).map((x) => [+x.getAttribute('x'), +x.getAttribute('y')]);
      const run = pts.map((p, i) => (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)), L = run.reduce((x, y) => x + y, 0) || 1;
      let d = 0;
      ids.forEach((id, i) => { d += run[i]; cue.push([a + ((b - a) * d) / L, id]); });
    });
    if (lightPlaces) light([]);
    return new Promise((done) => {
      let t0 = 0;
      const step = (now) => {
        if (!svg.isConnected) { done(false); return; }
        t0 = t0 || now;
        const u = Math.min(1, (now - t0) / time), e = u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2, here = e * total;
        for (let i = 0; i < inks.length; i++) {
          const k = Math.min(len[i], Math.max(0, here - starts[i]));
          for (const q of [inks[i], cases[i]]) { q.style.visibility = k > 0 ? 'visible' : 'hidden'; q.style.strokeDashoffset = len[i] - k; }
          if (k > 0 && k < len[i]) { const p = inks[i].getPointAtLength(k); pen.setAttribute('cx', p.x); pen.setAttribute('cy', p.y); }
        }
        pen.setAttribute('visibility', u < 1 ? 'visible' : 'hidden');
        if (lightPlaces) light(cue.filter(([d]) => d <= here + 1).map((c) => c[1]));
        if (u < 1) frame = requestAnimationFrame(step); else { for (const q of [...inks, ...cases]) q.removeAttribute('style'); done(true); }
      };
      frame = requestAnimationFrame(step);
    });
  }
  const show = (sigil) => { svg.classList.toggle('drawn', sigil.strokes.length > 0); lay(sigil); light(sigil.strokes.flatMap((x) => x.places)); };
  const clear = () => { cancelAnimationFrame(frame); pen.setAttribute('visibility', 'hidden'); casing.replaceChildren(); ink.replaceChildren(); under.replaceChildren(); light([]); svg.classList.remove('drawn'); };
  /** Draw the ring (what setRing returned), or take it away with null. */
  let worn = '';
  const ring = (items) => {
    const key = items ? items.map((g) => g.d.length + g.at.join()).join() : '';
    if (key === worn) return;
    worn = key;
    halo.replaceChildren(...(items ? [s('circle', { r: RING.inner * K }), s('circle', { r: RING.outer * K }),
      ...items.map((g, i) => s('path', { d: g.d, style: `animation-delay:${Math.round(250 + (600 * i) / items.length)}ms`, transform: `translate(${(g.at[0] * K).toFixed(2)} ${(g.at[1] * K).toFixed(2)}) rotate(${g.turn.toFixed(2)}) scale(${(g.scale * K).toFixed(5)})` }))] : []));
  };
  const hint = (id, on) => byId.get(id)?.classList.toggle('hint', on);
  return { svg, play, show, clear, light, hint, ring, under, lift };
}
