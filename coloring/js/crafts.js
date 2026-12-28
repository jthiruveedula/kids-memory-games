// Paper things to make from a page: a folding card, bookmarks, a door sign, and a sheet for trying real pencils.
// The layouts are plain sums in millimetres. Only the last part of this file touches the screen.
import { button, draw, h } from '../../js/engine/dom.js';
import { icon } from './icons.js';

export const PAPERS = {
  a4: { name: 'A4', size: 'A4', w: 210, h: 297 },
  letter: { name: 'US Letter', size: 'letter', w: 215.9, h: 279.4 },
};
/** The paper most likely in the printer. It can always be changed. */
export const paperFor = lang => (/-(US|CA|MX|PH)\b/i.test(lang ?? '') ? 'letter' : 'a4');

export const EDGE = 12;   // the print margin in coloring.css
const SPARE = 1;          // kept free so that rounding never spills on to a second sheet

/** The part of the paper a craft may use. Its middle is the paper's middle. */
export function area(paper) {
  const { w, h: tall } = PAPERS[paper];
  return { w: w - 2 * EDGE, h: tall - 2 * EDGE - SPARE };
}

const item = (type, x, y, w, h, more) => ({ type, x, y, w, h, ...more });

// The whole picture, as large as it goes, in the middle of a space. `aspect` is width over height.
function fit(aspect, x, y, w, h, turn = 0) {
  const a = turn ? 1 / aspect : aspect;
  const wide = Math.min(w, h * a), tall = wide / a;
  return item('pic', x + (w - wide) / 2, y + (h - tall) / 2, wide, tall, { turn });
}

// One fold across the middle. The bottom half is the front, the right way up; the top goes round behind.
function card({ w, h }, aspect) {
  const half = h / 2;
  return [
    item('fold', 0, half, w, 0),
    item('words', 0, half - 7, w, 5, { text: 'Fold back along the dotted line' }),
    fit(aspect, 8, half + 8, w - 16, half - 16),
  ];
}

// Three side by side. A wide picture lies on its side, so all of it fits; each has it twice.
function bookmarks({ w, h }, aspect) {
  const wide = w / 3, tall = Math.min(h, 210), top = (h - tall) / 2;
  const turn = aspect > 1 ? 90 : 0, hole = 6, under = 18, space = (tall - under - 8) / 2;
  return [0, 1, 2].flatMap(i => {
    const x = i * wide;
    return [
      item('cut', x, top, wide, tall),
      item('hole', x + (wide - hole) / 2, top + 6, hole, hole),
      fit(aspect, x + 4, top + under, wide - 8, space - 2, turn),
      fit(aspect, x + 4, top + under + space + 2, wide - 8, space - 2, turn),
    ];
  });
}

// A frame to cut out and hang up, with two holes for string and a line for a name.
function sign({ w, h }, aspect) {
  const picTall = Math.min((w - 36) / aspect, h - 70), tall = picTall + 66, top = (h - tall) / 2;
  const pic = fit(aspect, 18, top + 24, w - 36, picTall);
  return [
    item('cut', 0, top, w, tall),
    item('hole', 12, top + 7, 7, 7),
    item('hole', w - 19, top + 7, 7, 7),
    item('frame', pic.x - 6, pic.y - 6, pic.w + 12, pic.h + 12),
    pic,
    item('line', w * .2, top + tall - 12, w * .6, 0),
  ];
}

// Empty boxes to try pencils in, each with a line to write on.
function chart({ w, h }) {
  const cols = 4, rows = 6, head = 20, wide = w / cols, tall = (h - head) / rows;
  const out = [item('words', 0, 2, w, 10, { text: 'Try your pencils here' })];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = c * wide + 4, y = head + r * tall;
    out.push(item('swatch', x, y, wide - 8, tall - 14), item('line', x, y + tall - 6, wide - 8, 0));
  }
  return out;
}

const PLANS = { card, bookmarks, sign, chart };

/** Where everything goes on one sheet: `{ w, h, items }`, in millimetres from the top left of `area`. */
export function layout(kind, paper, aspect = 4 / 3) {
  const space = area(paper);
  return { ...space, items: PLANS[kind](space, aspect) };
}

// From here on, the screen.

