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
    // The youngest never get a target under 72 pixels.
    const cell = Math.max(globalThis.document?.documentElement?.classList.contains('baby') ? 72 : 44, Math.floor(best.cell));
    box.style.setProperty('--cell', `${cell}px`);
    box.style.setProperty('--cols', best.c);
    box.style.setProperty('--gap', `${gap}px`);
    onSize?.(cell, best.c);
  };
  const ro = new ResizeObserver(run);
  ro.observe(box);
  scope.add(() => ro.disconnect());
  run();
}

// A button that only acts after being held for `ms`; a small child's tap does nothing. It fills up while held,
// and after three quick taps a picture shows what to do: a finger that stays down.
const QUICK = 3, QUICK_MS = 2500;
const FINGER = '<svg viewBox="0 0 48 48"><circle class="cue-ring" cx="24" cy="17" r="13" pathLength="1"/>'
  + '<path class="cue-hand" d="M20 17a4 4 0 0 1 8 0v11l9 3a4 4 0 0 1 3 5l-2 9H20l-8-11a3.5 3.5 0 0 1 5-5l3 3z"/></svg>';
export function hold(scope, props, ms, fn, ...kids) {
  const b = h('button', { type: 'button', ...props }, ...kids, h('span', { class: 'hold-fill', 'aria-hidden': 'true' }));
  b.classList.add('hold');
  b.style.setProperty('--hold', `${ms}ms`);
  let timer = 0, taps = [], pressed = false;
  const cue = () => {
    taps = [...taps, Date.now()].filter(t => Date.now() - t < QUICK_MS);
    if (taps.length < QUICK || !b.isConnected) return;
    taps = [];
    b.querySelector('.hold-cue') ?? b.append(draw(FINGER, 'hold-cue'));
    nudge(scope, b, 'show-cue', 2600);
  };
  const start = () => {
    if (timer) return;
    b.classList.add('holding');
    timer = setTimeout(() => { stop(); taps = []; if (b.isConnected) fn(b); }, ms);
  };
  const stop = () => { clearTimeout(timer); timer = 0; b.classList.remove('holding'); };
  const key = e => e.key === 'Enter' || e.key === ' ';
  // Switch control and screen readers send a click with no press before it: that is as deliberate as holding.
  scope.on(b, 'click', e => { if (e.detail === 0 && !pressed) fn(b); pressed = false; });
  scope.on(b, 'pointerdown', () => { pressed = true; start(); });
  scope.on(b, 'pointerup', () => { if (timer) cue(); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel', 'blur']) scope.on(b, ev, stop);
  for (const ev of ['pointerleave', 'pointercancel', 'blur']) scope.on(b, ev, () => { pressed = false; });
  scope.on(b, 'keydown', e => { if (key(e)) { e.preventDefault(); pressed = true; start(); } });
  scope.on(b, 'keyup', e => { if (key(e)) { e.preventDefault(); stop(); pressed = false; } });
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
// It follows the sound setting until a grown-up sets it apart; `still` on the page means no buzzing.
const BUZZ = { tap: 8, good: [16, 40, 16], win: [24, 50, 24, 50, 48], thud: 18, bounce: 10, splash: [8, 30, 8] };
export const buzzes = settings => settings.haptics ?? settings.sound !== false;
export function touch(kind) {
  const { classList } = document.documentElement;
  if (!BUZZ[kind] || classList.contains('calm') || classList.contains('still')) return;
  try { navigator.vibrate?.(BUZZ[kind]); } catch { /* a buzz is only ever an extra */ }
}

// A looping friend that has scrolled out of sight rests until it is back.
export function restUnseen(view, scope) {
  if (!('IntersectionObserver' in globalThis)) return;
  const io = new IntersectionObserver(seen => {
    for (const e of seen) e.target.classList.toggle('unseen', !e.isIntersecting);
  });
  for (const el of view.querySelectorAll('.sleeper-art, .bob, svg:has(.pip-lid)')) io.observe(el);
  scope.add(() => io.disconnect());
}
