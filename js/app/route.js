import { SCRIPTS } from '../engine/index.js';
//  #/                                     the templates
//  #/rose-hebrew?q=Michael                a word on a template; also he= (the Hebrew to use), repeats=1, view=sigil|3d
//                                         ring= (words set round it), script= (hebrew, theban, celestial, …), color=c8102e
//  #/names                                the Book of Names, every ready-made sigil; also q=, set=, script=, on=rose-english
//  #/square-sun?trace=6>32>3              a line traced by hand, words apart by "|"
//  #/api/draw/<template>/<text>           JSON instead of a page; also /api/read/<template>/<trace>, /api/hebrew/<text>,
//                                         /api/svg/<template>/<text>, /api/templates
export const path = {
  read: (x) => x.split('|').map((w) => w.split('>').filter(Boolean).map((p) => (/^\d+$/.test(p) ? +p : p))).filter((w) => w.length),
  write: (words) => words.filter((w) => w.length).map((w) => w.join('>')).join('|'),
};
const decode = (x) => { try { return decodeURIComponent(x); } catch { return x; } };
export function parse(hash) {
  const [p, query = ''] = hash.replace(/^#?\/?/, '').split(/\?(.*)/s), parts = p.split('/').filter(Boolean).map(decode), q = new URLSearchParams(query);
  if (parts[0] === 'api') return { api: parts[1] || 'help', args: parts.slice(2), options: Object.fromEntries(q) };
  const view = q.get('view'), color = /^[0-9a-f]{6}$/i.test(q.get('color') || '') ? `#${q.get('color').toLowerCase()}` : null, letters = SCRIPTS.some((s) => s.id === q.get('script')) ? q.get('script') : 'hebrew';
  if (['names', 'angels'].includes(parts[0])) return { page: 'names', set: q.get('set') || '', q: q.get('q') || '', script: letters, on: ['rose-english', 'rose-english-order'].includes(q.get('on')) ? q.get('on') : 'rose-hebrew' };
  return { template: parts[0] || null, q: q.get('q') || '', he: q.get('he') || null, mode: q.has('trace') ? 'trace' : 'type', words: path.read(q.get('trace') || ''), repeats: q.has('repeats'), view: ['sigil', '3d'].includes(view) ? view : 'template', ring: q.get('ring') || '', script: letters, color };
}
export function toHash({ template, q, he, mode, words, view, repeats, ring, script, color }) {
  const o = new URLSearchParams();
  if (mode === 'trace') o.set('trace', path.write(words || [])); else { if (q) o.set('q', q); if (he) o.set('he', he); if (repeats) o.set('repeats', '1'); }
  if (view && view !== 'template') o.set('view', view);
  if (ring?.trim()) { o.set('ring', ring.trim()); if (script && script !== 'hebrew') o.set('script', script); }
  if (color) o.set('color', color.slice(1));
  const x = o.toString().replace(/%3E/g, '>').replace(/%7C/g, '|');
  return `#/${template}${x ? `?${x}` : ''}`;
}
