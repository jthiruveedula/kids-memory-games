// Making a town and a list of places to drive to. Pure, so every round can be checked in Node.
import { buildNet, route, allowed, onward, nodeAt, MID } from './net.js';
import { int, one, shuffle, at } from '../engine/random.js';

export const PLACES = ['home', 'school', 'bakery', 'toys', 'park', 'library', 'fire', 'icecream'];

//                 level 0  1  2  3  4  5  6  7  8  9  10
const COLS = [3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4];
const ROWS = [2, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4];
const STOPS = [1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4];
const LIGHTS = [0, 0, 1, 1, 2, 2, 2, 3, 3, 4, 4];
const ZEBRAS = [1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2];
const ONEWAY = [0, 0, 0, 0, 0, 1, 2, 3, 3, 4, 5];
const GAPS = [0, 0, 0, 1, 1, 1, 2, 2, 3, 4, 5];
const OTHERS = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3];
export const anyOrder = level => level >= 8;

const gridEdges = (cols, rows) => {
  const out = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    if (i + 1 < cols) out.push([j * cols + i, j * cols + i + 1, 0]);
    if (j + 1 < rows) out.push([j * cols + i, (j + 1) * cols + i, 0]);
  }
  return out;
};
export const streets = net => net.edges.flatMap(e => [[e.a, e.b], [e.b, e.a]]).filter(([a, b]) => allowed(net, a, b));
export const isStreet = (a, b, stop) => (a === stop.a && b === stop.b) || (a === stop.b && b === stop.a);

// No dead ends, and from any street you can drive to every other without turning round.
export function sound(net) {
  if (net.nodes.some(n => n.next.length < 2)) return false;
  const all = streets(net);
  if (all.some(([a, b]) => !onward(net, a, b).length)) return false;
  const reaches = start => net.edges.every(e => route(net, start[0], start[1], (a, b) => isStreet(a, b, e)));
  return all.every(reaches);
}

export function makeTown(level, rng) {
  const l = Math.max(0, Math.min(10, level | 0));
  const cols = at(COLS, l), rows = at(ROWS, l);
  let edges = gridEdges(cols, rows);
  const tryOne = change => {
    const next = change(edges.map(e => [...e]));
    if (next && sound(buildNet({ cols, rows, edges: next }))) { edges = next; return true; }
    return false;
  };
  let gaps = at(GAPS, l), ways = at(ONEWAY, l);
  for (let n = 0; n < 40 && gaps; n++) if (tryOne(list => list.filter((_, i) => i !== int(rng, 0, list.length - 1)))) gaps--;
  for (let n = 0; n < 60 && ways; n++) {
    if (tryOne(list => {
      const e = one(rng, list);
      if (e[2]) return null;
      e[2] = rng() < 0.5 ? 1 : -1;
      return list;
    })) ways--;
  }
  const net = buildNet({ cols, rows, edges });
  const [from, to] = one(rng, streets(net));
  const spare = shuffle(rng, net.edges.filter(e => !isStreet(from, to, e))).map(e => ({ a: e.a, b: e.b }));
  const kinds = shuffle(rng, PLACES);
  const stops = spare.slice(0, at(STOPS, l)).map((s, i) => ({ ...s, kind: kinds[i] }));
  // The youngest always meet their crossing, part of the way there.
  const rest = spare.slice(stops.length);
  let zebras = rest;
  if (l === 0) {
    const path = route(net, from, to, (a, b) => isStreet(a, b, stops[0]));
    const onWay = e => path.slice(1, -1).some((n, i) => i + 2 < path.length && isStreet(n, path[i + 2], e));
    zebras = [...rest.filter(onWay), ...rest.filter(e => !onWay(e))];
  }
  const ids = zebras.slice(0, at(ZEBRAS, l)).map(s => net.byPair.get(`${s.a},${s.b}`).id);
  // Lights go where three or four streets meet.
  const busy = shuffle(rng, net.nodes.filter(n => n.next.length >= 3 && nodeAt(net, n.i, n.j))).map(n => n.id);
  return {
    level: l, cols, rows, edges,
    start: { from, to, along: MID - 6 },
    stops, order: anyOrder(l) ? 'any' : 'list',
    zebras: ids, lights: busy.slice(0, at(LIGHTS, l)),
    others: at(OTHERS, l),
    seed: int(rng, 1, 1e9),
  };
}
