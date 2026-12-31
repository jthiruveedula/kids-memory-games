// The road network: junctions on a square grid, streets between neighbours, some of them one way. Pure.
// Traffic keeps to the right.
export const SPACING = 36;
export const HALF = 4.5;          // half the width of a street
export const LANE = 2.2;          // middle of a lane, from the middle of the street
export const CORNER = 2.5;        // the rounding of a kerb at a corner
export const PAVEMENT = 2.6;
export const TURN = 8;            // where a turn begins, from the middle of the junction
export const STOPLINE = HALF + 2.9;
export const ZONE = 6;            // half the length of the stretch that counts as arriving
export const MID = SPACING / 2;

// spec.edges: [a, b, dir]; dir 0 both ways, 1 only a to b, -1 only b to a. Junction n is at column n % cols.
export function buildNet(spec) {
  const { cols, rows } = spec;
  const nodes = Array.from({ length: cols * rows }, (_, id) => ({ id, i: id % cols, j: Math.floor(id / cols), x: (id % cols) * SPACING, z: Math.floor(id / cols) * SPACING, next: [] }));
  const edges = spec.edges.map(([a, b, dir = 0], id) => ({ id, a, b, dir }));
  const byPair = new Map();
  for (const e of edges) {
    nodes[e.a].next.push(e.b);
    nodes[e.b].next.push(e.a);
    byPair.set(`${e.a},${e.b}`, e);
    byPair.set(`${e.b},${e.a}`, e);
  }
  return { cols, rows, nodes, edges, byPair };
}
export const nodeAt = (net, i, j) => (i >= 0 && i < net.cols && j >= 0 && j < net.rows ? net.nodes[j * net.cols + i] : null);
export const edgeOf = (net, a, b) => net.byPair.get(`${a},${b}`) ?? null;
export const linked = (net, a, b) => net.byPair.has(`${a},${b}`);
export function allowed(net, a, b) {
  const e = edgeOf(net, a, b);
  return Boolean(e) && (e.dir === 0 || (e.dir === 1 ? e.a === a : e.b === a));
}
// Unit step from junction a to junction b, and the right hand side of it.
export function heading(net, a, b) {
  const p = net.nodes[a], q = net.nodes[b];
  return [Math.sign(q.x - p.x), Math.sign(q.z - p.z)];
}
export const rightOf = ([dx, dz]) => [-dz, dx];
export const angleOf = ([dx, dz]) => Math.atan2(dx, dz);
// A point `along` metres from junction a towards b, `across` metres to the right.
export function point(net, a, b, along, across = LANE) {
  const p = net.nodes[a], d = heading(net, a, b), r = rightOf(d);
  return [p.x + d[0] * along + r[0] * across, p.z + d[1] * along + r[1] * across];
}
export function turnKind(net, prev, at, next) {
  if (next === prev) return 'back';
  const d = heading(net, prev, at), e = heading(net, at, next), r = rightOf(d);
  const side = e[0] * r[0] + e[1] * r[1];
  return side > 0 ? 'right' : side < 0 ? 'left' : 'straight';
}
// Streets leading on from the far end of prev -> at.
export const onward = (net, prev, at) => net.nodes[at].next.filter(n => n !== prev && allowed(net, at, n));

const has = (net, node, di, dj) => {
  const other = nodeAt(net, node.i + di, node.j + dj);
  return Boolean(other) && linked(net, node.id, other.id);
};
// Is this spot on the tarmac?
export function onRoad(net, x, z) {
  const i = Math.round(x / SPACING), j = Math.round(z / SPACING);
  const node = nodeAt(net, i, j);
  if (!node) return false;
  const dx = x - node.x, dz = z - node.z, ax = Math.abs(dx), az = Math.abs(dz), sx = Math.sign(dx), sz = Math.sign(dz);
  if (ax <= HALF && az <= HALF) return true;
  if (az <= HALF) return has(net, node, sx, 0);
  if (ax <= HALF) return has(net, node, 0, sz);
  const far = HALF + CORNER;
  return ax < far && az < far && has(net, node, sx, 0) && has(net, node, 0, sz) && Math.hypot(far - ax, far - az) >= CORNER;
}

// Where a car is: the street it is on and which way it faces. `along` counts from `from`.
export function locate(net, x, z, h) {
  const i = Math.round(x / SPACING), j = Math.round(z / SPACING);
  const near = nodeAt(net, i, j);
  if (!near) return null;
  const dx = x - near.x, dz = z - near.z;
  const flat = Math.abs(dx) > Math.abs(dz);
  const step = flat ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
  const inside = Math.abs(dx) <= HALF && Math.abs(dz) <= HALF;
  const other = nodeAt(net, i + step[0], j + step[1]);
  if (inside || !other || !linked(net, near.id, other.id)) return { node: near.id, inside: true };
  const out = flat ? Math.abs(dx) : Math.abs(dz);
  const facing = Math.sin(h) * step[0] + Math.cos(h) * step[1];
  const from = facing >= 0 ? near.id : other.id, to = facing >= 0 ? other.id : near.id;
  const along = facing >= 0 ? out : SPACING - out;
  const r = rightOf(heading(net, from, to)), p = net.nodes[from];
  return { from, to, along, across: (x - p.x) * r[0] + (z - p.z) * r[1], edge: edgeOf(net, from, to), inside: false, facing: Math.abs(facing) };
}

// The junctions to drive through from the street from -> to, until the street a -> b satisfies `goal`.
// Never turns back on itself. Returns [from, to, ..., a, b], or null.
export function route(net, from, to, goal) {
  const key = (a, b) => a * 1000 + b;
  const came = new Map([[key(from, to), null]]);
  const queue = [[from, to]];
  for (let i = 0; i < queue.length; i++) {
    const [a, b] = queue[i];
    if (goal(a, b)) {
      const path = [b];
      for (let k = key(a, b); k != null; k = came.get(k)) path.unshift(Math.floor(k / 1000));
      return path;
    }
    for (const c of onward(net, a, b)) {
      if (!came.has(key(b, c))) {
        came.set(key(b, c), key(a, b));
        queue.push([b, c]);
      }
    }
  }
  return null;
}

// The line a tidy driver follows from the lane of a -> b round into b -> c, as [x, z] points.
export function curve(net, a, b, c, steps = 12) {
  const p0 = point(net, a, b, SPACING - TURN), p2 = point(net, b, c, TURN);
  const d = heading(net, a, b), e = heading(net, b, c);
  if (d[0] === e[0] && d[1] === e[1]) return Array.from({ length: steps + 1 }, (_, i) => [p0[0] + (p2[0] - p0[0]) * i / steps, p0[1] + (p2[1] - p0[1]) * i / steps]);
  // Where the two lane lines cross.
  const p1 = d[0] ? [point(net, b, c, 0)[0], p0[1]] : [p0[0], point(net, b, c, 0)[1]];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps, u = 1 - t;
    return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
  });
}
// The whole line along a list of junctions, a point every metre or so.
export function line(net, nodes, start = 0) {
  const out = [];
  for (let n = 0; n + 1 < nodes.length; n++) {
    const a = nodes[n], b = nodes[n + 1];
    const lo = n === 0 ? start : TURN, hi = n + 2 < nodes.length ? SPACING - TURN : SPACING - HALF;
    for (let s = lo; s < hi; s += 1) out.push(point(net, a, b, s));
    if (n + 2 < nodes.length) out.push(...curve(net, a, b, nodes[n + 2]).slice(0, -1));
  }
  return out;
}