const mm = n => `${+n.toFixed(2)}mm`;
const at = (x, y, w, h) => ({ position: 'absolute', left: mm(x), top: mm(y), width: mm(w), height: mm(h), 'box-sizing': 'border-box' });
const INK = '#333';
const LOOK = {
  cut: { border: `.4mm dashed ${INK}` },
  fold: { 'border-top': `.6mm dotted ${INK}` },
  line: { 'border-top': `.3mm solid ${INK}` },
  hole: { border: `.4mm solid ${INK}`, 'border-radius': '50%' },
  frame: { border: `3mm double ${INK}`, 'border-radius': '3mm' },
  swatch: { border: `.5mm solid ${INK}`, 'border-radius': '4mm' },
  words: { 'text-align': 'center', 'font-size': '4mm', color: INK, 'line-height': '1.2' },
};

const PER_MM = 12;   // about 300 dots to the inch

/** Dots for one place on the sheet: enough to print sharply, and never more than the picture has. */
export function copySize(shot, it) {
  const k = Math.min(1, Math.max(it.w, it.h) * PER_MM / Math.max(shot.width, shot.height));
  return [Math.round(shot.width * k), Math.round(shot.height * k)];
}

// Every place on the sheet needs a canvas of its own.
function copy(shot, it) {
  const [width, height] = copySize(shot, it);
  const c = h('canvas', { width, height });
  c.getContext('2d').drawImage(shot, 0, 0, width, height);
  const w = it.turn ? it.h : it.w, tall = it.turn ? it.w : it.h;
  const style = { ...at((it.w - w) / 2, (it.h - tall) / 2, w, tall), 'max-height': 'none', transform: it.turn ? `rotate(${it.turn}deg)` : 'none' };
  for (const [k, v] of Object.entries(style)) c.style.setProperty(k, v);
  return c;
}

/** One sheet, ready to print. `shot` is the picture on a canvas; the colour chart needs none. */
export function craftPage(kind, paper, shot) {
  const plan = layout(kind, paper, shot ? shot.width / shot.height : undefined);
  return h('div', { style: { position: 'relative', width: mm(plan.w), height: mm(plan.h), margin: `${mm(SPARE / 2)} auto 0`, overflow: 'hidden', 'break-inside': 'avoid' } },
    plan.items.map(it => (it.type === 'pic'
      ? h('div', { style: at(it.x, it.y, it.w, it.h) }, copy(shot, it))
      : h('div', { style: { ...at(it.x, it.y, it.w, it.h), ...LOOK[it.type] } }, it.text ?? null))));
}

const INKED = 'fill="#fffef8" stroke="#2b2118" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"';
const drawing = body => () => draw(`<svg viewBox="0 0 64 64" aria-hidden="true"><g ${INKED}>${body}</g></svg>`, 'thumb');

/** What can be printed, each with its own picture and words. */
export const CRAFTS = [
  { id: 'page', words: 'One big page', art: () => icon('pages', 'thumb') },
  { id: 'card', words: 'Folding card', art: drawing('<path d="M8 14l24 6v38L8 50z"/><path d="M32 20l24-6v36l-24 8z"/><circle cx="44" cy="34" r="7" fill="#ffc81a"/>') },
  { id: 'bookmarks', words: 'Bookmarks', art: drawing('<path d="M6 6h14v52l-7-8-7 8zM25 6h14v52l-7-8-7 8zM44 6h14v52l-7-8-7 8z"/>') },
  { id: 'sign', words: 'Door sign', art: drawing('<path d="M16 24 32 6l16 18" fill="none"/><path d="M8 24h48v34H8z"/><path d="M16 31h32v20H16z" fill="#ffc81a"/>') },
  { id: 'chart', words: 'Colour chart', art: drawing('<path d="M8 8h20v20H8zM36 8h20v20H36zM8 36h20v20H8zM36 36h20v20H36z"/>') },
];

/** Pictures and words to choose from. `send(kind, paper, clean)` is called for the one that is touched. */
export function chooser(scope, send, lang = globalThis.navigator?.language) {
  let paper = paperFor(lang), clean = false;
  const choice = (label, options, now, set) => {
    const all = options.map(([value, words]) => button(scope, { class: 'btn quiet', 'aria-pressed': String(value === now) }, b => {
      set(value);
      for (const other of all) other.setAttribute('aria-pressed', String(other === b));
    }, words));
    return h('div', { class: 'options', role: 'group', 'aria-label': label }, all);
  };
  return h('div', { class: 'grown' },
    choice('Picture', [[false, 'My painting'], [true, 'Lines only']], clean, v => { clean = v; }),
    choice('Paper', Object.entries(PAPERS).map(([id, p]) => [id, p.name]), paper, v => { paper = v; }),
    h('div', { class: 'after' }, CRAFTS.map(c => button(scope, { class: 'card', 'data-craft': c.id }, () => send(c.id, paper, clean),
      c.art(), h('span', { class: 'card-name' }, c.words)))));
}
