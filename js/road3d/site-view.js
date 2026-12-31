// The 3D picture of the building site: it reads the state and draws it, and knows no rules.
import { createStage } from './stage.js';
import { Mesh } from './geom.js';
import { pose, truckRig } from './rig.js';
import { orbitCamera } from './cameras.js';
import { chain, cross, dot, grow, identity, move, norm, rotX, rotY } from './math.js';
import { COL, PAINT } from './palette.js';
import * as art from './site-art.js';
import { BED, BLOCK, CAP, GRID, HEAVY_REACH, L, SIZE, SPOT, apart, armPoints, bucketAngle, flat, nodeAt, teethAt } from './site-sim.js';

// Where the crane stands, well clear of the digging ground.
export const YARD = [-24, 0, 0];

// Aims and backs off the camera until every point is in the picture, below a strip `head` (0..1) kept for the chips.
export function fitView(points, { yaw, pitch, fov, aspect, head = 0 }) {
  const back = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const right = norm(cross([0, 1, 0], back)), up = cross(back, right);
  const t = Math.tan(fov / 2), edge = 0.94, ceil = edge - 2 * head, mid = (ceil - edge) / 2;
  const mean = i => points.reduce((sum, p) => sum + p[i], 0) / points.length;
  let target = [mean(0), mean(1), mean(2)];
  const seen = () => points.map(p => { const d = [p[0] - target[0], p[1] - target[1], p[2] - target[2]]; return [dot(d, right), dot(d, up), -dot(d, back)]; });
  const need = list => Math.max(...list.map(([x, y, z]) => Math.max(Math.abs(x) / (t * aspect * edge), y / (t * ceil), -y / (t * edge)) - z));
  for (let pass = 0; pass < 8; pass++) {
    const list = seen(), dist = need(list);
    // Slide so what is left over is shared between the two sides.
    const at = list.map(([x, y, z]) => [x / (t * aspect * (dist + z)), y / (t * (dist + z))]);
    const centre = i => (Math.min(...at.map(q => q[i])) + Math.max(...at.map(q => q[i]))) / 2;
    const dx = centre(0) * t * aspect * dist, dy = (centre(1) - mid) * t * dist;
    target = target.map((v, i) => v + right[i] * dx + up[i] * dy);
  }
  return { target, yaw, pitch, dist: need(seen()), fov };
}

// The earth as it is drawn: heaped soil gives way round the bucket, so the scoop and its load stay in sight.
// Only the picture changes. Returns the drawn heights and a key that is empty when nothing gave way.
export function bucketCut(h, arm) {
  const { hinge, teeth } = armPoints(arm);
  const floor = Math.min(hinge[1], teeth[1]) + 0.05, mid = (hinge[0] + teeth[0]) / 2;
  const x = Math.sin(arm.swing) * mid, z = Math.cos(arm.swing) * mid;
  let shown = h, key = '';
  for (let k = 0; k < h.length; k++) {
    const [px, pz] = nodeAt(k % GRID.n, Math.floor(k / GRID.n));
    const top = floor + Math.max(0, Math.hypot(px - x, pz - z) - 0.9) * 1.2;
    if (h[k] <= top + 0.01) continue;
    if (shown === h) shown = h.slice();
    shown[k] = top;
    key += `${k}:${top.toFixed(2)} `;
  }
  return { h: shown, key };
}

