# Taste: what counts as slop, and what counts as good

Read this before choosing a look. It is the evidence this skill was built on: films picked as "not slop", a trailer
that was rejected, and the rules that came out of it. Add the owner's own reactions below as they come. Numbers are from `youtube-study` (same script, same 320 px yardstick, so they compare;
measure a film the same way with `scripts/compare.mjs`, SKILL.md "Commands"). Study packs: `~/animation-films/reference/<id>/` (make one per reference, `references/study.md`).

## The rejected trailer (a 3D launch film for a tech product, Nov 2026)

A dark navy three.js globe with cyan glowing arcs, bloom, particles, a typing prompt box, and centred white captions
over it. Built by an agent with a 14-check launch-video skill; every check passed, and it was thrown away
and started again from scratch.

What it is, in plain words: **the default look an AI reaches for when it hears "tech product"** — dark blue space,
glowing cyan lines, a globe, particles, sans-serif captions in the middle. Nothing in it is specific to the product, to a
person, or to a place. Every tech and AI launch video already looks like this, so it reads as generated.

| Measure | Rejected | Belltake (drones) | animationmenu (space) | visualizemy (raccoon) | 8bit_sciences (muscle) |
|---|---|---|---|---|---|
| Brightness | 43 | 48 | 93 | 134 | 78 |
| Contrast | **28** (lowest of all) | 33 | 126 | 93 | 111 |
| Saturation | 16, all of it blue | 3 | 16 | 30 | 25 |
| Warmth (− blue, + warm) | **−22.2** (coldest of all) | +2.5 | −8.1 | +12.0 | +24.5 |
| Motion | **30** | 70 | 231 | 123 | 266 |
| Still | **45 %** | 25 % | 2 % | 4 % | 2 % |

The measurable signature of that slop: **dark, low-contrast, tinted one cold hue, and mostly standing still.** The
references are either bright and colourful, or dark but neutral-warm with ONE accent colour (Belltake), and all of them
move far more.

## Films picked as "not slop" (all made with code by AI agents, Nov 2026)

They are very different styles. What they share is the lesson, not any one look.

