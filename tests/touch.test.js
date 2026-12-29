import { test } from 'node:test';
import assert from 'node:assert/strict';
import { counts, outside, forgive, SLIDE } from '../js/touch.js';

const tap = (more = {}) => ({ type: 'touch', primary: true, moved: 0, off: 0, ms: 100, ...more });

test('only the youngest have a smeared tap counted', () => {
  assert.equal(counts(tap({ moved: 36 }), true), true);
  assert.equal(counts(tap({ moved: 36 }), false), false);
  assert.equal(counts(tap({ moved: SLIDE + 1 }), true), false);
  assert.equal(counts(tap({ moved: 30, off: 60 }), true), false);
});

test('a second finger counts at any age, a first one is left to the browser', () => {
  assert.equal(counts(tap({ primary: false }), false), true);
  assert.equal(counts(tap(), false), false);
  assert.equal(counts(tap({ primary: false, ms: 2000 }), false), false);
  assert.equal(counts(tap({ type: 'mouse' }), true), false);
});

test('outside is the distance from the edge', () => {
  const r = { left: 0, right: 10, top: 0, bottom: 10 };
  assert.equal(outside(r, 5, 5), 0);
  assert.equal(outside(r, 13, 14), 5);
});

function rig({ drag = false, hold = false } = {}) {
  const on = {}, ended = [];
  const el = { disabled: false, isConnected: true, clicks: 0, classList: { contains: c => hold && c === 'hold' },
    click() { this.clicks++; }, getBoundingClientRect: () => ({ left: 0, right: 80, top: 0, bottom: 80 }) };
  const target = { closest: s => (s === 'button' ? el : drag ? {} : null), addEventListener: (type, fn) => ended.push(fn) };
  forgive({ on: (_, type, fn) => { on[type] = fn; } }, {}, true, () => 0);
  const send = (type, more) => on[type]({ pointerType: 'touch', pointerId: 2, isPrimary: false, clientX: 20, clientY: 20, target, ...more });
  const end = () => { let stopped = false; ended.splice(0).forEach(fn => fn({ cancelable: true, preventDefault: () => { stopped = true; } })); return stopped; };
  return { el, send, end };
}

test('a tap that is counted is clicked once and the browser click is stopped', () => {
  const { el, send, end } = rig();
  send('pointerdown');
  send('pointerup', { clientX: 50 });
  send('pointerup');
  assert.equal(el.clicks, 1);
  assert.equal(end(), true);
});

test('cancelled touches, drag pieces and hold buttons are left alone', () => {
  for (const options of [{ drag: true }, { hold: true }, {}]) {
    const { el, send } = rig(options);
    send('pointerdown');
    if (!options.drag && !options.hold) send('pointercancel');
    send('pointerup');
    assert.equal(el.clicks, 0);
  }
});
