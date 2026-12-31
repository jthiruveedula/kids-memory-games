// Colour by sign: a number on each part of a page, and a key that says which paint the
// number suggests. Only a suggestion: any colour may go anywhere, and nothing is checked.
// The signs are words over the paper, not a layer of the picture, so none is ever saved.
import { h } from '../../js/engine/dom.js';
import { BASE } from './mix.js';

/** How many paints a key may hold. */
export const MOST = { B: 12, C: 16 };
// The width of a ringed sign on screen, in CSS pixels. Its figures are never under 16px.
export const SIGN = { B: 22, C: 22 };

const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
// Distance by eye, near enough: green counts most.
function apart(a, b) {
  const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b), red = (r1 + r2) / 2;
  return Math.sqrt((2 + red / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - red) / 256) * (b1 - b2) ** 2);
}
// Closer than this and two paints read as one: a yellow sun and an orange lion must not. Closer than PALE to white and a sign shows nothing.
const ALIKE = 45;
const PALE = 55;
const nearest = (hex, names) => names.reduce((best, name) => (apart(hex, BASE[name]) < apart(hex, BASE[best]) ? name : best));
/** A plain word for a paint, for reading aloud. A tint keeps its hue: a pale sky is not "white". */
export function nameOf(hex) {
  const name = nearest(hex, Object.keys(BASE)), v = rgb(hex);
  if (name !== 'white' || Math.max(...v) - Math.min(...v) < 25) return name;
  const hue = nearest(hex, Object.keys(BASE).filter(n => !['white', 'grey', 'black'].includes(n)));
  return `pale ${hue === 'sky' ? 'blue' : hue}`;
}

/**
 * The key for a page. `colours` is Map(part id -> hex), `parts` the easel's parts. Paints that look
 * alike share a sign, and the one on the most paper stands for them all. `colours` comes back with every
 * part in the paint its sign names, so that the coloured example always agrees with the numbers.
 */
export function keyFor(colours, parts, most) {
  const groups = new Map();
  for (const { id, area } of parts) {
    const hex = colours.get(id);
    if (!hex || apart(hex, '#ffffff') < PALE) continue;
    const g = groups.get(hex) ?? { hex, area: 0, ids: [] };
    g.area += area; g.ids.push(id);
    groups.set(hex, g);
  }
  const list = [...groups.values()].sort((a, b) => b.area - a.area);
  while (list.length > 1) {
    let near = Infinity, i = 0, j = 1;
    for (let a = 0; a < list.length; a++) {
      for (let b = a + 1; b < list.length; b++) {
        const d = apart(list[a].hex, list[b].hex);
        if (d < near) { near = d; i = a; j = b; }
      }
    }
    if (list.length <= most && near >= ALIKE) break;
    const [gone] = list.splice(j, 1);
    list[i].area += gone.area; list[i].ids.push(...gone.ids);
  }
  list.sort((a, b) => b.area - a.area);
  const signed = new Map(colours);
  for (const g of list) for (const id of g.ids) signed.set(id, g.hex);
  return {
    key: list.map((g, i) => ({ sign: i + 1, hex: g.hex, name: nameOf(g.hex) })),
    of: new Map(list.flatMap((g, i) => g.ids.map(id => [id, i + 1]))),
    colours: signed,
  };
}

// On screen, in CSS pixels: the height of a bare number, the narrowest part it may sit in, and the air between two signs.
const BARE = 14, BESIDE = 16, FITS = 13, AIR = 1;
// How far from its part a sign may stand, and the air a sign beside keeps from every other.
const REACH = [16, 22, 30], CLEAR = 8;
const TURNS = 16;

const boxAt = (x, y, w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2];
const meets = (a, b) => a[0] < b[2] + AIR && b[0] < a[2] + AIR && a[1] < b[3] + AIR && b[1] < a[3] + AIR;
const holds = (box, [x, y]) => x > box[0] - 3 && x < box[2] + 3 && y > box[1] - 3 && y < box[3] + 3;
const side = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const crosses = (a, b, c, d) => side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
const through = (a, b, [x0, y0, x1, y1]) => holds([x0 + 3, y0 + 3, x1 - 3, y1 - 3], a) || holds([x0 + 3, y0 + 3, x1 - 3, y1 - 3], b)
  || crosses(a, b, [x0, y0], [x1, y1]) || crosses(a, b, [x1, y0], [x0, y1]);

/**
 * Where every sign goes. `marks` holds {id, deep, seed, text} with `deep` and `seed` in map pixels;
 * `scale` is screen pixels per map pixel. A part wide enough holds its own sign. A smaller one has it
 * close by, on ground that is as clear as can be found, with a short line to the part. No two signs
 * overlap and no line crosses another. Where a part is too crowded for that it has no sign at this
 * size, so that the drawing can still be read; it gets one once the paper is looked at closer.
 * Returns, in screen pixels, {id, x, y, w, h, kind: 'ring' | 'bare' | 'out', from?: [x, y]}.
 */