| Film | Look | What it teaches |
|---|---|---|
| [Belltake: "Radar misses them. A phone on a pole hears them."](https://www.instagram.com/p/DfhNx3Lh0GP/) 84 s | Editorial illustration, like a newspaper's animated explainer: warm near-black, khaki and bone, ONE orange-red accent; a book serif for captions; small typewriter "source" tags (GEN. JAMES HECKER, 2024; REUTERS, 22 APRIL 2026); year chips; maps, top-down hands on a workbench, wireframe terrain with "HEIGHTS NOT TO SCALE" | Story structure: a mystery in the first line ("So how did this truck know to be here, and where to point the light?"), the answer, why the obvious answer fails ("Why not radar?"), an origin ("In 2022, two engineers tried something cheap"), how it works step by step, the payoff that repeats the opening line, scale with sourced numbers, a twist, and a last line that echoes the title. One sentence, one picture. The accent colour marks the key word in the caption AND the key thing on screen. |
| [animationmenu: "What if Elon Musk took the AI race to space?"](https://www.instagram.com/p/DfpxqUHDDAw/) 170 s, 170k likes (a re-upload of [Afterhour Theory's Short](https://www.youtube.com/shorts/znWzWYHoLOg), 4.1M views; not known to be code-made) | 3D cartoon: a round-headed character, toy-like sets, depth of field, vignette | A visual metaphor for every sentence: the AI race is a running track, a master plan is a puppeteer, "AI is starving" is a tank labelled FEED ME DATA. Second person ("you launch", "you sell"). A character the viewer follows through every scene. |
| [visualizemy_: "How to make low poly videos with Claude, no Blender"](https://www.instagram.com/p/DgLKy4hTAGZ/) 43 s | PS1 low poly: about 300 triangles, 64-pixel textures painted by code, a 270×480 picture with no smoothing, snapped corners, dithered colour; a raccoon in a yellow suit in a sunny backyard | The style is a list of numeric constraints ("300 triangles, 64-pixel textures, 270 × 480, no smoothing, snap vertices, dither"), so it can be reproduced exactly. Personality: the character reacts ("Ew!", "Crunchy", "Wait... HOLLOW?"), takes "a new pose on every sentence". Before/after wipes show each step. |
| [8bit_sciences: "How Muscle Work"](https://www.instagram.com/p/DgM1tGJS1zX/) 28 s, 276k likes | Pixel art, limited palette (muscle reds, teal-green, near-black grid) | One continuous camera journey: arm → x-ray → muscle → fibre → micro-tear → cells repairing → proteins → back out to a bigger arm. A "▶▶ DAY 0 … WEEK 6" counter carries time. Tiny monospace labels with leader lines instead of captions (BICEPS, MACROPHAGE, SATELLITE CELL). Ends where it began, changed. |
| [tonistelk: "10 Claude Animation Styles"](https://www.instagram.com/p/DfenRsSIOqZ/) | The same office scene in 10 looks: pixel art, chalkboard, glow sketch, PS2, comic, flat vector, minimal line, CGI, Lego, explainer 3D | The look is a separate layer from the story: the same scene can be re-rendered in any style. |
| [evolving.ai: "Opus 5.6" demos](https://www.instagram.com/p/DgNjlQiAI29/) (carousel, 17 clips) | A Mediterranean harbour town at golden hour ("peak three.js with no assets"); a painterly observatory and robot ("The Last Star", "drawn in Python"); cel-shaded anime fan films; a presentation with paper planes and a 3D paper calendar; kinetic type (MAKE / TIMING / WEIGHT / DEPTH / LIGHT); a fox in a library | Warm light (golden hour, god rays, haze), dense specific detail (market stalls, books, lanterns), characters, and a craft tradition named and followed (anime, Ghibli-like painting, relief carving, print, kinetic type). |
| [Dfifv_OsUaL](https://www.instagram.com/p/Dfifv_OsUaL/) | by @speedy_devv (9 Nov 2026); not viewable logged out (age-gated) | His format is the biggest code-made explainer format found: a drawn "how it works" film, voiced, each drawing entering on the word that names it, captions word by word, 78–107 s (touchscreen reel: 13.5M views, his claim). Made with Claude Code + Remotion + a voice with word timestamps. His line: "without word timings the model guesses how long each part lasts, and guessed timing is most of what makes a video feel like a slideshow." |

Numbers for the tonistelk and evolving.ai clips are not comparable: their frames are mostly the poster's black
template around a small video.

## What "not slop" means here (the common thread)

1. **A named craft tradition, followed on purpose**, written as numbers (palette, resolution, polygon budget, frame
   rate, line weight, typeface). Never "modern, sleek, futuristic".
2. **A story told one picture per sentence**, with a hook question, a payoff that calls back to it, and concrete nouns
   (a phone on a pole, a raccoon in a yellow suit) instead of abstractions (network, data, AI).
3. **Something to follow**: a character, an object, or one continuous camera journey.
4. **Specific detail**: a real place, real objects, real numbers with dates. Not particles, not glow.
5. **Light and colour with intent**: warm or neutral, a clear value structure, ONE accent colour that means something.
6. **Personality**: reactions, jokes, a voice.

## Rules that bind every film (from a never-again list, 28 Nov 2026)

- Text sits in the middle band of the frame, never across the top (captions centred between 35 % and 65 % of the
  height), unless a deliberate layout the owner approved.
- No disclaimer banner on screen; caveats go in the post text.
- Every caption stays up long enough to read twice: at least 2.5 s + 0.3 s per word. For a launch or product film this
  binds; a voice-synced word-by-word caption style (as in the raccoon and space films) is a different device and needs
  the owner's OK at the look stop.
- Copy for someone who has never heard of the product: what is in it for them, no insider words.
- Never a placeholder box, a "slot", or a note to self in a film. A scene that cannot be made yet is cut, and said so in chat.
- Music: human-made, licensed, free (no subscriptions, no per-track purchases), never the generic
  "corporate upbeat" stock sound. No AI-generated music today: our default (`references/upgrades.md`). Sources: `references/music.md`.

## Reactions to films made with this skill

| Date | Film | The owner's reaction | What it teaches | What would catch it next time |
|---|---|---|---|---|
| 22 Dec 2026 | Alexandria rematch, one scene in filmed 3D, the look still and the finished shot | "wow very impressive!", then "i am very very impressed by video quality!!!" | Real materials, real light and true detail land harder than any drawn look so far | `styles/filmed/`; offer it for hero scenes, with its render time said out loud |
| 2 Dec 2026 | example launch trailer (manual look), Stop 1 | liked the style, but not the opening picture | An exploded part with no context is not a picture of anything; a stranger needs the whole object first, or one thing to follow | The storyboard stop (cards before art); the idea's "someone to follow" |
| 2 Dec 2026 | example launch trailer, Stop 2 | approved, with the music fitted | Music fitted so its main section lands on the reveal | `music.mjs fit` |
| 2 Dec 2026 | Skill test films (Tidepool launch, bees short) | decent, but the endings need work | Endings are the weak spot: both films stop rather than land (a callback, a payoff picture held still, a last line that echoes the first) | Not yet: recipes' "Ending" sections, a critic check on the last 3 s |
| 16 Dec 2026 | Library of Alexandria what-if (social), Stop 1 | "i want more about some cool inventions that could have come way earlier and how maybe in the present we could be living in a very different and futuristic way. the cooler the better" | The first story was the tame version of the idea; the owner had to ask for the bold one | Stop 1 shows the boldest version first (SKILL.md step 4) |
| 16 Dec 2026 | Library of Alexandria, Stop 2 | "this 2d kinda suck. what styles do u think would be better", then "give other styles" twice | Looks were offered in three rounds of near neighbours before one landed (inventor's notebook) | Stop 2 options differ in kind (SKILL.md step 5) |
| 18 Dec 2026 | Library of Alexandria, rough cut | "the video is not loading, idk if it my wifi or what but i can't see it" | A full-size 160 MB file doesn't load on a phone | A phone copy with every video sent (SKILL.md "Sending a video") |
| 18 Dec 2026 | Library of Alexandria, sound | "give yourself some feedback", then "If you already see that you can do better, then please fix it" | Each self-review the owner asked for found real, fixable problems: the agent should have run it before sending | The self-review before every stop (SKILL.md "Sending a video") |
| 29 Dec 2026 | Our sound advice, which said "recorded first, code last" after the Alexandria film | "just because it sucked on the last before we improved skill doesn't mean we aren't capable to do great in the future with better skill and models used"; "Make sure the skill is easily upgradable and/or benefit from better models or tools we get in the future" | One bad result had been written down as a rule. A result belongs to its version and its film | `references/upgrades.md`: one pick per job, how to test a challenger, a log |

## How to add to this file

When the owner reacts to a film (praise or complaint), add a dated row: their words verbatim, the film, what it teaches,
and the number or check that would catch it next time. Never rewrite an earlier row.
