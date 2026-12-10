// From places to a finished sigil: strokes and marks in one plain structure that every output draws from.
import { bounds, clipOutside, dist, unit } from './geometry.js';
import { goldenDawnLine, withCrooks, GAP } from './trace_rose.js';
import { closedLine, crookHooks, squareLine } from './trace_square.js';
import { template } from './templates.js';

const ROSE_MARK = 8 / 140; // end-bar half-length and start circle, as on the approved worked figures (Rose radius 140)
const PX = 165; // pixels per unit in the approved square figures; the lane-finding rounding depends on it

const quad = ([a, b, c], k = 12) => Array.from({ length: k + 1 }, (_, i) => {
  const t = i / k, u = 1 - t;
  return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]];
});
const bar = (from, at, h) => { const [ux, uy] = unit(from, at); return [[at[0] - uy * h, at[1] + ux * h], [at[0] + uy * h, at[1] - ux * h]]; };

function roseWord(t, ids, zoom, end) {
  const at = Object.fromEntries(t.places.map((p) => [p.id, [p.at[0] * zoom, p.at[1] * zoom]]));
  const size = ROSE_MARK, start = ROSE_MARK;
  let line, nooses = [];
  if (t.rules === 'golden-dawn') {
    const g = goldenDawnLine(ids, (l) => at[l], GAP * zoom);
    line = withCrooks(g.points, g.crooks, size);
    nooses = g.nooses.map(({ at: q, normal: n }) => ({ type: 'noose', c: [q[0] + n[0] * size * 0.55, q[1] + n[1] * size * 0.55], r: size * 0.55 }));
  } else {
    line = ids.filter((p, i) => p !== ids[i - 1]).map((l) => at[l]);
  }
  const ring = { type: 'start', c: line[0], r: start }, marks = [ring, ...nooses];
  if (line.length > 1 && end !== '-') marks.push({ type: 'bar', points: bar(line[line.length - 2], line[line.length - 1], size) });
  return { paths: clipOutside(line, [ring]), marks };
}

function squareWord(t, nums, zoom, end) {
  const c = (2 / t.n) * PX * zoom, pos = Object.fromEntries(t.places.map((p) => [p.id, [p.at[0] * PX * zoom, p.at[1] * PX * zoom]]));
  const r = Math.min(0.048 * PX, 0.16 * c), gap = Math.min(0.085 * PX, 0.16 * c);
  const back = (p) => [p[0] / PX, p[1] / PX], backAll = (ps) => ps.map(back);
  if (end === 'C' && nums.length > 2 && nums[0] === nums[nums.length - 1]) {
    return { paths: [backAll(closedLine(nums, pos, gap))], marks: [], closed: true };
  }
  const g = squareLine(nums, pos, gap);
  let pts = g.points, e = g.end;
  const s = g.start, one = pts.length === 1;
  if (!one && end !== 'O' && dist(s, e) < 3 * r) { // ending on the start cell: stop short of its circle
    const from = pts[pts.length - 2], L = dist(from, e);
    if (L > 4 * r) { const k = (2.6 * r) / L; e = [e[0] - (e[0] - from[0]) * k, e[1] - (e[1] - from[1]) * k]; pts = [...pts.slice(0, -1), e]; }
  }
  const circles = nums.length > 1 && nums[0] === nums[1] ? [] : [{ type: 'start', c: s, r }]; // a doubled opening has its hooks instead
  if (!one && end === 'O') circles.push({ type: 'end', c: e, r });
  const marks = circles.map((m) => ({ ...m, c: back(m.c), r: m.r / PX }));
  for (const h of crookHooks(nums, pos, r * 1.3)) marks.push({ type: 'hook', points: backAll(quad(h)) });
  if (!one && end === 'T') marks.push({ type: 'bar', points: backAll(bar(pts[pts.length - 2], e, r * 1.25)) });
  return { paths: one ? [] : clipOutside(pts, circles).map(backAll), marks };
}

/**
 * Trace words on a template. `words` is a list of lists of place ids (petal ids or cell numbers).
 * options.ends: per word 'T' bar, 'O' circle, '-' nothing, 'C' closed (default: a bar).
 * options.zoom: enlarge the layout while the marks keep their size (used for the finished sigil).
 */
export function trace(templateId, words, { ends = 'T', zoom = 1 } = {}) {
  const t = typeof templateId === 'string' ? template(templateId) : templateId;
  const strokes = words.filter((w) => w.length).map((w, i) => {
    const end = ends.length > 1 ? ends[i] || 'T' : ends;
    return { ...(t.kind === 'rose' ? roseWord : squareWord)(t, w, zoom, end), places: w };
  });
  return { template: t.id, words, strokes, zoom, bounds: strokes.length ? bounds(outline(strokes)) : { x0: 0, x1: 0, y0: 0, y1: 0 } };
}

/** A sigil drawn as its source prints it (printed.js), rather than derived by rule. */
export function fromPrint(t, print, zoom = 1) {
  const z = (p) => [p[0] * zoom, p[1] * zoom], mark = (r) => Math.min(Math.max(r, 0.028 * Math.min(zoom, 1.5)), 0.05);
  const strokes = print.strokes.map((s, i) => {
    const rings = s.rings.map(([x, y, r], k) => ({ type: k === 0 ? 'start' : 'end', c: z([x, y]), r: mark(r * zoom) }));
    const bars = s.bars.map(([p, q]) => {
      const m = z([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]), L = dist(p, q) || 1, h = mark((L / 2) * zoom) / L;
      return { type: 'bar', points: [[m[0] - (q[0] - p[0]) * h, m[1] - (q[1] - p[1]) * h], [m[0] + (q[0] - p[0]) * h, m[1] + (q[1] - p[1]) * h]] };
    });
    return { paths: clipOutside(s.line.map(z), rings), marks: [...rings, ...(s.extra ? [{ type: 'hook', points: s.extra.map(z) }] : []), ...bars], places: print.words[i] };
  });
  return { template: t.id, words: print.words, strokes, zoom, bounds: bounds(outline(strokes)), printed: true };
}

export const outline = (strokes) => strokes.flatMap((s) => [
  ...s.paths.flat(), ...s.marks.flatMap((m) => m.points || [[m.c[0] - m.r, m.c[1] - m.r], [m.c[0] + m.r, m.c[1] + m.r]])]);

/** The sigil on its own: the layout enlarged to fill the unit circle, marks at their usual size, centred. */
export function finish(templateId, words, { ends = 'T', radius = 0.8, print = null } = {}) {
  const draw = (zoom) => (print ? fromPrint(templateId, print, zoom) : trace(templateId, words, { ends, zoom }));
  let zoom = 1, s = draw(1);
  for (let i = 0; i < 4; i++) {
    const { x0, x1, y0, y1 } = s.bounds, half = Math.max(x1 - x0, y1 - y0) / 2;
    if (half < 1e-6) break;
    const next = Math.min(3.2, (zoom * radius) / Math.max(half, 0.08));
    if (Math.abs(next - zoom) < 0.002) break;
    zoom = next;
    s = draw(zoom);
  }
  const { x0, x1, y0, y1 } = s.bounds, dx = -(x0 + x1) / 2, dy = -(y0 + y1) / 2, mv = (p) => [p[0] + dx, p[1] + dy];
  const strokes = s.strokes.map((w) => ({ ...w, paths: w.paths.map((p) => p.map(mv)), marks: w.marks.map((m) => (m.points ? { ...m, points: m.points.map(mv) } : { ...m, c: mv(m.c) })) }));
  return { ...s, strokes, bounds: bounds(outline(strokes)) };
}