export function layout(marks, { scale, width, height, map = null, size = SIGN.B }) {
  const wide = width * scale, high = height * scale;
  const boxes = [], lines = [], out = [], small = [];
  const at = m => [(m.seed[0] + 0.5) * scale, (m.seed[1] + 0.5) * scale];
  // A bare number is narrow; a ring is as round as its figures allow.
  const shape = (m, kind) => {
    const long = String(m.text).length > 1;
    if (kind === 'bare') return [long ? 18 : 10, BARE];
    // A sign set beside its part is a small ringed tag, so that it hides as little as it can.
    if (kind === 'out') return [long ? 22 : BESIDE, BESIDE];
    return [long ? size + 4 : size, size];
  };
  const put = (m, kind, x, y, w, h, from) => {
    boxes.push(boxAt(x, y, w, h));
    if (from) lines.push([from, [x, y]]);
    out.push({ id: m.id, x, y, w, h, kind, ...(from ? { from } : {}) });
  };
  // Small parts keep their middles clear, so that every line has somewhere to end.
  const middles = marks.filter(m => m.deep * scale < FITS).map(at);
  for (const m of [...marks].sort((a, b) => b.deep - a.deep)) {
    const [x, y] = at(m), room = m.deep * scale;
    const kind = room >= size * 1.5 ? 'ring' : 'bare';
    const [w, h] = shape(m, kind);
    const box = boxAt(x, y, w, h);
    if (room >= FITS && !boxes.some(b => meets(b, box)) && !middles.some(p => holds(box, p))) put(m, kind, x, y, w, h);
    else small.push(m);
  }
  // How much of the picture a sign here would hide: its lines most, another small part next.
  const hides = box => {
    if (!map) return 0;
    let cost = 0;
    for (let i = 0; i < 9; i++) {
      const x = Math.floor((box[0] + (box[2] - box[0]) * (i % 3) / 2) / scale);
      const y = Math.floor((box[1] + (box[3] - box[1]) * Math.floor(i / 3) / 2) / scale);
      if (x >= 0 && y >= 0 && x < width && y < height && !map[y * width + x]) cost += 6;
    }
    return cost;
  };
  for (const m of small) {
    const from = at(m), [w, h] = shape(m, 'out');
    let best = null, least = Infinity;
    for (const r of REACH) {
      for (let t = 0; t < TURNS; t++) {
        const x = from[0] + r * Math.cos(t * 2 * Math.PI / TURNS), y = from[1] + r * Math.sin(t * 2 * Math.PI / TURNS);
        const box = boxAt(x, y, w, h), room = boxAt(x, y, w + 2 * CLEAR, h + 2 * CLEAR);
        if (box[0] < 0 || box[1] < 0 || box[2] > wide || box[3] > high) continue;
        if (boxes.some(b => meets(b, room)) || middles.some(p => holds(box, p))) continue;
        const cost = r + hides(box);
        if (cost >= least) continue;
        if (boxes.some(b => through(from, [x, y], b)) || lines.some(([a, b]) => crosses(from, [x, y], a, b) || through(a, b, box))) continue;
        least = cost; best = [x, y];
      }
    }
    if (best) put(m, 'out', best[0], best[1], w, h, from);
  }
  return out;
}

const SVG = 'http://www.w3.org/2000/svg';
const draw = (name, attrs) => {
  const el = document.createElementNS(SVG, name);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};
/** The mark for a part that stays white: nothing to paint there, it is finished. */
export function tick() {
  const el = draw('svg', { viewBox: '0 0 16 16', class: 'tick', 'aria-hidden': 'true' });
  el.append(draw('path', { d: 'M3 8.5l3.5 3.5L13 4.5' }));
  return el;
}

/**
 * The signs, laid over the paper in `box`: a number for each part in `of`, a tick for each part that
 * stays white. Returns {el, fit(zoom), remove()}.
 */
export function signLayer(box, { parts, of, width, height, size, map }) {
  const marks = parts.map(p => ({ id: p.id, deep: p.deep, seed: p.seed, text: of.get(p.id) ?? '' }));
  const els = new Map(marks.map(m => [m.id, h('span', { class: m.text === '' ? 'sign done' : 'sign' }, m.text === '' ? tick() : String(m.text))]));
  const leads = draw('svg', { class: 'leads', viewBox: `0 0 ${width} ${height}`, preserveAspectRatio: 'none' });
  const el = h('div', { class: 'signs', 'aria-hidden': 'true', style: { '--sign': `${size}px` } }, leads, ...els.values());
  let zoom = 1, laid = '';
  function fit(z = zoom) {
    zoom = z;
    el.style.setProperty('--z', String(z));
    const scale = box.clientWidth / width * z;
    // A pinch moves in tiny steps; the signs are only laid out again when it has moved enough to matter.
    const now = `${box.clientWidth}:${Math.round(z * 4)}`;
    if (!scale || now === laid) return;
    laid = now;
    const lines = [];
    for (const sign of els.values()) sign.hidden = true;
    for (const s of layout(marks, { scale, width, height, map, size })) {
      const sign = els.get(s.id);
      sign.hidden = false;
      sign.style.setProperty('left', `${s.x / scale / width * 100}%`);
      sign.style.setProperty('top', `${s.y / scale / height * 100}%`);
      sign.dataset.kind = s.kind;
      if (!s.from) continue;
      const [x1, y1, x2, y2] = [...s.from, s.x, s.y].map(v => v / scale);
      for (const cls of ['lead-rim', 'lead']) lines.push(draw('line', { class: cls, x1, y1, x2, y2 }));
      lines.push(draw('circle', { cx: x1, cy: y1, r: 2.5 / scale }));
    }
    // Strokes are measured on the map, so they are set from the scale to stay the same on screen.
    leads.style.setProperty('--px', String(1 / scale));
    leads.replaceChildren(...lines);
  }
  box.append(el);
  const watch = globalThis.ResizeObserver ? new ResizeObserver(() => fit()) : null;
  watch?.observe(box);
  fit();
  return { el, fit, done: marks.filter(m => m.text === '').length, remove() { watch?.disconnect(); el.remove(); } };
}
