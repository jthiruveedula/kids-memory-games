// Colour by sign: a number on each part of a page, and a key that says which paint the
// number suggests. Only a suggestion: any colour may go anywhere, and nothing is checked.
// The signs are words over the paper, not a layer of the picture, so none is ever saved.
import { h } from '../../js/engine/dom.js';
import { BASE } from './mix.js';

/** How many paints a key may hold. */
export const MOST = { B: 12, C: 16 };
// The width of a sign on screen, in CSS pixels. A part narrower than this has none until zoomed.
export const SIGN = { B: 20, C: 18 };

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

/** Whether a part whose widest square is `deep` map pixels can hold a sign at this size. */
export const roomFor = (deep, pixel, zoom, size) => deep * pixel * zoom >= size;

/** The signs, laid over the paper in `box`. Returns {el, fit(zoom), remove()}. */
export function signLayer(box, { parts, of, width, height, size }) {
  const marks = parts.filter(p => of.has(p.id)).map(p => ({
    deep: p.deep,
    el: h('span', { class: 'sign', style: { left: `${(p.seed[0] + 0.5) / width * 100}%`, top: `${(p.seed[1] + 0.5) / height * 100}%` } }, String(of.get(p.id))),
  }));
  const el = h('div', { class: 'signs', 'aria-hidden': 'true', style: { '--sign': `${size}px` } }, ...marks.map(m => m.el));
  let zoom = 1;
  function fit(z = zoom) {
    zoom = z;
    el.style.setProperty('--z', String(z));
    const pixel = box.clientWidth / width;
    for (const m of marks) m.el.hidden = !roomFor(m.deep, pixel, z, size);
  }
  box.append(el);
  const watch = globalThis.ResizeObserver ? new ResizeObserver(() => fit()) : null;
  watch?.observe(box);
  return { el, fit, remove() { watch?.disconnect(); el.remove(); } };
}
