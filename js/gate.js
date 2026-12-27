// The question only a grown-up can answer. Everything that belongs to parents opens through it:
// settings, taking a player or a picture away, and the same doors in Colouring. Choosing who plays and an age never does.
import { button, h } from './engine/dom.js';

export function gate(body, scope, open) {
  const sc = scope.child();
  const from = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
  let product = 0;
  const answer = h('input', { type: 'text', inputmode: 'numeric', id: 'gate-answer', autocomplete: 'off', maxlength: '4' });
  const label = h('label', { for: 'gate-answer' });
  const note = h('p', { class: 'note', role: 'status' });
  const ask = () => {
    // Two digits by two digits, never a round number: too much for a young child to work out.
    const digits = () => from(1, 2) * 10 + from(3, 9);
    const a = digits(), b = digits();
    product = a * b;
    label.textContent = `To open, type the answer to ${a} × ${b}`;
    answer.value = '';
  };
  const check = () => {
    if (answer.value.trim() === String(product)) { sc.dispose(); open(); return; }
    ask();
    note.textContent = 'That is not it. Here is a new one.';
  };
  sc.on(answer, 'keydown', e => { if (e.key === 'Enter') check(); });
  ask();
  body.replaceChildren(h('section', { class: 'gate' },
    h('p', {}, 'This part is for parents and carers.'),
    h('div', { class: 'field' }, label,
      h('div', { class: 'row' }, answer, button(sc, { class: 'btn quiet' }, check, 'Open'))),
    note));
}
