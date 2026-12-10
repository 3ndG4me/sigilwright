// A sigil as solid pieces: rods with round joints, tori for the circles. Used by the 3D view and the STL file.
export function solidParts(T, sigil, r) {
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
  return out;
}
/** A binary STL, `width` millimetres across. */
export function stl(T, sigil, width = 60) {
  const b = sigil.bounds, k = width / Math.max(b.x1 - b.x0, b.y1 - b.y0, 0.2), tris = [];
  for (const p of solidParts(T, sigil, 0.03)) {
    const m = new T.Mesh(p.geometry);
    p.place(m, 1); m.updateMatrixWorld();
    const g = p.geometry.toNonIndexed(), v = g.attributes.position, q = new T.Vector3();
    for (let i = 0; i < v.count; i += 3) {
      const tri = [0, 1, 2].map((j) => { q.fromBufferAttribute(v, i + j).applyMatrix4(m.matrixWorld); return [q.x * k, -q.y * k, -q.z * k]; });
      const [a, c, d] = tri, e = [0, 1, 2].map((n) => c[n] - a[n]), f = [0, 1, 2].map((n) => d[n] - a[n]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], L = Math.hypot(...n);
      if (L > 1e-9) tris.push([n.map((x) => x / L), ...tri]);
    }
    p.geometry.dispose(); g.dispose();
  }
  const buf = new DataView(new ArrayBuffer(84 + tris.length * 50));
  buf.setUint32(80, tris.length, true);
  tris.forEach((tri, i) => tri.flat().forEach((x, j) => buf.setFloat32(84 + i * 50 + j * 4, x, true)));
  return buf.buffer;
}
