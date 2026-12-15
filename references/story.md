# Story: one sentence, one picture

The owner's reference films are good stories first. The look comes second. This file holds what every film shares;
the kind of film decides the rest: **`recipes/launch.md`** (a product launch, 15–30 s, muted, few words) or
**`recipes/social.md`** (a short story for Reels/TikTok, 9:16, voice-led, 30–90 s): story shapes, hooks, word
budgets, formats and safe zones live there.

## The idea (before the beats)

Banning the defaults is not enough: a film can avoid every default and still be tidy and safe (both critic rounds on
the example trailer: "no point of view"). Before the beat sheet, write three lines in `brief.md`:

1. **The hook:** the first picture and the first line. A question the picture raises, or a claim that sounds wrong.
2. **Someone to follow:** a character, or one object that travels through every scene (a raccoon; a cyan liquid).
3. **One surprising image:** the picture a stranger would describe to a friend ("a tank labelled FEED ME DATA").

If a line is missing or is the first thing that came to mind, do an **idea pass**: write ten options, two from each
angle: (1) the subject's own world (its materials, places, tools, people); (2) a physical metaphor for the abstract
noun (AI as a liquid, a backup as a hermit crab's shell); (3) a character who wants something; (4) an inversion or a
strange true fact; (5) a journey through scale or time. Give a fresh subagent the brief and the ten, nothing else, and
ask which one a stranger would describe to a friend and why. Take its pick or the runner-up, never simply your first.
Or ask the owner.

**Look for the subject's famous film first.** Before the beats, search YouTube for the best-known explainer on the same
subject ("why do bees build hexagons" → TED-Ed, 2014) and study it (youtube-study). Your film must not retell it: in
the skill's bees test the famous film already had the honey jars, the circles with gaps and the crowded comb, and it
surfaced only at minute 33. Its pack is not a reference for `compare.mjs` (a film to avoid shifts the ranges toward
it); note what not to repeat in `generic.md`. Then storyboard the beats as cards (`scripts/storyboard.mjs`) and show the owner
before any art: the example trailer's unclear opening picture cost a 3D rebuild that a card would have shown.

## The beat sheet (write this before any code)

A film is a numbered list of sentences. Each row is one beat:

| # | Words (voice or caption) | What we SEE (a concrete picture) | What MOVES (the one action) | Time on screen |
|---|---|---|---|---|
| 1 | It's night. | A dark field, a pickup truck, a searchlight sweeping | the beam swings and stops on a drone | 2.8 s |
| 2 | So how did this truck know where to be? | the same truck, now from above, a question mark of headlights | camera rises | 4.6 s |

Rules for the rows:
- **One idea per sentence, one picture per sentence.** If a sentence needs two pictures, it is two sentences.
- **Concrete nouns only in the picture column:** a phone on a pole, a raccoon in a yellow suit, a red pickup. Never
  "data", "network", "AI", "the future", "innovation". If a word can't be drawn, draw the physical thing it stands for.
- **The action column is one verb:** swings, slices, drops, fills, counts up. Not "elements animate in".
- **Time on screen** follows the owner's reading rule when there is a caption: at least 2.5 s + 0.3 s per word
  (`holdFor(words)` in `/lib/captions.js`). Voice-led films may pace by the voice instead (owner's OK at the look stop).
- **A new pose, angle or object on every sentence.** A shot that stays the same through two sentences reads as a
  slideshow.
- **Move with the line, then hold.** Start each camera move on the frame the new caption appears and land it within
  about 1 s, then drift (the one exception: a tension push in to a face may run the length of its one line, `references/motion.md`). A slow ease spread across two captions puts the old picture under the new words (critic,
  example trailer, 2 Dec 2026).
- **The caption's accent word names a thing on screen.** If the word is "wallet", something in the picture is labelled
  or shaped as the wallet (example trailer: "WALLET" printed on the tank's lid). Belltake's red "truck" is the red truck.
- **Each shot changes two or three things, and one of them changes the subject itself** (it breaks, fills, turns,
  opens). A camera drift alone is not a change. Plan one fast read (what the eye gets in the first half second) and
  one second detail for a second look (Finn Ardley's shot rule; `research/2026-12-12-finn-and-mau-kits.md`).
- **If the film asks the viewer to do something** (count, spot, compare), give them the time: never on frame 0, and
  check the loop seam does not run the end into the start.

## Endings

- **Callback:** the last picture or line repeats the first, now understood.
- **Loop:** the last frame cuts cleanly back to frame 1 (short social films loop). Start the first caption before 0
  (e.g. `start: -0.3`) so it is solid on frame 1 and the loop never shows it fading in; end the last one after the
  film's end so it never fades out. Hold the last picture still for about 1 s.
- **The opening object returns, changed:** the prop or picture from the first second comes back at the end,
  now used, broken, grown or understood (Finn Ardley's explainers; `research/2026-12-12-finn-and-mau-kits.md`). A callback is the same picture;
  this is the same thing after the story happened to it.
- **One call to action**, one verb, only if the film sells something.

## Words

- **Text in the picture counts too.** Labels, slips, tags and signs are read like captions: 1–3 words each, and the
  shot holds long enough for all the text on screen (the bees test packed up to 20 words into a 3.7 s scene).

- Write for someone who has never heard of the subject: what is in it for them, no insider terms (owner's rule).
- Keep the rare, specific fact ("for a few hundred dollars", "14,000 of them"). The generic version ("a revolutionary
  low-cost solution") is the strongest tell of generated copy (Wikipedia: Signs of AI writing, "regression to the mean").
- No "Not just X, but Y", no rule-of-three lists, no "unlock / empower / seamless / transform", no em-dash asides.
- No sources or citations in the film or the post (owner, Dec 2026). A film told as true never invents a number or a
  quote; a fictional fun story can make up anything. In a
  film about real events, never invent a sensory detail or a motive either, and note in `brief.md` which source backs
  each key detail (the event, date, place, cause and ending), and what was known at the time.

## The generic-prompt test (do this before choosing anything)

Models fall back on the most common choice when nothing was decided ("distributional convergence", Anthropic, 12 Nov
2025). So before deciding, write down what the generic version of this film would be: the picture, the palette, the
font, the opening line a model would produce from the bare brief. Then make each choice from the subject's own world
instead (its materials, its places, its people, its vernacular), and compare: if your plan is close to the generic
one, change it. The owner's rejected trailer is the generic version of "a tech/AI product video": a dark navy globe
with glowing arcs.
