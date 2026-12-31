// Turns black line art into a map of places to colour. The same code runs when
// the starter pages are prepared and when a drawn page is made in the browser.
// Map values: 0 is a line, 1 is the background, 2 and up are the parts.

export const LINE = 0;
export const BACKGROUND = 1;
// Map values are spread out in the picture file so a decoder may be off by one.
export const STEP = 4;
export const MAX_PARTS = 62;

function spread(ink, w, h, r) {
  // Square dilation in two passes.
  const mid = new Uint8Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    let reach = -1;
    for (let x = 0; x < w + r; x++) {
      if (x < w && ink[y * w + x]) reach = x + r;
      const at = x - r;
      if (at >= 0 && reach >= at) mid[y * w + at] = 1;
    }
  }
  for (let x = 0; x < w; x++) {
    let reach = -1;
    for (let y = 0; y < h + r; y++) {
      if (y < h && mid[y * w + x]) reach = y + r;
      const at = y - r;
      if (at >= 0 && reach >= at) out[at * w + x] = 1;
    }
  }
  return out;
}

// Closing: lines that nearly meet are joined, line thickness stays the same.
export function close(ink, w, h, r) {
  if (!r) return Uint8Array.from(ink);
  const wide = spread(ink, w, h, r);
  for (let i = 0; i < wide.length; i++) wide[i] ^= 1;
  const back = spread(wide, w, h, r);
  for (let i = 0; i < back.length; i++) back[i] = (back[i] ^ 1) | ink[i];
  return back;
}

// ink: 1 where a line is. Returns { map, parts: [{ id, area, seed, box }] }.
export function findParts(ink, w, h, { gap = 2, smallest = 0.001, tuck = 24, most = MAX_PARTS } = {}) {
  const size = w * h;
  const wall = close(ink, w, h, gap);
  const label = new Int32Array(size).fill(-1);
  const queue = new Int32Array(size);
  const areas = [];
  let edge = 0;

  const flood = (starts, id) => {
    let head = 0;
    let tail = 0;
    for (const at of starts) if (!wall[at] && label[at] < 0) { label[at] = id; queue[tail++] = at; }
    while (head < tail) {
      const at = queue[head++];
      const x = at % w;
      if (x > 0 && !wall[at - 1] && label[at - 1] < 0) { label[at - 1] = id; queue[tail++] = at - 1; }
      if (x < w - 1 && !wall[at + 1] && label[at + 1] < 0) { label[at + 1] = id; queue[tail++] = at + 1; }
      if (at >= w && !wall[at - w] && label[at - w] < 0) { label[at - w] = id; queue[tail++] = at - w; }
      if (at < size - w && !wall[at + w] && label[at + w] < 0) { label[at + w] = id; queue[tail++] = at + w; }
    }
    return tail;
  };

  // Everything that touches the edge of the paper and is not cut off is background.
  const rim = [];
  for (let x = 0; x < w; x++) rim.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) rim.push(y * w, y * w + w - 1);
  edge = flood(rim, 0);
  areas.push(edge);
  for (let i = 0; i < size; i++) {
    if (!wall[i] && label[i] < 0) areas.push(flood([i], areas.length));
  }

  // Tiny places (an eye shine, a gap between two lines) join their neighbour.
  let floor = smallest * size;
  const big = areas.map((area, id) => ({ area, id })).slice(1).sort((a, b) => b.area - a.area);
  if (big.length > most) floor = Math.max(floor, big[most].area + 1);
  const next = new Int32Array(areas.length).fill(-1);
  next[0] = BACKGROUND;
  // The places every page has always had keep their numbers, so saved colours stay put.
  const first = big.length > MAX_PARTS ? Math.max(floor, big[MAX_PARTS].area + 1) : floor;
  const kept = big.filter((p) => p.area >= floor).sort((a, b) => (a.area < first) - (b.area < first) || a.id - b.id);
  kept.forEach((p, i) => { next[p.id] = i + 2; });

  const map = new Uint8Array(size);
  const far = new Uint16Array(size);
  let tail = 0;
  for (let i = 0; i < size; i++) {
    const value = label[i] < 0 ? -1 : next[label[i]];
    if (value > 0) { map[i] = value; queue[tail++] = i; }
  }
  // Each tiny place votes for the part around it. The background only wins when
  // no part is close, so an eye never turns into sky.
  const votes = new Map();
  for (let i = 0; i < size; i++) {
    if (map[i] || label[i] < 0 || (i % 5 && areas[label[i]] > 400)) continue;
    if (!votes.has(label[i])) votes.set(label[i], new Float64Array(256));
    const near = nearest(map, w, h, i % w, (i / w) | 0, 40, BACKGROUND);
    if (near) votes.get(label[i])[near] += 1;
  }
  const winner = new Map([...votes].map(([id, v]) => [id, v.indexOf(Math.max(...v)) || BACKGROUND]));
  for (let i = 0; i < size; i++) {
    if (map[i] || label[i] < 0) continue;
    map[i] = winner.get(label[i]);
    queue[tail++] = i;
  }
  const grow = (reach, open) => {
    for (let head = 0; head < tail; head++) {
      const at = queue[head];
      if (far[at] >= reach) continue;
      const x = at % w;
      const step = (to) => {
        if (map[to] || !open(to)) return;
        map[to] = map[at];
        far[to] = far[at] + 1;
        queue[tail++] = to;
      };
      if (x > 0) step(at - 1);
      if (x < w - 1) step(at + 1);
      if (at >= w) step(at - w);
      if (at < size - w) step(at + w);
    }
  };
  // White paper first: closing also fills the point of a sharp corner, and that paper
  // belongs to its own side of the line, however deep the corner goes.
  grow(65535, (to) => !ink[to]);
  // Then outward under the lines, so colour never leaves a pale rim.
  tail = 0;
  far.fill(0);
  for (let i = 0; i < size; i++) if (map[i]) queue[tail++] = i;
  grow(tuck, () => true);
  return { map, parts: describe(map, w, h, wall) };
}

