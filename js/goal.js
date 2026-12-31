// The picture card under Pim's words: what to do, and how it should look at the end.
import { h, draw, button } from './engine/dom.js';
import { svg, place } from './art.js';

// One to four pictures, each a whole <svg> or the name of one in art.js.
export const cards = pics => (Array.isArray(pics) ? pics : [pics])
  .filter(p => typeof p === 'string' && p.trim()).slice(0, 4)
  .map(p => p.trim().startsWith('<') ? p.trim() : svg(p.trim()));

// Marks that say what to do. A toddler's card leaves them out and shows only how it ends.
const SYMBOLS = ['eye', 'paw', 'check', 'right', 'down', 'left', 'up'];
export const wanted = pics => [pics].flat()
  .filter(p => typeof p === 'string' && p.trim() && !SYMBOLS.includes(p.trim())).slice(-1);
// Ages 2 and 3, or a round played at level 0.
const little = () => globalThis.document?.documentElement?.classList.contains('baby')
  || globalThis.document?.querySelector?.('.trip-view.baby');

export function goalCard(scope, pics, onTap) {
  const list = cards(little() ? wanted(pics) : pics);
  if (!list.length) return null;
  return button(scope, { class: 'goal', 'aria-label': 'Show me what to do' }, () => onTap(),
    list.map(p => h('span', { class: 'goal-pic', 'aria-hidden': 'true' }, draw(p))));
}

// Several drawings in one picture: `inner` is in scene units, w by 100.
export const scene = (w, inner) => `<svg class="art" viewBox="0 0 ${w} 100" aria-hidden="true" focusable="false">${inner}</svg>`;
// Things side by side; the one at `hole` is shown as an empty dashed ring.
export const line = (names, hole = -1) => scene(names.length * 80, names.map((name, i) => (i === hole
  ? `<circle cx="${40 + 80 * i}" cy="50" r="30" fill="none" class="s-navy" stroke-width="7" stroke-dasharray="12 10"/>`
  : place(name, 40 + 80 * i, 50, 0.75))).join(''));
