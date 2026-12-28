// A person's own photo, turned into a page to colour, here on the device. The photo is
// looked at and let go. Only the lines are ever kept.
import { button, h } from '../../js/engine/dom.js';
import { gate } from '../../js/gate.js';
import { close, findParts } from './mask.js';
import { H, W } from './pen.js';
import { sheet } from './parts.js';

// Lines are found at half the page size, which is quicker and calmer than every dot of a photo.
const WW = W / 2, WH = H / 2;
const EDGE = 14;            // paper left around the picture
const FRAME = 6;            // the ruled line sits this far outside the picture
const HALF = 2.4;           // half a line's width, at the half size
const INK = [43, 33, 24];   // the same ink as the drawn pages

// From a few big shapes (1) to plenty of small ones (5).
export const DETAIL = [1, 2, 3, 4, 5];
const SETTINGS = [
  { blur: 2.4, edge: 80, least: 60, reach: 18 },
  { blur: 1.9, edge: 62, least: 42, reach: 16 },
  { blur: 1.5, edge: 46, least: 28, reach: 14 },
  { blur: 1.1, edge: 33, least: 18, reach: 12 },
  { blur: 0.8, edge: 23, least: 12, reach: 10 },
];

/** The size a picture takes inside a box, keeping its shape. It is never made larger. */
export function fitted(w, h, most = WW - 2 * EDGE, tall = WH - 2 * EDGE) {
  const k = Math.min(1, most / w, tall / h);
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

/** RGBA to light and shade, with see-through places read as white paper. */
export function greyscale(rgba, n = rgba.length / 4) {
  const out = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const a = rgba[j + 3] / 255;
    out[i] = (0.299 * rgba[j] + 0.587 * rgba[j + 1] + 0.114 * rgba[j + 2]) * a + 255 * (1 - a);
  }
  return out;
}

// A smaller copy, each dot the average of the ones it covers.
function shrink(g, w, h, w2, h2) {
  if (w === w2 && h === h2) return g;
  const out = new Float32Array(w2 * h2), count = new Uint32Array(w2 * h2);
  for (let y = 0; y < h; y++) {
    const row = Math.floor(y * h2 / h) * w2;
    for (let x = 0; x < w; x++) { const to = row + Math.floor(x * w2 / w); out[to] += g[y * w + x]; count[to]++; }
  }
  for (let i = 0; i < out.length; i++) out[i] /= count[i];
  return out;
}

// Dim photos are opened up, but not so far that grain turns into shapes.
function stretch(g) {
  const tally = new Uint32Array(256);
  for (const v of g) tally[Math.max(0, Math.min(255, v | 0))]++;
  const at = share => { let v = 0, seen = tally[0]; while (v < 255 && seen < share * g.length) seen += tally[++v]; return v; };
  const low = at(0.02), gain = Math.max(1, Math.min(2.5, 255 / Math.max(1, at(0.98) - low)));
  return gain === 1 ? g : g.map(v => (v - low) * gain);
}

/** Takes out grain (the middle of each three by three), then softens by `blur`. */
export function smooth(g, w, h, blur) {
  const calm = new Float32Array(g.length), nine = new Float32Array(9);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const row = Math.max(0, Math.min(h - 1, y + dy)) * w;
        for (let dx = -1; dx <= 1; dx++) nine[n++] = g[row + Math.max(0, Math.min(w - 1, x + dx))];
      }
      calm[y * w + x] = nine.sort()[4];
    }
  }
  const r = Math.ceil(blur * 2.5), bell = [];
  for (let d = -r; d <= r; d++) bell.push(Math.exp(-d * d / (2 * blur * blur)));
  const sum = bell.reduce((a, b) => a + b);
  const pass = (from, dx, dy) => {
    const out = new Float32Array(from.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let v = 0;
        for (let d = -r; d <= r; d++) v += bell[d + r] * from[Math.max(0, Math.min(h - 1, y + d * dy)) * w + Math.max(0, Math.min(w - 1, x + d * dx))];
        out[y * w + x] = v / sum;
      }
    }
    return out;
  };
  return pass(pass(calm, 1, 0), 0, 1);
}

