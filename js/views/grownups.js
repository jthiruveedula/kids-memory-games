// For parents: what each game practises, settings, players and backups.
import { button, h, pic } from '../engine/dom.js';
import { gameOf, isMisty } from '../engine/keeper.js';
import { seeded } from '../engine/random.js';
import { NOT_SAVING } from './map.js';
import { profileForm } from './who.js';

// Shells mark words read, bottles words spelled; older saves used one prefix for both.
const LISTS = [['read', 'Words read'], ['spell', 'Words spelled'], ['word', 'Words from earlier play'], ['sum', 'Sums']];
// These games keep no list of single things to practise.
const NO_ITEMS = new Set(['fireflies', 'crab']);
// Said in place of a game's own summary where that promises more than it does.
const SKILL = {
  crab: () => 'First coding: line up arrows before the crab moves, and change the plan if it does not get home. Later the crab turns left and right.',
  bottles: (skill, level) => level < 8 ? skill : 'Spelling from memory: see a picture, hear the word, then build it from letters.',
};

// Which words and sums are known (right three times running or more) and which are in practice.
export function learned(items) {
  return LISTS.map(([prefix, title]) => {
    const list = { title, known: [], practising: [] };
    for (const [key, item] of Object.entries(items)) {
      if (!key.startsWith(`${prefix}:`)) continue;
      const v = key.slice(prefix.length + 1);
      list[item.box >= 3 ? 'known' : 'practising'].push(prefix === 'sum' ? v.replace('+', ' + ') : v);
    }
    return list;
  }).filter(l => l.known.length || l.practising.length);
}
const WORDS = ['just starting', 'just starting', 'getting going', 'getting going', 'confident', 'confident', 'strong', 'strong', 'at the hardest puzzles', 'at the hardest puzzles'];

export function grownups(view, scope, app) {
  view.classList.add('grown-view');
  app.title('For grown-ups');
  const body = h('div', { class: 'grown' });
  const heading = h('h1', { tabindex: '-1' }, 'For grown-ups');
  view.append(h('header', { class: 'topbar' },
    app.iconButton(scope, 'back', 'Back to the island', () => app.go('#/')), heading,
    button(scope, { class: 'btn quiet front' }, () => app.go(''), 'Front page')), body);
  gate(body, scope, () => { dashboard(body, scope, app); heading.focus(); });
}

