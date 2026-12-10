import test from 'node:test';
import assert from 'node:assert/strict';
import { gematria, loadLexicon, makeSigil, nearNames, NAMES, readSigil, TEMPLATES, toHebrew, toSVG } from '../js/engine/index.js';
import { PRINTED } from '../js/engine/printed.js';
import { parse, toHash } from '../js/app/route.js';

await loadLexicon();
test('a known name always gives its sourced Hebrew', () => {
  for (const [en, he] of [['Michael', 'מיכאל'], ['metatron', 'מטטרון'], ['Wisdom', 'חכמה'], ['victory', 'נצח'], ['Hagiel', 'הגיאל']]) {
    const r = toHebrew(en);
    assert.equal(r.hebrew, he, en); assert.ok(r.certain, en);
  }
});
test('anything else is marked as a translation or a spelling', () => {
  assert.equal(toHebrew('protection').parts[0].method, 'dictionary'); assert.equal(toHebrew('protection').certain, false);
  assert.equal(toHebrew('zzorblax').parts[0].method, 'sound');
  assert.equal(nearNames('Metatorn')[0].name, 'Metatron');
});
test('every sourced name draws on every template, and reads back as itself', () => {
  for (const t of TEMPLATES) for (const n of NAMES) {
    const m = makeSigil(t.id, n.names[0], t.script === 'hebrew' ? { hebrew: n.he } : {});
    assert.ok(toSVG(m.finished).length > 200 && !/NaN|undefined/.test(toSVG(m.finished)), `${t.id} ${n.names[0]}`);
    if (t.script === 'hebrew') assert.ok(readSigil(t.id, m.words).exact.some((e) => e.hebrew === n.he), `${t.id} reads ${n.he}`);
    else assert.ok(readSigil(t.id, m.words).exact.some((e) => e.hebrew === n.he || e.word === n.names[0]), `${t.id} reads ${n.names[0]}`);
  }
});
test('the sigils the Golden Dawn prints are drawn as printed', () => {
  for (const key of Object.keys(PRINTED)) {
    const [t, he] = key.split(':'), m = makeSigil(t, he);
    assert.ok(m.printed, key); assert.equal(m.finished.strokes.length, PRINTED[key].strokes.length);
  }
});
test('finished sigils fit their frame', () => {
  for (const t of TEMPLATES) for (const w of ['protection', 'love', 'Metatron', 'an']) {
    const b = makeSigil(t.id, w).finished.bounds;
    assert.ok(Math.max(Math.abs(b.x0), b.x1, Math.abs(b.y0), b.y1) < 0.95, `${t.id} ${w}`);
  }
});
test('numbers and addresses', () => {
  assert.equal(gematria('מיכאל'), 101);
  const a = { template: 'square-sun', q: '', he: null, mode: 'trace', words: [[6, 32], [3]], view: '3d' };
  assert.deepEqual(parse(toHash(a)), a);
});