/** Thin lines where light changes: the strongest dot across each change, and what joins on to it. */
export function edges(g, w, h, { blur, edge }) {
  const size = w * h, strength = new Float32Array(size), way = new Uint8Array(size);
  const across = [1, w + 1, w, w - 1];
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1];
      const gy = g[i + w - 1] + 2 * g[i + w] + g[i + w + 1] - g[i - w - 1] - 2 * g[i - w] - g[i - w + 1];
      // Scaled so that `edge` reads as a step in shade, whatever the softening.
      strength[i] = Math.hypot(gx, gy) / 8 * blur * 2.5;
      way[i] = Math.round((Math.atan2(gy, gx) + Math.PI) / (Math.PI / 4)) % 4;
    }
  }
  const thin = new Uint8Array(size), stack = [];
  for (let i = w + 1; i < size - w - 1; i++) {
    const v = strength[i], step = across[way[i]];
    if (v >= edge * 0.45 && v > strength[i - step] && v >= strength[i + step]) {
      thin[i] = 1;
      if (v >= edge) stack.push(i);
    }
  }
  const out = new Uint8Array(size);
  for (const i of stack) out[i] = 1;
  while (stack.length) {
    const i = stack.pop();
    for (const d of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) if (thin[i + d] && !out[i + d]) { out[i + d] = 1; stack.push(i + d); }
  }
  return out;
}

// Which run of joined dots each dot belongs to, from 1 up.
function runs(ink, w, h) {
  const label = new Int32Array(ink.length), all = [];
  for (let first = 0; first < ink.length; first++) {
    if (!ink[first] || label[first]) continue;
    const run = [first];
    label[first] = all.length + 1;
    for (let n = 0; n < run.length; n++) {
      const x = run[n] % w, y = (run[n] / w) | 0;
      for (let v = Math.max(0, y - 1); v <= Math.min(h - 1, y + 1); v++) {
        for (let u = Math.max(0, x - 1); u <= Math.min(w - 1, x + 1); u++) {
          const j = v * w + u;
          if (ink[j] && !label[j]) { label[j] = all.length + 1; run.push(j); }
        }
      }
    }
    all.push(run);
  }
  return { label, all };
}

/** Sweeps away runs too short to be part of a shape. */
export function despeck(ink, w, h, least) {
  const out = new Uint8Array(ink.length);
  for (const run of runs(ink, w, h).all) {
    if (run.length < least) continue;
    let left = w, right = 0, top = h, bottom = 0;
    for (const i of run) {
      const x = i % w, y = (i / w) | 0;
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    // A tight little knot is grain, however many dots it has.
    if (Math.max(right - left, bottom - top) >= least / 3) for (const i of run) out[i] = 1;
  }
  return out;
}

// Draws each loose end on to the nearest line within reach, so that shapes close.
function bridge(ink, w, h, reach) {
  const { label } = runs(ink, w, h), out = Uint8Array.from(ink);
  const loose = i => {
    let n = 0;
    for (const d of [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1]) n += ink[i + d] ? 1 : 0;
    return n <= 1;
  };
  for (let i = w + 1; i < ink.length - w - 1; i++) {
    if (!ink[i] || !loose(i)) continue;
    const x = i % w, y = (i / w) | 0;
    let found = null, near = reach * reach + 1;
    for (let v = Math.max(1, y - reach); v <= Math.min(h - 2, y + reach); v++) {
      for (let u = Math.max(1, x - reach); u <= Math.min(w - 2, x + reach); u++) {
        const j = v * w + u, away = (u - x) ** 2 + (v - y) ** 2;
        if (!ink[j] || away >= near) continue;
        // Its own run only counts at another loose end, or the end would just fold back on itself.
        if (label[j] !== label[i] || (away > 16 && loose(j))) { near = away; found = [u, v]; }
      }
    }
    if (!found) continue;
    const steps = Math.max(Math.abs(found[0] - x), Math.abs(found[1] - y));
    for (let s = 1; s <= steps; s++) out[Math.round(y + (found[1] - y) * s / steps) * w + Math.round(x + (found[0] - x) * s / steps)] = 1;
  }
  return out;
}

const pack = bits => {
  const out = new Uint8Array(Math.ceil(bits.length / 8));
  for (let i = 0; i < bits.length; i++) if (bits[i]) out[i >> 3] |= 1 << (i & 7);
  return out;
};

/**
 * The lines of a photo, small enough to keep. `rgba` is pw by ph.
 * Answers { stored, found }: `stored` is what gets saved, `found` says how much line came from the photo itself.
 */
export function traceLines(rgba, pw, ph, { detail = 3 } = {}) {
  const set = SETTINGS[Math.max(0, Math.min(4, Math.round(detail) - 1))];
  const size = fitted(pw, ph);
  const grey = stretch(shrink(greyscale(rgba, pw * ph), pw, ph, size.w, size.h));
  const lines = despeck(edges(smooth(grey, size.w, size.h, set.blur), size.w, size.h, set), size.w, size.h, set.least);
  const page = new Uint8Array(WW * WH);
  const left = (WW - size.w) >> 1, top = (WH - size.h) >> 1;
  let found = 0;
  for (let y = 0; y < size.h; y++) {
    for (let x = 0; x < size.w; x++) if (lines[y * size.w + x]) { page[(top + y) * WW + left + x] = 1; found++; }
  }
  // A ruled line round the picture, so that its sky and floor are places too.
  const x0 = left - FRAME, x1 = left + size.w - 1 + FRAME, y0 = top - FRAME, y1 = top + size.h - 1 + FRAME;
  for (let x = x0; x <= x1; x++) page[y0 * WW + x] = page[y1 * WW + x] = 1;
  for (let y = y0; y <= y1; y++) page[y * WW + x0] = page[y * WW + x1] = 1;
  return { stored: { v: 1, w: WW, h: WH, bits: pack(close(bridge(page, WW, WH, set.reach), WW, WH, 2)) }, found };
}

// How far each dot is from a line, up to a little past the line's edge.
function distances({ w, h, bits }) {
  const far = new Float32Array(w * h).fill(9), r = Math.ceil(HALF) + 2;
  for (let i = 0; i < w * h; i++) {
    if (!(bits[i >> 3] & (1 << (i & 7)))) continue;
    const x = i % w, y = (i / w) | 0;
    for (let v = Math.max(0, y - r); v <= Math.min(h - 1, y + r); v++) {
      for (let u = Math.max(0, x - r); u <= Math.min(w - 1, x + r); u++) {
        const d = Math.hypot(u - x, v - y);
        if (d < far[v * w + u]) far[v * w + u] = d;
      }
    }
  }
  return far;
}

// Bold, soft-edged ink at any width: how solid each dot is, 0 to 255.
function inked(far, width) {
  const height = Math.round(width * H / W), k = width / WW;
  const alpha = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const v = Math.max(0, Math.min(WH - 1, (y + 0.5) / k - 0.5)), top = v | 0, low = Math.min(WH - 1, top + 1), fy = v - top;
    for (let x = 0; x < width; x++) {
      const u = Math.max(0, Math.min(WW - 1, (x + 0.5) / k - 0.5)), a = u | 0, b = Math.min(WW - 1, a + 1), fx = u - a;
      const d = (far[top * WW + a] * (1 - fx) + far[top * WW + b] * fx) * (1 - fy)
        + (far[low * WW + a] * (1 - fx) + far[low * WW + b] * fx) * fy;
      alpha[y * width + x] = Math.max(0, Math.min(1, (HALF - d) * k + 0.5)) * 255;
    }
  }
  return alpha;
}