function gate(body, scope, open) {
  const sc = scope.child();
  const from = (low, high) => low + Math.floor(Math.random() * (high - low + 1));
  let product = 0;
  const answer = h('input', { type: 'text', inputmode: 'numeric', id: 'gate-answer', autocomplete: 'off', maxlength: '3' });
  const label = h('label', { for: 'gate-answer' });
  const note = h('p', { class: 'note', role: 'status' });
  const ask = () => {
    const a = from(6, 9), b = from(13, 19);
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

// Each game names its own item prefixes, so ask its puzzle maker which it uses.
function prefixes(game) {
  const found = new Set([`${game.id}:`]);
  for (let level = 1; level <= 10; level++) {
    try {
      game.make(level, seeded(level), (pool, n, prefix) => { found.add(`${prefix}:`); return pool.slice(0, n); });
    } catch { /* a game that cannot say has no review list */ }
  }
  return [...found];
}

function dashboard(body, scope, app) {
  const { store, games } = app;
  const sc = scope.child();
  const state = store.state;
  const now = Date.now();
  const again = () => { sc.dispose(); dashboard(body, scope, app); };

  const toggle = (key, label) => {
    const b = button(sc, { class: 'btn quiet switch', 'aria-pressed': String(store.settings[key]) }, () => {
      store.set(key, !store.settings[key]);
      app.audio.hush();
      paint();
    });
    const paint = () => {
      b.setAttribute('aria-pressed', String(store.settings[key]));
      b.textContent = `${label}: ${store.settings[key] ? 'on' : 'off'}`;
    };
    paint();
    return b;
  };

  const progress = games.map(game => {
    const g = gameOf(state, game.id);
    const mine = NO_ITEMS.has(game.id) ? [] : prefixes(game);
    const due = Object.entries(state.items).filter(([k, v]) => v.due <= now && mine.some(p => k.startsWith(p))).length;
    const review = [
      due && `${due} ${due === 1 ? 'thing' : 'things'} to practise again`,
      isMisty(state, game.id, now) && 'the place is foggy and worth a visit',
    ].filter(Boolean).join(', and ') || 'nothing yet';
    return h('section', { class: 'report' },
      h('h3', {}, `${game.title}, ${game.place}`),
      h('p', {}, SKILL[game.id]?.(game.skill, g.level) ?? game.skill),
      h('dl', {},
        h('dt', {}, 'Level'), h('dd', {}, `${g.level} of 10, ${WORDS[g.level - 1]}`),
        h('dt', {}, 'Rounds played'), h('dd', {}, String(g.rounds)),
        h('dt', {}, 'Next'), h('dd', {}, review)),
      h('p', {}, `Try at home: ${game.tip}`));
  });

  const lists = learned(state.items);
  const words = lists.length
    ? lists.map(l => h('section', { class: 'known' },
      h('h3', {}, l.title),
      l.known.length > 0 && h('p', {}, `Knows: ${l.known.join(', ')}`),
      l.practising.length > 0 && h('p', {}, `Still practising: ${l.practising.join(', ')}`)))
    : [h('p', {}, 'No words or sums yet. They appear here after Shell Pairs or Bottle Words reach them.')];

  const current = store.current;
  const players = h('ul', { class: 'roster' }, store.profiles.map(p => {
    const row = h('li', {});
    const show = () => row.replaceChildren(pic(p.avatar), h('span', { class: 'roster-name' }, p.name, p.id === current ? ' (playing now)' : ''),
      button(sc, { class: 'btn quiet', 'aria-label': `Remove ${p.name}` }, ask, 'Remove'));
    const ask = () => {
      const keep = button(sc, { class: 'btn quiet' }, show, 'Keep');
      row.replaceChildren(h('p', {}, `Remove ${p.name}? Their memory book is deleted and cannot come back.`),
        button(sc, { class: 'btn' }, () => {
          store.remove(p.id);
          if (store.profile) again(); else app.go('#/');
        }, 'Yes, remove'), keep);
      keep.focus();
    };
    show();
    return row;
  }));
  const adder = h('div', { class: 'adder' });
  const offer = () => adder.replaceChildren(button(sc, { class: 'btn quiet' }, () => {
    adder.replaceChildren(profileForm(sc, app, again), h('p', { class: 'note' }, 'The new player becomes the one playing now.'), button(sc, { class: 'btn quiet' }, offer, 'Cancel'));
    adder.querySelector('input').focus();
  }, 'Add player'));
  offer();

  const out = h('textarea', { id: 'code-out', readonly: true, rows: '3', spellcheck: 'false' });
  const copied = h('p', { class: 'note', role: 'status' });
  const copy = button(sc, { class: 'btn quiet' }, () => {
    out.value = store.exportCode();
    out.select();
    const manual = () => { copied.textContent = 'Select the code above and copy it.'; };
    if (!navigator.clipboard) return manual();
    navigator.clipboard.writeText(out.value).then(() => { copied.textContent = 'Copied.'; }, manual);
  }, 'Copy backup code');
  out.value = store.exportCode();

  const into = h('textarea', { id: 'code-in', rows: '3', spellcheck: 'false' });
  const imported = h('p', { class: 'note', role: 'status' });
  const load = button(sc, { class: 'btn quiet' }, () => {
    if (!store.importCode(into.value)) { imported.textContent = 'That code did not work. Nothing was changed.'; return; }
    again();
    body.querySelector('#code-in-note').textContent = `Added as ${store.profile.name}. Now playing as ${store.profile.name}.`;
  }, 'Restore from code');
  imported.id = 'code-in-note';

  body.replaceChildren(
    ...(store.volatile ? [h('p', { class: 'warn not-saved', role: 'status' }, NOT_SAVING)] : []),
    h('h2', {}, 'Sound'),
    h('div', { class: 'row start' }, toggle('sound', 'Sound'), toggle('voice', 'Reading aloud')),
    h('h2', {}, `${store.profile.name}'s games`),
    h('div', { class: 'reports' }, progress),
    h('h2', {}, 'Words and sums'), ...words,
    h('h2', {}, 'Players'), players, adder,
    h('h2', {}, 'Backup'),
    h('p', {}, 'The code holds this player’s progress. Keep it to move to another device.'),
    h('label', { for: 'code-out' }, 'Your backup code'), out, copy, copied,
    h('label', { for: 'code-in' }, 'Paste a backup code'), into, load, imported,
    h('h2', {}, 'Privacy'),
    h('p', {}, 'All data stays in this browser. There are no accounts, no adverts and no tracking, and nothing is sent anywhere.'));
}
