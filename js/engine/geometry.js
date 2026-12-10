// Small plane-geometry helpers shared by the tracing rules. Points are [x, y]; y grows downwards, as on screen.
const RAD = Math.PI / 180;
export const polar = (r, deg) => [r * Math.cos(deg * RAD), r * Math.sin(deg * RAD)];
export const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
export function unit(p, q) {
  const L = dist(p, q) || 1;
  return [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
}
export function segmentDistance(q, a, b) {
  const [ux, uy] = unit(a, b), L = dist(a, b) || 1;
  const t = Math.max(0, Math.min(L, (q[0] - a[0]) * ux + (q[1] - a[1]) * uy));
  return Math.hypot(q[0] - a[0] - ux * t, q[1] - a[1] - uy * t);
}
/** First of the best-scoring items, like Python's max(key=...). */
export function best(items, score) {
  let top = items[0], s = score(top);
  for (const it of items.slice(1)) { const v = score(it); if (v > s) { s = v; top = it; } }
  return top;
}
export const pairs = (a) => a.slice(1).map((q, i) => [a[i], q]);

/** The parts of a polyline that lie outside every given circle: [{c, r}]. Keeps drawing order. */
export function clipOutside(points, circles) {
  const out = [];
  let run = [];
  const push = (p) => { const l = run[run.length - 1]; if (!l || dist(l, p) > 1e-9) run.push(p); };
  const end = () => { if (run.length > 1) out.push(run); run = []; };
  for (const [a, b] of pairs(points)) {
    const cuts = [0, 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], A = dx * dx + dy * dy;
    if (A < 1e-18) continue;
    for (const { c, r } of circles) {
      const fx = a[0] - c[0], fy = a[1] - c[1];
      const B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - r * r, D = B * B - 4 * A * C;
      if (D > 0) for (const s of [-1, 1]) { const t = (-B + s * Math.sqrt(D)) / (2 * A); if (t > 0 && t < 1) cuts.push(t); }
    }
    cuts.sort((x, y) => x - y);
    for (const [t0, t1] of pairs(cuts)) {
      if (t1 - t0 < 1e-9) continue;
      const at = (t) => [a[0] + dx * t, a[1] + dy * t], m = at((t0 + t1) / 2);
      if (circles.some(({ c, r }) => dist(c, m) < r)) end();
      else { push(at(t0)); push(at(t1)); }
    }
  }
  end();
  return out;
}
export function bounds(points) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
}
