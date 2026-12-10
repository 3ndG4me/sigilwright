// A finished sigil as an SVG string, with nothing hidden behind shapes: lines really stop at the circles.
import { outline } from './sigil.js';
import { RING, setRing, spellRing } from './ring.js';
const f = (x) => +x.toFixed(2);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const pathData = (pts, k = 1, closed = false) => 'M' + pts.map((p) => `${f(p[0] * k)},${f(p[1] * k)}`).join('L') + (closed ? 'Z' : '');
export const circleData = (c, r, k = 1) => `M${f((c[0] + r) * k)},${f(c[1] * k)}A${f(r * k)},${f(r * k)} 0 1 1 ${f((c[0] - r) * k)},${f(c[1] * k)}A${f(r * k)},${f(r * k)} 0 1 1 ${f((c[0] + r) * k)},${f(c[1] * k)}Z`;

/** Every stroke as path data, in drawing order: [{ d, word, kind }]. */
export function strokePaths(sigil, k = 1) {
  return sigil.strokes.flatMap((s, word) => {
    const start = s.marks.filter((m) => m.type === 'start'), rest = s.marks.filter((m) => m.type !== 'start');
    const mark = (m) => ({ d: m.points ? pathData(m.points, k) : circleData(m.c, m.r, k), word, kind: m.type });
    return [...start.map(mark), ...s.paths.map((p) => ({ d: pathData(p, k, s.closed), word, kind: 'line' })), ...rest.map(mark)];
  });
}

/** How much smaller a finished sigil is drawn inside a ring. */
export const ringScale = (sigil) => Math.min(1, RING.sigil / Math.max(1e-6, ...outline(sigil.strokes).map((p) => Math.hypot(p[0], p[1]))));
/** The same sigil, k times the size: its line may then be drawn at the usual thickness. */
export function scaled(sigil, k) {
  const z = (p) => [p[0] * k, p[1] * k], { x0, x1, y0, y1 } = sigil.bounds;
  return { ...sigil, bounds: { x0: x0 * k, x1: x1 * k, y0: y0 * k, y1: y1 * k }, strokes: sigil.strokes.map((s) => ({ ...s, paths: s.paths.map((p) => p.map(z)), marks: s.marks.map((m) => (m.points ? { ...m, points: m.points.map(z) } : { ...m, c: z(m.c), r: m.r * k })) })) };
}
/**
 * options: size, color, width (line, as a fraction of the half-size), background, title, and
 * ring (words set round the sigil: call loadScripts() first) with ringScript (see SCRIPTS in ring.js).
 */
export function toSVG(sigil, { size = 1000, color = '#111111', width = 0.026, background = null, ring = '', ringScript = 'hebrew', title = 'Sigil' } = {}) {
  const k = size / 2, words = ring && ring.trim() ? setRing(spellRing(ring, ringScript)) : null, m = words ? k * ringScale(sigil) : k, w = f(width * k * (words ? 0.72 : 1));
  const lines = strokePaths(sigil, m).map((p) => `<path d="${p.d}"/>`).join('');
  const extra = words ? `<g fill="none" stroke="${esc(color)}" stroke-width="${f(w * 0.62)}"><circle r="${f(k * RING.inner)}"/><circle r="${f(k * RING.outer)}"/></g><g fill="${esc(color)}">` +
    words.map((g) => `<path transform="translate(${f(g.at[0] * k)} ${f(g.at[1] * k)}) rotate(${f(g.turn)}) scale(${+(g.scale * k).toFixed(5)})" d="${g.d}"/>`).join('') + '</g>' : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-k} ${-k} ${size} ${size}" width="${size}" height="${size}" role="img"><title>${esc(title)}</title>` +
    (background ? `<rect x="${-k}" y="${-k}" width="${size}" height="${size}" fill="${esc(background)}"/>` : '') +
    `<g fill="none" stroke="${esc(color)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${lines}</g>${extra}</svg>`;
}
