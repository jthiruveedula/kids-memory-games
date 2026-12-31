// The cars, built from curves. Local space: +z is the front, +x the driver's (left) side, y up from the road. Pure.
import { Mesh, GLOW } from './geom.js';
import { COL } from './palette.js';
import { move, rotY, rotX, rotZ, chain } from './math.js';

export const BODY_NAMES = ['racer', 'pickup', 'van', 'beetle'];
export const WHEEL_R = 0.36;
export const AXLE = 1.3;
export const TRACK = 0.8;

// Side views as [z, height] points, rear to front. `belt` is the lower body, `roof` the cabin above it.
// The tail stands upright on every body, so the back never reads as a bonnet. The first two `roof`
// points are the ends of the rear window.
const SHAPES = {
  racer: {
    belt: [[-1.98, 0.86], [-1.72, 0.92], [-1.3, 0.92], [-0.5, 0.86], [0.6, 0.84], [1.2, 0.77], [1.75, 0.68], [1.98, 0.56], [2.07, 0.44]],
    roof: [[-1.72, 0.9], [-1.25, 1.25], [-0.7, 1.33], [-0.05, 1.35], [0.35, 1.27], [0.95, 0.83]], half: 0.92, cab: 0.74, pillars: [-0.35], spoiler: true,
  },
  pickup: {
    belt: [[-2.05, 0.98], [-0.62, 0.99], [0.1, 1.0], [1.05, 0.97], [1.7, 0.9], [2.0, 0.8], [2.08, 0.55]],
    roof: [[-0.62, 0.98], [-0.52, 1.62], [-0.3, 1.74], [0.45, 1.73], [0.7, 1.62], [1.15, 0.97]], half: 0.94, cab: 0.82, pillars: [0.05], bed: true,
  },
  van: {
    belt: [[-2.04, 1.04], [-0.5, 1.04], [1.3, 1.02], [1.72, 0.94], [2.0, 0.76], [2.07, 0.52]],
    roof: [[-2.02, 1.02], [-1.94, 1.82], [-1.7, 1.96], [0.7, 1.96], [1.05, 1.84], [1.66, 0.97]], half: 0.93, cab: 0.86, pillars: [-1.05, -0.05, 0.85],
  },
  // The everyday hatchback.
  beetle: {
    belt: [[-1.92, 0.94], [-1.4, 0.94], [-0.4, 0.9], [0.6, 0.9], [1.3, 0.86], [1.75, 0.72], [2.02, 0.48]],
    roof: [[-1.9, 0.92], [-1.7, 1.47], [-1.4, 1.57], [-0.5, 1.6], [0.2, 1.52], [1.05, 0.88]], half: 0.9, cab: 0.77, pillars: [-0.35],
  },
};

const curveAt = (pts, z) => {
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (z <= pts[i][0]) {
      const [a, p] = pts[i - 1], [b, q] = pts[i];
      return p + (q - p) * (z - a) / (b - a);
    }
  }
  return pts[pts.length - 1][1];
};
const smooth = t => t * t * (3 - 2 * t);
// Stations along the car: the corners of the profile, and enough between to curve well.
function stations(pts, step, extra = []) {
  const z0 = pts[0][0], z1 = pts[pts.length - 1][0];
  const all = [...pts.map(p => p[0]), ...extra.filter(z => z > z0 && z < z1)];
  for (let z = z0; z < z1; z += step) all.push(z);
  return [...new Set(all.map(z => Math.round(z * 100) / 100))].sort((a, b) => a - b);
}

