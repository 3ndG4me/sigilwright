// The line of a sigil traced on a planetary square.
// Follows the reference figures' own tracing (tools/make_fixtures.py checks it)
// (figure_sources/round4/r4-sigils/kamea.py): Regardie, The Golden Dawn, pp. 497-502.
// Works in the figures' own pixel scale, because the rounding that finds shared lines depends on it.
import { dist, pairs } from './geometry.js';

const mod = (a, n) => ((a % n) + n) % n;
const round = (x, d) => Math.round(x * 10 ** d) / 10 ** d;

function semicircle(P, Q, d, k = 14) {
  const M = [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2], r = dist(P, Q) / 2;
  if (r < 1e-6) return [P];
  const a0 = Math.atan2(P[1] - M[1], P[0] - M[0]);
  let top = null;
  for (const s of [1, -1]) {
    const pts = Array.from({ length: k + 1 }, (_, t) => {
      const a = a0 + (s * Math.PI * t) / k;
      return [M[0] + r * Math.cos(a), M[1] + r * Math.sin(a)];
    });
    const m = pts[k / 2], score = (m[0] - M[0]) * d[0] + (m[1] - M[1]) * d[1];
    if (!top || score > top.score) top = { score, pts };
  }
  return top.pts;
}
function crossing(A, B, C, D) {
  const den = (A[0] - B[0]) * (C[1] - D[1]) - (A[1] - B[1]) * (C[0] - D[0]);
  if (Math.abs(den) < 1e-9) return null;
  const t = ((A[0] - C[0]) * (C[1] - D[1]) - (A[1] - C[1]) * (C[0] - D[0])) / den;
  return [A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])];
}
function properCross([p, q], [r, t]) {
  const o = (a, b, c) => { const v = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); return (v > 1e-9) - (v < -1e-9); };
  return o(p, q, r) * o(p, q, t) < 0 && o(r, t, p) * o(r, t, q) < 0;
}

/** nums: the cells in order; pos: number -> point. Returns { points, start, end }. */
export function squareLine(nums, pos, gap) {
  const seq = [], crooks = new Set();
  for (const v of nums) { if (seq.length && seq[seq.length - 1] === v) crooks.add(seq.length - 1); else seq.push(v); }
  if (seq.length === 1) { const p = pos[seq[0]]; return { points: [p], start: p, end: p }; }
  const segs = pairs(seq);
  const key = (a, b) => {
    const [x1, y1] = pos[a], [x2, y2] = pos[b], ang = mod(Math.atan2(y2 - y1, x2 - x1), Math.PI);
    return [mod(round(ang, 3), round(Math.PI, 3)), round(x1 * -Math.sin(ang) + y1 * Math.cos(ang), 1)];
  };
  const sameKey = (s, t) => { const k = key(...s), l = key(...t); return k[0] === l[0] && k[1] === l[1]; };
  const overlap = (s, t) => {
    if (!sameKey(s, t)) return false;
    const [x1, y1] = pos[s[0]], [x2, y2] = pos[s[1]], L = Math.hypot(x2 - x1, y2 - y1) || 1;
    const along = (v) => ((pos[v][0] - x1) * (x2 - x1) + (pos[v][1] - y1) * (y2 - y1)) / L;
    const u = [along(t[0]), along(t[1])].sort((a, b) => a - b);
    return Math.min(L, u[1]) - Math.max(0, u[0]) > 1e-6;
  };
  // strokes that share a stretch of line run in parallel lanes, in the order drawn
  const groups = [];
  segs.forEach((s, i) => {
    const g = groups.find((h) => h.some((j) => overlap(s, segs[j])));
    if (g) g.push(i); else groups.push([i]);
  });
  const groupOf = {}, lane = {};
  groups.forEach((g, n) => g.forEach((i, k) => { groupOf[i] = n; lane[i] = [k, g.length]; }));
  const same = (s, t) => s[0] === t[0] && s[1] === t[1];
  const splayed = new Set(groups.map((g, n) => [g, n]).filter(([g]) => g.length === 3 && g[1] === g[0] + 1 && g[2] === g[0] + 2 &&
    same(segs[g[0]], segs[g[2]]) && same(segs[g[0]], [...segs[g[1]]].reverse())).map(([, n]) => n));

  const build = (signs) => {
    const lanes = segs.map(([a, b], i) => {
      const [j, tot] = lane[i], [x1, y1] = pos[a], [x2, y2] = pos[b], L = Math.hypot(x2 - x1, y2 - y1) || 1;
      const ang = mod(Math.atan2(y2 - y1, x2 - x1), Math.PI), nx = -Math.sin(ang), ny = Math.cos(ang);
      let o1, o2;
      if (splayed.has(groupOf[i])) { // a line run three times (Agiel): the first two runs splay into a V, p. 498
        const [a0, b0] = segs[groups[groupOf[i]][0]];
        const sg = nx * (pos[b0][1] - pos[a0][1]) - ny * (pos[b0][0] - pos[a0][0]) > 0 ? 1 : -1;
        const u = Math.max(gap, 0.12 * L) * sg;
        [o1, o2] = [[2.5, 1.8], [1.8, 1.5], [0, 0]][j].map((x) => x * u);
      } else o1 = o2 = (j - (tot - 1) / 2) * gap * signs[groupOf[i]];
      return [[x1 + nx * o1, y1 + ny * o1], [x2 + nx * o2, y2 + ny * o2]];
    });
    const pts = [lanes[0][0]];
    lanes.forEach(([A, B], i) => {
      if (i + 1 === lanes.length) { pts.push(B); return; }
      const [A2, B2] = lanes[i + 1], [a, b] = segs[i], [a2, b2] = segs[i + 1];
      const L = dist(A, B) || 1, d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L];
      const back = sameKey([a2, b2], [a, b]) && (pos[b2][0] - pos[a2][0]) * d[0] + (pos[b2][1] - pos[a2][1]) * d[1] < 0;
      if (back && splayed.has(groupOf[i]) && groupOf[i + 1] === groupOf[i] && lane[i][0] === 0) {
        pts.push([(B[0] + A2[0]) / 2 + d[0] * gap * 0.5, (B[1] + A2[1]) / 2 + d[1] * gap * 0.5]);
      } else if (back && crooks.has(i + 1)) { // a doubled letter at the turn: two small bumps
        const M = [(B[0] + A2[0]) / 2, (B[1] + A2[1]) / 2];
        pts.push(...semicircle(B, M, d, 8), ...semicircle(M, A2, d, 8).slice(1));
      } else if (back) { // a return along the same line: a narrow loop round the cell
        pts.push(...semicircle(B, A2, d));
      } else {
        const X = crossing(A, B, A2, B2);
        if (X && dist(X, B) <= 3 * gap + 1) pts.push(X);
        else pts.push(dist(A2, pos[a2]) <= dist(B, pos[a2]) ? A2 : B);
      }
    });
    return { pts, lanes };
  };
  // each bundle of lanes may stack either way: keep the way with the fewest crossings, then the shortest line
  const multi = groups.map((g, n) => [g, n]).filter(([g]) => g.length > 1).map(([, n]) => n);
  let top = null;
  for (let m = 0; m < 2 ** Math.min(multi.length, 10); m++) {
    const signs = groups.map(() => 1);
    multi.forEach((g, k) => { signs[g] = (m >> (multi.length - 1 - k)) & 1 ? -1 : 1; });
    const { pts, lanes } = build(signs), ss = pairs(pts);
    let cross = 0;
    for (let i = 0; i < ss.length; i++) for (let j = i + 2; j < ss.length; j++) cross += properCross(ss[i], ss[j]);
    const length = ss.reduce((n, [p, q]) => n + dist(p, q), 0);
    if (!top || cross < top.cross || (cross === top.cross && length < top.length - 1e-6)) top = { cross, length, pts, lanes };
  }
  return { points: top.pts, start: top.lanes[0][0], end: top.lanes[top.lanes.length - 1][1] };
}

