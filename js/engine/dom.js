import { svg } from '../art.js';

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'style') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k === 'class') el.className = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
// `markup` is always our own static drawing code, never user text.
export function draw(markup, cls = '') {
  const s = h('span', { class: `pic ${cls}`, 'aria-hidden': 'true' });
  s.innerHTML = markup;
  return s;
}
export const pic = (name, cls) => draw(svg(name), cls);
export const button = (scope, props, fn, ...kids) => {
  const b = h('button', { type: 'button', ...props }, ...kids);
  scope.on(b, 'click', e => fn(b, e));
  return b;
};
// Restart a one-shot CSS animation class.
export function nudge(scope, el, cls, ms = 500) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  scope.after(ms, () => el.classList.remove(cls));
}
// Size square-ish cells so a whole board always fits its box, on any screen.
export function fit(scope, box, { cols, rows, n, gap = 10, max = 150, ratio = 1, onSize }) {
  const run = () => {
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    let best = { cell: 0 };
    const tries = n ? Array.from({ length: n }, (_, i) => [i + 1, Math.ceil(n / (i + 1))]) : [[cols, rows]];
    for (const [c, r] of tries) {
      const cell = Math.min(max, (W - gap * (c - 1)) / c, (H - gap * (r - 1)) / r / ratio);
      const waste = n ? c * r - n : 0;
      if (cell - waste * 3 > (best.score ?? -1e9)) best = { cell, c, r, score: cell - waste * 3 };
    }
    box.style.setProperty('--cell', `${Math.max(44, Math.floor(best.cell))}px`);
    box.style.setProperty('--cols', best.c);
    box.style.setProperty('--gap', `${gap}px`);
    onSize?.(Math.max(44, Math.floor(best.cell)), best.c);
  };
  const ro = new ResizeObserver(run);
  ro.observe(box);
  scope.add(() => ro.disconnect());
  run();
}

// A button for grown-ups: it only acts after being held for `ms`. A small child's tap does nothing.
export function hold(scope, props, ms, fn, ...kids) {
  const b = h('button', { type: 'button', ...props }, ...kids, h('span', { class: 'hold-fill', 'aria-hidden': 'true' }));
  b.classList.add('hold');
  let timer = 0;
  const start = () => {
    if (timer) return;
    b.classList.add('holding');
    timer = setTimeout(() => { stop(); if (b.isConnected) fn(b); }, ms);
  };
  const stop = () => { clearTimeout(timer); timer = 0; b.classList.remove('holding'); };
  const key = e => e.key === 'Enter' || e.key === ' ';
  scope.on(b, 'pointerdown', start);
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) scope.on(b, ev, stop);
  scope.on(b, 'keydown', e => { if (key(e)) { e.preventDefault(); start(); } });
  scope.on(b, 'keyup', e => { if (key(e)) stop(); });
  scope.on(b, 'contextmenu', e => e.preventDefault());
  return b;
}

// The usable button closest to a point, if the point is at most `reach` pixels outside it.
export function nearest(root, x, y, reach = 24) {
  let best = null, gap = reach;
  for (const b of root.querySelectorAll?.('button:not(:disabled):not([data-far]):not(.unseen):not(.used)') ?? []) {
    const r = b.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d <= gap) { best = b; gap = d; }
  }
  return best;
}

// A small buzz under the finger, on phones that can (iPhones cannot do this from a web page).
const BUZZ = { tap: 8, soft: 14, good: [16, 40, 16], win: [24, 50, 24, 50, 48] };
export function touch(kind) {
  if (!BUZZ[kind] || document.documentElement.classList.contains('calm')) return;
  try { navigator.vibrate?.(BUZZ[kind]); } catch { /* a buzz is only ever an extra */ }
}