function lowerBody(m, s) {
  const zs = stations(s.belt, 0.14, [-AXLE, AXLE, -AXLE - 0.43, -AXLE + 0.43, AXLE - 0.43, AXLE + 0.43, -1.98, 1.98]);
  const bottom = z => {
    const d = Math.min(Math.abs(z - AXLE), Math.abs(z + AXLE));
    const arch = d < 0.46 ? WHEEL_R + Math.sqrt(0.46 ** 2 - d ** 2) * 0.98 : 0;
    const chin = Math.max(0, Math.abs(z) - 1.85) * 0.9;
    return Math.max(0.28 + chin, arch);
  };
  // The nose tucks in; the tail stays wide and square.
  const width = z => s.half * (1 - (z > 0 ? 0.34 : 0.13) * smooth(Math.max(0, (Math.abs(z) - 1.45) / 0.65)) ** 1.6) - (z > 2.04 ? 0.1 : 0);
  const rings = zs.map(z => {
    const w = width(z), top = curveAt(s.belt, z), low = Math.min(bottom(z), top - 0.08), mid = low + (top - low) * 0.55;
    // Round from under the middle, up the left side, over the top and down the right.
    const half = [[w * 0.55, low], [w * 0.93, low + 0.01], [w * 0.99, low + 0.09], [w, mid], [w * 0.975, top - 0.11], [w * 0.91, top - 0.02], [w * 0.62, top + 0.015]];
    return [[0, low], ...half.map(([x, y]) => [x, y, z]), [0, top + 0.035], ...half.slice().reverse().map(([x, y]) => [-x, y, z])].map(p => [p[0], p[1], p[2] ?? z]);
  });
  const bedIn = i => s.bed && zs[i] >= -1.93 && zs[i + 1] <= -0.7;
  m.loft(rings, (i, j) => (bedIn(i) && j >= 6 && j <= 9 ? null : j === 0 || j === 15 ? [COL.dark] : [COL.white, 0.7, GLOW.paint]));
  // The two ends.
  for (const [ring, flip] of [[rings[0], true], [rings[rings.length - 1], false]]) {
    const mid = [0, (ring[0][1] + ring[8][1]) / 2, ring[0][2] + (flip ? -0.02 : 0.02)];
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j], b = ring[(j + 1) % ring.length];
      if (flip) m.tri(mid, b, a, COL.white, 0.7, GLOW.paint);
      else m.tri(mid, a, b, COL.white, 0.7, GLOW.paint);
    }
  }
  return { bottom, width };
}

function cabin(m, s) {
  const zs = stations(s.roof, 0.11, s.pillars.flatMap(z => [z - 0.05, z + 0.05]));
  const first = s.roof[0][0], lastZ = s.roof[s.roof.length - 1][0];
  const roofTop = Math.max(...s.roof.map(p => p[1]));
  const rings = zs.map(z => {
    const top = curveAt(s.roof, z), base = curveAt(s.belt, z) - 0.04;
    const h = Math.max(0.02, top - base);
    const lift = Math.min(1, h / 0.5);
    const w = s.half * 0.93, r = s.cab + (s.half * 0.9 - s.cab) * (1 - lift);
    const half = [[w, base], [w - (w - r) * 0.35, base + h * 0.35], [r + 0.015, base + h * 0.78], [r - 0.03, top - h * 0.07], [r - 0.13, top]];
    return [...half.map(([x, y]) => [x, y, z]), [0, top + 0.035 * lift, z], ...half.slice().reverse().map(([x, y]) => [-x, y, z])];
  });
  m.loft(rings, (i, j) => {
    const z = (zs[i] + zs[i + 1]) / 2;
    const slope = Math.abs(curveAt(s.roof, zs[i + 1]) - curveAt(s.roof, zs[i])) / (zs[i + 1] - zs[i] || 1);
    const y = curveAt(s.roof, z);
    // How far up a sloping end this strip is: windows sit in the middle of it, with paint above and below.
    const end = s.roof[z < 0 ? 0 : s.roof.length - 1][1];
    const up = (y - end) / (roofTop - end || 1);
    // The rear window is its own panel, so only the front screen is cut from the shell.
    const pane = z > 0 && up > 0.08 && up < 0.92;
    const side = j <= 2 || j >= 7;
    const low = y - curveAt(s.belt, z) < 0.3;
    const pillar = low || s.pillars.some(p => Math.abs(z - p) < 0.05) || z - first < 0.34 || lastZ - z < 0.05;
    if (side) return j === 0 || j === 9 || pillar ? [COL.white, 0.7, GLOW.paint] : j === 1 || j === 8 || j === 2 || j === 7 ? [COL.glass, 1, GLOW.glass] : [COL.white, 0.7, GLOW.paint];
    // The top: windscreens where it slopes, painted roof where it is level.
    return slope > 0.45 && pane ? [COL.glass, 1, GLOW.glass] : [COL.white, 0.7, GLOW.paint];
  }, false);
}

