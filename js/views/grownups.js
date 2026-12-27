// For parents: what each game practises, settings, players and backups.
import { button, h, hold, pic } from '../engine/dom.js';
import { gameOf, isBaby, isCalm, isMisty } from '../engine/keeper.js';
import { PLAYS } from '../games/index.js';
import { seeded } from '../engine/random.js';
import { friends } from '../rest.js';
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
  // Looking at another child's page does not change who is playing once the grown-up leaves.
  const who = { home: app.store.current };
  scope.add(() => { if (app.store.profiles.some(p => p.id === who.home)) app.store.select(who.home); });
  gate(body, scope, () => { dashboard(body, scope, app, who); heading.focus(); });
}

function gate(body, scope, open) {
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

// Each game names its own item prefixes, so ask its puzzle maker which it uses.
function prefixes(game) {
  const found = new Set([`${game.id}:`]);
  for (let level = 0; level <= 10; level++) {
    try {
      game.make(level, seeded(level), (pool, n, prefix) => { found.add(`${prefix}:`); return pool.slice(0, n); });
    } catch { /* a game that cannot say has no review list */ }
  }
  return [...found];
}

function dashboard(body, scope, app, who) {
  const { store, games } = app;
  const sc = scope.child();
  const state = store.state;
  const now = Date.now();
  const again = () => { sc.dispose(); dashboard(body, scope, app, who); };
  // A newly added or restored player is the one playing from now on.
  const adopt = () => { who.home = store.current; again(); };

  const toggle = (key, label, value = () => Boolean(store.settings[key])) => {
    const b = button(sc, { class: 'btn quiet switch' }, () => {
      store.set(key, !value());
      app.audio.hush();
      app.audio.unlock(); // the quiet setting takes hold here
      paint();
    });
    const paint = () => {
      b.setAttribute('aria-pressed', String(value()));
      b.textContent = `${label}: ${value() ? 'on' : 'off'}`;
    };
    paint();
    return b;
  };

  const sitting = h('select', { id: 'per-sitting' },
    [['', 'Usual for this age'], ['0', 'No limit'], ['3', '3 games'], ['5', '5 games'], ['8', '8 games'], ['12', '12 games']]
      .map(([v, text]) => h('option', { value: v }, text)));
  sitting.value = store.settings.perSitting === null ? '' : String(store.settings.perSitting);
  sc.on(sitting, 'change', () => store.set('perSitting', sitting.value === '' ? null : Number(sitting.value)));

  // Ages 2 and 3 get plain words about what was played and finished: no levels and no scores.
  const baby = isBaby(state.size);
  const times = n => (n === 0 ? 'not yet' : n === 1 ? 'once' : `${n} times`);
  const all = [...games, ...PLAYS];
  const played = all.filter(p => { const g = state.games[p.id]; return g && (g.rounds > 0 || g.trips > 0); });
  const today = friends(store.current).map(id => all.find(g => g.id === id)).filter(Boolean);
  const skillOf = game => SKILL[game.id]?.(game.skill, gameOf(state, game.id).level) ?? game.skill;
  const named = game => (game.place ? `${game.title}, ${game.place}` : game.title);
  const summary = today.length
    ? `Today: ${today.map(g => g.title).join(', ')}. Skills: ${[...new Set(today.map(skillOf))].join(' ')}`
    : 'Today: nothing played yet.';
  const progress = played.map(game => {
    const g = gameOf(state, game.id);
    if (baby) {
      return h('section', { class: 'report' },
        h('h3', {}, named(game)),
        h('p', {}, skillOf(game)),
        h('dl', {},
          h('dt', {}, 'Played'), h('dd', {}, times(g.rounds)),
          h('dt', {}, 'Finished'), h('dd', {}, times(g.trips))),
        game.tip && h('p', {}, `Try at home: ${game.tip}`));
    }
    const mine = NO_ITEMS.has(game.id) || !game.make ? [] : prefixes(game);
    const due = Object.entries(state.items).filter(([k, v]) => v.due <= now && mine.some(p => k.startsWith(p))).length;
    const review = [
      due && `${due} ${due === 1 ? 'thing' : 'things'} to practise again`,
      isMisty(state, game.id, now) && 'the place is foggy and worth a visit',
    ].filter(Boolean).join(', and ') || 'nothing yet';
    return h('section', { class: 'report' },
      h('h3', {}, named(game)),
      h('p', {}, skillOf(game)),
      h('dl', {},
        h('dt', {}, 'Level'), h('dd', {}, g.level ? `${g.level} of 10, ${WORDS[g.level - 1]}` : 'first steps'),
        h('dt', {}, 'Rounds'), h('dd', {}, String(g.rounds)),
        h('dt', {}, 'Next'), h('dd', {}, review)),
      game.tip && h('p', {}, `Try at home: ${game.tip}`));
  });

  const lists = learned(state.items);
  const words = lists.length
    ? lists.map(l => h('section', { class: 'known' },
      h('h3', {}, l.title),
      l.known.length > 0 && h('p', {}, `Knows: ${l.known.join(', ')}`),
      l.practising.length > 0 && h('p', {}, `Still practising: ${l.practising.join(', ')}`)))
    : [h('p', {}, 'No words or sums yet. They appear here after Shell Pairs or Bottle Words reach them.')];

  const current = store.current;
  const tabs = store.profiles.length > 1 && h('div', { class: 'row start tabs', role: 'group', 'aria-label': 'Which child' },
    store.profiles.map(p => button(sc, { class: 'btn quiet switch', 'aria-pressed': String(p.id === current) },
      () => { store.select(p.id); again(); }, pic(p.avatar), p.name)));
  const codeFor = id => {
    const back = store.current;
    store.select(id);
    const code = store.exportCode();
    store.select(back);
    return code;
  };
  const players = h('ul', { class: 'roster' }, store.profiles.map(p => {
    const row = h('li', {});
    const show = () => row.replaceChildren(pic(p.avatar), h('span', { class: 'roster-name' }, p.name, p.id === who.home ? ' (playing now)' : ''),
      button(sc, { class: 'btn quiet', 'aria-label': `Remove ${p.name}` }, ask, 'Remove'));
    const ask = () => {
      const keep = button(sc, { class: 'btn quiet' }, show, 'Keep');
      const spare = h('textarea', { readonly: true, rows: '3', hidden: true, 'aria-label': `Backup code for ${p.name}` });
      row.replaceChildren(h('p', {}, `Remove ${p.name}? Their memory book is deleted and cannot come back without a backup code.`),
        button(sc, { class: 'btn quiet' }, () => { spare.value = codeFor(p.id); spare.hidden = false; spare.select(); }, 'Show backup code first'),
        spare,
        hold(sc, { class: 'btn' }, 1500, () => {
          store.remove(p.id);
          if (store.profile) again(); else app.go('#/');
        }, 'Hold to remove'), keep);
      keep.focus();
    };
    show();
    return row;
  }));
  const adder = h('div', { class: 'adder' });
  const offer = () => adder.replaceChildren(button(sc, { class: 'btn quiet' }, () => {
    adder.replaceChildren(profileForm(sc, app, adopt), h('p', { class: 'note' }, 'The new player becomes the one playing now.'), button(sc, { class: 'btn quiet' }, offer, 'Cancel'));
    adder.querySelector('input').focus();
  }, 'Add player'));
  offer();
  const editor = h('div', { class: 'adder' });
  const change = () => editor.replaceChildren(button(sc, { class: 'btn quiet' }, () => {
    editor.replaceChildren(profileForm(sc, app, again, store.profile), button(sc, { class: 'btn quiet' }, change, 'Cancel'));
    editor.querySelector('input').focus();
  }, `Change ${store.profile.name}`));
  change();

  const out = h('textarea', { id: 'code-out', readonly: true, rows: '3', spellcheck: 'false' });
  const copied = h('p', { class: 'note', role: 'status' });
  const reveal = button(sc, { class: 'btn quiet' }, () => { out.value = store.exportCode(); out.select(); }, 'Show code');
  const copy = button(sc, { class: 'btn quiet' }, () => {
    out.value = store.exportCode();
    out.select();
    const manual = () => { copied.textContent = 'Select the code above and copy it.'; };
    if (!navigator.clipboard) return manual();
    navigator.clipboard.writeText(out.value).then(() => { copied.textContent = 'Copied.'; }, manual);
  }, 'Copy backup code');

  const into = h('textarea', { id: 'code-in', rows: '3', spellcheck: 'false' });
  const imported = h('p', { class: 'note', role: 'status' });
  const load = button(sc, { class: 'btn quiet' }, () => {
    if (!store.importCode(into.value)) { imported.textContent = 'That code did not work. Nothing was changed.'; return; }
    adopt();
    body.querySelector('#code-in-note').textContent = `Added as ${store.profile.name}. Now playing as ${store.profile.name}.`;
  }, 'Restore from code');
  imported.id = 'code-in-note';

  body.replaceChildren(
    ...(store.volatile ? [h('p', { class: 'warn not-saved', role: 'status' }, NOT_SAVING)] : []),
    h('h2', {}, 'Sound and play'),
    h('div', { class: 'row start' }, toggle('sound', 'Sound'), toggle('quiet', 'Quieter sounds'), toggle('voice', 'Reading aloud'),
      toggle('lockSound', 'Hide the sound button from children'), toggle('calm', 'Calm mode', () => isCalm(store.settings, state.size))),
    h('div', { class: 'field' }, h('label', { for: 'per-sitting' }, 'Games in one sitting, then goodnight'), sitting),
    h('h2', {}, `${store.profile.name}'s games`),
    ...(tabs ? [tabs] : []),
    h('p', { class: 'today-line' }, summary),
    h('div', { class: 'reports' }, progress.length ? progress : h('p', {}, 'No games played yet.')),
    h('h2', {}, 'Words and sums'), ...words,
    h('h2', {}, 'Players'), players, editor, adder,
    h('h2', {}, 'Backup'),
    h('p', {}, 'The code holds this player’s progress. Keep it to move to another device.'),
    h('p', { class: 'hint' }, 'Anyone with the code can see the nickname and progress, so keep it to yourself.'),
    h('label', { for: 'code-out' }, 'Your backup code'), out, h('div', { class: 'row start' }, reveal, copy), copied,
    h('label', { for: 'code-in' }, 'Paste a backup code'), into, load, imported,
    h('h2', {}, 'Privacy'),
    h('p', {}, 'No ads, no accounts and no tracking. Progress stays on this device.'));
}
