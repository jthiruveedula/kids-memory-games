// Opens every game and two colouring screens on the live site, at phone and laptop size, in a clean browser.
// Run after a release: node scripts/play-live.mjs [address]. Needs the agent-browser command on this computer.
// check-live.mjs proves the files are right; this proves that the games start.
import { execFile } from 'node:child_process';
import { GAMES, PLAYS } from '../js/games/index.js';

const SITE = process.argv[2] ?? 'https://jthiruveedula.github.io/kids-memory-games/';
const SIZES = [[375, 667], [1280, 720]];
const LANES = 3;   // browsers per size
const AGE = 'Eight to ten';

const run = (session, ...args) => new Promise(done => {
  execFile('agent-browser', ['--session', session, ...args], { timeout: 30000 }, (error, out) => done(error ? `failed: ${String(out || error.message).trim()}` : out.trim()));
});
const ask = async (session, code) => {
  const last = (await run(session, 'eval', code)).split('\n').pop();
  try { return JSON.parse(last); } catch { return last; }
};
const fits = `[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight].every(over => over <= 0)`;

/** Waits until a screen is up, and says what is wrong with it, if anything. */
async function look(session, address, ready) {
  await run(session, 'open', address);
  let seen;
  for (let i = 0; i < 10; i++) {
    await run(session, 'wait', '600');
    seen = await ask(session, `(() => ${ready} ? (${fits} ? 'ok' : 'scrolls') : 'did not start')()`);
    if (seen === 'ok') return null;
  }
  return seen;
}

async function lane([width, height], n) {
  const session = `play-live-${width}-${n}`, size = `${width}x${height}`, wrong = [];
  const games = [...GAMES, ...PLAYS].filter((_, i) => i % LANES === n);
  try {
    await run(session, 'set', 'viewport', String(width), String(height));
    await run(session, 'open', SITE);
    // A press can land before the page is listening, so press until the ages have gone.
    let shown = false, gone = false;
    for (let i = 0; i < 12 && !gone; i++) {
      await run(session, 'wait', '600');
      const there = await ask(session, `(() => { const b = document.querySelector('.age[aria-label="${AGE}"]'); b?.click(); return !!b; })()`);
      if (there === true) shown = true; else gone = shown && there === false;
    }
    if (!gone) return [`${size}: could not choose an age`];
    for (const { id } of games) {
      const fault = await look(session, `${SITE}#/play/${id}`, `document.querySelector('.g-${id}')?.querySelector('button, canvas, svg')`);
      if (fault) wrong.push(`${size} ${id}: ${fault}`);
    }
    if (n === 0) for (const page of ['', '#page/lion']) {
      const fault = await look(session, `${SITE}coloring/${page}`, page ? `document.querySelector('.painting canvas')` : `document.querySelectorAll('button').length > 5`);
      if (fault) wrong.push(`${size} colouring ${page || 'home'}: ${fault}`);
    }
    const errors = await run(session, 'errors');
    if (errors) wrong.push(`${size} page errors: ${errors.slice(0, 300)}`);
  } finally { await run(session, 'close'); }
  return wrong;
}

const wrong = (await Promise.all(SIZES.flatMap(size => Array.from({ length: LANES }, (_, n) => lane(size, n))))).flat();
if (wrong.length) { console.error(wrong.join('\n')); process.exit(1); }
console.log(`Every game starts: ${GAMES.length + PLAYS.length} games and the colouring book, at ${SIZES.map(s => s.join('x')).join(' and ')}.`);
