// Tracing by hand. A place joins the line where you press, pause, turn or lift; places merely crossed do not.
import { K } from './wheel.js';
import { s } from './dom.js';

export function placeAt(t, x, y) {
  if (t.kind === 'square') return t.places.find((p) => Math.abs(p.at[0] - x) <= p.size / 2 && Math.abs(p.at[1] - y) <= p.size / 2) || null;
  const r = Math.hypot(x, y), a = (Math.atan2(y, x) * 180) / Math.PI;
  return t.places.find((p) => r >= p.r0 && r < (p.r1 === 1 ? 1.06 : p.r1) && Math.abs(((a - p.angle + 540) % 360) - 180) <= p.span / 2) || null;
}

/** Returns { stop }. `add(id)` is called for every place the hand chooses; `last()` gives the last place of the current word. */
export function traceOn(wheel, t, { add, last }) {
  const { svg, under } = wheel, PAUSE = 190;
  let down = null, over = null, trail = [], timer = 0, path = null, rubber = null, taken = false;
  const pos = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x / K, p.y / K]; };
  const hover = (p) => { if (over?.id === p?.id) return; if (over) wheel.hint(over.id, false); over = p; taken = false; if (p) wheel.hint(p.id, true); };
  const take = (p) => { if (!p || taken) return; taken = true; add(p.id); };
  const line = (q) => {
    const id = last(), p = id == null ? null : t.places.find((x) => x.id === id);
    if (!p) { rubber?.remove(); rubber = null; return; }
    rubber = rubber || under.appendChild(s('line', { class: 'rubber' }));
    for (const [k, v] of Object.entries({ x1: p.at[0] * K, y1: p.at[1] * K, x2: q[0] * K, y2: q[1] * K })) rubber.setAttribute(k, v);
  };
  const turned = () => { // the hand has changed direction inside this place
    const n = trail.length, b = trail[n - 1]; let a = null, c = null;
    for (let i = n - 2; i >= 0; i--) if (Math.hypot(trail[i][0] - b[0], trail[i][1] - b[1]) > 0.05) { a = trail[i]; for (let j = i - 1; j >= 0; j--) if (Math.hypot(trail[j][0] - a[0], trail[j][1] - a[1]) > 0.06) { c = trail[j]; break; } break; }
    if (!a || !c) return null;
    const u = [a[0] - c[0], a[1] - c[1]], v = [b[0] - a[0], b[1] - a[1]];
    return (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)) < 0.5 ? placeAt(t, ...a) : null;
  };
  const start = (e) => {
    if (e.button) return;
    e.preventDefault(); svg.setPointerCapture?.(e.pointerId);
    const q = pos(e), p = placeAt(t, ...q);
    down = { id: p?.id }; trail = [q]; hover(p); taken = false; take(p);
    path?.remove(); path = under.appendChild(s('path', { class: 'hand' }));
  };
  const move = (e) => {
    const q = pos(e), p = placeAt(t, ...q);
    if (!down) { hover(p); if (last() != null) line(q); return; }
    const was = over;
    trail.push(q); path.setAttribute('d', 'M' + trail.map((v) => `${(v[0] * K).toFixed(1)},${(v[1] * K).toFixed(1)}`).join('L'));
    const corner = turned();
    if (corner && corner.id !== last()) { const mark = taken; taken = false; take(corner); taken = corner.id === p?.id ? true : mark; trail = trail.slice(-1); }
    hover(p); line(q);
    if (p !== was) clearTimeout(timer);
    clearTimeout(timer);
    timer = setTimeout(() => { if (down && over && over.id !== last()) take(over); }, PAUSE);
  };
  const end = () => {
    if (!down) return;
    clearTimeout(timer);
    if (over && over.id !== last()) { taken = false; take(over); }
    down = null; path?.remove(); path = null; rubber?.remove(); rubber = null;
  };
  const leave = () => { if (!down) { hover(null); rubber?.remove(); rubber = null; } };
  const on = { pointerdown: start, pointermove: move, pointerup: end, pointercancel: end, pointerleave: leave };
  for (const [k, f] of Object.entries(on)) svg.addEventListener(k, f);
  svg.classList.add('tracing');
  return { stop() { clearTimeout(timer); hover(null); under.replaceChildren(); svg.classList.remove('tracing'); for (const [k, f] of Object.entries(on)) svg.removeEventListener(k, f); } };
}
