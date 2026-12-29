# Slop tells: the defaults that make a code-made film look generated

Why they happen: a model falls back on the most common choice wherever nobody decided anything ("distributional
convergence", Anthropic, 12 Nov 2025; "regression to the mean", Wikipedia: Signs of AI writing). A ban list alone does
not fix it: the default just moves (Anthropic's own skill later had to ban its replacement font, Space Grotesk, and its
own terracotta accent). The fix is a decision from the subject's own world, checked against the generic version
(`generic.md`). Use this list to check frames, not as the design.

Sources: `research/2026-12-02-D-styles-and-slop.md`, `research/2026-12-02-slop-tells-web-type-copy-sound.md`, `research/2026-12-02-A-skills-survey-summary.md`,
`research/2026-12-02-C-outcome-survey.md`, `references/owner-taste.md`, and the unguided baseline film below.

## Seen in this skill's own tests

| Film | What it did | Measured |
|---|---|---|
| The owner's rejected example trailer (30 Nov 2026) | dark navy globe, cyan glowing arcs, bloom, particles, centred white captions | dark-and-cold share 92 %, contrast 28, warmth −22, still 45 % |
| An unguided Opus 5.5 agent, "make a lighthouse explainer" (2 Dec 2026) | "nocturne nautical": navy sky #02050C→#21406E, glowing beams with bloom, a lens diagram as a glowing blob, the ship as a dot with pulse rings, Fraunces with one gold italic word, an em dash in a caption, captions over the lighthouse | dark-and-cold share 74 % |
| An unguided Opus 5.5 agent, "a teaser for Tidepool, a wallet for your AI agent" (2 Dec 2026) | a moonlit tide pool: sea-black #030A0D–#0A1E24, glowing teal caustics, a ✨ sparkle as "the AI", gold coins, Inter Tight + one Fraunces italic payoff line, one composition held for 10 s, captions over the pool | dark-and-cold share 79 % (dark-navy only: 7 %) |

All three chose a dark cold night and made light glow: the default for anything "tech", "AI" or "at night". None used
a reference, and none had its stills looked at by fresh eyes before animating. The third film shows why a ban on one
colour fails: told nothing, it moved from navy to teal, and only a measure of the property (dark and cold) catches both.

## The tells

**Look**
- The dark cold "tech" void: near-black navy or teal covering most of the frame (`compare.mjs` flags a
  dark-and-cold share over 50 %). Its lineage: Stripe's 2020 globe → GitHub's 2020 globe → drop-in components (cobe, Magic UI, Aceternity).
- Glow as filler: bloom with a low threshold, neon lines, lens flares, light leaks, "energy" particles.
- The "premium pastiche": near-black + glow + one italic serif word in an accent colour (motionmaxxing's name).
- Purple-to-blue gradients; glassmorphism cards; gradient blobs; the dark "Linear look" (dark, blurred gradients,
  glowing artefacts); the ✨ sparkle as the symbol for "AI" (NN/g found nobody reads it as AI).
- Abstract stand-ins for things: a dot with rings for a ship, a glowing orb for an AI, arcs for "data", a network of
  nodes for "connection". If it has a real shape, draw the real shape.
- Empty frames: one small subject in a big dark field; no place, no detail; type filling an empty frame.
- Light with no visible source: a glow from nowhere. Light comes from something in the scene (the sun, a lamp, a
  screen).
- Trend looks that date at once: glitch, synthwave, Y2K chrome, liquid glass, tilt-shift, Corporate Memphis.
- A cold monochrome (everything tinted one blue or teal) and murky low contrast (`compare.mjs` contrast and warmth).
- The over-correction: cream paper #F4F1EA + terracotta #D97757 + a serif (Anthropic's own look, now a tell), a giant
  cropped word in every film.
- The next defaults, found by this skill's own critic on a film that followed the skill (2 Dec 2026): the "vintage
  map" kit (grain paper, tan land, an even pale-blue coastal band, a double-ruled title box, darkened corners); a flat
  explainer hand with a pencil; a yellow highlighter box on the key word revealed by a marker wipe; the stock flat-vector
  lighthouse at sunset with a clip-art ray burst; Ken Burns pushes and fly-overs between labelled places. A look built
  from a real craft tradition still slides into its template version unless the detail is real and dense.

**Type and words**
- Inter, Roboto, Open Sans, Lato, Arial, system fonts; the "replacement" fonts once overused (Space Grotesk).
- Timid hierarchy (400 vs 600, 1.5× size steps); one word in italic or colour as a headline trick. (Not the same as
  this skill's accent word, which names the thing on screen drawn in that same colour, as Belltake's red "truck" is the
  red truck: a coloured word with no matching thing on screen is the trick.)
- Generated copy: "Not just X, but Y"; rule-of-three lists; "unlock / empower / seamless / transform /
  revolutionary"; em-dash asides; the generic phrase where a specific fact belongs (regression to the mean).
- Text over the subject; text across the top of the frame; captions too long to read twice; a disclaimer banner.

**Motion**
- Too smooth and too clean: no grain, no texture, no line boil, everything at 60 fps glide. Choose a texture and a
  drawing rate (BUCK's practice, via D).
- Floaty, weightless motion: nothing lands, nothing has contact or weight.
- An aimless slow push-in on every shot; a camera that moves because it can.
- Cuts on a fixed clock (every 2 s) instead of on action and meaning (Walter Murch).
- Everything fades and slides up; every element on the same `power2Out` 0.5 s; everything moving at once.
- Floating, bobbing, breathing loops on text and cards; idle particles drifting.
- A camera that orbits a hero object instead of going somewhere; constant slow zoom on everything.
- A whoosh on every cut; a beat hit on every cut.
- Montages of short shots that hide that nothing happens.

**Story**
- No question, no answer: a list of claims over pretty pictures.
- Decoration not tied to anything real ("proof of life", GitHub 2020: their arcs were real pull requests; ours were
  nothing).
- A logo or title card first; the subject appears late.
- An ending that fades out instead of landing.

**Sound**
- "Corporate uplifting" stock music (ukulele, claps, bright piano); AI-generated music (not used today; `references/upgrades.md`).
- A flat text-to-speech voice with no pauses (when a voice is used).

## What to do instead (the positive version)

- Choose a craft tradition with a name and write its numbers (`look.md`); take palette, type and props from the
  subject's world (its materials, places, people, documents).
- Light the subject so it separates from its ground; give the frame a place and real objects.
- One accent colour, meaning one thing.
- One sentence, one picture; a question, its answer, a callback.
- Stills first, judged beside the reference frames by fresh eyes (`references/critic.md`).
- After every film, add every default it still used to that film's `NOTES.md` and, if it repeats, to this file.
