// Field Lab: every page has one answer, checked here again by trying them all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seeded } from '../js/engine/random.js';
import lab, { LEVELS, FEATURES, has, solve, specOf, splits, leaves, treeFeatures, slotPath } from '../js/games/lab.js';

const LV = LEVELS.map((_, i) => i).slice(1);
const SEEDS = 120;
const made = new Map();
const puzzles = level => {
  if (!made.has(level)) made.set(level, Array.from({ length: SEEDS }, (_, s) => lab.make(level, seeded(s + 1))));
  return made.get(level);
};
const rounds = level => puzzles(level).flatMap(p => p.rounds);
const copy = x => JSON.parse(JSON.stringify(x));

test('pages are plain data, repeat from a seed, and pass verify', () => {
  for (const level of LV) {
    puzzles(level).forEach((p, s) => {
      assert.deepEqual(copy(p), p);
      assert.deepEqual(lab.make(level, seeded(s + 1)), p);
      assert.equal(lab.verify(p, level), true);
    });
  }
});

test('levels outside the ramp are held inside it', () => {
  assert.equal(specOf(0), LEVELS[1]);
  assert.equal(specOf(99), LEVELS[16]);
  assert.equal(lab.verify(lab.make(0, seeded(3)), 0), true);
  assert.equal(lab.top, LEVELS.length - 1);
});

test('every level has variety', () => {
  for (const level of LV) assert.ok(new Set(puzzles(level).map(p => JSON.stringify(p))).size > SEEDS * 0.9, `level ${level}`);
});

// Independent of solve(): walk every possible answer and count the ones the drawings support.
const BY_HAND = {
  place: r => r.groups.map((g, i) => {
    const others = r.groups.filter((_, j) => j !== i).flatMap(o => o.members);
    if (g.sign) return has(r.who, g.sign);
    return Object.keys(FEATURES).some(f => g.members.every(c => has(c, f)) && !others.some(c => has(c, f)) && has(r.who, f));
  }),
  breaker: r => r.members.map(c => r.claim.some(x => has(c, x.f) === x.not)),
  split: r => r.options.map(f => {
    const [a, b] = r.groups.map(g => g.members.filter(c => has(c, f)).length);
    return (a === 3 && b === 0) || (a === 0 && b === 3);
  }),
  key: r => leaves(r.tree).map(path => Object.entries(path).every(([f, v]) => has(r.who, f) === v)),
  gap: r => r.options.map(f => r.examples.every((list, i) => list.every(c => {
    let node = r.tree, at = 'root';
    while (node.leaf === undefined) {
      const yes = has(c, at === r.blank ? f : node.f);
      at = yes ? 'yes' : 'no';
      node = node[at];
    }
    return node.leaf === i;
  }))),
};

test('exactly one answer is supported, and it is the stored one', () => {
  for (const level of LV) {
    const { kind } = specOf(level);
    for (const r of rounds(level)) {
      if (kind === 'family') {
        const fits = [];
        for (let s = 0; s < r.slots; s++) {
          const right = r.creatures.map((c, i) => treeFeatures(r).every(f => has(c, f) === slotPath(r, s).includes(f)) ? i : -1).filter(i => i >= 0);
          assert.equal(right.length, 1, `level ${level} seat ${s}`);
          fits.push(right[0]);
        }
        assert.deepEqual(fits, r.answer);
      } else {
        const right = BY_HAND[kind](r).flatMap((ok, i) => ok ? [i] : []);
        assert.deepEqual(right, [r.answer], `level ${level} ${kind}`);
      }
      assert.equal(solve(kind, r).length, 1);
    }
  }
});

test('a split has no second feature anywhere that divides the groups', () => {
  for (const level of LV.filter(l => specOf(l).kind === 'split')) {
    for (const r of rounds(level)) assert.deepEqual(Object.keys(FEATURES).filter(f => splits(r.groups, f)), [r.options[r.answer]]);
  }
});

test('verify rejects wrong answers and spoiled pages', () => {
  for (const level of LV) {
    const spec = specOf(level);
    for (const p of puzzles(level).slice(0, 30)) {
      const spoil = change => {
        const bad = copy(p);
        change(bad.rounds[0], bad);
        assert.throws(() => lab.verify(bad, level), `level ${level}`);
      };
      spoil((r, bad) => { bad.kind = 'other'; });
      spoil((r, bad) => bad.rounds.push(bad.rounds[0]));
      const n = Array.isArray(p.rounds[0].answer) ? p.rounds[0].answer.length
        : spec.groups ?? spec.size ?? spec.options ?? spec.leaves;
      if (spec.kind === 'family') spoil(r => r.answer.reverse());
      else for (let other = 0; other < n; other++) if (other !== p.rounds[0].answer) spoil(r => { r.answer = other; });
      // Two creatures that both fit must never pass.
      if (spec.kind === 'breaker') spoil(r => { r.members[(r.answer + 1) % r.members.length] = { ...r.members[r.answer], colour: (r.members[r.answer].colour + 1) % 6 }; });
      if (spec.kind === 'family') spoil(r => { r.creatures[0] = { ...r.creatures[1], colour: (r.creatures[1].colour + 1) % 6 }; });
    }
  }
});