const lamp = (m, x, y, z, rx, ry, rz, colour, glow) => m.ball(x, y, z, rx, ry, rz, colour, 10, 6, 0.9, glow);

// Glass laid just off the sloping back of the cabin, with a frame, a wiper and a high brake light.
function rearWindow(m, s) {
  const [a, b] = s.roof;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const out = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
  const pane = (f0, f1, w0, w1, lift, colour, shine, glow) => {
    const at = (f, x) => [x, a[1] + (b[1] - a[1]) * f + out[1] * lift, a[0] + (b[0] - a[0]) * f + out[0] * lift];
    m.quad(at(f0, w0), at(f0, -w0), at(f1, -w1), at(f1, w1), colour, shine, glow);
  };
  const low = s.cab + 0.02, high = s.cab - 0.1;
  pane(0.14, 0.97, low + 0.03, high + 0.02, 0.04, COL.dark, 0.3);
  pane(0.2, 0.9, low - 0.03, high - 0.03, 0.052, COL.glass, 1, GLOW.glass);
  pane(0.24, 0.3, 0.02, -0.4, 0.062, COL.dark, 0.1);
  m.box(0, b[1] + 0.005, b[0] - 0.02, 0.36, 0.045, 0.07, COL.tail, 0.8, GLOW.brake);
}

