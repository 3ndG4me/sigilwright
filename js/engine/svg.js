// A finished sigil as an SVG string, with nothing hidden behind shapes: lines really stop at the circles.
import { outline } from './sigil.js';
import { thebanLetter } from './theban.js';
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

/** options: size, color, width (line, as a fraction of the half-size), background, ring (text set round the sigil), title */
export function toSVG(sigil, { size = 1000, color = '#111111', width = 0.026, background = null, ring = '', ringScript = 'text', font = '', title = 'Sigil' } = {}) {
  const k = size / 2, half = ring ? 0.62 : 1, m = k * half, w = f(width * m * 1.0);
  const far = Math.max(1e-6, ...outline(sigil.strokes).map((p) => Math.hypot(p[0], p[1])));
  const s = ring ? Math.min(1, 0.95 / far) : 1;
  const lines = strokePaths(sigil, m * s).map((p) => `<path d="${p.d}"/>`).join('');
  let extra = '';
  if (ring) {
    const chars = [...ring.trim().replace(/\s+/g, ' ')], n = chars.length, rtl = /[א-ת]/.test(ring), r = k * 0.8, fs = Math.min(k * 0.16, (2 * Math.PI * r) / n * 0.95);
    extra = `<g fill="none" stroke="${esc(color)}" stroke-width="${f(w * 0.6)}"><circle r="${f(k * 0.69)}"/><circle r="${f(k * 0.93)}"/></g>` +
      `<g fill="${esc(color)}" font-family="'Frank Ruhl Libre', 'Times New Roman', serif" font-size="${f(fs)}" text-anchor="middle">` +
      chars.map((c, i) => {
        const g = ringScript === 'theban' && thebanLetter(c);
        if (ringScript === 'theban') return g ? `<path transform="rotate(${f((360 * i) / n)}) translate(0 ${f(-k * 0.81)}) scale(${+(Math.min(fs * 0.62, k * 0.11) / 1000).toFixed(5)}) translate(-500 -500)" d="${g[1]}"/>` : '';
        const a = ((rtl ? -1 : 1) * 360 * i) / n; return c === ' ' ? '' : `<text transform="rotate(${f(a)}) translate(0 ${f(-r + fs * 0.34)})">${esc(c)}</text>`; }).join('') + '</g>';
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-k} ${-k} ${size} ${size}" width="${size}" height="${size}" role="img"><title>${esc(title)}</title>` + (font && ring ? `<style>@font-face{font-family:'Frank Ruhl Libre';src:url(${font})}</style>` : '') +
    (background ? `<rect x="${-k}" y="${-k}" width="${size}" height="${size}" fill="${esc(background)}"/>` : '') +
    `<g fill="none" stroke="${esc(color)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${lines}</g>${extra}</svg>`;
}
