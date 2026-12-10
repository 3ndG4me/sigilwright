import * as engine from '../engine/index.js';
import { change } from './dom.js';
import { chooser } from './chooser.js';
import { parse, toHash } from './route.js';
import { answer } from './api.js';
import { dictionary } from './dictionary.js';

const root = document.getElementById('app');
let room = null, turn = 0;
async function route() {
  const mine = ++turn;
  const r = parse(location.hash);
  if (r.api) { room?.close(); room = null; await answer(r); return; }
  // The page changes a moment later, inside a view transition. The last address asked for wins.
  const swap = (build) => { const old = room; room = null; change(() => { old?.close(); if (mine === turn) build(); }); };
  if (r.page === 'angels') {
    if (room?.id === 'angels') { room.set(r); return; }
    const { gallery } = await import('./gallery.js');
    if (mine === turn) swap(() => { room = gallery(root, r); });
    return;
  }
  if (!r.template) { swap(() => chooser(root)); return; }
  let t;
  try { t = engine.template(r.template); } catch { location.replace('#/'); return; }
  if (room && room.id === t.id) { room.set(r); return; }
  const { stage } = await import('./stage.js');
  if (mine === turn) swap(() => { room = stage(root, t, r); });
}
addEventListener('hashchange', route);
// The same engine for scripts: sigilwright.makeSigil('rose-hebrew', 'Michael'), or the #/api/ routes in the README.
window.sigilwright = { ...engine, toHash, ready: dictionary.load().then(() => room?.refresh()) };
route();
