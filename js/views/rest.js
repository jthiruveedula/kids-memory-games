// Goodnight: the island is asleep. No clock, only a grown-up's question to carry on.
import { creatureArt, creatureName, stageFor } from '../creature.js';
import { button, draw, h, hold, pic } from '../engine/dom.js';
import { score } from '../engine/keeper.js';
import { gate } from '../gate.js';
import { rest, wake } from '../rest.js';
import { sleepingOona } from '../scenes.js';

const tag = (name, cls, more) => `<${name} class="${cls}" ${more}/>`;
const star = ([x, y, k]) => tag('path', 'f-sun', `transform="translate(${x} ${y}) scale(${k})" d="M0-7Q1.2-1.2 7 0Q1.2 1.2 0 7Q-1.2 1.2-7 0Q-1.2-1.2 0-7Z"`);
const dot = ([x, y, r]) => tag('circle', 'f-foam', `cx="${x}" cy="${y}" r="${r}"`);
const zed = (x, y, k) => tag('path', 'rest-zed', `transform="translate(${x} ${y}) scale(${k})" d="M-6-6H6L-6 6H6" fill="none" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"`);

const SKY = [[24, 34, 1], [92, 16, 0.7], [236, 20, 0.9], [392, 112, 0.7], [14, 160, 0.6], [292, 46, 0.6]].map(star).join('')
  + [[58, 52, 2], [140, 26, 1.6], [200, 8, 2], [276, 14, 1.5], [388, 74, 2], [10, 100, 1.6], [384, 176, 1.8]].map(dot).join('')
  + tag('path', 'f-sun', 'd="M356 3a29 29 0 1 0 22 46a24 24 0 0 1-22-46Z"');
// The little island Oona carries: a hill, a tree and soft grass that follows the curve of her back.
const ISLE = tag('path', 'f-moss', 'd="M76 100C86 62 112 46 140 58C158 28 226 36 254 100Z"')
  + tag('path', 'f-wood', 'd="M229 96L232 58H240L243 96Z"')
  + [['f-moss', 224, 52, 17], ['f-moss', 250, 54, 15], ['f-leaf', 237, 40, 20]].map(([c, x, y, r]) => tag('circle', c, `cx="${x}" cy="${y}" r="${r}"`)).join('')
  + tag('path', 'f-leaf', 'd="M62 110C70 86 100 82 130 86C160 76 210 80 238 86C256 88 266 96 264 104C232 88 190 85 150 87C118 89 88 96 62 110Z"');
const BLOOMS = [[80, 98], [252, 94], [214, 87]].map(([x, y]) => tag('circle', 'f-pink', `cx="${x}" cy="${y}" r="4.5"`) + tag('circle', 'f-sun', `cx="${x}" cy="${y}" r="1.8"`)).join('');
const SEA = tag('path', 'f-sea', 'd="M16 228q23-13 46 0t46 0t46 0t46 0t46 0t46 0t46 0t46 0C384 252 300 268 200 268S16 252 16 228Z"')
  + tag('path', 's-foam', 'd="M16 228q23-13 46 0t46 0t46 0t46 0t46 0t46 0t46 0t46 0M70 248h44M176 256h52M290 246h38" fill="none" stroke-width="4" stroke-linecap="round"');
// Where one, two or three friends lie down, left to right.
const BEDS = [[], [160], [122, 198], [96, 158, 220]];

// Oona herself is the drawing in scenes.js; her own small z's and wave make way for this night's.
function nightScene(friends, stage) {
  const oona = sleepingOona().replace(/^<svg[^>]*>|<\/svg>$/g, '').match(/^<g[^>]*>.*?<\/g>/)[0];
  const size = friends.length > 2 ? 0.8 : 0.94;
  const sleepers = friends.map((c, i) => `<g class="rest-friend" transform="translate(${BEDS[friends.length][i] - 50 * size} ${97 - 94 * size}) scale(${size})">${creatureArt(c, { mood: 'sleepy', stage })}</g>`).join('');
  return `<svg class="art night" viewBox="0 0 400 272" aria-hidden="true" focusable="false">${SKY}`
    + `<g class="rest-breathe"><g class="rest-oona">${oona}</g>${ISLE}${sleepers}${BLOOMS}</g>${SEA}${zed(52, 92, 1)}${zed(32, 64, 1.5)}</svg>`;
}

export function restView(view, scope, app) {
  const { store, audio } = app;
  const player = store.current;
  view.classList.add('rest-view');
  app.title('Goodnight');
  rest(player, Date.now());

  // The child's own friends sleep on the island, the newest first.
  const friends = (store.profile.nest ?? []).slice(0, 3);
  const names = friends.map(creatureName);
  const who = !names.length ? 'Oona is' : names.length === 1 ? `Oona and ${names[0]} are` : 'Oona and her friends are';

  // The hold keeps stray taps out; the question keeps the choice with a grown-up.
  const doors = h('div', { class: 'wake-gate' });
  const ask = () => {
    gate(doors, scope, () => { wake(player, Date.now()); app.go('#/'); });
    doors.querySelector('input')?.focus();
  };
  view.append(
    h('h1', { tabindex: '-1' }, 'Night night'),
    button(scope, { class: 'sleeper-tap', 'aria-label': 'Say goodnight to Oona' }, () => audio.soft(), draw(nightScene(friends, stageFor(score(store.state))), 'sleeper-art')),
    h('p', { class: 'rest-line' }, `${who} fast asleep.`),
    hold(scope, { class: 'btn quiet wake', 'aria-label': 'Grown-ups: press and hold to carry on' }, 1500, ask, pic('gear'), 'Grown-ups: hold to carry on'),
    doors);

  audio.say('Night night. Oona is asleep.');
  scope.after(1200, () => audio.whale());
}
