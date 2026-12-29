// After Finished on a car or bike page, the child's own painted vehicle drives along a road.
// The page's lines are drawn again unseen: the layer names in them say which parts of the painted
// picture are the vehicle and which of those are wheels.
import { h } from '../../js/engine/dom.js';
import { H, W, readId, sketch } from './draw.js';

const RUN = 9000, EASE = 1400, SPEED = 90;   // one unhurried trip: milliseconds, and road units a second
const VW = 600, VH = 260, GROUND = 222;

export const drives = id => !!readId(id)?.kind.wheels;

function blank(w, high) {
  const c = document.createElement('canvas');
  c.width = w; c.height = high;
  return [c, c.getContext('2d')];
}

// 'body': the vehicle without its wheels, less whatever a wheel is in front of. 'wheel': the wheels only.
function cutter(id, want) {
  const [c, g] = blank(W, H), stack = [];
  g.layer = name => {
    if (name) stack.push(name); else stack.pop();
    const body = stack.includes('body'), wheel = body && stack.includes('wheel');
    g.globalAlpha = (want === 'body' ? body : wheel) ? 1 : 0;
    g.globalCompositeOperation = want === 'body' && wheel ? 'destination-out' : 'source-over';
  };
  g.globalAlpha = 0;
  sketch(g, id);
  return c;
}

/** The vehicle cut out of the painted picture, in page units: a still body and wheels that can turn. */
export function cutOut(id, shot) {
  const { kind, big } = readId(id);
  const body = cutter(id, 'body'), rims = cutter(id, 'wheel');
  const keep = (mask) => {
    const [c, g] = blank(W, H);
    g.drawImage(shot, 0, 0, W, H);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0);
    return c;
  };
  const still = keep(body), painted = keep(rims);
  const wheels = kind.wheels(big).map(([x, y, r]) => {
    const R = Math.ceil(r * 1.1), [c, g] = blank(R * 2, R * 2);
    g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
    g.drawImage(painted, R - x, R - y);
    // Where the body stands in front of a wheel, the wheel is filled in from its own other side.
    g.globalCompositeOperation = 'destination-out'; g.drawImage(body, R - x, R - y);
    const [half, hg] = blank(R * 2, R * 2);
    hg.drawImage(c, 0, 0);
    g.globalCompositeOperation = 'destination-over';
    for (const turn of [0.5, 1, 0.25, 0.75, 1.25, 1.75]) {
      g.save(); g.translate(R, R); g.rotate(turn * Math.PI); g.drawImage(half, -R, -R); g.restore();
    }
    return { x, y, r, R, art: c };
  });
  return { still, wheels, box: bounds(still, wheels) };
}

function bounds(still, wheels) {
  const [c, g] = blank(W / 4, H / 4);
  g.drawImage(still, 0, 0, c.width, c.height);
  for (const w of wheels) g.drawImage(w.art, (w.x - w.R) / 4, (w.y - w.R) / 4, w.R / 2, w.R / 2);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  let l = c.width, r = 0, t = c.height, b = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (d[(y * c.width + x) * 4 + 3] < 128) continue;
    l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1);
  }
  return r ? { x: l * 4, y: t * 4, w: (r - l) * 4, h: (b - t) * 4 } : { x: 0, y: 0, w: W, h: H };
}

function country(g, gone) {
  g.fillStyle = '#d9efff'; g.fillRect(0, 0, VW, VH);
  g.fillStyle = '#ffd646'; g.beginPath(); g.arc(528, 46, 24, 0, Math.PI * 2); g.fill();
  const hills = (colour, pace, top, span) => {
    g.fillStyle = colour;
    for (let x = -(gone * pace % span) - span; x < VW + span; x += span) {
      g.beginPath(); g.ellipse(x + span / 2, GROUND - 24, span * 0.68, GROUND - 24 - top, 0, Math.PI, 0); g.fill();
    }
  };
  hills('#c4e6a2', 0.15, 120, 340);
  hills('#a6da78', 0.35, 158, 250);
  g.fillStyle = '#5fbc68'; g.fillRect(0, GROUND - 26, VW, 26);
  g.fillStyle = '#8b8ea6'; g.fillRect(0, GROUND - 6, VW, VH - GROUND + 6);
  g.fillStyle = '#fdfdf8';
  for (let x = -(gone % 96); x < VW; x += 96) g.fillRect(x, GROUND + 14, 48, 6);
}

/** A road with the vehicle on it. A tap sends it off again; a calm page shows it standing. */
export function driveCard(id, shot, scope) {
  const [canvas, g] = blank(VW * 2, VH * 2);
  const card = h('button', { type: 'button', class: 'drive', 'aria-label': 'Drive again' }, canvas);
  const { still, wheels, box } = cutOut(id, shot);
  const size = Math.min(330 / box.w, 190 / box.h);
  // The lowest wheel touches the road; tracks and the like rest on their lowest line.
  const floor = wheels.length ? Math.max(...wheels.map(w => w.y + w.r)) : box.y + box.h;
  const home = (VW - box.w * size) / 2;
  const paint = (left, gone) => {
    g.setTransform(2, 0, 0, 2, 0, 0);
    country(g, gone);
    g.translate(left - box.x * size, GROUND - floor * size);
    g.scale(size, size);
    for (const w of wheels) {
      g.save(); g.translate(w.x, w.y); g.rotate((gone + left - home) / (w.r * size)); g.drawImage(w.art, -w.R, -w.R); g.restore();
    }
    g.drawImage(still, 0, 0);
  };
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.matches('.calm, .still');

  let frame = 0, going = false;
  const go = () => {
    if (going) return;
    if (calm()) return paint(home, 0);
    going = true;
    let start = 0;
    const tick = now => {
      start ||= now;
      const t = Math.min(now - start, RUN);
      const k = Math.min(1, t / 3200), left = -box.w * size + (home + box.w * size) * (1 - (1 - k) ** 2);
      // The road starts to pass as the vehicle arrives, and slows to a stop at the end.
      const rolled = Math.max(0, t - 1800), tail = Math.max(0, t - (RUN - EASE));
      const gone = SPEED / 1000 * (rolled - tail * tail / (2 * EASE));
      paint(left, gone);
      if (t < RUN) frame = requestAnimationFrame(tick); else going = false;
    };
    paint(-box.w * size, 0);
    frame = requestAnimationFrame(tick);
  };
  card.addEventListener('click', go);
  scope.add(() => cancelAnimationFrame(frame));
  go();
  return card;
}
