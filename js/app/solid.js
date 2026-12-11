// A sigil as solid pieces: rods with round joints, tori for the circles, raised letters for the ring. Used by the 3D view and the STL file.
import { RING } from '../engine/index.js';

export const sameShape = new Map(); // outline -> geometry, so a letter used twice is cut once
function letter(T, g) {
  if (!sameShape.has(g.d)) {
    const path = new T.SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${g.d}"/></svg>`).paths[0];
    const geo = new T.ExtrudeGeometry(path.toShapes(), { depth: 150, curveSegments: 6, bevelEnabled: true, bevelThickness: 28, bevelSize: 16, bevelOffset: -8, bevelSegments: 2 });
    geo.translate(0, 0, -75);
    sameShape.set(g.d, geo);
  }
  return sameShape.get(g.d);
}
/** ring: what setRing returned, or null. r: the radius of the line. */
export function solidParts(T, sigil, r, ring = null) {
  const out = [], up = new T.Vector3(0, 1, 0);
  const ball = (p, k = 1) => out.push({ geometry: new T.SphereGeometry(r * k, 20, 14), length: 0.0001, place: (m, u) => { m.position.set(p[0], p[1], 0); m.visible = u > 0; } });
  const rod = (a, b) => {
    const A = new T.Vector3(a[0], a[1], 0), d = new T.Vector3(b[0] - a[0], b[1] - a[1], 0), L = d.length();
    if (L < 1e-5) return;
    const dir = d.clone().normalize();
    out.push({ geometry: new T.CylinderGeometry(r, r, L, 20), length: L, place: (m, u) => { m.visible = u > 0; m.quaternion.setFromUnitVectors(up, dir); m.scale.set(1, Math.max(u, 1e-4), 1); m.position.copy(A).addScaledVector(dir, (L * u) / 2); } });
  };
  const line = (pts, closed) => { ball(pts[0]); pts.forEach((p, i) => { if (i) { rod(pts[i - 1], p); ball(p); } }); if (closed) rod(pts.at(-1), pts[0]); };
  for (const s of sigil.strokes) {
    const mark = (m) => {
      if (m.points) line(m.points);
      else out.push({ geometry: new T.TorusGeometry(m.r, r, 16, 48), length: m.r * 6, place: (q, u) => { q.position.set(m.c[0], m.c[1], 0); q.visible = u > 0; q.scale.setScalar(Math.max(u, 1e-3)); } });
    };
    s.marks.filter((m) => m.type === 'start').forEach(mark);
    s.paths.forEach((p) => line(p, s.closed));
    s.marks.filter((m) => m.type !== 'start').forEach(mark);
  }
  if (ring) {
    for (const R of [RING.inner, RING.outer]) out.push({ geometry: new T.TorusGeometry(R, r * 0.62, 14, 180), ring: true, length: 0.5, place: (q, u) => { q.visible = u > 0; q.scale.setScalar(0.9 + 0.1 * u); } });
    for (const g of ring) out.push({ geometry: letter(T, g), shared: true, ring: true, length: 2.2 / ring.length, place: (q, u) => { q.visible = u > 0; q.position.set(g.at[0], g.at[1], 0); q.rotation.set(0, (1 - u) * Math.PI, (g.turn * Math.PI) / 180, 'ZYX'); q.scale.setScalar(g.scale); } });
  }
  return out;
}
/**
 * A binary STL, `width` millimetres across. disc: stand everything in relief on a solid round plate, so it prints in one piece.
 * Without it the file holds only the line, the circles and the letters, as the 3D view shows them.
 * Returns { file, top }: top is the height in millimetres where the disc ends and the relief begins, 0 without a disc.
 */
export function stl(T, sigil, ring = null, { width = 80, disc = !!ring } = {}) {
  const b = sigil.bounds, far = Math.max(0.1, ...sigil.strokes.flatMap((s) => [...s.paths.flat(), ...s.marks.flatMap((m) => m.points || [[Math.hypot(...m.c) + m.r, 0]])]).map((p) => Math.hypot(p[0], p[1])));
  const line = ring ? 0.02 : 0.03, edge = (ring ? RING.outer : far + 0.06) + 0.03, tris = [], parts = solidParts(T, sigil, line, ring);
  const k = width / (disc ? 2 * edge : ring ? 2 * (RING.outer + line * 0.62) : Math.max(b.x1 - b.x0, b.y1 - b.y0, 0.2) + 2 * line);
  const thick = disc ? Math.max(0.05, 2 / k) : 0;
  if (disc) { parts.push({ geometry: new T.CylinderGeometry(edge, edge, thick, 180), place: (m) => { m.rotation.x = Math.PI / 2; m.position.z = 0.004 + thick / 2; } }); } // at least two millimetres
  for (const p of parts) {
    const m = new T.Mesh(p.geometry);
    p.place(m, 1); m.updateMatrixWorld();
    const g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry, v = g.attributes.position, q = new T.Vector3();
    for (let i = 0; i < v.count; i += 3) {
      const tri = [0, 1, 2].map((j) => { q.fromBufferAttribute(v, i + j).applyMatrix4(m.matrixWorld); return [q.x * k, -q.y * k, -q.z * k]; });
      const [a, c, d] = tri, e = [0, 1, 2].map((n) => c[n] - a[n]), f = [0, 1, 2].map((n) => d[n] - a[n]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...n);
      if (L > 1e-9) tris.push([n.map((x) => x / L), ...tri]);
    }
    if (!p.shared) p.geometry.dispose();
    if (g !== p.geometry) g.dispose();
  }
  const floor = tris.reduce((low, [, a, c, d]) => Math.min(low, a[2], c[2], d[2]), Infinity);
  for (const [, ...t] of tris) for (const q of t) q[2] -= floor; // the print stands on the bed, at height 0
  const buf = new DataView(new ArrayBuffer(84 + tris.length * 50));
  buf.setUint32(80, tris.length, true);
  tris.forEach((tri, i) => tri.flat().forEach((x, j) => buf.setFloat32(84 + i * 50 + j * 4, x, true)));
  return { file: buf.buffer, top: thick * k };
}
