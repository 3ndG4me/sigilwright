// The sigil as a solid metal line above its template. Drag to turn it.
import * as T from '../../vendor/three.js';
import { still } from './dom.js';
import { labelSize, labelTilt, ROSE_CROSS } from './wheel.js';
import { solidParts } from './solid.js';

function paint(t, room) { // the template as a picture for the plate
  const N = 2048, c = document.createElement('canvas'), x = c.getContext('2d'), R = N / 2 - 14;
  c.width = c.height = N; x.translate(N / 2, N / 2);
  const rad = (d) => (d * Math.PI) / 180;
  x.lineWidth = t.kind === 'rose' ? 9 : 5; x.strokeStyle = room.line; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.fillStyle = room.bg;
  if (t.kind === 'rose') { x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill(); } else x.fillRect(-R, -R, 2 * R, 2 * R);
  for (const p of t.places) {
    x.beginPath();
    if (p.size) x.rect((p.at[0] - p.size / 2) * R, (p.at[1] - p.size / 2) * R, p.size * R, p.size * R);
    else { x.arc(0, 0, p.r1 * R, rad(p.angle - p.span / 2), rad(p.angle + p.span / 2)); x.arc(0, 0, p.r0 * R, rad(p.angle + p.span / 2), rad(p.angle - p.span / 2), true); x.closePath(); }
    if (p.fill) { x.fillStyle = p.fill; x.fill(); }
    x.stroke();
    x.fillStyle = p.ink || room.ink;
    x.font = `${p.ink ? 700 : 500} ${(labelSize(p) / 500) * R}px "Frank Ruhl Libre", serif`;
    x.save(); x.translate(p.at[0] * R, p.at[1] * R); x.rotate((labelTilt(p) * Math.PI) / 180); x.fillText(p.label, 0, R * 0.008); x.restore();
  }
  if (t.kind === 'rose') {
    const k = R / 250, poly = (a, f) => { x.beginPath(); for (let i = 0; i < a.length; i += 2) x.lineTo(a[i] * k, a[i + 1] * k); x.closePath(); x.fillStyle = f; x.fill(); }, dot = (a, b, r, f) => { x.beginPath(); x.arc(a * k, b * k, r * k, 0, 7); x.fillStyle = f; x.fill(); };
    dot(0, 0, 70, '#fff'); ROSE_CROSS.leaves.forEach((a) => poly(a, '#22b04b')); poly(ROSE_CROSS.cross, '#ffcf33');
    ROSE_CROSS.rose.forEach(([a, b]) => { dot(a, b, 16.8, '#7a0000'); dot(a, b, 16, '#e3261f'); }); dot(0, 0, 9.3, '#f2b51d');
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

export function mount(board, t, room, made) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true });
  gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
  gl.toneMapping = T.NeutralToneMapping; gl.outputColorSpace = T.SRGBColorSpace;
  gl.domElement.className = 'solid'; gl.domElement.setAttribute('role', 'img'); gl.domElement.setAttribute('aria-label', 'The sigil in three dimensions. Drag to turn it.');
  board.append(gl.domElement);
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(32, 1, 0.1, 40), pm = new T.PMREMGenerator(gl), env = pm.fromScene(new T.RoomEnvironment(), 0.04);
  scene.environment = env.texture; scene.environmentIntensity = 0.5;
  const hands = new T.OrbitControls(eye, gl.domElement);
  Object.assign(hands, { enableDamping: !still(), enablePan: false, minDistance: 2.2, maxDistance: 9, autoRotate: !still(), autoRotateSpeed: 0.9, maxPolarAngle: Math.PI * 0.94 });
  eye.position.set(0.7, 2.9, 2.9); hands.target.set(0, 0.06, 0);
  gl.domElement.addEventListener('pointerdown', () => { hands.autoRotate = false; }, { once: true });

  const key = new T.SpotLight(0xffffff, 34, 0, 0.5, 0.7); key.position.set(-1.8, 4.6, 1.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004; key.shadow.radius = 5; scene.add(key, key.target);
  const tex = paint(t, room), depth = 0.05, face = new T.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.02 });
  const edge = new T.MeshStandardMaterial({ color: t.kind === 'rose' ? '#c9a227' : room.ink, roughness: 0.4, metalness: 0.6 });
  const plate = new T.Mesh(t.kind === 'rose' ? new T.CylinderGeometry(1, 1, depth, 160) : new T.BoxGeometry(2, depth, 2), edge), top = new T.Mesh(t.kind === 'rose' ? new T.CircleGeometry(1, 160) : new T.PlaneGeometry(2, 2), face);
  plate.position.y = -depth / 2; top.rotation.x = -Math.PI / 2; top.position.y = 0.001; top.receiveShadow = true; scene.add(plate, top);

  const metal = new T.MeshPhysicalMaterial({ color: room.metal, metalness: 1, roughness: 0.2, clearcoat: 0.5, clearcoatRoughness: 0.15 });
  const body = new T.Group(); body.rotation.x = Math.PI / 2; body.position.y = 0.2; scene.add(body); // the engine's y runs down the page, towards the viewer
  let parts = [], t0 = 0, total = 0;
  function build(m) {
    body.traverse((o) => o.geometry?.dispose()); body.clear();
    parts = solidParts(T, m.onTemplate, 0.023); total = 0;
    for (const p of parts) { p.from = total; total += p.length; p.mesh = new T.Mesh(p.geometry, metal); p.mesh.castShadow = true; p.place(p.mesh, still() ? 1 : 0); body.add(p.mesh); }
    t0 = 0;
  }
  build(made);
  const size = new ResizeObserver(() => { const { width: w, height: hh } = board.getBoundingClientRect(); gl.setSize(w, hh, false); eye.aspect = w / hh; eye.fov = w < hh ? 32 * Math.min(1.7, hh / w) : 32; eye.updateProjectionMatrix(); });
  size.observe(board);
  gl.setAnimationLoop((now) => {
    t0 = t0 || now;
    const u = still() ? 1 : Math.min(1, (now - t0) / Math.min(3200, 900 + total * 420)), here = (u < 0.5 ? 2 * u * u : 1 - (2 - 2 * u) ** 2 / 2) * total;
    for (const p of parts) { const k = Math.min(1, Math.max(0, (here - p.from) / Math.max(p.length, 1e-6))); if (p.done !== k) { p.done = k; p.place(p.mesh, k); } }
    body.position.y = 0.2 + (still() ? 0 : Math.sin(now / 1500) * 0.02);
    hands.update(); gl.render(scene, eye);
  });
  return {
    update: build,
    dispose() { gl.setAnimationLoop(null); size.disconnect(); hands.dispose(); body.traverse((o) => o.geometry?.dispose()); plate.geometry.dispose(); top.geometry.dispose(); tex.dispose(); env.dispose(); pm.dispose(); gl.dispose(); gl.domElement.remove(); },
  };
}
