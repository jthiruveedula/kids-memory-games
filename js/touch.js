// Small hands: the browser makes no click for a second finger (a palm is resting on the glass),
// nor for a tap that smears. Those taps are counted here.
export const SLIDE = 80;
const STILL = 16, HELD = 1500;

// moved: how far the finger slid. off: how far from the control it lifted.
export function counts({ type, primary, moved, off, ms }, baby) {
  if (type !== 'touch' || ms > HELD) return false;
  if (primary && !baby) return false; // the browser clicks these itself
  return moved <= (baby ? SLIDE : STILL) && off <= (baby ? 40 : 8);
}

export const outside = (r, x, y) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));

// True when something inside has to be dragged to be seen, so touch scrolling must stay.
export const scrolls = root => [root, ...root.querySelectorAll('*')].some(el =>
  (el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY))
  || (el.scrollWidth > el.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(el).overflowX)));

export function forgive(scope, root, baby, clock = () => performance.now()) {
  const down = new Map();
  scope.on(root, 'pointerdown', e => {
    const el = e.target.closest?.('button');
    if (e.pointerType !== 'touch' || !el || el.disabled || el.classList.contains('hold') || e.target.closest('[data-drag]')) return;
    const tap = { el, x: e.clientX, y: e.clientY, at: clock(), fired: false };
    down.set(e.pointerId, tap);
    // Stops the browser's own click, so one tap is never counted twice. It comes after pointerup.
    e.target.addEventListener('touchend', end => { if (tap.fired && end.cancelable) end.preventDefault(); }, { once: true });
  });
  scope.on(root, 'pointercancel', e => down.delete(e.pointerId));
  scope.on(root, 'pointerup', e => {
    const tap = down.get(e.pointerId);
    down.delete(e.pointerId);
    if (!tap || tap.el.disabled || !tap.el.isConnected) return;
    const tried = { type: e.pointerType, primary: e.isPrimary, ms: clock() - tap.at,
      moved: Math.hypot(e.clientX - tap.x, e.clientY - tap.y), off: outside(tap.el.getBoundingClientRect(), e.clientX, e.clientY) };
    if (!counts(tried, baby)) return;
    tap.fired = true;
    tap.el.click();
  });
}
