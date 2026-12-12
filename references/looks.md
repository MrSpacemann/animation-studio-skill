# Looks beyond the kits

Use this when no kit fits. Source: `research/2026-12-02-D-styles-and-slop.md` (ranked by the researcher's synthesis
of sourced inputs, 2 Dec 2026; no source ranks looks) and `research/2026-12-02-C-outcome-survey.md`.

## What the "not slop" looks have in common

1. **A hard, countable constraint** (2 colours; 270×480; 12 drawings a second; 3 tone bands; a fixed grid).
2. **A maker's hand or real material** (line boil, grain, real documents, real data, real screens).
3. **Deliberate rule-breaking, on purpose and named** (Shovel Knight publishes which NES rules it broke).
4. For an explainer or a product film: **the look can carry real content** — a real screen, a real mechanism, a
   real dataset. That is why a real-interface film or an exploded view beats a prettier look that only decorates.

And the warning: **any remedy becomes the next default.** Warm paper with drawings that draw themselves, a dark ground
with one hot accent, big words one at a time with slow pushes, three features as animated UI cards, low-poly shards
flying into a logo, Geometric "Bauhaus" shapes snapping to a grid: these are already what code-made films default to
(revid.ai's wall of popular Claude-made videos, Sep 2026, a vendor source). Choosing one is allowed; choosing it
without real content to carry is the new generic.

## Colour by place (films that move between places)

A film that visits several places gives each one its own palette and keeps it every time the film returns there, so
the viewer knows where they are from colour alone (ZelvaStudio's desert mine: red outside, navy underground, teal
underwater; `research/2026-12-12-zelvastyle.md`). The palette follows the feeling: cool for underground,
underwater or night; red and orange for danger and fire; gold for relief and safety. Faces stay the warmest thing
in every palette. Write it in `look.md` ("Colour by place"), list every place's colours in
`defineFilm({ palette })`, and call the main place's ground `ground` in the palette and list the other places' grounds in
`defineFilm({ background: [...] })`, or `check.mjs` counts them as drawing and fails every caption over it (`references/render.md`).
A place's ground is never used for drawing (the fire in the mine gets its own red, not the red ground outside), or the
check counts that drawing as empty ground. A cool place keeps its contrast and a warm accent; the film as a whole never
sits in one cold hue (`references/owner-taste.md`). A film in one place, or a launch film on one ground, skips this.

## Ranked for short explainers and product trailers

| # | Look | Constraint recipe | Code | Caution |
|---|---|---|---|---|
| 1 | Real-interface product film | the product's own screens, real data, a cursor that does real things | HTML as is; screen recordings | "UI cards" floating in space is the default version |
| 2 | Exploded view / cutaway / blueprint | real geometry; parts separate along their assembly axis; 1–2 px line art or flat-shaded parts; labels with leader lines | three.js (medium), SVG stroke-drawing (low) | needs the real parts, not a vague box |
| 3 | Paper, pencil and annotation | paper texture, pencil or marker stroke reveals, line boil at 8–12 fps, real documents marked up | SVG/canvas (low–medium) | already a Claude default unless grounded in real documents |
| 4 | Mechanism explainer (3Blue1Brown tradition) | one diagram that transforms continuously; colour = meaning | canvas/SVG/three.js | Manim's own defaults (#333 ground, its blue and yellow) are a look of their own |
| 5 | Animated data | the data is the content; transitions that keep object identity (Heer & Robertson) | D3/SVG (low) | chart junk; animating without a question |
| 6 | Generative motion identity | a rule system (grid, rhythm, type) driven by parameters | code-native | weak at explaining; best for openers and end cards |
| 7 | Halftone / risograph / overprint | 2–3 spot inks, misregistration of 1–3 px, halftone screens at 15/75/0/45° | a post-pass (`references/threejs-craft.md` §5) | "the aesthetic becomes a proxy for the labour" |
| 8 | 3D toy / soft plastic | matcap or soft studio light, rounded forms, on twos or threes, no motion blur (the LEGO Movie recipe) | three.js (medium) | the toon kit is close |
| 9 | Limited animation, mid-century | held poses (`onTwos`, CSS `steps()`), flat colour, strong staging | SVG/canvas | no recent professional revival found |
| 10 | Isometric | orthographic camera at the true isometric angle, a fixed tile grid | three.js ortho (low) | reads as stock explainer without detail |
| 11 | CRT / retro terminal | phosphor green 525 nm or amber 602 nm, scanlines, bloom only on the glyphs | canvas/shader | fits developer tools only; restraint |
| 12 | 1-bit ordered dither | 2 colours, Bayer 4×4/8×8, fixed internal size | shader/canvas (the pixel kit's `dither`) | legibility; may be the next WebGL default |
| 13 | Swiss grid type | a visible grid, 1–2 grotesk weights, flush-left | CSS grid | "broadsheet, hairlines, zero radius" is a 2026 AI cluster |

**Lower fit or avoid:** collage and photo parallax (needs real archive photos and their rights); tilt-shift
diorama, glitch, synthwave, Y2K chrome, liquid glass (one stock pass each: named clichés); voxel (a recurring Claude
subject already); clay, rotoscope, real stop motion (rest on a hand or a crew: never fake them with a filter);
Corporate Memphis (the anti-reference).
