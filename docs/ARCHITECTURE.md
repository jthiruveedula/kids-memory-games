# Architecture and module contract

"The Whale Who Forgot": eight story games and thirty-one small machines on an island that grew on the back of Oona, an old whale who is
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
- No emoji, no italics, no timers that punish, no count of misses, no losing, no "wrong!". Words a 5 year old knows.
- Text at least 16px; on `--p-*` papers use `--c-ink` (on `--p-fireflies` use `--c-on-sea`).
- Everything registered (listeners, timers, observers, rAF) goes through the `Scope` given to you.
- Must fit without scrolling inside the stage at 320x568, 375x667, 768x1024, 1280x720 and 667x375 (landscape phone).

## Engine (done): `js/engine/`
`scope.js` Scope: `add(undo)`, `on(target,type,fn,opts)`, `after(ms,fn)`, `wait(ms)` (promise that never settles after
dispose), `child()`, `dispose()`, `dead`. `random.js`: `int one shuffle sample at seeded`. `dom.js`: `h draw pic button nudge fit`.
`keeper.js` (progress maths), `store.js` (profiles, journal), `audio.js`, `fx.js` (`initFx(canvas)`, `burst(el,n)`).

Sound is off until someone switches it on: `store.set('sound', ...)` also sets `soundSet`, and a save without that mark loads with sound off.
After a first-visit pick of 2 or 3, if sound was never set and is not locked, one card asks the grown-up "Turn sound on?". Either answer
goes home; only the speaker turns it on.

## Art: `js/art.js` (pure strings, importable in Node)
- `svg(name)`: complete `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" focusable="false">`. Throws on unknown name.
- `place(name, x, y, scale = 1, flip = false)`: a `<g transform>` of the same drawing for use inside scenes.
- `NAMES`: list of all names: sun hat cat bus cup key egg fish star tree moon boat frog leaf kite bell crab duck drum
  apple house snail cloud shell whale candle flower carrot puffin moth magpie bottle lantern spoon mushroom, plus
  shell1..shell8 (eight clearly different shells), frog1..frog6 (six frogs differing in body colour AND size/shape/marking),
  firefly, rock, curtain-free UI glyphs: back, home, book, replay, speaker, mute, undo, play, check, lock, plus, trash, gear,
  up, down, left, right, turn-left, turn-right, step, eye, wing, paw.

## Scenes: `js/scenes.js` (pure strings)
- `coverShape(width, height)`: `port`, `land` or `low`, the picture that suits the screen.
- `coverScene(shape, { eye = 3 })`: Oona large in her bay, for the home page; `eye` 0 (asleep) to 3 (wide awake). It holds an empty `<g class="spout">` for the water.
- `HOLE`: where the spout leaves Oona, in picture coordinates.
- `page(id, shown = 3)`: `<svg class="page-art" viewBox="0 0 400 260" role="img" aria-label="...">` with background and
  three groups `<g class="piece piece-1..3">`; pieces beyond `shown` get class `is-missing`. Past three, each trip adds another visitor, without end.
- `introScene(n)`: n = 0..3, same 400x260 format, for the opening story.

## Story: `js/story.js`
`INTRO` (4 sentences), `STORY[id] = {title, lines:[3]}`, `OONA_SAYS(total)`.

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
- `slip(el)`: child tried something that did not fit: counts it, soft sound, `.try-again` look on el (a dip in opacity and a dashed edge, no movement). Never call it for exploring or for asking for help.
- `good(el)`: small success sound and sparkle. `mark(itemKey, ok)`: record a learnt item for spaced repetition.
- `win(el, friend?)`: round solved. The runner celebrates and moves on, so finish your own animation first. `friend` is a creature to cheer in place of the child's own.
- `first`: true when the child has never completed a trip here: be extra explicit in `tell`.
Shared classes available in games: `.btn` (primary pill), `.btn.quiet`, `.tile` (soft square button with `--cell` size),
`.row` (centred wrapping flex). Icon-only buttons: `.icon-btn`.
Difficulty may never depend on speed. After two slips on one step, show a helping hint.

