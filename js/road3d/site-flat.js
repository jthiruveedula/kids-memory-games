// The building site drawn from above, with a side view of the arm or the hook, for devices without 3D.
import { h } from '../engine/dom.js';
import { BED, BLOCK, CAP, GRID, HEAVY_REACH, HIGH, SPOT, armPoints, flat, nodeAt, teethAt } from './site-sim.js';

const n2 = v => Math.round(v * 100) / 100;
const rect = (x, y, w, hh, cls, extra = '') => `<rect x="${n2(x)}" y="${n2(y)}" width="${n2(w)}" height="${n2(hh)}" class="${cls}" ${extra}/>`;
const circle = (x, y, r, cls, extra = '') => `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r)}" class="${cls}" ${extra}/>`;
const line = (points, cls, width) => `<polyline points="${points.map(p => p.map(n2).join(',')).join(' ')}" fill="none" class="${cls}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const BLOCKS = { cube: 'red', drum: 'sea', beam: 'leaf', roof: 'plum' };

// Seen from behind the machine: forward is up the screen and the machine's left is on the left.
const X = x => -x, Y = z => -z;

function blockShape(shape, x, y, ghost, heavy) {
  const c = BLOCKS[shape];
  const paint = ghost ? [`s-${c}`, 'fill="none" stroke-width="0.18" stroke-dasharray="0.35 0.2"'] : [`f-${c}`, ''];
  let out;
  if (shape === 'drum') out = circle(x, y, 0.52, ...paint);
  else if (shape === 'roof') out = `<path d="M${n2(x - 0.65)} ${n2(y + 0.5)}L${n2(x)} ${n2(y - 0.6)}L${n2(x + 0.65)} ${n2(y + 0.5)}z" class="${paint[0]}" ${paint[1]}/>`;
  else if (shape === 'beam') out = rect(x - 0.65, y - 0.33, 1.3, 0.66, ...paint);
  else out = rect(x - 0.48, y - 0.48, 0.96, 0.96, ...paint);
  if (heavy && !ghost) out += rect(x - 0.5, y - 0.09, 1, 0.18, 'f-ink');
  // Drawn larger than life, so the shapes can be told apart on a small phone.
  return `<g transform="translate(${n2(x)} ${n2(y)}) scale(1.6) translate(${n2(-x)} ${n2(-y)})">${out}</g>`;
}

function ground(s) {
  const { n, cell } = GRID;
  let out = '';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = s.h[j * n + i];
    if (Math.abs(v) < 0.04) continue;
    const [x, z] = nodeAt(i, j);
    out += rect(X(x) - cell / 2, Y(z) - cell / 2, cell + 0.02, cell + 0.02, v < -0.5 ? 'f-ink' : v < 0 || v > 0.55 ? 'f-wood' : 'f-amber');
  }
  return out;
}

function digMap(s) {
  const { arm, truck } = s;
  const side = s.puzzle.side;
  let out = rect(-8, -13.5, 16, 21.5, 'f-moss') + rect(-GRID.half, -GRID.half, GRID.half * 2, GRID.half * 2, 'f-stone');
  out += rect(X(side * BED.x) - 1.7, Y(13), 3.4, 13 - GRID.half + 0.1, 'f-navy');
  out += rect(X(side * BED.x) - 1.5, Y(SPOT) - 0.2, 3, 0.4, 'f-foam');
  out += ground(s);
  if (s.tipped > 0.01) out += circle(X(side * BED.x), Y(SPOT - 3.9), 1.5 * Math.min(1.5, Math.cbrt(s.tipped / 1.2)), 'f-wood');
  // The tipper: cab towards +z, bed behind.
  const tx = X(side * BED.x), z = truck.z;
  out += rect(tx - 1.1, Y(z + 2.6), 2.2, 1.5, 'f-red', 'rx="0.3"');
  out += rect(tx - 1.1, Y(z + 0.7), 2.2, 3.1, 'f-red', 'rx="0.15"') + rect(tx - 0.9, Y(z + 0.5), 1.8, 2.7, 'f-ink');
  const full = Math.min(1, truck.load / Math.max(CAP, truck.need));
  if (full > 0.01) out += `<ellipse cx="${n2(tx)}" cy="${n2(Y(z - 0.85))}" rx="${n2(0.3 + 0.55 * full)}" ry="${n2(0.4 + 0.8 * full)}" class="f-wood"/>`;
  // The digger.
  const pts = armPoints(arm);
  const at = r => [X(Math.sin(arm.swing) * r), Y(Math.cos(arm.swing) * r)];
  for (const x of [-0.95, 0.95]) out += rect(x - 0.3, -1.4, 0.6, 2.8, 'f-ink', 'rx="0.2"');
  out += circle(0, 0, 1, 'f-sun');
  out += line([at(0.4), at(pts.stick[0]), at(pts.hinge[0])], 's-amber', 0.5);
  const teeth = teethAt(arm);
  out += circle(X(teeth[0]), Y(teeth[2]), 0.55, 'f-ink') + (arm.load > 0.05 ? circle(X(teeth[0]), Y(teeth[2]), 0.38, 'f-wood') : '');
  return out;
}

function craneMap(s) {
  const c = s.crane;
  let out = rect(-7, -7, 14, 14, 'f-stone');
  if (s.blocks.some(b => b.heavy)) out += circle(0, 0, HEAVY_REACH, 's-ink', 'fill="none" stroke-width="0.12" stroke-dasharray="0.3 0.4"');
  const spot = (t, r) => { const [x, z] = flat(t, r); return [X(x), Y(z)]; };
  for (const b of s.blocks) if (!b.placed) out += blockShape(b.shape, ...spot(b.to[0], b.to[1]), true);
  const tip = spot(c.t, 5.9), hook = spot(c.t, c.r);
  out += circle(0, 0, 0.7, 'f-amber') + line([spot(c.t + Math.PI, 2), tip], 's-amber', 0.28);
  for (const b of [...s.blocks].sort((a, b) => a.y - b.y)) out += blockShape(b.shape, ...spot(b.t, b.r), false, b.heavy);
  const near = c.held < 0 ? s.reached() : -1;
  if (near >= 0) out += circle(...spot(s.blocks[near].t, s.blocks[near].r), 1.25, 's-amber', 'fill="none" stroke-width="0.3"');
  out += circle(...hook, 0.3, 'f-foam', 'opacity="0.9"') + circle(...hook, 0.14, 'f-ink');
  return out;
}

// Height and reach, seen from the side.
function sideView(s, kind) {
  if (kind === 'lift') {
    const c = s.crane;
    let out = rect(0, 0, 7, 0.4, 'f-stone') + line([[0.5, 0], [0.5, -6]], 's-amber', 0.25) + line([[0.5, -6], [6.8, -6]], 's-amber', 0.25);
    out += line([[c.r + 0.5, -6], [c.r + 0.5, -c.y]], 's-ink', 0.08) + circle(c.r + 0.5, -c.y, 0.17, 'f-ink');
    for (const b of s.blocks) {
      if (Math.abs(b.t - c.t) > 0.2) continue;
      out += rect(b.r + 0.5 - 0.45, -b.y - BLOCK, 0.9, BLOCK, `f-${BLOCKS[b.shape]}`);
    }
    return { box: `0 ${-HIGH - 1.4} 7 ${HIGH + 2}`, out };
  }
  const pts = armPoints(s.arm);
  const p = ([r, y]) => [r + 2, -y];
  let out = rect(0, 0, 10, 2, 'f-wood') + rect(0.5, -0.9, 2.3, 0.9, 'f-ink', 'rx="0.3"') + rect(1.2, -2, 1.3, 1.1, 'f-sun');
  if (Math.abs(s.arm.swing - s.puzzle.side * Math.PI / 2) < 0.4) out += rect(BED.x + 2 - 1.2, -BED.top, 2.4, 0.3, 'f-red');
  out += line([p(pts.boom), p(pts.stick), p(pts.hinge)], 's-amber', 0.32) + line([p(pts.hinge), p(pts.teeth)], 's-ink', 0.55);
  if (s.arm.load > 0.05) out += circle(...p([(pts.hinge[0] + pts.teeth[0]) / 2, (pts.hinge[1] + pts.teeth[1]) / 2 + 0.25]), 0.35, 'f-wood');
  return { box: '0 -6 10 8', out };
}

export function createSiteFlat(site) {
  const map = h('div', { class: 'site-map' }), side = h('div', { class: 'site-side' });
  const el = h('div', { class: 'site-flat', 'aria-hidden': 'true' }, map, side);
  let since = 1, drawn = '', lastKind = 'dig';
  return {
    el,
    flat: true,
    stats: {},
    pace: () => {},
    draw(dt) {
      since += dt;
      if (since < 0.08) return;
      since = 0;
      const now = site.current()?.kind ?? lastKind;
      lastKind = now;
      const kind = now === 'plan' ? 'dig' : now;
      const box = kind === 'lift' ? '-7 -7 14 14' : kind === 'haul' ? '-8 -13.5 16 21' : '-8 -8 16 16';
      const top = `<svg viewBox="${box}">${kind === 'lift' ? craneMap(site) : digMap(site)}</svg>`;
      const profile = sideView(site, kind);
      const both = `${top}|<svg viewBox="${profile.box}">${profile.out}</svg>`;
      if (both === drawn) return;
      drawn = both;
      map.innerHTML = top;
      side.innerHTML = both.slice(top.length + 1);
      side.hidden = kind === 'haul';
    },
  };
}
