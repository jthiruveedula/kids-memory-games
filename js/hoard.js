// The child's shells: one for every round finished, in every game, at every age. The pile only grows.
// Ten shells become a star, ten stars become a moon, so a big number is still something to look at.
// It opens nothing, compares nobody and never counts a miss.
import { h, pic } from './engine/dom.js';

export const shellWords = n => `${n} ${n === 1 ? 'shell' : 'shells'}`;
export const pile = n => ({ moon: Math.min(9, Math.floor(n / 100)), star: Math.floor(n / 10) % 10, shell: n % 10 });

export function hoard(n) {
  const things = h('span', { class: 'hoard-pile', 'aria-hidden': 'true' });
  const total = h('b', { class: 'hoard-total', 'aria-hidden': 'true' });
  const el = h('div', { class: 'hoard', role: 'img' }, things, total);
  const show = (count, grew = false) => {
    things.replaceChildren(...Object.entries(pile(count)).flatMap(([kind, k]) => Array.from({ length: k }, () => pic(kind, `hoard-${kind}`))));
    if (!count) things.append(pic('shell', 'hoard-first'));
    total.textContent = String(count);
    el.setAttribute('aria-label', `You have ${shellWords(count)}`);
    el.classList.remove('grew');
    if (grew) { void el.offsetWidth; el.classList.add('grew'); }
  };
  show(n);
  return { el, show };
}
