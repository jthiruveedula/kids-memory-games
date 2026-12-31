// A page the child draws: what is kept of it, and how its outlines become places to colour.
// Only the strokes are stored; the picture and the map of places are made again each time.
import { findParts } from './mask.js';

export const OWN_W = 1200, OWN_H = 900;
/** How thick the pen is, in paper units. */
export const PEN = 22;
/** Lines that stop short of each other by less than twice this still hold the colour in. */
export const GAP = 24;
export const MOST_STROKES = 300;
const MOST_POINTS = 4000; // numbers in one stroke: x and y take two
const NEAR = 4;

export const ownId = (now = Date.now()) => `draw-${now.toString(36)}`;
export const isOwnId = id => /^draw-[0-9a-z]{1,9}$/.test(id ?? '');

/** Adds a point to a stroke unless it is nearly where the pen already is. */
export function addPoint(stroke, x, y) {
  const px = Math.round(Math.max(0, Math.min(OWN_W, x))), py = Math.round(Math.max(0, Math.min(OWN_H, y)));
  const n = stroke.length;
  if (n >= MOST_POINTS || (n && Math.hypot(px - stroke[n - 2], py - stroke[n - 1]) < NEAR)) return false;
  stroke.push(px, py);
  return true;
}

/** The line that is really drawn: curves through the half-way points, so corners come out round. */
export function smooth(s) {
  if (s.length <= 4) return s.slice();
  const out = [s[0], s[1]];
  let ax = s[0], ay = s[1];
  for (let i = 2; i < s.length - 2; i += 2) {
    const cx = s[i], cy = s[i + 1], bx = (cx + s[i + 2]) / 2, by = (cy + s[i + 3]) / 2;
    for (let t = .25; t <= 1; t += .25) {
      const u = 1 - t;
      out.push(u * u * ax + 2 * u * t * cx + t * t * bx, u * u * ay + 2 * u * t * cy + t * t * by);
    }
    ax = bx; ay = by;
  }
  out.push(s[s.length - 2], s[s.length - 1]);
  return out;
}

/** 1 where the pen has been. */
export function inkOf(strokes, w = OWN_W, h = OWN_H, pen = PEN) {
  const ink = new Uint8Array(w * h), r = pen / 2;
  // Every place within half a pen of the piece from (ax, ay) to (bx, by).
  const piece = (ax, ay, bx, by) => {
    const dx = bx - ax, dy = by - ay, long = dx * dx + dy * dy;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r)); y <= Math.min(h - 1, Math.ceil(Math.max(ay, by) + r)); y++) {
      for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= Math.min(w - 1, Math.ceil(Math.max(ax, bx) + r)); x++) {
        const t = long ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / long)) : 0;
        const ex = x - ax - t * dx, ey = y - ay - t * dy;
        if (ex * ex + ey * ey <= r * r) ink[y * w + x] = 1;
      }
    }
  };
  for (const stroke of strokes) {
    const s = smooth(stroke);
    if (s.length === 2) piece(s[0], s[1], s[0], s[1]);
    for (let i = 2; i < s.length; i += 2) piece(s[i - 2], s[i - 1], s[i], s[i + 1]);
  }
  return ink;
}

/** The map of places to colour: small gaps in an outline are closed first. */
export function ownMap(strokes) {
  return findParts(inkOf(strokes), OWN_W, OWN_H, { gap: GAP, tuck: GAP + PEN, smallest: .0015 });
}

export const ownStored = strokes => ({ v: 1, strokes: strokes.map(s => s.slice()) });

export function readOwn(stored) {
  const good = s => Array.isArray(s) && s.length >= 2 && s.length % 2 === 0 && s.length <= MOST_POINTS && s.every(Number.isFinite);
  if (stored?.v !== 1 || !Array.isArray(stored.strokes) || stored.strokes.length > MOST_STROKES || !stored.strokes.every(good)) throw new Error('not a saved drawing');
  return stored.strokes.map(s => s.slice());
}

/** Draws whole strokes, or the last part of one, on a canvas context. */
export function drawStroke(g, stroke, colour, from = 0) {
  const s = from ? stroke.slice(from) : smooth(stroke);
  g.strokeStyle = g.fillStyle = colour;
  g.lineWidth = PEN; g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  if (s.length === 2) { g.arc(s[0], s[1], PEN / 2, 0, Math.PI * 2); g.fill(); return; }
  g.moveTo(s[0], s[1]);
  for (let i = 2; i < s.length; i += 2) g.lineTo(s[i], s[i + 1]);
  g.stroke();
}

export const inkColour = () => getComputedStyle(document.documentElement).getPropertyValue('--c-ink').trim() || 'black';

/** The outlines on see-through paper. */
export function ownLines(strokes, colour = inkColour()) {
  const c = document.createElement('canvas');
  c.width = OWN_W; c.height = OWN_H;
  const g = c.getContext('2d');
  for (const s of strokes) drawStroke(g, s, colour);
  return c;
}

/** Everything the easel needs, the same shape a drawn page gives. */
export function ownArt(stored) {
  const strokes = readOwn(stored);
  return { w: OWN_W, h: OWN_H, map: ownMap(strokes).map, lines: ownLines(strokes) };
}

/** The small picture for a card, on white. */
export function ownThumb(strokes) {
  const c = document.createElement('canvas');
  c.width = 400; c.height = 300;
  const g = c.getContext('2d');
  g.fillStyle = 'white'; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(ownLines(strokes), 0, 0, c.width, c.height);
  return c.toDataURL('image/webp', .8);
}

/** Where a touch lands on the paper, when the paper fills `box` keeping its shape. */
export function toPaper(box, x, y) {
  const k = Math.min(box.width / OWN_W, box.height / OWN_H) || 1;
  return [(x - box.left - (box.width - OWN_W * k) / 2) / k, (y - box.top - (box.height - OWN_H * k) / 2) / k];
}
