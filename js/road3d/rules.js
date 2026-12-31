// The rules of the road: lights, stop lines, crossings, one way streets. Pure.
import { HALF, STOPLINE, MID, allowed, locate, edgeOf } from './net.js';

export const CYCLE = 22;
const GREEN = 8, AMBER = 2;
// What a junction shows at a given moment. `ns` is for cars driving north or south.
export function lights(node, t) {
  const at = ((t + node * 5) % CYCLE + CYCLE) % CYCLE;
  const show = k => (k < GREEN ? 'green' : k < GREEN + AMBER ? 'amber' : 'red');
  return { ns: at < CYCLE / 2 ? show(at) : 'red', ew: at >= CYCLE / 2 ? show(at - CYCLE / 2) : 'red' };
}
export const axisOf = (net, a, b) => (net.nodes[a].x === net.nodes[b].x ? 'ns' : 'ew');
export const lightFor = (net, from, to, t) => lights(to, t)[axisOf(net, from, to)];

// May a car whose nose moves from `before` to `after` (both [x, z]) go on? Returns null, or why not.
// world: { net, lights: Set of junctions, walkers: [{ edge, on }] }, heading h, time t.
export function barred(world, before, after, h, t) {
  const { net } = world;
  const now = locate(net, after[0], after[1], h);
  if (!now || now.inside) return null;
  const was = locate(net, before[0], before[1], h);
  const prev = was && !was.inside && was.from === now.from && was.to === now.to ? was.along : null;
  // Turning into a street the wrong way: the nose leaves the junction the car came from.
  if (!allowed(net, now.from, now.to) && now.along < MID && now.along >= HALF - 0.2 && now.facing > 0.6
    && (prev === null || now.along > prev)) return 'oneway';
  if (now.facing < 0.6) return null;
  const crossed = line => now.along > line && now.along < line + 1.4 && (prev === null ? false : prev <= line);
  if (world.lights.has(now.to) && crossed(36 - STOPLINE)) {
    const colour = lightFor(net, now.from, now.to, t);
    if (colour === 'red') return 'red';
  }
  const edge = edgeOf(net, now.from, now.to).id;
  if (world.walkers.some(w => w.edge === edge && w.on) && crossed(MID - 2.6)) return 'walker';
  return null;
}
