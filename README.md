# The Whale Who Forgot

Eight memory and puzzle games and thirty-one little machines (cars, car and bike racing, patterns, sorting, first maths, early physics and paint mixing) for children aged about 2 and up, held together by one picture-book story, with a colouring studio of more than 300 pages next door. Rounds are made as you play, and the adventure never runs out: three stops, then a new chapter. Every finished round adds a shell to a collection that only grows.

**Play: https://jthiruveedula.github.io/kids-memory-games/**

An island grew on the back of an old whale called Oona, and she is losing her memories. Every place on the island is a
different game. Finishing one brings back a piece of a memory, and all of them together finish her book.

| Place | What the child does | What it practises |
| --- | --- | --- |
| Shells | Finds matching pairs | Visual memory |
| Frogs | Repeats a growing song | Sequence memory, listening |
| Fireflies | Remembers a lit path | Spatial memory |
| Magpie | Spots what was taken | Attention to detail |
| Bridge | Joins numbers to make a total | Number bonds |
| Crab | Plans steps, then runs them | First coding, planning ahead |
| Bottles | Builds words from letters | Spelling |
| Moth | Completes the other wing | Symmetry |

The little machines sit beside the story, in four groups. A few of them:

| Machine | What the child does | What it practises |
| --- | --- | --- |
| Drive Home | Steers their own car or bike along a road to the garage | Steering, then planning a route |
| Out You Go! | Clears a way out of a full car park | Planning ahead |
| The Road Home | Turns road pieces until they join | Spatial thinking |
| Town Drive | Drives the child's own car round a 3D town | Steering, road rules, map reading |
| Parking School | Creeps the child's own car into a bay: forward, backing in, slanted and by the kerb | Judging space, turning, reversing |
| Car Workshop | Raise the car, swap a wheel, top up fluids and find the fault | Order of work, part names, reasoning from clues |
| Building Site | Works a digger, a tipper truck and a crane on a 3D site | Cause and effect, shape matching, order of jobs, planning |
| The Car Parade | Works out which car comes next | Patterns |
| Tidy Garage | Sorts cars by a rule | Sorting, changing a rule |
| Fix It With Shapes | Fills a picture with shapes | Geometry |
| Starlight Mirrors | Turns mirrors so starlight wakes every star | Predicting, angles of light, mixing colours |

Creature friends are a fifth group, with made-up animals:

| Game | What the child does | What it practises |
| --- | --- | --- |
| Who's Hiding? | Finds the friend the clues describe | Careful looking, ruling out |
| Night Choir | Lines up singers to make a tune | Listening, high and low |
| Little Worlds | Builds a home and sees who moves in | Planning |
| Glow Beetles | Lights every patch with one beetle each | Logic |
| Field Lab | Sorts made-up creatures by what they share and builds their family tree | Classifying, yes-or-no keys, reasoning from evidence |

- **My Creature**: hatch a made-up friend, change its parts and watch it grow with your shells.

The first visit asks one question, how old the child is, and one tap answers it. After that the island is the first
screen, with four doors: Play, Colour, the garage and Real World Games
(a sister site; under four it waits behind the "Hold for more" button). Today's story is three stops that lead from one to the next.

- **Their own ride**: in the garage a child picks a car or a bike, its shape, colour, wheels and flag. It waits on the
  island and turns up in Drive Home, both races and some of the other car games.
- **A growing island**: each game played through to the end of a set adds its own small thing to the island. Nothing is
  ever taken away.
- **Picture goals**: some games also show what to do as a few small pictures under the words. Tap them to hear it again.
- **Harder rounds**: from age 4, each finished set starts the next a level higher, up to a limit set by age. "Easier
  ones" steps back down. Out You Go!, The Road Home and the crab game go furthest, to level 16 for ages 11 and up.

There are no adverts, accounts, tracking, countdowns or ways to lose. Each sitting
is six games and then goodnight, unless a grown-up picks another length or no limit. Sound and voice start off, and the
speaker button turns them on.

## Colouring

The [colouring studio](https://jthiruveedula.github.io/kids-memory-games/coloring/) opens on a page for today and has more
than 300 others. The child's age decides which pages are offered.

- **Shelves**: animals, birds, cars, car makers (26 real models, each in its own scene), bikes, vehicles, shapes, food, nature, seasons, festivals, patterns, world wonders, puzzles
  and colour by number. The seasons and festivals on show follow the calendar.
- **Kaleidoscope paper**: draw once and watch it repeat round the middle.
- **Build a car or bike**: pick a shape, the wheels and one extra, then colour what you made.
- **Drive it**: finish a vehicle you built, or one of many car and bike pages, and it drives along a road in the colours
  you gave it.
- **It wakes up**: finish a creature and your own painting flies, hops, swims or sways.
- **My Creature to colour**: the friend you made, drawn as a page.
- **Draw a page** (from age 4): draw your own outlines, then colour them in.
- **Colour by sign** (from age 4): a number on each part suggests a paint. Any colour is still fine.
- **Painting tools**: crayon, marker, watercolour, pencil, spray, neon and eraser in three sizes, a fill bucket, patterns,
  stamps, mirror painting, and mixing two colours to make a new one. Every step can be undone, and a press and hold shows
  the page already coloured, for ideas.
- **Colour by number**: pick a number and fill its squares. The page can zoom, fill the screen and point out a space
  still to do. Half-finished pictures are kept.
- **A page from a photo**: a grown-up can turn a photo into a page to colour. This happens on the device, and only the
  lines are kept.
- **Finished pictures** go in the child's gallery. They can be saved as a file, or shared after a grown-up's press and
  hold. Nothing is uploaded.

## Run it

There is nothing to install or build.

```bash
npm start
```

Then open http://localhost:4173. Run the tests with `npm test` (Node 24 or newer).

## How it works

GitHub Pages only serves files, so there is no server. The part that would normally be a back end runs in the browser:

- **Journal** (`js/engine/keeper.js`): play is saved as small events, and progress is worked out from them. Old events
  are folded into a snapshot, so storage stays small and nothing is forgotten.
- **Difficulty**: the child's age decides the range of rounds. Every kind of puzzle in that range keeps coming round, and
  how well a child does never raises or lowers it.
- **Spaced practice**: words and number facts return after 1, 3, 7 and 16 days. Places on the map turn misty when it
  is a good time to revisit them.
- **Storage** (`js/engine/store.js`): several children can share a device. A backup code moves progress to another one. Coloured
  pictures stay on the device they were made on and are not part of the code.
- **Clean-up** (`js/engine/scope.js`): each screen owns its timers, listeners and animations, and releases them all when
  it closes.
- **Offline** (`sw.js`): after the first visit the games work without a connection. Place pictures are kept once seen,
  and the grown-ups' page says so if a device could not save them.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the full contract between the parts, and [SECURITY.md](.github/SECURITY.md)
covers privacy and security.
