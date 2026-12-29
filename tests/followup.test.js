// Age, wording and release rules that are easy to undo by accident.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { ROOT } from '../scripts/site.mjs';

const read = f => readFileSync(join(ROOT, f), 'utf8');

test('every live asset carries the release version', () => {
  const { version } = JSON.parse(read('package.json'));
  for (const f of ['index.html', 'coloring/index.html']) assert.ok(read(f).includes(`<meta name="version" content="${version}">`), f);
  assert.ok(read('sw.js').startsWith(`// Release ${version} (x-release-please-version)\n`));
  assert.match(read('js/views/grownups.js'), /meta\[name="version"\]/);
  // Release automation bumps every one of these files together, on the lines that carry its marker.
  assert.equal(JSON.parse(read('.github/release-please-manifest.json'))['.'], version);
  const bumped = JSON.parse(read('.github/release-please-config.json')).packages['.']['extra-files'].map(f => f.path);
  assert.deepEqual(bumped, ['index.html', 'coloring/index.html', 'sw.js']);
  for (const f of bumped) {
    const marked = read(f).split('\n').filter(line => line.includes('x-release-please-version'));
    assert.equal(marked.length, 1, f);
    assert.ok(marked[0].includes(version), f);
  }
});

test('every script is valid, including the screens no other test loads', async () => {
  const files = ['js', 'coloring/js'].flatMap(d => readdirSync(join(ROOT, d), { recursive: true })
    .filter(f => f.endsWith('.js')).map(f => join(ROOT, d, f)));
  assert.ok(files.some(f => f.endsWith(join('views', 'places.js'))));
  const run = promisify(execFile);
  while (files.length) await Promise.all(files.splice(0, 6).map(f => run(process.execPath, ['--check', f])));
});

test('the youngest get places two across, cars first', () => {
  assert.match(read('css/views.css'), /\.tiles\.big \{[^}]*grid-template-columns: repeat\(2,/);
  assert.match(read('js/views/places.js'), /class: 'tiles big' \}, cars\.map\(play\)/);
});

test('colouring and mixing wait until a child is four', () => {
  const small = read('js/views/places.js').match(/shelves = small\s*\? ([^\n]*)/);
  assert.ok(small && !/colou?ring/.test(small[1]));
  assert.match(read('coloring/js/painting.js'), /big \? \[mixer\] : \[\]/);
});

test('buttons for the youngest are at least 72px everywhere', () => {
  assert.match(read('css/tokens.css'), /--tap:\s*72px/);
  assert.match(read('css/base.css'), /html\.baby :is\([^)]*\.btn[^)]*\)\s*\{[^}]*min-width: var\(--tap\);[^}]*min-height: var\(--tap\)/);
  assert.match(read('coloring/coloring.css'), /html\.baby/);
});

test('falling things are never explained by weight', () => {
  const said = read('js/games/drop.js').match(/function landed[\s\S]*?\n\}/)[0].match(/'[^'\n]*'|`[^`]*`/g).join(' ');
  assert.match(said, /catches the air/);
  assert.doesNotMatch(said, /\bheav|\blight|\bweigh/i);
});

test('the welcome banner waits for a finished stop, and both reports count them', () => {
  assert.match(read('js/views/island.js'), /gameOf\([^)]*\)\.trips/);
  assert.match(read('js/views/grownups.js'), /Finished/);
});

test('large pictures on the island and the places page load when needed', () => {
  for (const f of ['js/views/island.js', 'js/views/places.js']) assert.match(read(f), /loading: 'lazy'/, f);
});

test('small screens keep every choice in view, and quick colouring is kept', () => {
  assert.match(read('coloring/js/painting.js'), /'Wash the page\?'[\s\S]{0,600}cls: 'finale'/);
  assert.match(read('coloring/coloring.css'), /\.small\.worded > span:not\(\.pic\)/);
  assert.match(read('coloring/js/numbers.js'), /saveTimer \|\|= setTimeout\(save, 400\)/);
});

test('the end-of-round praise is drawn above the game it covers', () => {
  const css = read('css/base.css');
  const layer = name => Number(css.match(new RegExp(`\\.stage-wrap > \\.${name} \\{ z-index: (\\d+); \\}`))?.[1]);
  assert.ok(layer('cheer') > layer('stage'));
});

test('a picture is saved while a child paints on, hung once, and never called framed when it was not kept', () => {
  const painting = read('coloring/js/painting.js');
  assert.match(painting, /unsaved \+ 8000 - now/);
  assert.match(painting, /if \(finishing \|\| el\.querySelector\('\.veil'\)\) return;/);
  for (const f of ['painting', 'numbers']) assert.match(read(`coloring/js/${f}.js`), /say\(kept \? LINES\.framed : LINES\.unkept\)/);
  for (const f of ['painting', 'numbers']) assert.match(read(`coloring/js/${f}.js`), /class: 'unkept' \}, LINES\.unkept/, 'shown as well as spoken');
});

test('the read-aloud note names what is really off', () => {
  assert.match(read('js/views/book.js'), /Sound is off\. A grown-up can turn it on\./);
});

test('the name on the colouring desk never covers the faces', () => {
  const css = read('coloring/studio.css');
  assert.match(css, /@media \(min-width: 600px\) \{\s*\.studio \.faces \{ justify-content: flex-start; \}/);
  assert.match(css, /\.studio:has\(\.faces\) h1 \{ width: 1px; height: 1px;/);
  assert.match(css, /@media \(max-width: 374px\) \{[^@]*\.studio \.face \{ width: 48px; height: 48px; \}/);
});

test('each jump picture on the places page is a machine from its own group', async () => {
  const sign = read('js/views/places.js').match(/const SIGN = \{([^}]*)\}/)[1];
  const { PLAYS } = await import('../js/games/index.js');
  const pairs = [...sign.matchAll(/(\w+): '(\w+)'/g)];
  assert.ok(pairs.length);
  for (const [, family, id] of pairs) assert.equal(PLAYS.find(p => p.id === id)?.family, family, id);
});

test('a finished set is saved one level higher, up to the top the game itself goes to', async () => {
  const { stepUp } = await import('../js/trip.js');
  assert.equal(stepUp({}, 4), 5);
  assert.equal(stepUp({}, 10), 10);
  assert.equal(stepUp({ top: 16 }, 10), 11);
  assert.equal(stepUp({ top: 16 }, 16), 16);
  assert.equal(stepUp({ top: 2 }, 2), 2);
  assert.match(read('js/trip.js'), /log\(\{ k: 'step', g: id, v: stepUp\(game, played\) \}\)/);
});

test('a tap on the speaker by the ages speaks even while sounds are off', () => {
  assert.match(read('js/views/ages.js'), /audio\.say\(.*\{ asked: true \}\)/);
});
