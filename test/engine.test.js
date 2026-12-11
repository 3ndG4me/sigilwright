import test from 'node:test';
import assert from 'node:assert/strict';
import { ANGELS, gematria, loadLexicon, loadScripts, makeSigil, nearNames, NAMES, readSigil, readyFor, SCRIPTS, setRing, spellRing, TEMPLATES, toHebrew, toSVG } from '../js/engine/index.js';
import { PRINTED } from '../js/engine/printed.js';
import { parse, toHash } from '../js/app/route.js';
import { BLACK, discFor, WHITE } from '../js/app/finish.js';
import { stl } from '../js/app/solid.js';
import * as T from '../vendor/three.js';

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
  const a = { template: 'square-sun', q: '', he: null, mode: 'trace', words: [[6, 32], [3]], view: '3d', repeats: false, ring: '', script: 'hebrew', color: null };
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
await loadScripts();
test('the four quarters wear the Names of the pentagram ritual', () => {
  assert.deepEqual(ANGELS[0].angels.map((a) => [a.name, a.ring]), [['Raphael', 'YHVH'], ['Michael', 'ADNI'], ['Gabriel', 'AHIH'], ['Uriel', 'AGLA']]);
  assert.equal(readyFor('אוריאל')[0].ring, 'AGLA');
  for (const [ring, he] of [['YHVH', 'יהוה'], ['ADNI', 'אדני'], ['AHIH', 'אהיה'], ['AGLA', 'אגלא']]) assert.equal(spellRing(ring, 'hebrew').text, he);
});
test('each sign has its own arrangement of the Name', () => {
  const z = ANGELS.find((s) => s.id === 'zodiac').angels, said = z.map((a) => spellRing(a.ring, 'hebrew').text);
  assert.equal(new Set(said).size, 12);
  for (const x of said) assert.equal([...x].sort().join(''), [...'יהוה'].sort().join(''));
  assert.deepEqual([said[0], said[4], said[11]], ['יהוה', 'הויה', 'ההיו']);
});
test('every ready-made angel draws, with its ring in every script', () => {
  const ids = ANGELS.flatMap((s) => s.angels);
  assert.equal(ids.length, 222); assert.deepEqual(ANGELS.find((s) => s.id === 'shem').angels.length, 72);
  for (const a of ids) {
    const m = makeSigil(a.template || 'rose-hebrew', a.name, { hebrew: a.he });
    assert.equal(m.hebrew, a.he);
    assert.ok(NAMES.some((n) => n.he === a.he), a.name);
    for (const s of SCRIPTS) { const r = spellRing(a.ring, s.id); assert.deepEqual(r.lost, [], `${a.ring} in ${s.id}`); assert.ok(r.translation.every((t) => t.certain), a.ring); }
    assert.ok(!/NaN|undefined/.test(toSVG(m.finished, { ring: a.ring })));
  }
});
test('a ring says what was typed, in the script asked for', () => {
  assert.equal(spellRing('אגלא', 'theban').text, 'AGLA');
  assert.equal(spellRing('YHVH Tzabaoth, Haniel', 'malachim').words.length, 3);
  assert.deepEqual(spellRing('Μιχαήλ', 'theban').lost.length, 6);
  assert.equal(spellRing('Μιχαήλ', 'plain').words[0].length, 6);
  const four = setRing(spellRing('AGLA', 'hebrew')); // read from the right, so the second letter stands on the left
  assert.equal(four.length, 4); assert.ok(four[1].at[0] < -0.5); assert.ok(setRing(spellRing('AGLA', 'theban'))[1].at[0] > 0.5);
  assert.throws(() => spellRing('AGLA', 'runes'));
});
test('a ring and a colour survive the address', () => {
  const r = parse(toHash({ template: 'rose-hebrew', q: 'Uriel', view: '3d', ring: 'AGLA', script: 'theban', color: '#c8102e' }));
  assert.deepEqual([r.ring, r.script, r.color, r.view], ['AGLA', 'theban', '#c8102e', '3d']);
});
test('a disc is black, or white under a line too dark to see on black', () => {
  for (const c of ['#ffffff', '#f3efe6', '#f2c14e', '#e0201b', '#2f6bff', '#5646d6']) assert.equal(discFor(c), BLACK, c);
  for (const c of ['#111111', '#000000', '#1c0d00', '#00160c']) assert.equal(discFor(c), WHITE, c);
});
test('the disc ends at the height given, at least two millimetres up, with the sigil standing on it', () => {
  const { finished } = makeSigil('rose-hebrew', 'Michael');
  for (const width of [40, 80, 200]) {
    const { file, top } = stl(T, finished, null, { width, disc: true }), d = new DataView(file), n = d.getUint32(80, true);
    const z = Array.from({ length: n * 3 }, (_, i) => d.getFloat32(84 + Math.floor(i / 3) * 50 + 12 + (i % 3) * 12 + 8, true));
    assert.ok(top >= 1.999); assert.ok(Math.abs(Math.min(...z.slice(0, 9e4))) < 1e-3);
    assert.ok(z.filter((v) => Math.abs(v - top) < 1e-3).length >= 180 * 3, 'the disc has a flat top there'); assert.ok(z.some((v) => v > top + 0.3));
  }
  assert.equal(stl(T, finished, null, { disc: false }).top, 0);
});
test('the two English Roses differ only in K and Th', () => {
  const at = (id) => Object.fromEntries(TEMPLATES.find((t) => t.id === id).places.map((p) => [p.id, p.at])), he = at('rose-hebrew'), en = at('rose-english-order'), kr = at('rose-english');
  assert.deepEqual(en, he);
  assert.deepEqual(Object.keys(he).filter((k) => `${kr[k]}` !== `${he[k]}`).sort(), ['kaph', 'tau']);
  assert.deepEqual([kr.kaph, kr.tau], [he.tau, he.kaph]);
  const path = (id, w) => JSON.stringify(makeSigil(id, w).finished.strokes);
  assert.equal(path('rose-english', 'Uriel'), path('rose-english-order', 'Uriel')); assert.notEqual(path('rose-english', 'Michael'), path('rose-english-order', 'Michael'));
});