/** A name that starts and ends on one cell and is printed as one closed shape (Taphthartharath, p. 501). */
export function closedLine(nums, pos, gap) {
  let { points: pts } = squareLine(nums, pos, gap);
  const n = pts.length, X = crossing(pts[0], pts[1], pts[n - 2], pts[n - 1]);
  pts = [X, ...pts.slice(1, -1), X];
  const start = pos[nums[0]], far = pos[nums[nums.length - 2]], L = dist(start, far), k = gap * 1.15;
  for (let i = 2; i < pts.length - 2; i++) {
    if (dist(pts[i], start) < gap * 2.2 && i > Math.floor(pts.length / 3)) {
      pts[i] = [pts[i][0] + ((far[0] - start[0]) / L) * k, pts[i][1] + ((far[1] - start[1]) / L) * k];
    }
  }
  return pts;
}

/** The small hooks that mark a doubled number away from a turn: quadratic curves [from, control, to]. */
export function crookHooks(nums, pos, size) {
  const out = [], seq = [];
  nums.forEach((v, i) => {
    if (!seq.length || seq[seq.length - 1] !== v) { seq.push(v); return; }
    const prev = seq.length > 1 ? seq[seq.length - 2] : null, next = i + 1 < nums.length ? nums[i + 1] : null, P = pos[v];
    if (prev !== null && next === prev) return; // drawn as a double bump at the turn
    if (prev === null && next !== null) { // a name that opens with a doubled number: the print's double hook (Sorath)
      const q = pos[next], L = dist(q, P) || 1, u = [(P[0] - q[0]) / L, (P[1] - q[1]) / L], n = [-u[1], u[0]], s = size * 1.25;
      for (const g of [1, -1]) {
        out.push([P, [P[0] + u[0] * s * 1.35 + n[0] * g * s * 0.75, P[1] + u[1] * s * 1.35 + n[1] * g * s * 0.75],
          [P[0] - u[0] * s * 0.2 + n[0] * g * s * 1.5, P[1] - u[1] * s * 0.2 + n[1] * g * s * 1.5]]);
      }
      return;
    }
    const ref = prev !== null ? pos[prev] : [P[0] - 1, P[1]], L = dist(ref, P) || 1;
    const d = [(P[0] - ref[0]) / L, (P[1] - ref[1]) / L], n = [-d[1], d[0]], s = size;
    out.push([P, [P[0] + d[0] * s * 0.9 + n[0] * s * 0.9, P[1] + d[1] * s * 0.9 + n[1] * s * 0.9], [P[0] + n[0] * s * 1.4, P[1] + n[1] * s * 1.4]]);
  });
  return out;
}
