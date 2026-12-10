// The #/api/ routes: the page shows plain JSON (or an SVG), for a script that drives a browser.
import { ANGELS, DISCLAIMER, loadLexicon, loadScripts, makeSigil, readSigil, TEMPLATES, toHebrew, toSVG } from '../engine/index.js';
import { path } from './route.js';
const slim = (tr) => tr && { ...tr, parts: tr.parts.map(({ name, ...p }) => p), ...(tr.certain ? {} : { note: DISCLAIMER }) };
export async function answer({ api, args, options }) {
  let out, svg = null;
  try {
    await loadLexicon();
    const [a, ...rest] = args, text = rest.join('/');
    if (api === 'templates') out = TEMPLATES.map((t) => ({ id: t.id, name: t.name, script: t.script, source: t.source, places: t.places.map((p) => ({ id: p.id, label: p.label, at: p.at })) }));
    else if (api === 'angels') out = ANGELS;
    else if (api === 'hebrew') out = slim(toHebrew(args.join('/')));
    else if (api === 'read') out = readSigil(a, path.read(text));
    else if (api === 'draw' || api === 'svg') {
      const m = makeSigil(a, text, { hebrew: options.he });
      if (!m.words.flat().length) throw new Error('There are no letters in that to draw.');
      if (options.ring) await loadScripts();
      svg = toSVG(m.finished, { color: options.color || '#111111', background: options.background || null, ring: options.ring || '', ringScript: options.script || 'hebrew', title: `Sigil of ${text}` });
      out = { template: m.template, text, hebrew: m.hebrew, value: m.value, words: m.words, printed: !!m.printed, translation: slim(m.translation), svg };
    } else out = { routes: ['api/templates', 'api/draw/<template>/<text>?he=&color=&background=&ring=&script=', 'api/angels', 'api/svg/<template>/<text>', 'api/read/<template>/<places joined by ">", words by "|">', 'api/hebrew/<text>'] };
  } catch (e) { out = { error: e.message }; svg = null; }
  const pre = document.createElement('pre');
  pre.id = 'answer';
  pre.textContent = api === 'svg' && svg ? svg : JSON.stringify(out, null, 2);
  document.getElementById('app').replaceChildren(pre);
}
