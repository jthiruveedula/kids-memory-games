// How old is the player? The one question asked before play, the same wherever it is asked.
import { button, h } from './engine/dom.js';

// size, what it looks like, how it is said, how many dots
export const AGES = [['two', '2', 'Two', 2], ['three', '3', 'Three', 3], ['little', '4–5', 'Four or five', 4],
  ['middle', '6–7', 'Six or seven', 6], ['big', '8–10', 'Eight to ten', 8], ['teen', '11–15', 'Eleven to fifteen', 11]];
export const agesOf = size => AGES.find(([id]) => id === size)?.[1] ?? '';
export const HOW_OLD = 'How old are you?';

// Six equal picks: nobody is called little or big, and nothing has to be read or solved.
export function agePicker(scope, onPick, current) {
  return h('div', { class: 'ages', role: 'group', 'aria-label': HOW_OLD }, AGES.map(([size, digits, words, dots]) =>
    button(scope, { class: 'age', 'aria-label': words, 'aria-pressed': current ? String(size === current) : null }, b => onPick(size, b),
      h('span', { class: 'age-digits' }, digits),
      h('span', { class: 'age-dots', 'aria-hidden': 'true' }, Array.from({ length: dots }, () => h('i'))))));
}
