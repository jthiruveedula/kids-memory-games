# Architecture and module contract

"The Whale Who Forgot": eight learning games on an island that grew on the back of Oona, an old whale who is
losing her memories. Pim the puffin guides the child. Finishing a trip to a place returns one piece of an
illustrated memory; three pieces finish a page; eight pages finish the book.

Plain ES modules. No build step, no dependencies, no third-party requests, relative paths only.

## Rules for every file
- **CSP is `style-src 'self'; script-src 'self'`.** No inline `<script>`, no `on*=` attributes, no `style="..."`
  attributes in any markup string (they are blocked). Use classes, SVG presentation attributes
  (`transform`, `d`, `cx`...) or `el.style.setProperty` via `h(tag, {style:{'--x':1}})`.
- SVG colours come from fill classes `f-<name>` and stroke classes `s-<name>` where name is one of
  `ink navy sun amber red pink plum leaf moss sea sky foam sand wood stone` (defined in `css/art.css`).
- CSS uses tokens from `css/tokens.css` only: never a raw colour, font family or easing. No gradients on text,
  no `transition: all`, animate only `transform`/`opacity`, no bounce easing. `minmax(0,1fr)`, not bare `1fr`.
- Every animation has a `prefers-reduced-motion: reduce` variant (opacity, at most 150ms, or none).
- Touch targets at least 44px. Everything works by keyboard with a visible focus ring (global style; do not
  remove outlines). Buttons are real `<button>`s with an accessible name. State is never shown by colour alone.
- No emoji, no italics, no timers that punish, no scores, no losing, no "wrong!". Words a 5 year old knows.
- Text at least 16px; on `--p-*` papers use `--c-ink` (on `--p-fireflies` use `--c-on-sea`).
- Everything registered (listeners, timers, observers, rAF) goes through the `Scope` given to you.
- Must fit without scrolling inside the stage at 320x568, 375x667, 768x1024, 1280x720 and 667x375 (landscape phone).

## Engine (done): `js/engine/`
`scope.js` Scope: `add(undo)`, `on(target,type,fn,opts)`, `after(ms,fn)`, `wait(ms)` (promise that never settles after
dispose), `child()`, `dispose()`, `dead`. `random.js`: `int one shuffle sample at seeded`. `dom.js`: `h draw pic button nudge fit`.
`keeper.js` (progress maths), `store.js` (profiles, journal), `audio.js`, `fx.js` (`initFx(canvas)`, `burst(el,n)`).

## Art: `js/art.js` (pure strings, importable in Node)
- `svg(name)`: complete `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">`. Throws on unknown name.
- `place(name, x, y, scale = 1, flip = false)`: a `<g transform>` of the same drawing for use inside scenes.
- `NAMES`: list of all names: sun hat cat bus cup key egg fish star tree moon boat frog leaf kite bell crab duck drum
  apple house snail cloud shell whale candle flower carrot puffin moth magpie bottle lantern spoon mushroom, plus
  shell1..shell8 (eight clearly different shells), frog1..frog6 (six frogs differing in body colour AND size/shape/marking),
  firefly, rock, curtain-free UI glyphs: back, home, book, replay, speaker, mute, undo, play, check, lock, plus, trash, gear,
  up, down, left, right, turn-left, turn-right, step, eye, wing, paw.

## Scenes: `js/scenes.js` (pure strings)
- `mapScene(portrait, { eye = 3, foggy = [] })`: `eye` 0 (asleep) to 3 (wide awake), `foggy` lists places to draw in mist. Full inner SVG document for the map; whale, island, sea, sun, and `<g class="spot spot-<id>">` per place.
- `SPOTS`: `{ [id]: { land:[x,y], port:[x,y] } }` centre of each place's button; `MAP = {land:[1240,760], port:[400,720]}`.
- `page(id, shown = 3)`: `<svg class="page-art" viewBox="0 0 400 260" role="img" aria-label="...">` with background and
  three groups `<g class="piece piece-1..3">`; pieces beyond `shown` get class `is-missing`.