### Toddler rules (these win over anything older in this file)
- **Level 0** is for ages 2 and 3. The toddler games (`shells frogs fireflies magpie` and everything in `PLAYS` except `lanterns`, `lab` and `mirrors`) must make, verify and
  mount level 0. The other games, and `lanterns`, `lab` and `mirrors` (in `PLAYS`, outside `TODDLER`), start at 1. Level 0 shows no letters, numerals or symbols, holds 2 or 3 items, and has no memory
  load beyond 2 items at first. Everything is said aloud and also shown by the picture itself.
- `ctx.baby`: true when a two or three year old plays or the level is 0. Use it for size and pace, not to change the puzzle.
- `ctx.guide(fn)`: call when it becomes the child's turn. The runner calls `fn(1)` (point: pulse the target once),
  `fn(2)` (narrow: fade what does not matter) and `fn(3)` (show how) after waiting or repeated misses. `ctx.guide(null)`
  while the game itself is demonstrating. Hints pulse at most to scale 1.06 over 1000 ms.
- Targets: 72px (`var(--tap)`) or more for main targets when `ctx.baby`; nothing tappable below 44px at any level or width. When things do
  not fit, show fewer or use pages: never shrink. `fit()` has a floor of 44.
- No shake, wobble, zoom, spin or overshoot. No animation shorter than 250 ms except a blink. At most 3 things move at once, and a tap
  target never moves while it can be tapped. The slow blinking and breathing loops in `css/pals.css` and `css/rest.css` are kept on purpose:
  they are ambient, small and stop with reduced motion. Flashing stays under 3 a second. Reduced motion swaps movement for fades.
- Creatures with `live=true` may blink and breathe: at most 3 moving, never on a tap target; off under calm and reduced motion.
- One exception: Town Drive is a driving scene, so more than 3 things move (the view, other cars, people, lights).
  Other traffic stays at 3 cars or fewer and a person or two, level 0 has none, controls never move while they can be
  tapped, and with `calm` or reduced motion the camera follows slowly and the car does not lean.
- Town Drive, Parking School, Car Workshop and Building Site share the 3D engine in `js/road3d/`, described in [ROAD3D.md](ROAD3D.md).
- After the last correct tap, call `win` within about 1.5 s. No dead waits: any demonstration over 3 s can be skipped by a tap.
- Every finished round adds one shell to the child's collection (`js/hoard.js`), shown and spoken at every age. It only grows, never gates
  anything and is never shown beside another child's.
- No timers, streaks, counts of misses, red crosses or buzzers. No vibration on a wrong answer; grown-ups can switch vibration off. A wrong tap never undoes earlier right ones.
- One lead colour per game from `--k-*`, on a pastel paper. At most 3 saturated fills on a screen. Colour never carries meaning alone.
- Sound: `audio.tap() good() soft() win() note(i,dur)` play in the game's own voice (chosen by the runner). Extra: `horn() vroom(dur)
  roll(dur,up) thud() bounce(i) splash() creak(deep) whale() canSay`. Every sound has something to see with it.
- `hold(scope, props, ms, fn, ...kids)` in `js/engine/dom.js` makes a hold-to-press button for grown-ups.
- `say()` uses a local English voice, then any English one, then the browser's own choice. Never pass a nickname to it.
- `gate(body, scope, open)` in `js/gate.js` asks the grown-ups' question. Settings, removing a player or a picture, and Colouring's grown-ups sheet use it. Choosing who plays, and the age picker in `js/ages.js`, never do.
- Profiles may hold a birthday (`born`). The age group follows it and only moves up, widening the range of rounds and losing nothing. `fixed` keeps the
  group a parent chose.
- Optional module fields: `free` (a sandbox: one endless mount, no dots; the game shows its own big done button that calls `win`), `top`
  (highest level), `voice` (`cars maths physics colour`), `paper` (same four), `close` (ending line), `ask`
  (something to talk about), `scene()` (SVG markup for the ending). Games in `PLAYS` use these; they are not in the whale's book.

### Palette decision (one, final)

The site keeps the warm storybook palette in `css/tokens.css`. Cream page and white cards, dark brown ink, one red for "go" buttons, teal for the sea and the story. Each game owns one background tint. No second palette may be added beside it.

- Colour is never the only signal: every colour choice also differs by shape, pattern or position.
- At most three strong colour areas on a screen at once.
- Red means "go" here. It never means "wrong": a slip is a soft dip and a low, quiet note.
- New colours are added as tokens first, then used by name. Text contrast is at least 4.5:1.

### Rounds that never run out

- Every game builds its rounds while it is played, from a seed. `make(level, rng, pick)` picks the pieces, the layout and the counts, and `verify` proves the round can be solved.
- Free play mixes a fresh seed each time. A round that looks like one of the last twelve in that game is thrown away and drawn again.
- Difficulty moves in small waves inside the age band: easier first, a little harder in the middle, easy again to finish.
- `#/today` is seeded by the date, so one day gives everyone the same adventure. Tomorrow gives another. Nothing is lost by missing a day.
  Three stops make a chapter, and the next chapter opens at once, so the adventure has no last stop.
