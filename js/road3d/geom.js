// Building shapes as plain lists of numbers. Pure: the renderer only copies them to the graphics card.
// One vertex is position (3), normal (3), colour (3), shine (1), glow (1).
import { apply, norm, sub, cross, identity } from './math.js';

export const STRIDE = 11;
// Glow kinds: parts that light up, and paint that takes the car's own colour.
export const GLOW = Object.freeze({ none: 0, on: 1, brake: 2, left: 3, right: 4, paint: 5, glass: 6, ground: 7 });

export class Mesh {
  constructor() { this.data = []; this.at = identity(); }
  get count() { return this.data.length / STRIDE; }
  // Everything added inside fn is placed by the matrix.
  put(matrix, fn) {
    const before = this.at;
    this.at = mulAt(before, matrix);
    fn(this);
    this.at = before;
    return this;
  }
  vertex(p, n, colour, shine, glow) {
    const q = apply(this.at, p);
    const m = this.at;
    const d = norm([m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]]);
    this.data.push(q[0], q[1], q[2], d[0], d[1], d[2], colour[0], colour[1], colour[2], shine, glow);
  }
  // Corners go round the face anticlockwise, seen from outside.
  tri(a, b, c, colour, shine = 0, glow = 0, normals) {
    const n = normals ?? Array(3).fill(norm(cross(sub(b, a), sub(c, a))));
    this.vertex(a, n[0], colour, shine, glow);
    this.vertex(b, n[1], colour, shine, glow);
    this.vertex(c, n[2], colour, shine, glow);
    return this;
  }
  quad(a, b, c, d, colour, shine, glow, normals) {
    this.tri(a, b, c, colour, shine, glow, normals && [normals[0], normals[1], normals[2]]);
    return this.tri(a, c, d, colour, shine, glow, normals && [normals[0], normals[2], normals[3]]);
  }
  // A flat piece of ground, x0..x1 by z0..z1.
  slab(x0, z0, x1, z1, y, colour, shine, glow) {
    return this.quad([x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], colour, shine, glow);
  }
  box(cx, cy, cz, w, h, d, colour, shine = 0, glow = 0) {
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    this.quad([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], colour, shine, glow);
    this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], colour, shine, glow);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], colour, shine, glow);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], colour, shine, glow);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], colour, shine, glow);
    return this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], colour, shine, glow);
  }
  // A smooth surface through rings of points; every ring has the same number of points.
  // Rings are closed when `closed`, and colour(i, j) may answer [colour, shine, glow] or null to leave a hole.
  loft(rings, paint, closed = true) {
    const R = rings.length, N = rings[0].length;
    const last = closed ? N : N - 1;
    const normals = rings.map(() => Array.from({ length: N }, () => [0, 0, 0]));
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j < last; j++) {
      const k = (j + 1) % N;
      const n = cross(sub(rings[i + 1][k], rings[i][j]), sub(rings[i][k], rings[i + 1][j]));
      for (const [a, b] of [[i, j], [i, k], [i + 1, j], [i + 1, k]]) for (let c = 0; c < 3; c++) normals[a][b][c] += n[c];
    }
    for (const ring of normals) for (let j = 0; j < N; j++) ring[j] = norm(ring[j]);
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j < last; j++) {
      const k = (j + 1) % N;
      const look = paint(i, j);
      if (!look) continue;
      const [colour, shine = 0, glow = 0] = look;
      this.quad(rings[i][j], rings[i][k], rings[i + 1][k], rings[i + 1][j], colour, shine, glow,
        [normals[i][j], normals[i][k], normals[i + 1][k], normals[i + 1][j]]);
    }
    return this;
  }
  // A tube along y from y0 to y1, narrowing from r0 to r1, with a flat lid.
  tube(cx, cz, y0, y1, r0, r1, colour, sides = 10, shine = 0, glow = 0) {
    const ring = (y, r) => Array.from({ length: sides }, (_, j) => [cx + Math.cos(j / sides * Math.PI * 2) * r, y, cz - Math.sin(j / sides * Math.PI * 2) * r]);
    this.loft([ring(y0, r0), ring(y1, r1)], () => [colour, shine, glow]);
    const top = ring(y1, r1);
    for (let j = 0; j < sides; j++) this.tri([cx, y1, cz], top[j], top[(j + 1) % sides], colour, shine, glow);
    return this;
  }
  // A smooth ball, stretched to the radii given.
  ball(cx, cy, cz, rx, ry, rz, colour, sides = 10, rows = 7, shine = 0, glow = 0) {
    const rings = Array.from({ length: rows + 1 }, (_, i) => {
      const v = -Math.PI / 2 + Math.PI * i / rows, c = Math.max(0.001, Math.cos(v));
      return Array.from({ length: sides }, (_, j) => {
        const u = j / sides * Math.PI * 2;
        return [cx + Math.cos(u) * c * rx, cy + Math.sin(v) * ry, cz - Math.sin(u) * c * rz];
      });
    });
    return this.loft(rings, () => [colour, shine, glow]);
  }
  array() { return new Float32Array(this.data); }
}
const mulAt = (a, b) => {
  const o = new Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
};
