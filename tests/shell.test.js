import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visualOrder } from '../js/views/map.js';
import { learned } from '../js/views/grownups.js';

test('Tab order on the map reads by rows, then left to right', () => {
  const boxes = [
    { id: 'c', x: 10, y: 200, h: 80 },
    { id: 'b', x: 300, y: 20, h: 80 },
    { id: 'a', x: 20, y: 0, h: 120 },
    { id: 'd', x: 200, y: 215, h: 80 },
  ];
  assert.equal(visualOrder(boxes).map(b => b.id).join(''), 'abcd');
});

test('grown-ups lists sort words and sums into known and practising', () => {
  const lists = learned({
    'read:sun': { box: 3 }, 'read:cat': { box: 1 }, 'spell:frog': { box: 0 },
    'word:boat': { box: 4 }, 'sum:3+4': { box: 2 }, 'shell:shell1': { box: 4 },
  });
  assert.deepEqual(lists, [
    { title: 'Words read', known: ['sun'], practising: ['cat'] },
    { title: 'Words spelled', known: [], practising: ['frog'] },
    { title: 'Words from earlier play', known: ['boat'], practising: [] },
    { title: 'Sums', known: [], practising: ['3 + 4'] },
  ]);
});
