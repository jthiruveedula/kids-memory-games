import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { COLOURS, PARTS, cleanCreature } from '../js/creature.js';
import { Catalog, allowed } from '../coloring/js/catalog.js';
import { KINDS, drawnPage, readId, sketch } from '../coloring/js/draw.js';
import { drives } from '../coloring/js/drive.js';
import { PAINT, petId, pieces } from '../coloring/js/pages-pet.js';

const creature = over => cleanCreature({ colour: 2, accent: 4, ...over });
// Every value of every part at least once, mixed so parts meet each other.
const MANY = Array.from({ length: 36 }, (_, i) => creature({
  ...Object.fromEntries(Object.entries(PARTS).map(([k, list], j) => [k, (i + j * Math.floor(i / 6)) % list.length])),
  colour: i % COLOURS.length, accent: (i + 1) % COLOURS.length,
}));

test('a creature page is spelled by its id and reads back', () => {
  for (const c of MANY) for (const young of [true, false]) {
    const id = petId(c, young), read = readId(id);
    assert.ok(read, id);
    assert.equal(read.big, young);
    assert.ok(drives(id), id);
    assert.equal(drawnPage(id).title, 'My Creature');
    assert.equal(new Catalog().page(id).id, id);
  }
});

test('young children may open the thick-lined page', () => {
  assert.ok(allowed(drawnPage(petId(MANY[1], true)), { band: 'A', spooky: false }));
});

test('a changed creature gets another page and the old one keeps its own', () => {
  const before = creature({ body: 1 }), after = creature({ body: 3 });
  assert.notEqual(petId(before, false), petId(after, false));
  assert.deepEqual(pieces(before), pieces(creature({ body: 1 })));
});

test('only the spelling the app writes is a page', () => {
  for (const id of ['made-pet-a-1', 'made-petaaa-a-1', 'made-petzzzzzzzzz-a-1', 'made-petaaaaaaaaaa-b-1']) {
    assert.equal(readId(id), null, id);
  }
  assert.ok(!KINDS.some(k => k.id.startsWith('pet')), 'the creature stays off the shelves');
});

test('every creature draws, with its layers and saves balanced', () => {
  const had = globalThis.Path2D;
  globalThis.Path2D = class {};
  try {
    for (const c of MANY) {
      let depth = 0, filled = 0;
      const made = { lineWidth: 1 };
      const g = new Proxy({}, {
        get: (_, name) => name in made ? made[name] : name === 'layer' ? undefined : () => {
          if (name === 'save') depth++;
          if (name === 'restore') assert.ok(--depth >= 0, 'restore without save');
          if (name === 'fill') filled++;
        },
        set: (_, name, value) => { made[name] = value; return true; },
      });
      sketch(g, petId(c, false));
      assert.equal(depth, 0);
      assert.ok(filled > 3);
    }
  } finally { globalThis.Path2D = had; }
});

test('a fluffy tail is one rim, and the circles inside it have no lines of their own', () => {
  const list = pieces(creature({ tail: PARTS.tail.indexOf('fluff'), top: PARTS.top.indexOf('ears') }));
  assert.equal(list.filter(p => p.rim).length, 4);
  assert.ok(list.filter(p => p.bare).length >= 4);
  assert.ok(!list.some(p => p.bare && p.width), 'an outlined part, like an ear, keeps its outline');
});

test('the colours match the tokens', () => {
  const css = readFileSync(new URL('../css/tokens.css', import.meta.url), 'utf8');
  const hex = ([L, C, H]) => {
    const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
    const [l, m, s] = [L + 0.3963377774 * a + 0.2158037573 * b, L - 0.1055613458 * a - 0.0638541728 * b, L - 0.0894841775 * a - 1.291485548 * b].map(v => v ** 3);
    return '#' + [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]
      .map(v => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))).toString(16).padStart(2, '0')).join('');
  };
  for (const [name, value] of Object.entries(PAINT)) {
    const token = new RegExp(`--a-${name}: oklch\\(([\\d.]+) ([\\d.]+) ([\\d.]+)\\)`).exec(css);
    assert.ok(token, name);
    assert.equal(value, hex(token.slice(1).map(Number)), name);
  }
});
