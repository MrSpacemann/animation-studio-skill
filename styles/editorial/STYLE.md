# Editorial explainer

The look of a newspaper's animated explainer: flat illustration with a two-tone light/shadow, thin diagram lines,
a few warm neutrals plus ONE accent colour, a book serif for captions, year chips, maps,
paper grain. Calm, credible, specific.

**Reference:** [Belltake "Radar misses them. A phone on a pole hears them."](https://www.instagram.com/p/DfhNx3Lh0GP/)
(84 s, Ukraine's acoustic drone sensors). Study pack: `~/animation-films/reference/instagram/packs/DfhNx3Lh0GP/`.
Measured: brightness 48, contrast 33, saturation 3 (almost no colour except the accent), warmth +2.5. Kit:
`/lib/styles/editorial.js`. Demo: `styles/editorial/demo/` (why ships have a bulb under the bow, 11 s).

**Fits:** a true story told with facts, a "how does X actually work", anything where trust matters more than fun.
**Does not fit:** jokes, characters with big emotions, kids.

## The numbers

| Thing | Value |
|---|---|
| Palette | 3–4 neutrals (ground, shade, mid, light) + paper + ink + ONE accent, from the subject's own world. `PALETTES.night` and `.day` are the demo's: `.day` (newsprint cream, vermilion, a serif) is close to a listed tell (`references/slop-tells.md`: cream + terracotta + serif), so never use it as is |
| Accent rule | the accent marks the key word of the caption AND the thing it names on screen, nothing else |
| Shapes | flat fills, each with one lighter side (light) and one darker side (shadow); no gradients except sky |
| Lines | 2–3 px diagram lines at 1080 wide; dashed for invisible things (sound, a path, a second wave) |
| Type | captions: Newsreader 600, 3 % of the frame height, 1–2 lines, key word in accent; tags: IBM Plex Mono caps |
| Texture | paper grain at 0.5 boiling at 8 fps (`grain(t)`), a light vignette on dark palettes |
| Camera | a move only when it reveals, follows or compares (`camera()`); at most one per sentence; cuts on sentence ends |
| Layout (9:16) | the action in the top half (15–50 % of the height), the caption centred at 60–64 %, never over the action |

## Story devices that suit it (from the reference)

- Open on a mystery the first line asks ("So how did this truck know to be here?"); answer it; ask why the obvious
  answer fails ("Why not radar?"); tell the origin; show how it works step by step; repeat the opening line as the
  payoff; give real numbers; end on a line that echoes the title.
- No source tags and no citations, on screen or in the post: never spend time or attention on sources (owner, Dec
  2026). A film told as true uses real numbers and quotes; a fictional story can make up anything.
- "NOT TO SCALE" and similar honest labels when a diagram cheats.
- Year chips to move through time.

## Mistakes specific to this look

- More than one accent colour, or the accent used for decoration.
- Captions over the subject; captions as the only content (a slideshow of text on a dark ground).
- A frame that is mostly empty dark ground (the demo is at the edge of this; a real film adds a place: a workbench,
  a road, a map, hands).
- Low separation: a dark subject on a dark ground. Keep the subject at least two palette steps from its background.
- Source tags or citations on screen: they clutter the frame and take the caption's space.

## Checking it

Run `scripts/compare.mjs` against the Belltake pack: saturation should stay low (under ~10) unless the palette says
otherwise; count the frames where the accent appears without a caption word naming it.