export function createSiteView(canvas, scope, { site, calm, colour, onLost, onBack }) {
  const stage = createStage(canvas, scope, { onLost, onBack });
  if (!stage) return null;
  const mesh = m => stage.mesh(m);
  const rig = art.diggerRig().map(p => ({ ...p, mesh: p.mesh && mesh(p.mesh), ram: p.ram && mesh(p.ram) }));
  const ram = rig.find(p => p.ram).ram;
  const seen = new Map();
  const once = (map, key, make) => map.get(key) ?? (map.set(key, mesh(make())), map.get(key));
  const truck = truckRig(PAINT[colour] ?? PAINT.red).map(p => ({ ...p, mesh: once(seen, p.mesh, () => p.mesh) }));
  const side = site.puzzle.side;
  const crane = {
    jib: mesh(art.craneJib()), trolley: mesh(art.trolleyMesh()), cable: mesh(art.cableMesh()), hook: mesh(art.hookMesh()),
    ring: mesh(art.reachRing(HEAVY_REACH)), drop: mesh(art.dropRing()), dash: mesh(art.dropDash()),
  };
  const heap = mesh(art.heapMesh()), clod = mesh(art.clodMesh()), fence = mesh(art.ringFence());
  const blocks = new Map(), ghosts = new Map(), lit = new Map();
  // A block taken off-centre slides in under the hook, so it never jumps there.
  const slip = [0, 0], was = [];
  let holding = -1;
  stage.setStill([
    mesh(art.yardMesh(side)),
    mesh(new Mesh().put(move(...YARD), m => {
      art.craneMast(m);
      m.slab(-7, -7, 7, 7, 0.015, COL.pave);
    })),
  ], { x: -9, z: 2, half: 24 });

  let earth = null, built = -1, cut = '', since = 1, time = 0, eye = null, lastKind = 'dig';

  // Camera: each machine has its own view; it glides between them unless calm is asked for.
  // What the crane view must hold: the mast, every block and pad, and the jib over them.
  function craneSpan() {
    const [cx, , cz] = YARD;
    const at = (t, r, y) => { const [x, z] = flat(t, r); return [cx + x, y, cz + z]; };
    const points = [at(0, 0, 0), at(0, 0, art.CRANE_HIGH + 0.5)];
    for (const b of site.blocks) for (const [t, r] of [b.from, b.to]) {
      points.push(at(t, r + 0.9, 0), at(t, r - 0.9, 0), at(t + 0.9 / r, r, 0), at(t - 0.9 / r, r, 0), at(t, r, art.CRANE_HIGH + 0.45));
    }
    return points;
  }
  // The tipper where it is, where it is going, and both pairs of cones.
  function haulSpan() {
    const x = side * BED.x, points = [];
    for (const z of [Math.min(site.truck.z, SPOT), SPOT]) for (const dx of [-1.2, 1.2]) points.push([x + dx, 0, z - 2.6], [x + dx, 0, z + 2.8], [x + dx, 2.3, z - 2.4], [x + dx, 2.3, z + 2.6]);
    for (const dx of [-2.3, 2.3]) for (const z of [8.4, 11.6]) points.push([x + dx, 0, z], [x + dx, 0.6, z]);
    return points;
  }

  // Where the arm works: its whole reach from the heap round to the truck bed, and the machine's own length all round.
  function digSpan() {
    const side = site.puzzle.side, heap = site.puzzle.steps.find(x => x.kind === 'dig')?.heap ?? 0;
    const from = Math.min(heap, side * Math.PI / 2) - 0.25, to = Math.max(heap, side * Math.PI / 2) + 0.25;
    const points = [];
    const at = (a, r, y) => points.push([Math.sin(a) * r, y, Math.cos(a) * r]);
    for (let k = 0; k <= 8; k++) {
      const a = from + (to - from) * k / 8;
      at(a, 5.4, 0);
      at(a, 4.4, 3.4);
    }
    for (let k = 0; k < 12; k++) at(k / 12 * Math.PI * 2, 3, 1);
    at(heap, 3.8, 4.8);
    for (const z of [-2.2, 2.8]) points.push([side * (BED.x + 1.1), 2.3, z]);
    return points;
  }

  function framing(kind, aspect) {
    const head = Math.min(0.2, 44 / (canvas.clientHeight || 300));
    // High enough that the hook sits close to the ground it hangs over.
    if (kind === 'lift') return fitView(craneSpan(), { yaw: Math.PI - 0.3, pitch: 1.13, fov: 0.75, aspect, head });
    // A tall picture looks more along the road, so the whole run fits without shrinking.
    if (kind === 'haul') return fitView(haulSpan(), { yaw: side * (aspect < 1.25 ? 2.45 : 1.9), pitch: aspect < 1.25 ? 0.7 : 0.45, fov: 0.75, aspect, head });
    // High and to the side: the bucket, the earth and the truck bed stay in sight, and the cab does not cover them.
    return fitView(digSpan(), { yaw: Math.PI + side * 0.9, pitch: 0.9, fov: 0.75, aspect, head });
  }

  function camera(kind, dt, aspect) {
    const want = framing(kind, aspect);
    if (!eye || calm) eye = want;
    else {
      const k = Math.min(1, dt * 2.5);
      const mix = (a, b) => a + (b - a) * k;
      eye = {
        target: eye.target.map((v, i) => mix(v, want.target[i])),
        yaw: eye.yaw + Math.atan2(Math.sin(want.yaw - eye.yaw), Math.cos(want.yaw - eye.yaw)) * k,
        pitch: mix(eye.pitch, want.pitch), dist: mix(eye.dist, want.dist), fov: want.fov,
      };
    }
    return orbitCamera(eye);
  }

  function diggerDraws(draws) {
    const { arm } = site;
    const t = bucketAngle(arm.q);
    const fill = arm.load / CAP;
    const posed = pose(rig, identity(), {
      house: { ry: arm.swing }, boom: { rx: -arm.a }, stick: { rx: -arm.b }, bucket: { rx: -(t - arm.a - arm.b) },
      load: { hidden: fill < 0.05, y: -0.22 * fill + 0.12 },
    });
    draws.push(...posed);
    // The two rams that push the boom and the stick.
    const pts = armPoints(arm);
    const rod = (from, to) => {
      const dr = to[0] - from[0], dy = to[1] - from[1];
      draws.push({ mesh: ram, model: chain(rotY(arm.swing), move(0, from[1], from[0]), rotX(-Math.atan2(dy, dr)), grow(1, 1, Math.hypot(dr, dy))) });
    };
    const along = (a, b, f, up = 0) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + up];
    rod([0.95, 1], along(pts.boom, pts.stick, 0.45, -0.15));
    rod(along(pts.boom, pts.stick, 0.6, 0.3), along(pts.stick, pts.hinge, 0.22, 0.12));
    // Earth falling from an open bucket.
    if (!calm && arm.q < 0.3 && arm.load > 0) {
      const p = teethAt(arm);
      for (let i = 0; i < 9; i++) {
        const f = (time * 1.6 + i / 9) % 1;
        draws.push({ mesh: clod, model: move(p[0] + Math.sin(i * 7) * 0.16, p[1] * (1 - f * f), p[2] + Math.cos(i * 5) * 0.16) });
      }
    }
  }

  function truckDraws(draws, blobs) {
    const { truck: t } = site;
    const full = Math.min(1, t.load / Math.max(CAP, t.need));
    const x = side * BED.x, z = t.z;
    // The bed's middle sits beside the digger when the tipper is at home.
    draws.push(...pose(truck, move(x, 0, z), {
      bed: { rx: -t.tip * 0.85 },
      load: { hidden: t.load < 0.01, y: -0.5 + 0.55 * full },
    }));
    blobs.push({ x, z: z - 0.2, w: 1.4, l: 3, dark: 0.4 });
    if (site.tipped > 0.01) {
      const k = Math.min(1.5, Math.cbrt(site.tipped / 1.2));
      draws.push({ mesh: heap, model: chain(move(x, 0, SPOT - 3.9), grow(k)) });
    }
  }

  function craneDraws(draws, blobs, dt) {
    const c = site.crane;
    const [hx, hz] = flat(c.t, c.r);
    const [cx, , cz] = YARD;
    const high = art.CRANE_HIGH;
    draws.push({ mesh: crane.jib, model: chain(move(cx, high, cz), rotY(c.t)) });
    draws.push({ mesh: crane.trolley, model: chain(move(cx + hx, high, cz + hz), rotY(c.t)) });
    const top = c.y + 0.3;
    draws.push({ mesh: crane.cable, model: chain(move(cx + hx, top, cz + hz), grow(1, high - 0.2 - top, 1)) });
    draws.push({ mesh: crane.hook, model: chain(move(cx + hx, c.y, cz + hz), rotY(c.t), grow(1.5)) });
    blobs.push({ x: cx + hx, z: cz + hz, w: 0.35, l: 0.35, dark: 0.35 });
    // A ring and a dotted line show what is right under the hook.
    // Over a block that can be taken, the ring lies on its top and its edges light up.
    const near = c.held < 0 ? site.reached() : -1;
    const floor = site.blocks.reduce((y, b, i) => (i !== c.held && (i === near || apart(c, b) < 0.9) ? Math.max(y, b.y + BLOCK) : y), 0);
    draws.push({ mesh: crane.drop, model: move(cx + hx, floor + 0.04, cz + hz) });
    for (let y = floor + 0.3; y < c.y - (c.held >= 0 ? BLOCK : 0) - 0.2; y += 0.45) draws.push({ mesh: crane.dash, model: move(cx + hx, y, cz + hz) });
    if (site.blocks.some(b => b.heavy)) draws.push({ mesh: crane.ring, model: move(cx, 0, cz) });
    const fade = calm ? 0 : Math.exp(-dt * 7);
    slip[0] *= fade;
    slip[1] *= fade;
    if (c.held >= 0 && c.held !== holding && !calm && was[c.held]) {
      const [x, z] = flat(site.blocks[c.held].t, site.blocks[c.held].r);
      slip[0] = was[c.held][0] - x;
      slip[1] = was[c.held][1] - z;
    }
    holding = c.held;
    site.blocks.forEach((b, i) => {
      let [x, z] = flat(b.t, b.r);
      if (i === c.held) { x += slip[0]; z += slip[1]; }
      was[i] = [x, z];
      const key = b.shape + (b.heavy ? ':h' : '');
      const model = chain(move(cx + x, b.y, cz + z), rotY(b.t), grow(SIZE, 1, SIZE));
      draws.push({ mesh: once(blocks, key, () => art.blockMesh(b.shape, b.heavy)), model });
      if (i === near) draws.push({ mesh: once(lit, b.shape, () => art.litMesh(b.shape)), model });
      if (b.y < 0.5) blobs.push({ x: cx + x, z: cz + z, w: 0.72, l: 0.72, h: b.t, dark: 0.35 });
      if (!b.placed) {
        const [px, pz] = flat(b.to[0], b.to[1]);
        draws.push({ mesh: once(ghosts, b.shape, () => art.ghostMesh(b.shape)), model: chain(move(cx + px, b.level * BLOCK, cz + pz), rotY(b.to[0]), grow(SIZE, 1, SIZE)) });
      }
    });
  }

  return {
    get lost() { return stage.lost; },
    stats: stage.stats,
    pace: ms => stage.pace(ms),
    draw(dt) {
      time += dt;
      since += dt;
      // The ground is made again only when it has changed, and not more than twelve times a second.
      if (since > 0.08) {
        const shown = bucketCut(site.h, site.arm);
        if (site.ground !== built || shown.key !== cut) {
          if (earth) stage.release(earth);
          earth = mesh(art.earthMesh(shown.h));
          built = site.ground;
          cut = shown.key;
          since = 0;
        }
      }
      const kind = site.current()?.kind ?? lastKind;
      lastKind = kind;
      const draws = [{ mesh: earth }];
      const blobs = [{ x: 0, z: 0, w: 1.5, l: 1.7, dark: 0.45, h: 0 }];
      diggerDraws(draws);
      truckDraws(draws, blobs);
      if (site.puzzle.steps.some(s => s.kind === 'lift')) craneDraws(draws, blobs, dt);
      if (site.plan.picked.includes('fence')) draws.push({ mesh: fence });
      const aspect = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
      stage.render({ camera: camera(kind === 'plan' ? 'dig' : kind, dt, aspect), draws, blobs });
    },
  };
}