function trim(m, s, lower) {
  const front = s.belt[s.belt.length - 1][0], back = s.belt[0][0];
  const nose = curveAt(s.belt, front - 0.12), tail = curveAt(s.belt, back + 0.12);
  // Bumpers that wrap round the corners.
  for (const [z, dir] of [[front - 0.05, 1], [back + 0.05, -1]]) {
    const ring = x => {
      const bend = z - dir * 0.34 * Math.abs(x / s.half) ** 4;
      return [[x, 0.3, bend + dir * 0.02], [x, 0.36, bend + dir * 0.11], [x, 0.47, bend + dir * 0.11], [x, 0.52, bend + dir * 0.02], [x, 0.41, bend - dir * 0.12]];
    };
    const xs = [-0.86, -0.82, -0.7, -0.45, -0.2, 0, 0.2, 0.45, 0.7, 0.82, 0.86].map(k => k * s.half);
    const rings = (dir > 0 ? xs.slice().reverse() : xs).map(ring);
    m.loft(rings, () => [COL.dark, 0.3]);
    for (const x of [rings[0], rings[rings.length - 1]]) for (let j = 1; j + 1 < x.length; j++) m.tri(x[0], x[j], x[j + 1], COL.dark, 0.3);
  }
  const rear = lower.width(back), deck = curveAt(s.belt, back);
  for (const side of [1, -1]) {
    const glow = side > 0 ? GLOW.left : GLOW.right;
    // Flat headlamps: on the nose face, or laid on top of a low nose so the bumper never hides them.
    let hz = front - 0.02;
    while (curveAt(s.belt, hz) < 0.62) hz -= 0.02;
    const low = hz < front - 0.05;
    const eye = curveAt(s.belt, hz) - (low ? -0.01 : 0.06);
    m.box(side * s.half * 0.42, eye, hz, 0.27, 0.07, 0.11, COL.chrome, 1);
    m.box(side * s.half * 0.42, eye + (low ? 0.025 : 0), hz + (low ? 0.02 : 0.05), 0.23, 0.05, 0.09, COL.lamp, 1, GLOW.on);
    lamp(m, side * (lower.width(hz - 0.12) - 0.02), eye - 0.07, hz - 0.12, 0.05, 0.04, 0.07, COL.amber, glow);
    // Tail lamps: flat red blocks high on the corners, an amber flasher underneath each.
    m.box(side * (rear - 0.2), deck - 0.19, back - 0.006, 0.4, 0.26, 0.02, COL.dark, 0.3);
    m.box(side * (rear - 0.2), deck - 0.15, back - 0.022, 0.36, 0.15, 0.03, COL.tail, 0.8, GLOW.brake);
    m.box(side * (rear - 0.2), deck - 0.275, back - 0.022, 0.36, 0.06, 0.03, COL.amber, 0.6, glow);
    lamp(m, side * (s.half + 0.0), 0.7, 1.0, 0.02, 0.025, 0.06, COL.amber, glow);
    // Arches round the wheels.
    for (const z0 of [AXLE, -AXLE]) {
      const at = (a, r) => { const z = z0 + Math.cos(a) * r; return [side * (lower.width(z) + 0.014), Math.min(WHEEL_R + Math.sin(a) * r, curveAt(s.belt, z) - 0.05), z]; };
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * Math.PI, b = (i + 1) / 10 * Math.PI;
        const c = [at(a, 0.445), at(a, 0.52), at(b, 0.52), at(b, 0.445)];
        m.quad(...(side > 0 ? c : c.reverse()), COL.dark, 0.2);
      }
    }
    // Mirror on a short arm, beside the windscreen.
    const mz = s.roof[s.roof.length - 1][0] - 0.22, my = curveAt(s.belt, mz) + 0.1;
    m.box(side * (s.half + 0.05), my - 0.05, mz, 0.16, 0.045, 0.07, COL.dark, 0.3);
    m.ball(side * (s.half + 0.17), my + 0.01, mz, 0.11, 0.085, 0.075, COL.white, 10, 6, 0.7, GLOW.paint);
    m.box(side * (s.half + 0.17), my + 0.01, mz - 0.07, 0.15, 0.1, 0.01, COL.chrome, 1);
    // Sill, door lines and handle.
    m.box(side * (s.half * 0.97), 0.31, 0, 0.07, 0.09, AXLE * 2 - 0.98, COL.dark, 0.2);
    for (const z of s.pillars.slice(0, 2)) m.box(side * (lower.width(z) * 1.001), 0.63, z, 0.006, 0.5, 0.014, COL.dark);
    for (const z of s.pillars.slice(0, 2)) m.box(side * (lower.width(z + 0.2) + 0.008), 0.76, z + 0.2, 0.025, 0.035, 0.17, COL.chrome, 1);
    // Dark wheel wells, so you never see through the car.
    for (const z of [AXLE, -AXLE]) {
      const top = Math.min(0.78, curveAt(s.belt, z + Math.sign(z) * 0.43) - 0.06);
      m.box(side * (s.half * 0.55), (0.32 + top) / 2, z, s.half * 0.5, top - 0.32, 0.86, COL.dark);
    }
  }
  m.box(0, nose - 0.14, front - 0.035, s.half * 0.62, 0.12, 0.04, COL.dark, 0.4);
  for (const y of [-0.025, 0.025]) m.box(0, nose - 0.14 + y, front - 0.012, s.half * 0.6, 0.012, 0.01, COL.chrome, 1);
  // Plain number plates, the rear one on the tailgate.
  m.box(0, 0.41, front + 0.065, 0.46, 0.11, 0.012, COL.white, 0.3);
  m.box(0, deck - 0.33, back - 0.02, 0.5, 0.13, 0.012, COL.white, 0.3);
  // Tailgate handle and the shut line under it.
  m.box(0, deck - 0.12, back - 0.016, rear * 2 - 0.86, 0.035, 0.012, COL.chrome, 1);
  m.box(0, 0.55, back - 0.01, rear * 2 - 0.3, 0.014, 0.01, COL.dark);
  rearWindow(m, s);
  m.tube(-s.half * 0.5, back + 0.02, 0.27, 0.31, 0.05, 0.05, COL.chrome, 8, 1);
  if (s.spoiler) {
    m.box(0, 1.07, -1.88, s.half * 1.6, 0.045, 0.28, COL.white, 0.7, GLOW.paint);
    for (const x of [-0.55, 0.55]) m.box(x, 0.96, -1.86, 0.07, 0.2, 0.1, COL.dark);
  }
  if (s.bed) {
    const w = s.half * 0.62;
    m.quad([-w, 0.62, -1.93], [-w, 0.62, -0.7], [w, 0.62, -0.7], [w, 0.62, -1.93], COL.dark);
    for (const x of [-w, w]) m.box(x, 0.82, -1.31, 0.05, 0.4, 1.23, COL.dark, 0.2);
    for (const z of [-1.93, -0.7]) m.box(0, 0.82, z, w * 2, 0.4, 0.05, COL.dark, 0.2);
    for (const x of [-0.45, -0.15, 0.15, 0.45]) m.box(x, 0.63, -1.31, 0.05, 0.02, 1.2, COL.stone, 0.2);
  }
}

