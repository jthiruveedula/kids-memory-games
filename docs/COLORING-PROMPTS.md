# Colouring page prompts

How new colouring pages are asked for, checked and added. The game already draws endless pages of its own; these prompts add hand-drawn favourites to the shelf.

## The loop

1. Prompts are written in batches of five at most. A batch is one set or one gap-fix, and never mixes tiers.
2. The image generator uses each prompt exactly as written: style block, tier line, subject line, likeness line. Nothing is added.
3. Every image is checked against the twelve points below. Any fail means it is rejected before delivery.
4. The images are delivered into the project under the names below.
5. Each image is reviewed as SATISFIED or NOT SATISFIED. A NOT SATISFIED names the region and the exact change: "close the gap in Giraffe's front-leg outline, top junction", never "fix lines". Three rounds at most per image per version; then keep the best one and report what is still open.
6. Every SATISFIED page goes through the mask pass before it enters the manifest.

## Shared style block

Goes first in every prompt, word for word.

```text
Children's colouring page, black line art on pure white background, thick clean uniform outlines, bold closed shapes, large simple fillable regions, no shading, no grey, no gradients, no colour, no text, no letters, no numbers, no logos, no watermark, cute friendly rounded forms, no scary elements, no small detail, subject centred and filling most of the frame, white background with no background elements unless specified in this prompt.
```

## Tiers

| | Tier 1 (2–3 years) | Tier 2 (3–4) | Tier 3 (4–6) |
|---|---|---|---|
| Regions | 5–10 (hero 4–6) | 13–24 | 25–45 |
| Smallest region | at least 12% of canvas width | at least 7% | at least 4%; no more than 20% of regions at the minimum |
| Outline at 2048px | 10–14px, uniform pure black | 8–11px | 6–9px (interior at least 5px) |
| Composition | 1 subject, centred, 70–85% of the frame; no interior pattern except 1 signature feature | subject and 1 companion or prop; 1 simple pattern | subject and scene; patterns allowed |
| Background | none (white or 1 ground line) | up to 3 elements, each a big closed region | up to 8, all meeting the minimum size |
| Overlap | none | slight, all closed | allowed; no slivers |
| Faces | 2 eyes and a smile, dots and curves, not fillable | nose and ears as regions | optional cheek circles |

## Likeness lines

Used word for word whenever the character appears.

- `Pip the little car: small rounded car, friendly face in the windshield with two dot eyes and a smile, a single leaf as a rear spoiler, round doors with large polka-dot circles, front-left wheel with a star hub, front-right wheel with a heart hub, headlights shaped like sunflowers with petal rings`
- `Lion cub: young lion with a big round scalloped mane framing a round face, small round ears peeking from the mane, dot eyes, small smile, chubby body, one paw raised`
- `Elephant: chubby young elephant, very large round ears, trunk curled upward in a happy curve, dot eyes, short legs, tiny tail`
- `Owl: plump round owl, huge round eyes with dot pupils, small triangle beak, oval belly patch, short wing tips at sides, two small ear tufts`
- `Giraffe: young giraffe with a long neck, two small ossicones with round tips, large simple oval spots as separate closed regions, dot eyes, gentle smile`
- `Turtle: round turtle, dome shell divided into 5 large simple plate regions, small smiling head, four short flippers/feet`
- `Oona the whale: large gentle whale, rounded body, wide tail fluke, kind single visible eye with a smile curve, water spout of three drops above her head, storyteller calm expression`

Colours never appear in a line-art prompt. They belong in separate coloured pictures labelled REFERENCE ONLY, kept in `assets/reference/` and never served as a page.

## The twelve checks

Any fail rejects the image.

1. Pure white background and pure black lines; no grey, shading or colour.
2. No text at all: letters, numbers, signs, plates, watermarks.
3. All regions closed. Trace each one and test every junction as if filling it.
4. Region count inside the tier's range. Count and record the real number.
5. Smallest region meets the tier's minimum. Eyelashes, teeth or fingernails fail.
6. Outline weight uniform and in range; no sketchy or double lines.
7. Likeness: every signature feature present. For Pip: both hub shapes, the leaf spoiler and both sunflower headlights.
8. The face is friendly, and its features are lines and dots, not tiny regions to fill.
9. Background elements within the tier's limit.
10. Nothing scary, sharp, sad or broken, and nothing that needs one particular colour to be understood.
11. No licensed or recognisable third-party character, vehicle or logo.
12. Subject centred, uncropped and filling the tier's share of the frame.

