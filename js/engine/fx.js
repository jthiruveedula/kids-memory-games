// Drifting petals and little stars from one fixed pool: no objects are created while playing,
// and the frame loop stops as soon as the last scrap has fallen.
const MAX = 140, F = 8; // x y vx vy spin angle life colour
const pool = new Float32Array(MAX * F);
let canvas, g, next = 0, running = false, last = 0, colours = [];
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let calm = false;
// The grown-up's "calm" choice, and the default for the youngest: no burst at all.
export const setCalm = on => { calm = Boolean(on); };

export function initFx(el) {
  canvas = el;
  g = el.getContext('2d');
  const css = getComputedStyle(document.documentElement);
  colours = ['--a-sun', '--a-red', '--a-pink', '--a-leaf', '--a-foam'].map(n => css.getPropertyValue(n).trim());
}
export function burst(target, n = 26) {
  if (!g || calm || still()) return;
  const r = target.getBoundingClientRect();
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const o = next * F;
    next = (next + 1) % MAX;
    const a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 90; // never faster than 150px a second
    pool.set([x, y, Math.cos(a) * v, Math.sin(a) * v - 20, (Math.random() - 0.5) * 3, a, 1, i % colours.length], o);
  }
  if (!running) {
    running = true;
    const d = Math.min(2, devicePixelRatio || 1);
    canvas.width = innerWidth * d;
    canvas.height = innerHeight * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    last = performance.now();
    requestAnimationFrame(frame);
  }
}
function frame(now) {
  const dt = Math.min(0.04, (now - last) / 1000);
  last = now;
  g.clearRect(0, 0, innerWidth, innerHeight);
  let alive = false;
  for (let o = 0; o < pool.length; o += F) {
    if (pool[o + 6] <= 0) continue;
    alive = true;
    pool[o + 3] = Math.min(110, pool[o + 3] + 60 * dt);
    pool[o] += pool[o + 2] * dt;
    pool[o + 1] += pool[o + 3] * dt;
    pool[o + 5] += pool[o + 4] * dt;
    pool[o + 6] -= dt * 0.55;
    g.save();
    g.translate(pool[o], pool[o + 1]);
    g.rotate(pool[o + 5]);
    g.globalAlpha = Math.min(1, Math.max(0, pool[o + 6]) * 2);
    g.fillStyle = colours[pool[o + 7]];
    g.beginPath();
    if (o / F % 3) g.ellipse(0, 0, 8, 4.5, 0, 0, Math.PI * 2); // petal
    else for (let k = 0; k < 10; k++) g.lineTo(Math.cos(k * Math.PI / 5) * (k % 2 ? 3.5 : 8), Math.sin(k * Math.PI / 5) * (k % 2 ? 3.5 : 8));
    g.fill();
    g.restore();
  }
  if (alive) requestAnimationFrame(frame);
  else { running = false; g.clearRect(0, 0, innerWidth, innerHeight); }
}
