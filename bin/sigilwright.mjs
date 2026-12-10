#!/usr/bin/env node
// Command line for scripts and other programs. Prints JSON unless --svg is given.
import { writeFileSync } from 'node:fs';
import { ANGELS, DISCLAIMER, loadLexicon, loadScripts, makeSigil, readSigil, TEMPLATES, toHebrew, toSVG } from '../js/engine/index.js';

const HELP = `sigilwright draw <template> <text> [--hebrew WORD] [--repeats yes] [--svg FILE|-] [--color C] [--background C] [--ring TEXT] [--script NAME] [--size N]
sigilwright read <template> <places>       places joined by ">", words by "|":  "mem>yod>kaph>aleph>lamed"
sigilwright hebrew <text>                  the Hebrew, how it was found, and the other choices
sigilwright angels                         the ready-made angels, each with the Name that goes round it
sigilwright templates                      every template and its places`;
const argv = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) { if (argv[i + 1] === undefined) { console.error(`${argv[i]} needs a value`); process.exit(1); } opt[argv[i].slice(2)] = argv[++i]; } else pos.push(argv[i]);
const [cmd, a, ...rest] = pos, say = (x) => console.log(JSON.stringify(x, null, 2));
const slim = (tr) => tr && { hebrew: tr.hebrew, certain: tr.certain, dropped: tr.dropped, parts: tr.parts.map(({ name, ...p }) => p), ...(tr.certain ? {} : { note: DISCLAIMER }) };
try {
  if (cmd === 'templates') say(TEMPLATES.map((t) => ({ id: t.id, name: t.name, script: t.script, source: t.source, places: t.places.map((p) => p.id) })));
  else if (cmd === 'angels') say(ANGELS);
  else if (cmd === 'hebrew' && a) { await loadLexicon(); say(slim(toHebrew([a, ...rest].join(' ')))); }
  else if (cmd === 'read' && rest[0]) {
    await loadLexicon();
    say(readSigil(a, rest[0].split('|').map((w) => w.split('>').map((x) => (/^\d+$/.test(x) ? +x : x)))));
  } else if (cmd === 'draw' && rest.length) {
    await loadLexicon();
    if (opt.hebrew && !/[א-ת]/.test(opt.hebrew)) throw new Error('--hebrew needs Hebrew letters.');
    const s = makeSigil(a, rest.join(' '), { hebrew: opt.hebrew, repeats: opt.repeats === 'yes' });
    if (!s.words.flat().length) throw new Error('There are no letters in that to draw.');
    if (opt.ring) await loadScripts();
    const svg = toSVG(s.finished, { color: opt.color || '#111111', background: opt.background, ring: opt.ring || '', ringScript: opt.script || 'hebrew', size: +opt.size || 1000, title: `Sigil of ${s.text}` });
    if (opt.svg === '-') console.log(svg);
    else {
      if (opt.svg) writeFileSync(opt.svg, svg);
      say({ template: s.template, text: s.text, hebrew: s.hebrew, value: s.value, words: s.words, translation: slim(s.translation), ...(opt.svg ? { saved: opt.svg } : { svg }) });
    }
  } else { console.log(HELP); process.exitCode = cmd && cmd !== 'help' ? 1 : 0; }
} catch (e) { console.error(e.message); process.exitCode = 1; }
