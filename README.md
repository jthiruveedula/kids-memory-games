# The Whale Who Forgot

Eight memory and puzzle games and fifteen little machines (cars, first maths, early physics and paint mixing) for children aged about 2 and up, held together by one picture-book story. Rounds are made as you play, and the adventure never runs out: three stops, then a new chapter. Every finished round adds a shell to a collection that only grows.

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

The first visit asks one question, how old the child is, and one tap answers it. After that the island is the first screen. It shows today's story as three stops and leads from one to the next. Rounds go on for as
long as a child wants, with no results screen in between. Games for ages 4 and up stay hidden from younger children.

There are no adverts, accounts, tracking, countdowns or ways to lose. Each sitting
is six games and then goodnight, unless a grown-up picks another length or no limit.

## Colouring

A [colouring section](https://jthiruveedula.github.io/kids-memory-games/coloring/) sits beside the games: pages to fill and
paint (animals, birds, cars, shapes, seasons and festivals among them) and colour by number. Sound starts off. A finished
picture can be saved as a file, or shared from the device after a grown-up's press and hold. Nothing is uploaded.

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
- **Storage** (`js/engine/store.js`): several children can share a device. A backup code moves progress to another one.
- **Clean-up** (`js/engine/scope.js`): each screen owns its timers, listeners and animations, and releases them all when
  it closes.
- **Offline** (`sw.js`): after the first visit the games work without a connection. Place pictures are kept once seen,
  and the grown-ups' page says so if a device could not save them.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the full contract between the parts, and [SECURITY.md](SECURITY.md)
covers privacy and security.
