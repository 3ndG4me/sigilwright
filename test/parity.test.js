// The JavaScript must draw what the reference figures draw.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { goldenDawnLine, GAP } from '../js/engine/trace_rose.js';
import { closedLine, squareLine } from '../js/engine/trace_square.js';
import { template } from '../js/engine/templates.js';

const fx = JSON.parse(readFileSync(new URL('./fixtures.json', import.meta.url)));
const close = (got, want, what) => {
  assert.equal(got.length, want.length, `${what}: ${got.length} points, want ${want.length}`);
  got.forEach((p, i) => assert.ok(Math.hypot(p[0] - want[i][0], p[1] - want[i][1]) < 1e-6, `${what}: point ${i} is ${p}, want ${want[i]}`));
};
test('Rose sigils match the reference figures', () => {
  const t = template('golden-dawn-rose'), at = Object.fromEntries(t.places.map((p) => [p.id, p.at]));
  for (const [w, f] of Object.entries(fx.rose)) {
    const g = goldenDawnLine(t.spell(w).map((x) => x.place), (l) => at[l], GAP);
    close(g.points, f.points, w);
    assert.deepEqual(g.crooks, f.crooks, w);
    close(g.nooses.map((n) => n.at), f.nooses.map((n) => n[0]), w);
  }
});
const planet = (k) => ({ sol: 'sun', luna: 'moon' }[k] || k);
for (const [kind, draw] of [['square', (...a) => squareLine(...a).points], ['closed', closedLine]]) {
  test(`Square sigils match the reference figures (${kind})`, () => {
    for (const [key, f] of Object.entries(fx[kind])) {
      const [p, w] = key.split(':'), t = template(planet(p)), c = (2 / t.n) * 165;
      const nums = t.spell(w).map((x) => x.place);
      assert.deepEqual(nums, f.nums, key);
      const pos = Object.fromEntries(t.places.map((x) => [x.id, [x.at[0] * 165, x.at[1] * 165]]));
      const got = draw(nums, pos, Math.min(0.085 * 165, 0.16 * c));
      try { close(got, f.points, key); } catch (e) {
        // two layouts of equal length: Python's choice is rounding noise. Never allowed for a name from the sources.
        const len = (ps) => ps.slice(1).reduce((n, q, i) => n + Math.hypot(q[0] - ps[i][0], q[1] - ps[i][1]), 0);
        if (f.sourced || kind === 'closed' || Math.abs(len(got) - len(f.points)) > 1e-6) throw e;
      }
    }
  });
}
