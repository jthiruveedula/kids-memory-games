import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CRAFTS, EDGE, PAPERS, area, chooser, craftPage, copySize, layout, paperFor } from '../coloring/js/crafts.js';
import { Scope } from '../js/engine/scope.js';

const KINDS = CRAFTS.map(c => c.id).filter(id => id !== 'page');
const ASPECTS = [4 / 3, 1, 3 / 4, 2, 1 / 2];
const each = fn => { for (const paper of Object.keys(PAPERS)) for (const a of ASPECTS) for (const kind of KINDS) fn(layout(kind, paper, a), { paper, a, kind, say: `${kind} ${paper} ${a}` }); };
const overlap = (p, q) => p.x < q.x + q.w - .01 && q.x < p.x + p.w - .01 && p.y < q.y + q.h - .01 && q.y < p.y + p.h - .01;

test('nothing goes off the sheet, and pictures keep their shape without covering each other', () => {
  each(({ w, h, items }, { a, say }) => {
    for (const i of items) {
      assert.ok(i.w >= 0 && i.h >= 0 && i.x >= -.01 && i.y >= -.01 && i.x + i.w <= w + .01 && i.y + i.h <= h + .01, `${say}: ${i.type}`);
    }
    const pics = items.filter(i => i.type === 'pic');
    for (const p of pics) {
      assert.ok(Math.abs(p.w / p.h - (p.turn ? 1 / a : a)) < 1e-6, `${say}: shape`);
      assert.ok(Math.min(p.w, p.h) > 20, `${say}: big enough to colour`);
      assert.ok(!pics.some(q => q !== p && overlap(p, q)), `${say}: apart`);
    }
  });
});

test('the card folds in the middle of the paper, and its front is below the fold, the right way up', () => {
  for (const paper of Object.keys(PAPERS)) for (const a of ASPECTS) {
    const { items } = layout('card', paper, a);
    const [fold] = items.filter(i => i.type === 'fold'), [pic] = items.filter(i => i.type === 'pic');
    assert.equal(fold.w, area(paper).w);
    // coloring.css gives the margin; half of the spare millimetre sits above.
    assert.ok(Math.abs(EDGE + .5 + fold.y - PAPERS[paper].h / 2) < 1e-9);
    assert.equal(pic.turn, 0);
    assert.ok(pic.y > fold.y);
  }
});

test('three bookmarks, each inside its own cut lines', () => {
  each(({ items }, { kind, say }) => {
    if (kind !== 'bookmarks') return;
    const cuts = items.filter(i => i.type === 'cut');
    assert.equal(cuts.length, 3);
    for (const p of items.filter(i => i.type === 'pic' || i.type === 'hole')) {
      assert.ok(cuts.some(c => p.x >= c.x && p.y >= c.y && p.x + p.w <= c.x + c.w && p.y + p.h <= c.y + c.h), say);
    }
  });
});

test('the colour chart is all empty boxes', () => {
  const { items } = layout('chart', 'a4');
  const boxes = items.filter(i => i.type === 'swatch');
  assert.equal(boxes.length, 24);
  assert.ok(boxes.every(b => !b.text && b.w > 25 && b.h > 20 && !items.some(o => o !== b && overlap(o, b))));
});

test('letter paper where it is usual, A4 elsewhere', () => {
  assert.equal(paperFor('en-US'), 'letter');
  assert.equal(paperFor('en-GB'), 'a4');
  assert.equal(paperFor(undefined), 'a4');
});

// Just enough of a page to build the sheets and the chooser.
function el(tag) {
  const on = {}, styles = {}, attrs = {};
  return {
    tag, kids: [], styles, attrs,
    style: { setProperty: (k, v) => { styles[k] = v; } },
    setAttribute(k, v) { attrs[k] = v; },
    append(...k) { this.kids.push(...k); },
    addEventListener: (type, fn) => { on[type] = fn; },
    removeEventListener() {},
    click() { on.click({}); },
    getContext: () => ({ drawImage() {} }),
  };
}
const all = node => (typeof node === 'string' ? [] : [node, ...node.kids.flatMap(all)]);

test('each sheet builds, and the chooser sends the paper and the lines that were asked for', () => {
  globalThis.document = { createElement: el };
  try {
    for (const kind of KINDS) {
      const canvases = all(craftPage(kind, 'a4', kind === 'chart' ? null : { width: 400, height: 300 })).filter(n => n.tag === 'canvas');
      assert.equal(canvases.length, { card: 1, bookmarks: 6, sign: 1, chart: 0 }[kind], kind);
    }
    const sent = [];
    const nodes = all(chooser(new Scope(), (...a) => sent.push(a), 'en-US'));
    const press = words => nodes.find(n => n.tag === 'button' && all(n).some(k => k.kids.includes(words))).click();
    press('Folding card');
    press('A4'); press('Lines only'); press('Door sign');
    assert.deepEqual(sent, [['card', 'letter', false], ['sign', 'a4', true]]);
  } finally { delete globalThis.document; }
});

test('each copy on a sheet holds only the dots it can print', () => {
  const shot = { width: 2000, height: 1500 };
  const [w, h] = copySize(shot, { w: 40, h: 30 });
  assert.deepEqual([w, h], [480, 360]);
  assert.deepEqual(copySize(shot, { w: 30, h: 40 }), [480, 360]);   // a turned place
  assert.deepEqual(copySize(shot, { w: 400, h: 300 }), [2000, 1500]);
});