SATISFIED needs all of these:

- twelve out of twelve above
- likeness matches the approved master at a glance
- region count recorded and inside the tier
- a two-year-old could tap every region without hitting a neighbour
- the Purple Test: filled entirely in one flat purple, the page still reads clearly and cheerfully

## Names, folders and versions

- `color-<slug>.webp`: the twelve starters. Keep them, never rename them.
- `color-<slug>-t1.webp` (`-t2`, `-t3`): new pages.
- `color-<slug>-t1-v2.webp`: a regenerated page. Never overwrite the earlier one.
- `model-<slug>-t1.glb`: reserved for 3D.
- Slugs are lowercase with hyphens, character or object first, with no age, festival year or number.
- `coloring/pages/<page-id>/` holds the line art, mask, facts and thumbnail. `coloring/pages/manifest.json` is generated; do not edit it by hand.
- Rejected images stay in `_rejects/` for one release, outside the published site, then go.

## Adding a page

1. Put the SATISFIED image in a folder with the other originals.
2. Add its entry to `coloring/pages/pages.json`: `id, file, title, say, set, tier, alt, teaches, promptId, status`.
3. Run `node scripts/coloring-pages.mjs <folder with the originals> [folder for check pictures]`. It needs ImageMagick.
4. Look at the check pictures: every region should be one flat colour with no leaks.
5. Run `npm test`. It checks that each mask matches its facts and that taps land where they should.
6. Update the table below with the counted regions.

## Pages in the game

The starters were made before these tiers existed. They were accepted as they are, and several have more regions than their tier asks for; the first stage of painting keeps every stroke inside one part, so they stay easy to use.

| Prompt | Page | Set | Tier | Regions | Teaches | Version | Status | Festival | Size | Pack |
|---|---|---|---|---|---|---|---|---|---|---|
| CP-001 | Lion (`lion`) | cast | 1 | 23 | big shapes, animals | 1 | satisfied | — | 1600×1200 | 1 |
| CP-002 | Elephant (`elephant`) | cast | 1 | 29 | big shapes, animals | 1 | satisfied | — | 1600×1200 | 1 |
| CP-003 | Oona the Whale (`oona`) | sea | 1 | 11 | big shapes, sea | 1 | satisfied | — | 1600×1200 | 1 |
| CP-004 | Car (`car`) | vehicles | 1 | 22 | vehicles | 1 | satisfied | — | 1600×1200 | 1 |
| CP-005 | Fire Truck (`firetruck`) | vehicles | 1 | 52 | vehicles, helpers | 1 | satisfied | — | 1600×1200 | 1 |
| CP-006 | Ambulance (`ambulance`) | vehicles | 1 | 18 | vehicles, helpers | 1 | satisfied | — | 1600×1200 | 1 |
| CP-007 | Police Car (`police`) | vehicles | 1 | 20 | vehicles, helpers | 1 | satisfied | — | 1600×1200 | 1 |
| CP-008 | Bus (`bus`) | vehicles | 2 | 32 | vehicles | 1 | satisfied | — | 1600×1200 | 1 |
| CP-009 | Shape Friends (`shapes-friends`) | shapes | 1 | 7 | circle, square, triangle, rectangle, star, heart, oval | 1 | satisfied | — | 1600×1200 | 1 |
| CP-010 | Shape House (`shape-house`) | shapes | 1 | 18 | triangle, square, circle | 1 | satisfied | — | 1600×1200 | 1 |
| CP-011 | Shape Rocket (`shape-rocket`) | shapes | 2 | 18 | star, circle, triangle | 1 | satisfied | — | 1600×1200 | 1 |
| CP-012 | Shape Train (`shape-train`) | shapes | 2 | 59 | circle, square, star | 1 | satisfied | — | 1600×1200 | 1 |

Alternative texts and twin-tier links are in the manifest.

