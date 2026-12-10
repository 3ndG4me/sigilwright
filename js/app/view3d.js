// The sigil on its own, as solid metal in the air. Drag to turn it.
import * as T from '../../vendor/three.js';
import { still } from './dom.js';
import { sameShape, solidParts } from './solid.js';

/** look: { sigil, ring, color }: the finished sigil, what setRing returned or null, and any CSS colour. */
export function mount(board, look) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.toneMapping = T.NeutralToneMapping; gl.toneMappingExposure = 1.15; gl.outputColorSpace = T.SRGBColorSpace;
  gl.domElement.className = 'solid'; gl.domElement.setAttribute('role', 'img'); gl.domElement.setAttribute('aria-label', 'The sigil in three dimensions. Drag to turn it.');
  board.append(gl.domElement);
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(30, 1, 0.1, 40), pm = new T.PMREMGenerator(gl), env = pm.fromScene(new T.RoomEnvironment(), 0.03);
  scene.environment = env.texture; scene.environmentIntensity = 0.75;
  eye.position.set(0, 0, 4.3);
  const hands = new T.OrbitControls(eye, gl.domElement);
  Object.assign(hands, { enableDamping: !still(), enablePan: false, minDistance: 1.8, maxDistance: 9 });
  let held = still(), since = 0;
  gl.domElement.addEventListener('pointerdown', () => { held = true; }, { once: true });
  const key = new T.DirectionalLight(0xffffff, 2.6), rim = new T.DirectionalLight(0xffffff, 1.4); key.position.set(-2, 3, 4); rim.position.set(3, -1, -3); scene.add(key, rim);

  const metal = new T.MeshPhysicalMaterial({ metalness: 0.92, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.18 });
  const turn = new T.Group(), body = new T.Group(); body.rotation.x = Math.PI; turn.add(body); scene.add(turn); // the engine's y runs down the page
  let parts = [], t0 = 0, total = 0, now = look;
  const clear = () => { for (const p of parts) if (!p.shared) p.geometry.dispose(); body.clear(); parts = []; };
  function build(play) {
    clear();
    parts = solidParts(T, now.sigil, now.ring ? 0.021 : 0.028, now.ring); total = 0;
    for (const p of parts) { p.from = total; total += p.length; p.mesh = new T.Mesh(p.geometry, metal); p.done = play && !still() ? 0 : 1; p.place(p.mesh, p.done); body.add(p.mesh); }
    t0 = play ? 0 : -1e6;
  }
  metal.color.set(look.color); build(true);
  const size = new ResizeObserver(() => { const { width: w, height: hh } = board.getBoundingClientRect(); gl.setSize(w, hh, false); eye.aspect = w / hh; eye.fov = w < hh ? 30 * Math.min(1.8, hh / w) : 30; eye.updateProjectionMatrix(); });
  size.observe(board);
  gl.setAnimationLoop((time) => {
    t0 = t0 || time; since = since || time;
    const u = still() ? 1 : Math.min(1, (time - t0) / Math.min(3600, 900 + total * 420)), here = (u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2) * total;
    for (const p of parts) { const k = Math.min(1, Math.max(0, (here - p.from) / Math.max(p.length, 1e-6))); if (p.done !== k) { p.done = k; p.place(p.mesh, k); } }
    const s = (time - since) / 1000, goal = held ? 0 : Math.sin(s * 0.55) * 0.62, tip = held ? 0 : Math.sin(s * 0.37) * 0.14; // it sways until someone takes hold of it
    turn.rotation.y += (goal - turn.rotation.y) * 0.05; turn.rotation.x += (tip - turn.rotation.x) * 0.05;
    hands.update(); gl.render(scene, eye);
  });
  return {
    update(next, replay) { const shape = next.sigil !== now.sigil || JSON.stringify(next.ring) !== JSON.stringify(now.ring); metal.color.set(next.color); now = next; if (shape || replay) build(replay); },
    dispose() { gl.setAnimationLoop(null); size.disconnect(); hands.dispose(); clear(); sameShape.forEach((g) => g.dispose()); sameShape.clear(); metal.dispose(); env.dispose(); pm.dispose(); gl.dispose(); gl.domElement.remove(); },
  };
}