export function carMesh(name) {
  const s = SHAPES[name] ?? SHAPES.beetle;
  const m = new Mesh();
  const lower = lowerBody(m, s);
  cabin(m, s);
  trim(m, s, lower);
  return m;
}

// One wheel, its axle along x, the hub cap facing +x.
export function wheelMesh(sides = 24) {
  const m = new Mesh();
  const ring = (x, r) => Array.from({ length: sides }, (_, j) => [x, Math.cos(j / sides * Math.PI * 2) * r, Math.sin(j / sides * Math.PI * 2) * r]);
  const R = WHEEL_R;
  m.loft([ring(-0.13, R * 0.7), ring(-0.135, R * 0.86), ring(-0.115, R * 0.96), ring(-0.07, R), ring(0.07, R), ring(0.115, R * 0.96), ring(0.135, R * 0.86), ring(0.13, R * 0.7)], () => [COL.tyre, 0.12]);
  m.loft([ring(0.13, R * 0.7), ring(0.15, R * 0.66), ring(0.1, R * 0.57)], () => [COL.chrome, 1]);
  const disc = (x, r, colour, shine) => { const p = ring(x, r); for (let j = 0; j < sides; j++) m.tri([x, 0, 0], p[j], p[(j + 1) % sides], colour, shine); };
  disc(0.1, R * 0.57, COL.dark, 0.3);
  disc(-0.12, R * 0.7, COL.dark, 0);
  for (let i = 0; i < 5; i++) m.put(rotX(i / 5 * Math.PI * 2), n => n.box(0.122, R * 0.32, 0, 0.035, R * 0.57, 0.09, COL.chrome, 1));
  m.put(rotZ(-Math.PI / 2), n => n.tube(0, 0, 0.09, 0.155, 0.085, 0.06, COL.chrome, 10, 1));
  return m;
}