// The part closest to a point, looking up to `reach` pixels away.
// `skip` is a part that does not count.
export function nearest(map, w, h, px, py, reach, skip = 0) {
  const x0 = Math.round(px);
  const y0 = Math.round(py);
  if (x0 >= 0 && y0 >= 0 && x0 < w && y0 < h && map[y0 * w + x0] && map[y0 * w + x0] !== skip) return map[y0 * w + x0];
  let best = 0;
  let near = Infinity;
  for (let r = 1; r <= reach && r * r < near; r++) {
    for (let d = -r; d <= r; d++) {
      for (const [x, y] of [[x0 + d, y0 - r], [x0 + d, y0 + r], [x0 - r, y0 + d], [x0 + r, y0 + d]]) {
        if (x < 0 || y < 0 || x >= w || y >= h) continue;
        const v = map[y * w + x];
        const away = (x - x0) ** 2 + (y - y0) ** 2;
        if (v && v !== skip && away < near) { near = away; best = v; }
      }
    }
  }
  return best;
}

// Area, box and a point safely inside every part.
export function describe(map, w, h, wall = null) {
  const parts = new Map();
  const inside = new Uint16Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const id = map[i];
      if (!id) continue;
      let p = parts.get(id);
      if (!p) parts.set(id, p = { id, area: 0, seed: [x, y], box: [x, y, x, y], deep: 0 });
      p.area++;
      if (x < p.box[0]) p.box[0] = x;
      if (x > p.box[2]) p.box[2] = x;
      if (y > p.box[3]) p.box[3] = y;
      if (wall && wall[i]) continue;
      // Size of the largest square of this part ending here.
      const same = x && y && map[i - 1] === id && map[i - w] === id && map[i - w - 1] === id;
      inside[i] = same ? 1 + Math.min(inside[i - 1], inside[i - w], inside[i - w - 1]) : 1;
      if (inside[i] > p.deep) {
        p.deep = inside[i];
        p.seed = [x - (inside[i] >> 1), y - (inside[i] >> 1)];
      }
    }
  }
  return [...parts.values()].sort((a, b) => a.id - b.id);
}

// The map at another size, nearest value, for a canvas smaller than the art.
export function resize(map, w, h, w2, h2) {
  if (w === w2 && h === h2) return map;
  const out = new Uint8Array(w2 * h2);
  for (let y = 0; y < h2; y++) {
    const row = Math.min(h - 1, ((y + 0.5) * h / h2) | 0) * w;
    for (let x = 0; x < w2; x++) out[y * w2 + x] = map[row + Math.min(w - 1, ((x + 0.5) * w / w2) | 0)];
  }
  return out;
}