- `introScene(n)`: n = 0..3, same 400x260 format, for the opening story. `finale()` likewise for the last page.

## Story: `js/story.js`
`INTRO` (4 sentences), `STORY[id] = {title, lines:[3]}`, `FINALE` (list of sentences), `OONA_SAYS(total)`.

## Games: `js/games/<id>.js` + `css/games/<id>.css`
ids, in order: `shells frogs fireflies magpie bridge crab bottles moth`. `js/games/index.js` exports `GAMES` (array).
```js
export default {
  id, title,            // "Shell Pairs"
  place,                // "Shell Beach"
  skill,                // for parents, one plain sentence: what it practises and how it gets harder
  tip,                  // for parents: one offline activity that extends this game
  make(level, rng, pick) -> puzzle,   // PURE, JSON-serialisable, works in Node, always solvable
  verify(puzzle, level) -> true,      // PURE; throws Error with a reason when the puzzle is not solvable/valid
  mount(ctx, puzzle),                 // draws one round into ctx.stage; calls ctx.win(el) exactly once
}
```
`pick(pool, n, prefix) -> n distinct entries of pool` (spaced repetition in the app; tests pass a random sampler).
A pool is an array of strings; item key = `prefix + ':' + entry` (`read:` for reading, `spell:` for spelling), must match `/^[\w:+]{1,40}$/`.

`ctx`:
- `stage`: empty element filling all space below the prompt (its size is definite). Append ONE root: `<div class="g g-<id>">`
  (global style: 100% by 100%, flex column, centred, gap). Selectors in your CSS all start with `.g-<id>`.
- `scope` (this round only), `level`, `rng`, `audio` (`tap() good() soft() win() note(i,dur) say(text)`).
- `tell(text, {say = true})`: Pim's bubble; replaces the text, announces it and speaks it. Call it first in `mount`.
  Bubble text at most about 60 characters.
- `slip(el)`: child tried something that did not fit: counts it, soft sound, gentle wobble on el. Never call it for exploring.
- `good(el)`: small success sound and sparkle. `mark(itemKey, ok)`: record a learnt item for spaced repetition.
- `win(el)`: round solved. The runner celebrates and moves on, so finish your own animation first.
- `first`: true when the child has never completed a trip here: be extra explicit in `tell`.
Shared classes available in games: `.btn` (primary pill), `.btn.quiet`, `.tile` (soft square button with `--cell` size),
`.row` (centred wrapping flex). Icon-only buttons: `.icon-btn`.
Difficulty may never depend on speed. After two slips on one step, show a helping hint.

## App shell
`index.html`, `js/main.js` (hash router), `js/trip.js` (runs 4 rounds, builds ctx), `js/views/{map,book,who,grownups}.js`,
`js/home.js` and `css/home.css` (front page), `css/base.css` (reset, shared classes, topbar, bubble), `css/views.css`, `css/art.css`, `sw.js`, `manifest.webmanifest`.

## Front page: `index.html`, `js/home.js`, `css/home.css`
Written as plain HTML so it reads without scripts. Pictures live in `images/home/`, cut from the originals in `images/`,
which are not published. The first scene is three layers that scroll at different speeds: sky slowest, friends fastest.
Movement is reduced on small screens and off when the device asks for reduced motion. Later pictures load lazily.

## Level and practice rules: `js/engine/keeper.js`
- Up a level after two clean rounds. Down after a round with three or more slips, or two rounds in a row with two.
- Practice items return after 1, 3, 7 and 16 days, counted as due 10 hours early so that "tomorrow" means next morning.

## Publishing: `scripts/site.mjs`
Copies only the site's own files, and gives `sw.js` a hash for every file and a version made from their contents.
The worker stores everything the games need at install. Front page pictures are stored once seen.