- The end of a trip always offers the next game. Nothing is locked and there is no "no more games" screen. After three trips a toddler is offered "Night night" first, with "Play some more" beside it.

## App shell
`index.html`, `js/main.js` (hash router), `js/trip.js` (endless rounds, builds ctx), `js/today.js` (the day's three stops),
`js/ages.js`, `js/views/{island,ages,places,garage,book,who,rest,grownups}.js`, `js/vehicle.js` (the child's ride),
`js/goal.js` (picture goals), `js/island-pieces.js`, `js/touch.js` (taps the browser drops: a resting palm, a smeared
finger), `css/base.css` (reset, shared classes, topbar, bubble), `css/garage.css`, `css/island.css`, `css/views.css`, `css/art.css`, `sw.js`, `manifest.webmanifest`.

## Landing: `js/views/island.js`, `css/island.css`
On the first visit Oona is asleep and the page asks one thing: "How old are you?" (`js/views/ages.js`, with the six age
groups in `js/ages.js`). One tap wakes her and opens the island. Nothing is saved before that tap, and nobody has to solve
anything to choose a player or an age. The sum for grown-ups guards only settings and deleting.

The island is the landing screen from then on, with four picture doors: Play (the next stop), Colour, the garage
(`#/garage`) and Real World Games (`../real-world-games/`, a separate site; it needs a connection). Oona's eye opens further as memory pieces come back. The three stops are shown small and in order. When a stop
ends, the island returns, Oona says what comes next, and the next stop opens by itself after a few seconds. After the
last stop nothing opens. The child's ride stands on a road in the scene, beside the pieces of games already played. For
ages 2 and 3, "All the places" and the Real World Games door wait behind a "Hold for more" button, and so does changing
the player.

`js/views/places.js` leaves out games marked for older children when a younger child is chosen. Ages 2 and 3 get a grid
of big pictures two across, cars first with Drive Home leading. Every age gets a tile for Real World Games, a separate site
published beside this one and reached by the relative address `../real-world-games/`; it needs a connection. From 4, each shelf is a land with a skyline strip and a signpost; family
`wild` (Creature friends) comes first until 8, when Puzzles leads and Oona's places come last. The suggested place shows once, on a
"Go here" card above the grid or the lands. Coming back from a game opened here returns to its tile, and the game's back
button says so.

## Rounds: `js/trip.js`
Rounds never run out and there is no results screen. The dots show the current set and start again when it is full. Play
stops only at the end of a story stop, or when the sitting is used up. A sitting is six games (`USUAL` in
`js/rest.js`) until a grown-up picks another length or no limit.

## Colouring: `coloring/`
Its own page with its own router (`coloring/js/app.js`) and the shared engine. `docs/COLORING-PROMPTS.md` holds the prompts for the pictures.
- Bands: `prefs.band` is A (2 to 3), B (4 to 6) or C (7 and up). `prefs.studio` is a grown-up's
  switch for a quiet screen; `prefs.kit` is what the page reads, and Studio always gives the full set.
- Tools: A has Fill, Crayon, Stamp and Eraser. B and C have Fill (flat or a pattern), a brush (crayon, marker, watercolour, pencil, spray
  or neon, three widths) that also holds the stamps, More brushes, Eraser and colour mixing. `stamps.js` draws each stamp; for A every
  tap of Stamp brings the next of `EASY`.
- Colour by number (`numbers.js`, `pixels.js`): 19 pixel pictures, each a grid of paint numbers. A picture's `back` is
  the paint for its blank squares, holes included, so only the outline cannot be coloured. A has the 8 easy ones, B and C all
  19. Pick a numbered pot and fill the matching spaces; there is a hint, zoom, and arrow keys with Enter. Page ids start
  `pixel-`, and the shelf is `numbers`, also a way in from the start screen. Unfinished work is kept as the list of filled cells.
- Kaleidoscope paper (`kaleido-<4|6|8|12>-<seed>`): blank paper where `Easel.turns` repeats every mark round the
  centre; reflect and guide lines are never saved. Its styles are in `kaleido.css`, loaded after `notebook.css`.
- Styles: `coloring.css`, then `now.css` (this time of year), `share.css`, `studio.css`, `numbers.css` and `notebook.css`, the squared
  school-notebook look, which is loaded last and has no motion.
- Time of year: `calendar.js` works out the season (flipped in the south, guessed from the time zone) and which festivals are close;
  `nearby` lists them. `season.js` holds the first seasonal, festival, animal and pattern pages; a page's `when` names its times of
  year. `catalog.js` puts those in season on the "right now" shelf and keeps the others off the daily and mixed picks. A theme's own
  shelf still has them all year.
- Page drawings by theme: `pages-autumn.js`, `pages-winter.js`, `pages-spring.js`, `pages-summer.js`, `pages-wonders.js`,
  `pages-cars.js`, `pages-garage.js` (made-up car badges and things around cars), `pages-bikes.js`, `pages-shapes.js` (pictures built from simple shapes)
  and the animals: `pages-farm.js`, `pages-safari.js`, `pages-woods.js`, `pages-ocean.js` and `pages-birds.js`. Birds have a shelf of their own.
- Car Makers, a shelf of real models (also on Cars and Vehicles): `pages-makers.js` lists one file
  per car in `makers/`, sharing `makers-kit.js`. Real model names and body shapes,
  never a maker's logo, badge or lettering.
- Christmas and New Year: `pages-festive.js`. The New Year number page carries its year in its id, so a saved one keeps its number.
- Build a car or bike (`build.js`, route `build/car` or `build/bike`, offered on the Cars, Bikes and Vehicles shelves):
  a body, a set of wheels and one extra. `pages-rig.js` draws it, and the choices are letters inside the page's id, so a
  built page is kept like any other. It starts from the child's ride when that is the same sort of vehicle.
- My Creature as a page (`made-pet<looks>-<a|b>-1`, offered on the start screen): `pages-pet.js` reads the drawing from
  `js/creature.js` and draws it again as closed outlines. The looks are letters in the page's id, so a painted page keeps
  its shape when the creature changes. `creatureArt`'s `page` option keeps
  its pieces from lying across each other. It is on no shelf. With no creature the card shows an egg and leads to My Creature.
- After Finished on a drawn page whose kind has `wheels` (built vehicles, most bike pages, some car pages), `drive.js` cuts the painted vehicle from the picture and drives it along a
  road, using the wheel layers named in the page's lines. Reduced motion gets a still version.
- Kinds with `moves` (fly, hop, swim, sway, float): `drive.js` cuts the creature by its `body` layer and moves it in one
  of five backdrops, also in My Pictures. Calm and reduced motion show it standing.
- Tiles show a page already coloured (`preview` in `parts.js`). Beside the paper a small coloured picture stays to copy from: B and C
  hold it to see the whole page coloured that way, A taps it and taps again. Blank, puzzle and photo pages have none.
- Drawn pages come from a seed: `pen.js` (the pen and paper size), `cuttings.js` (shared outlines), `food.js`, `plates.js`. Every shape is
  a closed outline, so a fill never leaks.
- Paint: `brushes.js` and `stamps.js` give sizes for a page 1200 wide and scale them to the real canvas. The canvas size is
  chosen when a page opens and does not change while it is open. `paint.js` keeps paint inside the part where the finger came down.
- Sharpness (`paint.js`): `paintWidth` follows the screen, up to 1600 or 2048 by device, 1100 on slower ones; a saved page keeps its
  width. `lineWidth` may be finer, up to 2048 or 3200, and slower devices keep the art's size. Drawn pages redraw their lines at that
  width; starter art is enlarged by `finer` in `catalog.js`, with `crisp` sharpening the edges. A finished picture is `KEPT` (2048)
  wide, 1200 on slower devices (`keptWidth`), and a print is `PRINTED` (3000).
- `view.js` is the closer look: numbers only. A pinch or a zoom never leaves a mark.
  Ages 4 and up get the zoom and move buttons; pinching is for 8 and up. On a narrow phone they take the row to themselves.
- `print.js` prints one sheet, and asks the grown-ups' sum first.
- Colour by sign (`signs.js`): a switch on drawn pages for bands B, C and Studio. Each part gets a sign, and a key pairs each sign
  with a suggested paint from `exampleColours`, near colours merged (8 for B, 12 for C). Signs are a DOM layer over the canvases, so
  they are never saved or printed. A part too narrow to hold its number has it close beside, with a line to the part
  (`layout` in `signs.js`). Where parts are too crowded for that, the drawing is left clear and their signs come on a closer
  look (zoom or Full page). A part that stays white has a tick instead. Any colour is fine: nothing is checked.
- Photo pages (`photo.js`): a photo becomes a line drawing on the device. `gallery.js` keeps it in the `photoPages` store (database
  version 3) under an id `photo-*`; `catalog.page()` reads it like any page. They have no example and no signs. Little ones need
  the grown-ups' sum to make one, and removing one always does. `sweepPhotos` at start drops pages of players who have gone.
- Draw your own page (`sketch.js` and `own.js`, route `sketch/draw-<seed>`, the "Draw a page" card on the start screen): a
  thick pen, then "Colour it" opens the same id as a page that starts on the bucket. The strokes are kept in `photoPages`
  and the parts are worked out from them at each open, with gaps in an outline closed first (`GAP` in `own.js`: an opening
  narrower than about 48 of the sheet's 1200 units holds the colour, a much wider one lets it through). Very small or
  narrow places join the colour next to them. Undo takes away one whole line while drawing and one fill while colouring.
  The page stays in My Pictures, painted or not, and prints uncoloured with "Lines only". "Draw more lines" is there while
  nothing is painted, including after undo has taken every mark back. It has no example and no signs. Ages 2-3 do not get it (no card, and the route is refused): a first
  scribble rarely makes a shape that can hold colour, so a child would meet a feature that seems not to work. Their blank
  page already lets them draw and colour freely.
- Keeping a picture (`share.js`): Save downloads a PNG named after the page, never after a player. Where the device can share files,
  Share is there too: a grown-up holds it for three seconds, then taps Send to open the device's share sheet.
- The start screen is `hello.js`. `studio.js` draws its scene, a page that colours itself in and that a finger can recolour.
- There is no 3D view: `models.js` and `turn.js` are gone.
- Nothing is scored, timed or corrected, and nothing is uploaded: a picture leaves the app only when someone saves, prints or shares it.

## Level and practice rules: `js/engine/keeper.js`
- `SPAN` gives each age the range its games start in. Ages 2 and 3, and games marked `free`, stay in that range.
- From age 4 a game climbs; `free` games do not. The reach (`reachOf`) is the highest level any round uses: the top of
  the age's range plus four (plus six for 11 and up), never past the game's `top` (10 when unset). So ages 4 to 5 reach
  level 7, 6 to 7 reach 9, and 8 and up reach 10. A game with `top: 16` (`crab`, `jam`, `road`) reaches 11 at ages 8 to
  10 and 16 from 11.
- A set begins at `baseOf`, at most two levels under the reach, and rises inside the set (`riseOf`). Each finished set
  begins the next one level higher. Only finishing counts: mistakes and hints are never written down, and a level never
  drops by itself. After a set the child picks "Keep going", "Easier ones" or another place.
- Practice items return after 1, 3, 7 and 16 days, counted as due 10 hours early so that "tomorrow" means next morning.

## The child's ride: `js/vehicle.js`
- A ride is plain data `{ kind, body, colour, wheels, flag }`. `cleanRide(raw)` rebuilds every field, so anything read from storage or a
  backup code is safe. The store keeps it per child: `store.profile.ride` always holds a full ride, `store.profile.chosen` says whether the
  child picked it, and `store.setRide(ride)` saves it.
- `rideArt(ride, { view: 'side' | 'top' })` returns an SVG group in a box of 100 by 60 (side, facing right, tyres on y = 60) or 60 by 90
  (top, facing up). `rideSvg` wraps it in its own `<svg>`. Each side wheel is a `.ride-wheel` group.
- It is built in `js/views/garage.js`, travels in the backup code, and is drawn on the island and the garage door.
- Games read it from `ctx.ride`. The ride never changes a puzzle: `make` and `verify` do not see it.
- Games read the child's first creature from `ctx.creature` (may be undefined). It never changes a puzzle: `make` and `verify` do not see it.
- Each new `#app > .view` fades in by opacity only (`--d-mid`; `--d-fast` when calm; none under reduced motion). No View Transitions.
- `.btn` and `.icon-btn` carry a 3px `--a-ink` border and a 4px lip; disabled and `aria-disabled` buttons are flat with a soft border.
  Family `wild` gets no shared backdrop.

## Creatures: `js/creature.js`
- Pure module. Exports `PARTS`, `COLOURS`, `COLOUR_WORDS`, `MOODS`, `newCreature`, `cleanCreature`, `creatureKey`, `creatureName`, `traits`,
  `stageFor`, `creatureArt(c, { mood, stage, live })` and `creatureSvg(c, opts)`.
- `profile.nest` holds up to 8 creatures, the first being the current friend, and is absent until the first hatch. `store.setNest(list)`
  saves it; `store.nestKeys()` returns the keys in use across all players. Route `#/nest` is `js/views/nest.js`.
- Little Worlds (`habitat`): build a home with six things and see which creatures move in. Night Choir (`choir`): creature singers, a
  pentatonic song toy with no goal. Who's Hiding? (`seek`): find one friend from clues.

## Goal card: `ctx.goal`
- `ctx.goal([svg, svg, ...])` shows what to do as one to four pictures, without words. Each is a whole `<svg>` or a name
  from `js/art.js`; `js/goal.js` draws the card, and tapping it says the goal again. Optional: call it as
  `ctx.goal?.(...)` during `mount`.
- For a toddler or level 0 the card shows one picture, the last one that is not a symbol. A game whose last picture is not the result
  passes only the result when `ctx.baby`.

## Island pieces: `js/island-pieces.js`
- `pieceFor(gameId)` returns `{ kind, slot, svg }`, the thing that game adds to the island. Every game has one.
- `built(state)` lists the ids of games played to the end at least once. Nothing is ever taken away.

## Publishing: `scripts/site.mjs`
Copies only the site's own files, and gives `sw.js` a hash for every file and a version made from their contents.
The worker stores everything the games need at install. Place pictures are stored once seen.
The release version lives in `package.json` and is repeated in the `version` meta tag of both pages, the first line of `sw.js` and the
end of the grown-ups page. Do not change it by hand: a test compares them all.

After each deploy passes its live check, release-please keeps one release pull request open. It works out the next version from
the commit titles (`fix:` a patch, `feat:` a minor version), updates every copy of the number and writes `CHANGELOG.md`.
Merging that pull request tags the version and publishes the GitHub Release.
The release is titled with the version and the first change in its notes, so write commit titles that read well there.

After a release, run `node scripts/play-live.mjs` from the released code. It opens every game and two colouring screens on the
live site at phone and laptop size, and names any that do not start, scroll or report an error. It needs `agent-browser`.
The `RELEASE_TOKEN` repository secret opens it, so that its checks run. If that secret is missing, close and reopen the pull request to start them.