## Batches

### Batch 1: tier 1, ready to generate

#### CP-013 · Giraffe Portrait

File `color-giraffe-portrait-t1.webp` · set cast · tier 1 · teaches ovals, animals · status draft

```text
Children's colouring page, black line art on pure white background, thick clean uniform outlines, bold closed shapes, large simple fillable regions, no shading, no grey, no gradients, no colour, no text, no letters, no numbers, no logos, no watermark, cute friendly rounded forms, no scary elements, no small detail, subject centred and filling most of the frame, white background with no background elements unless specified in this prompt.
Tier 1: outline 12px equivalent, 5–12 large regions only.
One giraffe shown from the chest up, facing forward, centred, with four large oval spots on the neck.
Giraffe: young giraffe with a long neck, two small ossicones with round tips, large simple oval spots as separate closed regions, dot eyes, gentle smile.
```

#### CP-014 · Turtle Portrait

File `color-turtle-portrait-t1.webp` · set cast · tier 1 · teaches big shapes, animals · status draft

```text
Children's colouring page, black line art on pure white background, thick clean uniform outlines, bold closed shapes, large simple fillable regions, no shading, no grey, no gradients, no colour, no text, no letters, no numbers, no logos, no watermark, cute friendly rounded forms, no scary elements, no small detail, subject centred and filling most of the frame, white background with no background elements unless specified in this prompt.
Tier 1: outline 12px equivalent, 5–12 large regions only.
One turtle seen from the side, standing still, centred, on a single ground line.
Turtle: round turtle, dome shell divided into 5 large simple plate regions, small smiling head, four short flippers/feet.
```

#### CP-015 · Owl Portrait

File `color-owl-portrait-t1.webp` · set cast · tier 1 · teaches circles, animals · status draft

```text
Children's colouring page, black line art on pure white background, thick clean uniform outlines, bold closed shapes, large simple fillable regions, no shading, no grey, no gradients, no colour, no text, no letters, no numbers, no logos, no watermark, cute friendly rounded forms, no scary elements, no small detail, subject centred and filling most of the frame, white background with no background elements unless specified in this prompt.
Tier 1: outline 12px equivalent, 5–12 large regions only.
One owl facing forward, wings resting at its sides, centred.
Owl: plump round owl, huge round eyes with dot pupils, small triangle beak, oval belly patch, short wing tips at sides, two small ear tufts.
```

#### CP-016 · Big Sunflower

File `color-sunflower-big-t1.webp` · set nature · tier 1 · teaches circles, flowers · status draft

```text
Children's colouring page, black line art on pure white background, thick clean uniform outlines, bold closed shapes, large simple fillable regions, no shading, no grey, no gradients, no colour, no text, no letters, no numbers, no logos, no watermark, cute friendly rounded forms, no scary elements, no small detail, subject centred and filling most of the frame, white background with no background elements unless specified in this prompt.
Tier 1: outline 12px equivalent, 5–12 large regions only.
One big sunflower facing forward with eight wide rounded petals around one large plain round centre, a thick short stem and one broad leaf.
```

#### CP-017 · Diya Row

File `color-diya-row-t1.webp` · set festivals · tier 1 · teaches counting to three · festival window: Diwali · status draft

```text
Children's colouring page, black line art on pure white background, thick clean uniform outlines, bold closed shapes, large simple fillable regions, no shading, no grey, no gradients, no colour, no text, no letters, no numbers, no logos, no watermark, cute friendly rounded forms, no scary elements, no small detail, subject centred and filling most of the frame, white background with no background elements unless specified in this prompt.
Tier 1: outline 12px equivalent, 5–12 large regions only.
Three large simple clay oil lamps in a row, each a plain rounded bowl with one big teardrop flame above it, standing on a single ground line, not touching each other.
```

### Batch 2: tier 1, after batch 1 is SATISFIED

Seashells and Starfish · My House · Bedtime Moon and Stars · Christmas Tree · Shape Garden

### Batch 3: tier 3, after batch 2 is SATISFIED

Pip Detailed · Oona Detailed · Rangoli Mandala

### On its own: tier 1, for Halloween

Friendly Pumpkin