// What the driver sees of their own car: bonnet, dashboard, window frames and dials.
export function cockpitMesh(name) {
  const s = SHAPES[name] ?? SHAPES.beetle;
  const m = new Mesh();
  const screen = s.roof[s.roof.length - 1][0];
  const beltY = curveAt(s.belt, screen), roofY = Math.max(...s.roof.map(p => p[1]));
  const eye = eyeOf(name);
  // The bonnet.
  const zs = [screen, screen + 0.3, screen + 0.6, 1.85, 2.02].filter((z, i, a) => i === 0 || z > a[i - 1]);
  m.loft(zs.map(z => [-0.82, -0.6, -0.3, 0, 0.3, 0.6, 0.82].map(k => [-k, curveAt(s.belt, z) - 0.04 - k * k * 0.12, z])), () => [COL.white, 0.7, GLOW.paint], false);
  // Dashboard.
  m.box(0, beltY - 0.12, screen - 0.14, s.half * 1.86, 0.16, 0.34, COL.dark, 0.15);
  m.box(0, beltY - 0.33, screen - 0.25, s.half * 1.86, 0.3, 0.1, COL.seat);
  m.box(eye[0], beltY - 0.04, screen - 0.24, 0.42, 0.07, 0.14, COL.dark, 0.1);
  for (const x of [-0.09, 0.09]) m.box(eye[0] + x, beltY - 0.045, screen - 0.315, 0.12, 0.05, 0.01, COL.lamp, 0, GLOW.on);
  m.box(0, beltY - 0.12, screen - 0.32, 0.26, 0.1, 0.012, COL.chrome, 0.8);
  // Window pillars and the top of the screen.
  const top = [screen - (screen - s.roof[s.roof.length - 2][0]), s.roof[s.roof.length - 2][1]];
  for (const side of [1, -1]) {
    const a = [side * (s.half - 0.04), beltY - 0.06, screen], b = [side * (s.cab - 0.02), top[1] + 0.05, top[0]];
    const len = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    m.put(chain(move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), rotX(Math.atan2(b[2] - a[2], b[1] - a[1])), rotZ(Math.atan2(a[0] - b[0], b[1] - a[1]))),
      n => n.box(0, 0, 0, 0.09, len, 0.07, COL.dark, 0.2));
    m.box(side * (s.half - 0.02), beltY - 0.2, screen - 0.7, 0.08, 0.26, 1.3, COL.seat);
    // Door mirrors.
    m.ball(side * (s.half + 0.14), beltY + 0.06, screen - 0.22, 0.11, 0.085, 0.07, COL.white, 10, 6, 0.7, GLOW.paint);
    m.box(side * (s.half + 0.14), beltY + 0.06, screen - 0.29, 0.16, 0.11, 0.01, COL.glass, 1, GLOW.glass);
  }
  m.box(0, Math.min(roofY, top[1] + 0.12), top[0] - 0.02, s.cab * 2, 0.08, 0.14, COL.dark, 0.1);
  m.box(0, eye[1] + 0.16, top[0] + 0.02, 0.24, 0.075, 0.03, COL.dark, 0.3);
  return m;
}
export function eyeOf(name) {
  const s = SHAPES[name] ?? SHAPES.beetle;
  const screen = s.roof[s.roof.length - 1][0];
  return [0.34, curveAt(s.belt, screen) + 0.33, screen - 0.95];
}
export const wheelPlace = name => {
  const s = SHAPES[name] ?? SHAPES.beetle;
  const eye = eyeOf(name);
  return [eye[0], curveAt(s.belt, s.roof[s.roof.length - 1][0]) - 0.03, eye[2] + 0.6];
};

// The steering wheel, facing the driver; turn it about its own z.
export function steeringMesh() {
  const m = new Mesh();
  const R = 0.18;
  const rings = Array.from({ length: 29 }, (_, i) => {
    const a = i / 28 * Math.PI * 2;
    return Array.from({ length: 7 }, (_, j) => {
      const b = -j / 7 * Math.PI * 2, r = R + Math.cos(b) * 0.022;
      return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * 0.022];
    });
  });
  m.loft(rings, () => [COL.dark, 0.35]);
  for (const a of [0, Math.PI, -Math.PI / 2]) m.put(rotZ(a), n => n.box(R / 2, 0, 0.01, R, 0.04, 0.02, COL.dark, 0.3));
  m.ball(0, 0, 0, 0.05, 0.05, 0.03, COL.dark, 10, 7, 0.4);
  m.box(0, R, -0.026, 0.04, 0.03, 0.006, COL.lamp, 0.3);
  // Two hands.
  for (const a of [2.6, 0.55]) m.ball(Math.cos(a) * R, Math.sin(a) * R, -0.01, 0.028, 0.036, 0.028, COL.skin[0]);
  return m;
}

// A whole parked or passing car in one piece, its wheels included.
export function addCar(m, name, place) {
  const s = new Mesh();
  const wheel = wheelMesh(12);
  s.data = carMesh(name).data;
  m.put(place, out => {
    copy(out, s.data);
    for (const x of [TRACK, -TRACK]) for (const z of [AXLE, -AXLE]) out.put(chain(move(x, WHEEL_R, z), rotY(x > 0 ? 0 : Math.PI)), o => copy(o, wheel.data));
  });
}
function copy(m, data) {
  for (let i = 0; i < data.length; i += 11) m.vertex([data[i], data[i + 1], data[i + 2]], [data[i + 3], data[i + 4], data[i + 5]], [data[i + 6], data[i + 7], data[i + 8]], data[i + 9], data[i + 10]);
}
export { copy };
