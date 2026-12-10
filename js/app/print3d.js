// What the printer will make: the STL file itself, read back and laid on a print bed ruled in centimetres. Drag to turn it.
import * as T from '../../vendor/three.js';
import { stl } from './solid.js';

/** show(sigil, ring, { width, disc, color, ink }) draws the file and returns { file, size: [x, y, z] in mm }. */
export function printBed(box) {
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true }), scene = new T.Scene(), eye = new T.PerspectiveCamera(30, 1, 0.1, 5000), pm = new T.PMREMGenerator(gl), env = pm.fromScene(new T.RoomEnvironment(), 0.04);
  gl.setPixelRatio(Math.min(2, devicePixelRatio)); gl.toneMapping = T.NeutralToneMapping; gl.outputColorSpace = T.SRGBColorSpace;
  gl.domElement.setAttribute('role', 'img'); gl.domElement.setAttribute('aria-label', 'The print, as the file has it. Drag to turn it.');
  box.append(gl.domElement);
  scene.environment = env.texture; scene.environmentIntensity = 0.22; eye.up.set(0, 0, 1);
  const sun = new T.DirectionalLight(0xffffff, 2.5); sun.position.set(-3, 2, 1.25); scene.add(sun);
  const plastic = new T.MeshPhysicalMaterial({ metalness: 0, roughness: 0.55 }), hands = new T.OrbitControls(eye, gl.domElement);
  Object.assign(hands, { enablePan: false, enableDamping: true });
  let mesh = null, bed = null, was = 0;
  const fit = new ResizeObserver(() => { const r = box.getBoundingClientRect(); if (!r.width) return; gl.setSize(r.width, r.height, false); eye.aspect = r.width / r.height; eye.updateProjectionMatrix(); });
  fit.observe(box);
  gl.setAnimationLoop(() => { hands.update(); gl.render(scene, eye); });
  return {
    show(sigil, ring, { width, disc, color, ink }) {
      const file = stl(T, sigil, ring, { width, disc }), d = new DataView(file), n = d.getUint32(80, true), at = new Float32Array(n * 9), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (let i = 0; i < n; i++) for (let j = 0; j < 9; j++) { const x = at[i * 9 + j] = d.getFloat32(84 + i * 50 + 12 + j * 4, true), a = j % 3; if (x < lo[a]) lo[a] = x; if (x > hi[a]) hi[a] = x; }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(at, 3)); g.computeVertexNormals();
      if (mesh) { scene.remove(mesh, bed); mesh.geometry.dispose(); bed.geometry.dispose(); bed.material.dispose(); }
      plastic.color.set(color).lerp(new T.Color('#808080'), 0.14); // white and black plastic still show their edges
      mesh = new T.Mesh(g, plastic);
      const cells = Math.ceil((width * 1.25) / 20) * 2;
      bed = new T.GridHelper(cells * 10, cells, ink, ink); bed.material.transparent = true; bed.material.opacity = 0.22; bed.rotation.x = Math.PI / 2; bed.position.z = -0.02 * width / 80;
      scene.add(mesh, bed);
      if (width !== was) { const k = was ? width / was : 1; if (was) eye.position.multiplyScalar(k); else eye.position.set(-0.35 * width, -1.35 * width, 1.75 * width); was = width; Object.assign(hands, { minDistance: width * 0.6, maxDistance: width * 5 }); }
      return { file, size: hi.map((x, a) => x - lo[a]) };
    },
    dispose() { gl.setAnimationLoop(null); fit.disconnect(); hands.dispose(); mesh?.geometry.dispose(); bed?.geometry.dispose(); plastic.dispose(); env.dispose(); pm.dispose(); gl.dispose(); gl.domElement.remove(); },
  };
}