/** A saved page made whole again, on plain arrays: { w, h, map, alpha, ink(width) }. */
export function pageFrom(stored) {
  if (stored?.v !== 1 || stored.w !== WW || stored.h !== WH || stored.bits?.length !== Math.ceil(WW * WH / 8)) throw new Error('not a saved photo page');
  const far = distances(stored), alpha = inked(far, W);
  const { map } = findParts(alpha.map(a => (a > 110 ? 1 : 0)), W, H, { smallest: 0.0015 });
  return { w: W, h: H, map, alpha, ink: width => inked(far, width) };
}

function sheetOfInk(alpha, width) {
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.round(width * H / W);
  const g = c.getContext('2d', { willReadFrequently: true });
  const px = g.createImageData(c.width, c.height);
  for (let i = 0, j = 0; i < alpha.length; i++, j += 4) { px.data.set(INK, j); px.data[j + 3] = alpha[i]; }
  g.putImageData(px, 0, 0);
  return c;
}

/** Everything the easel needs, the same shape build(id) gives for a drawn page. */
export function artFrom(stored) {
  const { w, h: tall, map, alpha, ink } = pageFrom(stored);
  return { w, h: tall, map, lines: sheetOfInk(alpha, w), hd: width => sheetOfInk(ink(width), width) };
}

function onPaper(c, lines) {
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(lines, 0, 0, c.width, c.height);
  return c;
}

/** The small picture for a card, as the gallery keeps them. */
export function thumbOf(art) {
  const c = document.createElement('canvas');
  c.width = 400; c.height = 300;
  const url = onPaper(c, art.lines).toDataURL('image/webp', 0.8);
  c.width = 0;
  return url;
}

// The photo, the right way up and already small. The full-size copy is let go at once.
async function read(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(file));
  const size = fitted(bmp.width, bmp.height);
  const c = document.createElement('canvas');
  c.width = size.w; c.height = size.h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, 0, 0, size.w, size.h);
  bmp.close();
  const rgba = g.getImageData(0, 0, size.w, size.h).data;
  c.width = 0;
  return { rgba, ...size };
}

/** Little ones ask a grown-up first. */
export const needsGate = prefs => prefs.kit !== 'C';

