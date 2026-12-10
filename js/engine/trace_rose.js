// The line of a sigil traced on a Rose.
// goldenDawnLine follows the reference figures' own tracing (tools/make_fixtures.py checks it):
// Regardie, The Golden Dawn, pp. 482-483 for the rules, pp. 483-485 for how the printed sigils apply them.
import { best, dist, pairs, segmentDistance, unit } from './geometry.js';

const cosDeg = (d) => Math.cos((d * Math.PI) / 180);
export const GAP = 0.15; // side-step of a return, as a fraction of the Rose's radius
const NARROW = cosDeg(12), NOOSE = cosDeg(8);

/** letters: ids in order; place: id -> point. Returns { points, crooks: [vertex index], nooses: [{at, normal}] }. */
export function goldenDawnLine(letters, place, gap, centre = [0, 0]) {
  const seq = [];
  let crooks = [];
  for (const l of letters) {
    if (seq.length && seq[seq.length - 1] === l) crooks.push(seq.length - 1);
    else seq.push(l);
  }
  const base = seq.map(place);
  let pts = base.map((p) => [...p]);
  const seenBefore = (i, end) => seq.slice(0, Math.max(0, end)).includes(seq[i]);

  // a letter the line passes straight through gets a noose instead of a corner
  const nooseAt = [];
  for (let i = 1; i < seq.length - 1; i++) {
    const a = unit(base[i - 1], base[i]), b = unit(base[i], base[i + 1]);
    if (a[0] * b[0] + a[1] * b[1] > NOOSE && !seenBefore(i, i)) nooseAt.push(i);
  }
  // a return to a letter already used turns a little to one side of it
  for (let i = 1; i < seq.length; i++) {
    if (!seenBefore(i, i - 1)) continue;
    const P = base[i], [ix, iy] = unit(base[i - 1], P), sides = [[-iy, ix], [iy, -ix]];
    let n;
    if (i >= 2 && seq[i - 2] === seq[i]) {
      n = best(sides, (c) => c[0] * (centre[0] - P[0]) + c[1] * (centre[1] - P[1]));
    } else {
      const earlier = [];
      for (let j = 0; j < i - 1; j++) if (seq[j] === seq[i] || seq[j + 1] === seq[i]) earlier.push([base[j], base[j + 1]]);
      n = best(sides, (c) => Math.min(...earlier.map(([a, b]) => segmentDistance([P[0] + c[0] * gap, P[1] + c[1] * gap], a, b))));
    }
    pts[i] = [P[0] + n[0] * gap, P[1] + n[1] * gap];
  }
  // a very narrow V is opened to a full side-step
  for (let i = 2; i < seq.length; i++) {
    if (seenBefore(i, i - 1)) continue;
    const a = unit(pts[i - 1], pts[i - 2]), b = unit(pts[i - 1], pts[i]);
    if (a[0] * b[0] + a[1] * b[1] <= NARROW) continue;
    const d = segmentDistance(pts[i], pts[i - 2], pts[i - 1]);
    if (d >= gap) continue;
    const n = [-a[1], a[0]];
    const s = (pts[i][0] - pts[i - 1][0]) * n[0] + (pts[i][1] - pts[i - 1][1]) * n[1] >= 0 ? 1 : -1;
    pts[i] = [pts[i][0] + s * n[0] * (gap - d), pts[i][1] + s * n[1] * (gap - d)];
  }
  // a later stroke through the start circle: the start is set to one side
  const S = pts[0];
  for (let j = 1; j < pts.length - 1; j++) {
    if (segmentDistance(S, pts[j], pts[j + 1]) >= gap * 0.6) continue;
    const [ux, uy] = unit(pts[j], pts[j + 1]);
    const others = pairs(pts.slice(1));
    const n = best([[-uy, ux], [uy, -ux]], (c) =>
      Math.min(...others.map(([a, b]) => segmentDistance([S[0] + c[0] * gap, S[1] + c[1] * gap], a, b))));
    pts[0] = [S[0] + n[0] * gap, S[1] + n[1] * gap];
    break;
  }
  const nooses = nooseAt.map((i) => {
    const [ux, uy] = unit(pts[i - 1], pts[i + 1]);
    return { at: pts[i], normal: [-uy, ux] };
  });
  pts = pts.filter((_, i) => !nooseAt.includes(i));
  crooks = crooks.map((c) => c - nooseAt.filter((k) => k < c).length);
  return { points: pts, crooks, nooses };
}

const wave = (c, t, n, size) => Array.from({ length: 17 }, (_, k) => {
  const u = -1 + k / 8, h = Math.abs(Math.sin(Math.PI * u)) * size * 0.55;
  return [c[0] + t[0] * u * size * 0.9 + n[0] * h, c[1] + t[1] * u * size * 0.9 + n[1] * h];
});

/** Work the crooks into the line: a small double wave at the doubled letter. */
export function withCrooks(points, crooks, size) {
  let path = [points[0]];
  const last = points.length - 1;
  for (let i = 1; i <= last; i++) {
    path.push(points[i]);
    if (!crooks.includes(i) || i === last) continue;
    const u = unit(points[i - 1], points[i]), v = unit(points[i], points[i + 1]);
    let n = [u[0] - v[0], u[1] - v[1]];
    const L = Math.hypot(...n) || 1;
    n = [n[0] / L, n[1] / L];
    const c = [points[i][0] + n[0] * size * 0.2, points[i][1] + n[1] * size * 0.2];
    const w = wave(c, [-n[1], n[0]], n, size);
    if (dist(w[0], points[i - 1]) > dist(w[16], points[i - 1])) w.reverse();
    path.splice(-1, 1, ...w);
  }
  // The printed examples double a letter only inside a name. At the first or last letter the same wave is set
  // into the stroke beside it, so that a doubled letter never disappears.
  if (last > 0 && crooks.includes(0)) {
    const u = unit(points[0], points[1]), at = Math.min(dist(points[0], points[1]) / 2, size * 2.6);
    path.splice(1, 0, ...wave([points[0][0] + u[0] * at, points[0][1] + u[1] * at], u, [-u[1], u[0]], size));
  }
  if (last > 0 && crooks.includes(last)) {
    const u = unit(points[last - 1], points[last]), at = Math.min(dist(points[last - 1], points[last]) / 2, size * 2.2);
    path.splice(-1, 0, ...wave([points[last][0] - u[0] * at, points[last][1] - u[1] * at], u, [-u[1], u[0]], size));
  }
  return path;
}
