// For parents: what each game practises, settings, players and backups.
import { button, buzzes, h, hold, pic } from '../engine/dom.js';
import { baseOf, climbs, gameOf, isBaby, isCalm, isMisty, reachOf, score, spanOf } from '../engine/keeper.js';
import { PLAYS } from '../games/index.js';
import { seeded } from '../engine/random.js';
import { friends, USUAL } from '../rest.js';
import { NOT_SAVING } from './island.js';
import { gate } from '../gate.js';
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

  // Vibration follows Sound until it is set by hand, so every switch is painted again after a change.
  const switches = [];
  const toggle = (key, label, value = () => Boolean(store.settings[key])) => {
    const b = button(sc, { class: 'btn quiet switch' }, () => {
      store.set(key, !value());
      app.audio.hush();
      app.audio.unlock(); // the quiet setting takes hold here
      app.feel();
      for (const p of switches) p();
    });
    const paint = () => {
      b.setAttribute('aria-pressed', String(value()));
      b.textContent = `${label}: ${value() ? 'on' : 'off'}`;
    };
    switches.push(paint);
    paint();
    return b;
  };

  const sitting = h('select', { id: 'per-sitting' },
    [['3', '3 games'], ['5', '5 games'], ['6', '6 games (usual)'], ['8', '8 games'], ['12', '12 games'], ['0', 'No limit']]
      .map(([v, text]) => h('option', { value: v }, text)));
  sitting.value = String(store.settings.perSitting ?? USUAL);
  sc.on(sitting, 'change', () => store.set('perSitting', Number(sitting.value)));

  const baby = isBaby(state.size);
  const times = n => (n === 0 ? 'not yet' : n === 1 ? 'once' : `${n} times`);
  const all = [...games, ...PLAYS];
  const played = all.filter(p => { const g = state.games[p.id]; return g && (g.rounds > 0 || g.trips > 0); });
  const today = friends(store.current).map(id => all.find(g => g.id === id)).filter(Boolean);
  const skillOf = game => SKILL[game.id]?.(game.skill, climbs(state.size, game) ? Math.min(reachOf(state.size, game), baseOf(state, game) + 2) : spanOf(state.size, game)[1]) ?? game.skill;
  // The age sets where a game starts; each finished set starts the next one a level higher.
  const levelOf = game => {
    const [low, high] = spanOf(state.size, game);
    if (climbs(state.size, game)) return `${baseOf(state, game)} of ${game.top ?? 10}, climbs with each finished set`;
    if (high === 0) return 'first steps, set by age';
    return `${low === high ? low : `${low} to ${high}`} of 10, set by age`;
  };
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
          h('dt', {}, 'Level'), h('dd', {}, levelOf(game)),
          h('dt', {}, 'Rounds'), h('dd', {}, times(g.rounds)),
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
        h('dt', {}, 'Level'), h('dd', {}, levelOf(game)),
        h('dt', {}, 'Rounds'), h('dd', {}, String(g.rounds)),
        h('dt', {}, 'Finished'), h('dd', {}, times(g.trips)),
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
  // A backup code can be read by anyone who holds it, so what it contains is said before it appears.
  const agree = (place, player, then) => {
    const yes = button(sc, { class: 'btn quiet' }, () => { place.replaceChildren(); then(); }, 'Yes, make the code');
    const no = button(sc, { class: 'btn quiet' }, () => place.replaceChildren(), 'Cancel');
    place.replaceChildren(h('p', {}, `This code contains the nickname “${player.name}”, their birthday if you gave one, and their progress. Anyone who has it can read them. Make it?`),
      h('div', { class: 'row start' }, yes, no));
    yes.focus();
  };
  const players = h('ul', { class: 'roster' }, store.profiles.map(p => {
    const row = h('li', {});
    const show = () => row.replaceChildren(pic(p.avatar), h('span', { class: 'roster-name' }, p.name, p.id === who.home ? ' (playing now)' : ''),
      button(sc, { class: 'btn quiet', 'aria-label': `Remove ${p.name}` }, ask, 'Remove'));
    const ask = () => {
      const asked = h('div', { class: 'adder' });
      const keep = button(sc, { class: 'btn quiet' }, show, 'Keep');
      const spare = h('textarea', { readonly: true, rows: '3', hidden: true, 'aria-label': `Backup code for ${p.name}` });
      row.replaceChildren(h('p', {}, `Remove ${p.name}? Their memory book and coloured pictures are deleted for good. A backup code can bring back the book, but not the pictures.`),
        button(sc, { class: 'btn quiet' }, () => agree(asked, p, () => { spare.value = codeFor(p.id); spare.hidden = false; spare.select(); }), 'Show backup code first'),
        asked, spare,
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
  const asked = h('div', { class: 'adder' });
  const reveal = button(sc, { class: 'btn quiet' }, () => agree(asked, store.profile, () => { out.value = store.exportCode(); out.select(); }), 'Show code');
  const copy = button(sc, { class: 'btn quiet' }, () => agree(asked, store.profile, () => {
    out.value = store.exportCode();
    out.select();
    const manual = () => { copied.textContent = 'Select the code above and copy it.'; };
    if (!navigator.clipboard) return manual();
    navigator.clipboard.writeText(out.value).then(() => { copied.textContent = 'Copied.'; }, manual);
  }), 'Copy backup code');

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
    ...(app.offline === false ? [h('p', { class: 'warn', role: 'status' }, 'Not saved for offline play. This browser needs the internet to open the games.')] : []),
    h('h2', {}, 'Sound and play'),
    h('div', { class: 'row start' }, toggle('sound', 'Sound'), toggle('haptics', 'Vibration', () => buzzes(store.settings)), toggle('quiet', 'Quieter sounds'), toggle('voice', 'Reading aloud'),
      toggle('lockSound', 'Hide the sound button from children'), toggle('calm', 'Calm mode', () => isCalm(store.settings, state.size))),
    h('div', { class: 'field' }, h('label', { for: 'per-sitting' }, 'Games in one sitting, then goodnight'), sitting),
    h('h2', {}, `${store.profile.name}'s games`),
    ...(tabs ? [tabs] : []),
    h('p', { class: 'today-line' }, summary),
    h('p', {}, `Shells collected so far: ${score(state)}. The number only grows, and nothing depends on it.`),
    h('div', { class: 'reports' }, progress.length ? progress : h('p', {}, 'No games played yet.')),
    h('details', { class: 'every' }, h('summary', {}, 'All games: what each one practises'),
      h('ul', {}, all.map(g => h('li', {}, h('strong', {}, named(g)), ` ${skillOf(g)}`)))),
    h('h2', {}, 'Words and sums'), ...words,
    h('h2', {}, 'Players'), players, editor, adder,
    h('h2', {}, 'Backup'),
    h('p', {}, 'The code holds this player’s progress. Keep it to move to another device.'),
    h('p', { class: 'hint' }, 'Anyone with the code can see the nickname, birthday and progress, so keep it to yourself.'),
    h('label', { for: 'code-out' }, 'Your backup code'), out, h('div', { class: 'row start' }, reveal, copy), asked, copied,
    h('label', { for: 'code-in' }, 'Paste a backup code'), into, load, imported,
    h('h2', {}, 'Privacy'),
    h('p', {}, 'No ads, no accounts and no tracking. Nicknames, birthdays and progress stay on this device.'),
    h('p', {}, 'Lines are read by a voice on this device when there is one. If not, the browser may use an online voice from its maker, which receives the line being read. A child’s nickname is never read out. Turn off Reading aloud to stop it.'),
    h('p', { class: 'hint' }, `Version ${document.querySelector('meta[name="version"]')?.content ?? ''}`));
}
