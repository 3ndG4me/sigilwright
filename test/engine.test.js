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
test('the two Roses are one template: the same petals, with Kaph and Tau changing places', () => {
  const at = (id) => Object.fromEntries(TEMPLATES.find((t) => t.id === id).places.map((p) => [p.id, p.at.map((v) => +v.toFixed(6))])), he = at('rose-hebrew'), en = at('rose-english');
  assert.deepEqual(Object.keys(he).filter((k) => String(he[k]) !== String(en[k])).sort(), ['kaph', 'tau']);
  assert.deepEqual(en.kaph, he.tau); assert.deepEqual(en.tau, he.kaph);
});
test('English: repeats are skipped unless asked for, and a worked example stays as printed', () => {
  assert.equal(makeSigil('rose-english', 'clarity').words.flat().length, 6);
  assert.equal(makeSigil('rose-english', 'clarity', { repeats: true }).words.flat().length, 7);
  assert.deepEqual(makeSigil('rose-english', 'magick').words, [['mem', 'aleph', 'gimel', 'yod', 'cheth', 'kaph']]);
  assert.equal(toHebrew('שלום world').parts.length, 2);
});
test('numbers and addresses', () => {
  assert.equal(gematria('מיכאל'), 101);
  const a = { template: 'square-sun', q: '', he: null, mode: 'trace', words: [[6, 32], [3]], view: '3d', repeats: false };
  assert.deepEqual(parse(toHash(a)), a);
  assert.doesNotThrow(() => parse('#/%E0%A4%A'));
  assert.throws(() => readSigil('rose-hebrew', [['foo', 'bar']]), /no place "foo"/);
  assert.throws(() => makeSigil(undefined, 'x'), /No template/);
});

test('everyday words give the sense a sigil is made for', () => {
  for (const [en, he] of [['love', 'אהבה'], ['home', 'בית'], ['will', 'רצון'], ['heal', 'ריפא'], ['release', 'שחרור'], ['safe', 'בטוח'], ['dragon', 'דרקון'], ['protection', 'הגנה']]) {
    const r = toHebrew(en);
    assert.equal(r.hebrew, he, en); assert.ok(!r.certain, en);
  }
});