// A plain face for the few-shapes end of the slider, a busy one for the other.
function sample(busy) {
  const c = h('canvas', { width: 96, height: 96, 'aria-hidden': 'true', style: { width: '48px', height: '48px', flex: 'none', background: '#ffffff', 'border-radius': '8px' } });
  const g = c.getContext('2d');
  if (!g) return c;
  g.strokeStyle = `rgb(${INK})`; g.lineWidth = busy ? 3 : 7;
  const ring = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); };
  ring(48, 48, 36); ring(35, 40, 4); ring(61, 40, 4);
  g.beginPath(); g.arc(48, 52, 16, 0.3, Math.PI - 0.3); g.stroke();
  if (busy) { for (let i = 0; i < 12; i++) ring(48 + Math.cos(i / 12 * Math.PI * 2) * 40, 48 + Math.sin(i / 12 * Math.PI * 2) * 40, 6); ring(48, 49, 3); ring(26, 56, 5); ring(70, 56, 5); }
  return c;
}

const SAY = {
  start: 'The photo stays on this device and is not kept. Only the lines are.',
  wait: 'Drawing your page…',
  ready: 'Here is your page.',
  faint: 'Not many lines here. Try more detail, or a photo with clear shapes.',
  shut: 'That picture would not open. Please try another one.',
};

/**
 * The panel: choose a photo, set how much detail, look, then use it or not.
 * onUse gets { art, stored, thumb }. Answers with the function that closes the panel.
 */
export function photoPanel(scope, host, { prefs, onUse, onCancel } = {}) {
  return sheet(scope, host, 'Make a page from a photo', (sc, shut) => {
    let photo = null, art = null, stored = null, timer = 0, turn = 0, gone = false, view = null;
    const drop = () => { if (art) art.lines.width = 0; art = stored = null; };
    sc.add(() => { gone = true; clearTimeout(timer); drop(); photo = null; if (view) view.width = 0; });

    const body = h('div', { class: 'grown' });
    const cancel = button(sc, { class: 'btn wide quiet' }, () => { shut(); onCancel?.(); }, 'Cancel');

    function open() {
      const file = h('input', { type: 'file', accept: 'image/*', hidden: true });
      const note = h('p', { class: 'note', role: 'status' }, SAY.start);
      view = h('canvas', { width: W / 2, height: H / 2, role: 'img', 'aria-label': 'Your page', hidden: true, style: { width: 'min(100%, 480px, 54vh)', height: 'auto', 'justify-self': 'center', border: '2px solid currentColor', 'border-radius': '8px' } });
      const slider = h('input', { type: 'range', min: DETAIL[0], max: DETAIL.at(-1), step: 1, value: 3, 'aria-label': 'How much detail', style: { flex: '1', 'min-width': '0', height: 'var(--tap)' } });
      const amount = h('div', { class: 'row', hidden: true, style: { display: 'none', 'align-items': 'center', gap: '12px', width: '100%' } }, sample(false), slider, sample(true));
      const choose = button(sc, { class: 'btn wide' }, () => file.click(), 'Choose a photo');
      const use = button(sc, { class: 'btn wide' }, () => {
        if (!art) return;
        const made = { art, stored, thumb: thumbOf(art) };
        art = null;               // it is the caller's now
        shut();
        onUse?.(made);
      }, 'Use this page');
      use.disabled = true;

      // A short pause lets the words appear, and lets a moving slider settle.
      const redraw = () => {
        clearTimeout(timer);
        use.disabled = true;
        note.textContent = SAY.wait;
        timer = setTimeout(() => {
          try {
            const traced = traceLines(photo.rgba, photo.w, photo.h, { detail: Number(slider.value) });
            drop();
            stored = traced.stored;
            art = artFrom(stored);
            onPaper(view, art.lines);
            view.hidden = false;
            note.textContent = traced.found < 300 ? SAY.faint : SAY.ready;
            use.disabled = false;
          } catch (error) {
            console.warn(error);
            note.textContent = SAY.shut;
          }
        }, 120);
      };

      sc.on(file, 'change', async () => {
        const picked = file.files?.[0];
        if (!picked) return;
        const mine = ++turn;
        clearTimeout(timer);
        use.disabled = true;
        note.textContent = SAY.wait;
        try {
          const next = await read(picked);
          if (gone || mine !== turn) return;
          photo = next;
          amount.hidden = false; amount.style.display = 'flex';
          redraw();
        } catch (error) {
          console.warn(error);
          if (gone || mine !== turn) return;
          photo = null; drop(); view.hidden = true; amount.hidden = true; amount.style.display = 'none';
          note.textContent = SAY.shut;
        } finally { file.value = ''; }
      });
      sc.on(slider, 'input', () => { if (photo) redraw(); });

      body.replaceChildren(choose, file, view, amount, note, use);
      choose.focus?.();
    }

    if (needsGate(prefs)) gate(body, sc, open); else open();
    return [h('h2', {}, 'Make a page from a photo'), body, cancel];
  }, { cls: 'settings', leave: onCancel });
}
