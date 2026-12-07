# Survey B3: anti-slop motion-design skill packs, generative art, Anthropic's skills, awesome lists, marketplaces

All facts checked 2026-12-01 (UTC; some calls ran just after midnight, 2026-12-02). Stars, licence field and last-commit dates come from `gh api repos/<o>/<r>` and `gh api repos/<o>/<r>/commits?per_page=1`; licences were then read from the LICENSE file itself. Every quote below is verbatim from a file I downloaded with `curl raw.githubusercontent.com/<o>/<r>/HEAD/<path>` and read; nothing was installed, cloned or run. Chinese and Portuguese quotes are given in the original with my translation. "Verified (read path)" = I read that file. "README/file claims" = the author asserts it and I did not reproduce it (for example "measured on N films").

Read this first: the packs disagree with each other on some rules (overshoot, fades, serif accents, logo morphs, camera tilt, how empty a frame should be). The disagreements are flagged as **Conflict** where they matter; they are mostly genre differences (SaaS launch film vs product demo vs explainer vs art loop).

## 1. All candidates

| # | Name | URL | Licence (from the file) | Stars | Last commit | Covers | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | motionmaxxing | https://github.com/Tejashmakwana/motionmaxxing | Apache-2.0 for original work; bundled GSAP 3.12.5 under GreenSock "No Charge" licence (not open source), three.js/opentype MIT, Inter OFL (NOTICE) | 1,950 | 2026-10-06 | 1 skill + 14 references (slop, motion, type, camera, transitions, world, judgment…), seek-safe GSAP runtime, frame-exact renderer with shutter blur + grain, `look.py` gates, `lint.mjs` DOM lint | **Concrete, best in class.** Measured eases/durations with numbers, explicit AI-default vs pro table, scripted gates |
| 2 | cinecode | https://github.com/sarpstar/cinecode | MIT; 51 style recipes are LemoLab's, MIT at pinned commit d33bdea (2026-10-16) | 3,301 | 2026-11-12 | 1 skill, 20 references (craft, motion, camera-moves, looks, finish, typography…), 58 named style recipes, ~40 scripts incl. `qc.py`, `scene_check.py`, `validate_shots.py` | **Concrete.** Numbers per rule, cliché table, named styles with hex/px values, many automatic checks |
| 3 | claude-video-skills (Imaginative Prompting) | https://github.com/Imaginative-Prompting/claude-video-skills | MIT | 11 | 2026-11-03 | 9 skills: animation-principles, shot-design, render-checks, rendering, look-and-light, blocking-first, song-timing, review-page, directing-sessions | **Concrete.** Frame counts, working TS/Python snippets, flicker/cut/jitter detectors; low stars, high quality |
| 4 | huashu-design | https://github.com/alchaincyf/huashu-design | MIT (relicensed 2026-05-14); demo stickers PolyForm Shield 1.0.0 | 31,411 | 2026-11-23 | Big design skill; for motion: animation-best-practices, animation-pitfalls (24 engineering traps), camera-language, cinematic-patterns, storyboard, video-export (mostly Chinese) | **Concrete.** Camera budget numbers, zoom-duration formula, HTML-render traps with fixes |
| 5 | Claude-Video-Skills (Neel Shah) | https://github.com/Neelshah1810/Claude-Video-Skills | MIT | 30 | 2026-10-03 | 11 film skills (launch, motion, explainer, social ad…), each ~157 KB SKILL.md with embedded `verify.py`, `analyze.py`, `fonts.py` | **Concrete.** "Studio finish" anti-slop rules + director's review scored 1–5 + scripted checks |
| 6 | claude-animation-skills | https://github.com/artemnovitckii/claude-animation-skills | MIT (+ OFL fonts; API says "Other" only because of the font line) | 1,620 | 2026-11-17 | 11 named-style skills: low-poly PS1, Minecraft voxel, Kurzgesagt space, Zack-D 3D cartoon, Dan Koe line art, stick figure, map route, exploded view, graph | **Concrete.** Working style recipes (shader code, render sizes, palettes) |
| 7 | motion-video-kit | https://github.com/echris6/motion-video-kit | MIT | 1,483 | 2026-10-14 | 1 skill (business-motion-film) + motion grammar from 28 launch films, quality bar, critic prompts, gauntlet, audio scripts | **Concrete.** Measured quality bar (frozen time, LUFS, determinism) |
| 8 | algorithmic-art-skill (Pardesco) | https://github.com/Pardesco/algorithmic-art-skill | MIT | 8 | 2026-10-25 | Generative art: seeded engine, render-critique loop, loops to video, OKLab palettes, composition failure→fix table | **Concrete.** Best generative-art skill found; anti-trope rule, seed robustness target |
| 9 | motion-graphics-skills (Charlie Hills) | https://github.com/charlie947/motion-graphics-skills | MIT | 882 | 2026-10-11 | 13 skills: 16 effect recipes, launch video, Apple-style film, loop cover, milestone reveal, reel export… | **Concrete for engineering lessons**; some recipes are the generic SaaS-card look other packs call slop |
| 10 | lemo-opuscar | https://github.com/lemomo-ai/lemo-opuscar | **Mixed:** docs (*.md, style recipes) CC BY-NC 4.0 + a permission to copy/adapt them to make your own films; code MIT; versions before 2.0.0 stay MIT | 23,639 | 2026-11-26 | 99 named film styles (style prompt + demo film), DIRECTOR.md, TECHNIQUE.md, gallery | **Concrete.** Reading-time formula, camera-variety and "not the demo again" rules |
| 11 | mg-styles-15 | https://github.com/Vincentwei1021/mg-styles-15 | MIT | 4,307 | 2026-11-29 | 15 style prompts (isometric, cel-boil, collage, liquid, Bauhaus, pixel…), independent-jury rubric | **Concrete.** Style signature specs + calibrated 1–10 jury rubric |
| 12 | animate (cth9191) | https://github.com/cth9191/animate | MIT | 2,663 | 2026-10-05 | Procedural canvas animation: craft.md, FRAME/STORY/FORMATS grammar, 7 styles (isometric, riso, pixel, crosshatch, cut-paper, math, sketchbook) | **Concrete.** Per-frame checklist, beat-grid frame math, caption timing |
| 13 | emilkowalski/skills | https://github.com/emilkowalski/skills | MIT | 61,887 | 2026-11-29 | ~20 UI-motion skills: choreograph, animation-vocabulary, review-animations, apple-design… | **Concrete but UI-first.** Stagger/choreography rules transfer to video; UI ms budgets do not |
| 14 | anthropics/skills (5 skills) | https://github.com/anthropics/skills | Each skill's LICENSE.txt = Apache-2.0, "Copyright 2026 Anthropic, PBC" (frontend-design's copy omits the appendix) | 203,234 | 2026-11-16 | algorithmic-art (p5.js), canvas-design (PDF/PNG art), frontend-design, slack-gif-creator (PIL GIFs), theme-factory (10 palettes) | **Mixed.** frontend-design concrete (named tells with hex); algorithmic-art/canvas-design adjective-heavy; theme-factory generic |
| 15 | agent-motion (motion-craft) | https://github.com/erduo1998-cell/agent-motion | **Custom noncommercial**: "Motion Craft Community License 1.0" (Apache-2.0-derived + §10 noncommercial); commercial use needs written permission | 178 | 2026-10-23 | three.js talking-head video production; motion-craft skill with ~30 references (verification, motion, transitions, space-camera, typography…), mostly Chinese | **Concrete on verification, light on numbers.** Careful "what evidence proves what" rules |
| 16 | onetake | https://github.com/feitangyuan/onetake | **PolyForm Noncommercial 1.0.0** | 4,633 | 2026-11-19 | Continuous-camera motion films; `probe.py` continuity oracle, `verify_promo.py`, motion library | **Concrete.** Best automatic continuity metric found; licence blocks copying |
| 17 | guizang-product-video-skill | https://github.com/op7418/guizang-product-video-skill | **AGPL-3.0** (+ `assets/fallback/` CodePilot styles under BSL 1.1) | 991 | 2026-10-09 | Product update films from real components: direction, visual vocabulary, review, audio QA (Chinese) | **Concrete review recipes**; copyleft |
| 18 | mira-animator | https://github.com/sandeco/mira-animator | **PolyForm Noncommercial 1.0.0** + extra permission for (monetised) lessons/social content made with it | 258 | 2026-09-14 | D3 animated slides (Portuguese); temperament table for loops | **Concrete timing table**; slide-deck genre |
| 19 | genjutsu | https://github.com/AThevon/genjutsu | MIT (+ vendored ui-ux-pro-max, MIT) | 919 | 2026-11-16 | Web/Compose/SwiftUI interaction motion, "tells" audit, canvas-generative, three.js/R3F | **Concrete for UI**, little for rendered video |
| 20 | explainer-video-skills (iart.ai) | https://github.com/iart-ai/explainer-video-skills | MIT | 181 | 2026-11-11 | 5 skills: isometric, whiteboard, diagram, explainer, wrapped recap | **Concrete recipes** (iso angles, face shading); some defaults are the uniform-stagger look |
| 21 | motion-design-skills (iart.ai) | https://github.com/iart-ai/motion-design-skills | MIT | 289 | 2026-11-11 | 9 skills: animation-principles, easing, color-motion, logo animation, shot composition, AE, Remotion | **Generic** (textbook UI easing tables) |
| 22 | herk-edit-kit | https://github.com/nateherkai/herk-edit-kit | MIT + "Herk Edit Kit Use Permission" (personal or commercial videos OK); bundled HyperFrames skills Apache-2.0; AIS brand assets NOT licensed | 3,313 | 2026-10-14 | 15 editing skills, HyperFrames, 406 motion cards, MOTION_PHILOSOPHY.md | **Concrete, but its house style is the "premium pastiche" others warn against** |
| 23 | free-claude-video-skills | https://github.com/MoneyMasteryHub/free-claude-video-skills | **No LICENSE file** (all rights reserved); README: free to make your own videos, don't sell or re-upload | 92 | 2026-12-01 | 8 documentary/clipping skills shipped only as zip files | **Not read** (content only in zips) |
| 24 | design-motion-principles | https://github.com/kylezantos/design-motion-principles | MIT | 1,679 | pushed 2026-05-30 | UI motion build/audit skill with an "AI-Slop Motion Patterns" anti-checklist | **UI-only**; names a few slop patterns |
| 25 | awesome-claude-video-skills | https://github.com/zhuyansen/awesome-claude-video-skills | CC0 1.0 for the list | 3,192 | 2026-11-30 | 582 entries in `data/skills.json` (generated 2026-11-30), security-graded | **Best discovery source** for this topic |
| 26 | Other awesome lists | travisvn/awesome-claude-skills (15,987, no licence), ComposioHQ/awesome-claude-skills (80,794, no licence), VoltAgent/awesome-agent-skills (37,699, MIT), hesreallyhim/awesome-claude-code (59,186, "Other") | see left | see left | 2026-04-28 / 2026-07-24 / 2026-11-29 / 2026-12-01 | General skill lists | **Little in this topic** beyond Anthropic's skills, HyperFrames and product-launch-motion |

## 2. Candidates and the tips worth stealing

### 2.1 motionmaxxing (Tejashmakwana) — Apache-2.0 (verified: read `LICENSE`, `NOTICE`)

Verified (read): `SKILL.md`, `references/motion.md` (§1–2), `references/slop.md` (Parts 0–1), `references/world.md`, `scripts/render.mjs`, `scripts/lint.mjs`, `scripts/look.py` (headers), `docs/KNOWN-LIMITS.md`.
README/file claims: "~4,300 measured moves from 53 frame-accurate pro moments … 52 ranked human films, ~30 AI films judged blind" (`SKILL.md`). The study corpus is private; `library/moments.jsonl` rows were "decoded by model analysts … Rows are unverified" (`docs/KNOWN-LIMITS.md`). One human rater shaped the taste layer.
Licence note: copying our own adaptation of its text/scripts is fine with attribution + NOTICE; do NOT redistribute its `runtime/vendor/gsap.min.js` without reading GSAP's own licence.

1. > "**Land decelerates, leave accelerates.** Entries put most travel in the first 4-8 frames and then a long tail, no bounce; exits ease in and leave or shrink. Median move about 10 f (0.33 s). One visible spring per film at most." — `SKILL.md`
   Why: the single most useful default for code-made motion; replaces "one ease-out on everything".
2. > "**R1.1** WHEN you set a duration with no other information -> DO use translate/scale entries 12 f (0.40 s), opacity 6 f (0.20 s), blur 7 f (0.23 s), exits 13-14 f for translate and 10 f for scale; treat 6 f and 24 f as the p25 and p75 edges -- *because* these are the measured medians and any film built on 20-30 f ease-outs for everything is slower than the whole sample (MEAS)." — `references/motion.md`
   Why: concrete default durations per property, in frames.
3. > "| `M.ease.softLand` | 30 / 59 / 85 / 95 (power ~3, expo k 3.4) | 6 / 12 / 21 | 9% | text rises, panels slide, scale-ins; 85% are entries; hook/proof workhorse |" — `references/motion.md` (one row of "The 12 measured eases", each given as % done at 10/25/50/75% of the time)
   Why: eases defined by measurable shape, so a checker can test them.
4. > "**R1.10** WHEN you want a bounce -> DO use popOver (peak 1.08 at t=0.72, 15 f) as a small late lean, at most once per beat (hook/turn ~1 in 8 moves, proof/cta ~1 in 18); the one VISIBLE spring of the film is R1.11 -- *because* an overshoot on everything is the AI default; the sample puts it on under 9% and mostly late (MEAS; M914, M948, M973)." — `references/motion.md`
   Why: an overshoot budget with numbers.
5. > "**R1.8** WHEN repeated siblings (letters, tiles, rows, avatars) arrive -> DO space onsets 1-3 f apart with uneven gaps (e.g. 3,2,2,2,2,2) and run each move ~2x longer than the gap so tails overlap -- *because* a whole wave under ~0.6 s reads as one gesture; a uniform timer-delay reads as a loading list (MEAS; M933, M935, M918)." — `references/motion.md`
6. > "**R1.12** WHEN a thing must hold for more than 3 f -> DO keep something alive on it (**no dead frame**): linear drift 1-3 px/f, 0.5-1% scale creep, a sweep, a caret, a counter tick, a sway, video, light moving on the ground -- *because* a locked frame reads as a slide." — `references/motion.md` (excerpt; the rule continues with a 0.6–1.5 s "designed breath" exception)
7. > "**Premium pastiche.** Near-black ground, radial glow, a gold or coral spark, lens flare, one serif-italic word in a sans line, tracked small caps. Six of ten AI films sat on near-black; under a third of the designer films did and almost half were bright." — `references/slop.md` (reach 4)
   Why: names the exact "expensive-looking" default that reads as AI.
8. > "Told "do not make slides, be bold", a model overcorrects into a different default that is just as recognisable:" — `references/slop.md`, followed by bullets incl. "a giant word cropped off the frame edge, in every film;", "a colour flood or circle wipe between every beat;", "everything moving all the time, holds forbidden, giant type everywhere so giant means nothing;"
   Why: anti-slop rules themselves become a house style; our skill must guard against its own defaults too.
9. > "**Type:** the brand's own face, else one neo-grotesk (Inter) at 400-550; sentence case. Headlines 7-11% H (9 typical), supporting 5-7%, hero numbers 22-29% H (spent once), wordmark ~0.22-0.38 W, statements centred at y ~0.47-0.53 only when paced to speech." — `SKILL.md`; plus type table rows > "| T5 | Default tracking | -1.5% to -5% em at display sizes; numerals tight | M929, M930, M947, M967 |" and > "| T7 | Pure #000 text everywhere | Charcoal ink (#383837, #575756); pure black only on the hero figure or wordmark | M936-M938, M947 |" — `references/slop.md`
   Why: a type scale in % of frame height plus tracking and ink rules.
10. > "| C1 | Smooth ease-out zoom | One-frame snap (ratio 0.56-0.77) plus a 9-18 f tail; a 2-frame push, an ~18 f hold, an accelerating pan that ends hard | M913, M914 |" — `references/slop.md`
11. > "**shutter blur** (`node scripts/render.mjs ... --shutter 180 --subframes 8`). Code is perfectly sharp and frozen between frames, and the eye reads that as "computer". Shutter blur integrates sub-frames in one pass (4 sub-frames leave double outlines on fast moves; 8 is the floor). Use it for SMOOTH-clock films. One blur grammar per film: shutter blur, OR per-element directional smear, OR crisp steps (twos clock, hard steps). Never stack real blur on fake smear copies, and never use `--shutter` on a stepped film." — `references/world.md`
    The working implementation is one ffmpeg chain: `format=gbrp16le,tmix=frames=${subframes},select=eq(mod(n\\,${subframes})\\,${subframes - 1}),setpts=PTS-STARTPTS` with grain appended as `,noise=c0s=${Math.max(1, Math.round(grain * 100))}:c0f=t+u:c0_seed=${grainSeed}` — `scripts/render.mjs`; and > "**grain** (`--grain 0.03`). A little temporal grain kills banding in gradients and glows and makes flat colour feel photographed. Skip it when the brand is crisp and flat on purpose; skip it on tiny details that must stay clean." — `references/world.md`
    Why: motion blur + grain done right in a frame-by-frame renderer, with the numbers (180°, 8 sub-frames, 0.03 grain, seeded).
12. Gates computed on the render: > "| G3 end card short | end hold (picture unchanged at the end) <= 1.4 s, so a resolved hold is 0.6-1.4 s (under 0.6 s is a note: it ends mid-motion); final shot (last cut to end) <= 25% of the film | `look.py` (`--hold-warn 1.4`) |" — `SKILL.md`; and the DOM lint rule > "C2 tracked-caps label     uppercase, letter-spacing >= 0.05em, <=4.5% H (brand / metadata / kicker labels)              FAIL" — `scripts/lint.mjs`; and > "MOTION note: mean frame-to-frame luma change (0-255 on the 96x54 analysis frame). Human-made films: median 6.8, IQR 4.4-9.8. A QUESTION," — `scripts/look.py`
    Why: automatic pre-ship checks that a model cannot argue away.
13. > "**A film you did not look at.** A 15 s black render was once certified "VERIFIED / CLEAN"." — `SKILL.md` (Never ship #12). Limits it admits: > "It **cannot see text inside `<canvas>`, WebGL, images or video**, so chrome baked into a generated plate or drawn in a canvas passes." — `docs/KNOWN-LIMITS.md` (relevant: our three.js/canvas films would pass its lint blindly).

### 2.2 cinecode (sarpstar) — MIT (verified: read `LICENSE`, `styles/LICENSE-lemo-opuscar`, `styles/index.json`)

Verified (read): `references/craft.md`, `references/motion.md` (§1–7), `references/looks.md` (§8–9), `references/finish.md`, `references/motion-design.md`, `styles/line-boil.md`, `styles/risograph.md` (§1–5), headers of `scripts/qc.py`, `scripts/scene_check.py`, `scripts/validate_shots.py`.
File claims: the cliché table is based on "300 frames from 703 public films made with Opus 5.5 in code, and 948 titles" (`references/looks.md`); not reproduced.
Licence note: its 51 LemoLab recipes were pinned to lemo-opuscar commit `d33bdea…` (2026-10-16), whose LICENSE I read: MIT. So these copies are MIT even though lemo-opuscar's current docs are CC BY-NC.

1. > "Most "made by a computer" motion comes from four habits: everything moves at once, moves run at constant speed, things start and stop dead, and every part stops on the same frame. The rules below remove them." — `references/motion.md`
2. > "- **Weight is timing.** Heavy things start slowly and stop firmly; light things start quickly and drift into place. By material: rigid metal 1.2× the base time and no overshoot; rubber 0.8× with 15–25% overshoot; water 1.5× with about 5%; paper and cards 1.0× with 3–5%; smoke 2× and none; glass 0.9× and none." — `references/motion.md`
   Also: > "- **Longer distance, a little more time.** Twice the distance takes about 1.3× the time; a move across the whole frame about 1.8–2×. Equal durations for unequal distances look mechanical."
3. > "| **Overshoot by tone** | how far a landing passes its mark before settling | realistic or premium 0% · calm 2–5% · an accent 5–10% · playful 15–25%; the most elastic landing at most once per film · `MOTION.back`, `MOTION.spring` |" and > "| **Counter-motion** | the background answers the hero | it moves 20–30% of the hero's distance the opposite way; layers move at about 1× (front), 0.5× (middle), 0.2× (back) |" — `references/motion.md`
4. > "Frequency: 1–1.5 Hz for big or heavy things, 2–3 Hz as a standard, 4 Hz or more for small, snappy ones. The spring settles in about `0.64 / (zeta × f)` seconds (0.45 s for lively at 2 Hz)." — `references/motion.md` (with a zeta table: firm 1.0 / soft 0.8 / lively 0.7 / bouncy 0.5 / elastic 0.4 / rubber 0.3)
   Why: springs specified as physics, not adjectives.
5. > "The first 2 seconds move from frame 1 and lead with an action: the subject does something on frame 1 and the camera moves with it. Open on the motion itself; titles, logos and fades come after it (or never). Sound starts with the picture." — `references/craft.md`; enforced by > "qc.py hook   <video> [min_mean=0.5]          HOOK RULE (hard): motion energy of 0-2 s; FAIL if the open is still" — `scripts/qc.py`
6. > "- ≤ 6 words per card; on screen ≥ 0.6 s + 0.25 s per word; 1–3 cards in a short ad or mood piece;" and > "- **9:16 safe areas** (1080×1920): keep text and key action out of the top 12 % (230 px), the bottom 20 % (384 px) and the right 10 % (108 px); platform buttons and captions sit there." — `references/craft.md`
7. > "- **Measured:** `validate_shots.py` warns when shot lengths are too even (spread under 0.30), when five or more shots in a row run about the same length, and when every act or chapter keeps one pace." — `references/craft.md`
8. > "action  Subject action per scene: camera motion alone is not a scene. Frames are sampled (--fps), turned grey and downscaled; between consecutive samples the best global shift and scale (pan, tilt, truck, dolly, zoom) is searched on a centre-weighted crop, and what remains after it is the action." — `scripts/scene_check.py`
   Why: catches the classic slop of a camera drifting over a static picture.
9. > "| Glowing particle soup | thousands of sparkles fill space without meaning; the eye finds nothing to read | a few particles with a physical cause (dust in a light shaft, pollen, rain, embers), seeded, sized by depth |" and > "| Camera drifting with no reason | an endless slow orbit reads as a screensaver | motivate each move: reveal, follow, push in on a beat; let some shots hold |" — `references/looks.md` (cliché table, 19 rows)
   And the automation: > "`make.py` reads the film's own code at every render and prints a `cliché:` line for a particle burst, RGB split, lens flare, neon glow, glitch or elastic easing that the director card does not name with its reason." — `references/looks.md`
10. > "| | chromatic aberration | lens character at the frame's edge | anything sharp: type, product, UI |" and > "| | grain (`grain`) | film texture, hides banding | clean graphic, UI or product |" — `references/finish.md` (a "Lifts / Hurts" table for ~30 finishing devices: light, lens, air, material, geometry, motion, post)
11. Named style recipe, line boil: > "- **The boil:** each outline point gets a seeded offset of 0.6–1.5 px that changes every `hold` frames and cycles through 3–4 seeds (`rng(salt + Math.floor(frame / hold) % 4)`); fills follow the same offset so lines and colour stay together." and > "- **Smears sell speed:** one in-between stretched along the path (150–300 %) on the frame where the move is fastest." — `styles/line-boil.md`
12. Named style recipe, risograph: > "- halftone: cosine spot function on a rotated grid, period ~6–8 px at 1080p, anti-aliased threshold; densities ≥ ~0.9 print solid; screen angles ≥ 15° apart;" and > "- **Characters act on twos** (12 fps); **camera moves on ones** (24 fps): a stepped camera reads as judder." — `styles/risograph.md`
13. **Conflict with motionmaxxing:** cinecode's UI hero shot says > "**The UI is a lit object in a dark space.** Put the real interface (a high-resolution capture, rendered at the magnification the shot needs so text stays sharp) on one plane, tilted back 30–50°, rotated 10–20° in-plane so lines of text run diagonally, with a little yaw." — `references/craft.md`; motionmaxxing lists "3D tilt … around a flat card" as slop N16 and "a small card on a void" as Never-ship #8. Pick one per film on purpose.

### 2.3 Imaginative-Prompting/claude-video-skills — MIT (verified: read `LICENSE`)

Verified (read): `skills/animation-principles/SKILL.md`, `skills/render-checks/SKILL.md` (procedure, flicker, pops, cuts, jitter), `skills/rendering/SKILL.md` (motion blur, drafts), `skills/shot-design/SKILL.md` (bland list, moves, verify).

1. > "- **Physical state is re-simulated, not remembered.** Springs, lag and follow-through are re-run from t = 0 on a fixed step (1/120 s works), or baked once into a track and sampled." — `skills/animation-principles/SKILL.md` (with a working `springAt(t, target, k = 120, c = 14, dt = 1 / 120)` function)
   Why: lets springs/follow-through exist in a seek-anywhere frame renderer.
2. > "Every deliberate move is **hold → anticipation → action → overshoot → settle**." and the table row > "| Hold | the pose reads | 6–8 frames or more on any key pose | longer: 10–15 frames or more |" — same file; plus the jolt-free settle curve `const settle = (u: number, k = 6, w = 14) =>` / `1 - Math.exp(-k * u) * (Math.cos(w * u) + (k / w) * Math.sin(w * u));`
3. > "- **Idle wobble isn't a reaction.** Decorative sine waves and noise don't stand in for a response driven by the actual movement. Change the stimulus's direction or strength and the deformation must change with it." — same file
   Why: names a common "alive-looking" slop and gives a test (turn the stimulus off).
4. > "- **Real motion blur comes from shutter samples:** render several sub-frame samples per frame across a 180° shutter (half the frame interval) and average them." … "letters stay sharp at about 4 px of movement per sample, not 12." and > "- **Prove the mixer.** Render a test where each frame shows its own number: the mix for frame k must show only k's samples. An old ffmpeg's frame mixing averaged forward and showed frames k and k+1 at once." — `skills/rendering/SKILL.md`
   Why: a self-test that would catch a bad tmix ghosting the next frame.
5. > "Flicker is something that changes for one to three frames and then changes back, without the shot's motion explaining it." — `skills/render-checks/SKILL.md`, with a runnable `flicker_scores(frames)` NumPy core and calibrated thresholds ("Seed on high scores (12 ΔE at 720 lines worked), grow into connected pixels over a lower one (6)").
6. > "A color-histogram jump per frame pair: 16 bins per channel at 160×90, half the L1 distance (0 the same, 1 nothing in common)." — same file (hard-cut detector)
7. > "Flag any one-second window with no step over 12 px (so not a whip) whose image path is 14 px or more while its net travel is under 35% of the path: the camera wandered and came back instead of moving once to a chosen framing." — same file (camera-jitter detector)
8. > "- **The observer shot:** eye level, 2–4 m away, a mid lens (35–50° vertical), the subject centered, nothing near the lens and nothing far behind." and > "- **The slow creeping zoom:** a constant slow push-in during every hold. Hold the framing with a slight shake on the beat instead (`song-timing`)." — `skills/shot-design/SKILL.md` (section "Your first attempt will be bland: don't ship it")
9. > "- **Something big changes.** Across a move, at least one of these changes a lot: shot size (the subject's height in frame ×2 or more), angle (an orbit of 45°+ round the subject, or 1 m+ of height relative to it), or what we know (a reveal). A move that ends near the frame it started on is wasted." and > "- **Image speed:** project points at the subject's distance into the next frame. Keep it under ~120 px a frame at 1080p, except designed whips." — same file
10. > "- **Every-Nth-frame sheets** hide strobing and one-frame pops." — `skills/animation-principles/SKILL.md` (Failure modes)
    **Conflict:** its "Every entrance animates over 6–12 frames … Nothing goes from absent to whole in one frame" disagrees with motionmaxxing R1.7 (hard-cut UI events on in 1 frame "read as state"). Genre: character animation vs UI film.

### 2.4 huashu-design (alchaincyf) — MIT since 2026-05-14 (verified: read `LICENSE`, README "License")

Verified (read): `references/camera-language.md` (§0, §4, transition table via grep), `references/animation-pitfalls.md` (#5–#6, #14, #21–#24, checklist), `references/animation-best-practices.md` (§1–3, §6–7). Source labels inside the file: "(HuaRec) = 花录 Studio 运镜导演系统实测参数" (= measured parameters of the HuaRec camera-director system), "(shotcraft) = video-shotcraft 106 卡镜头体系" — file claims.
Genre note: this camera budget is for product-demo / screencast films.

1. > "duration = 0.55 × |ln(zoom₂ / zoom₁)| / ln 2      clamp 到 [0.30, 0.94] 秒" and > "1→2x 推近正好 0.55s；1→1.3x 约 0.30s（触底）；0.78→2.6x 触顶 0.94s。(HuaRec)" — `references/camera-language.md` §4.2 ("zoom 时长对数公式（固定 duration 是业余感的来源）")
   Translation: "duration = 0.55 × |ln(z2/z1)| / ln 2, clamped to [0.30, 0.94] s. A 1→2× push is exactly 0.55 s; 1→1.3× about 0.30 s (floor); 0.78→2.6× hits the 0.94 s ceiling." Heading: "zoom duration log formula (a fixed duration is the source of the amateur feel)".
   Why: constant perceived zoom speed for any zoom size; trivially codeable.
2. > "| 相邻镜头变化间隔 | ≥2.6-3.0s（克制档 5.0s） | 低于 2.6s 观众开始晕；MTV 式快剪不适用于产品演示 (HuaRec) |" — same file §0
   Translation: "Interval between adjacent camera changes ≥2.6–3.0 s (restrained tier 5.0 s); under 2.6 s viewers start to feel dizzy; MTV-style fast cutting doesn't suit product demos."
3. > "| 推进倍率下限 | 1.25x | 低于 1.25x 的 zoom 视觉变化感知不足，纯属晃动，不拍（定场 1.06x 是唯一例外）(HuaRec) |" — same file
   Translation: "Minimum push-in ratio 1.25×: below 1.25× the change isn't perceived and is just wobble, so don't do it (the 1.06× establishing push is the only exception)." (Upper limit row: 2.3×, restrained 1.8×.)
4. > "| whip-pan 甩镜 | 低→高，能量急升 | 两端 hold ≥20f → 8f 甩 1.5 屏，峰值 ≥300px/f 才糊得透 (shotcraft) | 慢了就是普通 pan，糊不透反而露拙 |" — same file §7
   Translation: "Whip pan (low→high energy): hold ≥20 f at both ends → an 8 f whip across 1.5 screens; only a peak ≥300 px/f blurs through. Slower is just an ordinary pan; a blur that doesn't fully smear exposes the trick."
5. > "相机层的放大走 **CSS `zoom` 属性**（布局级缩放，按放大后尺寸重新 layout 并栅格化，文字任意倍率锐利）" with root cause > "Chromium 按元素的**布局尺寸**栅格化，再把位图放大。scale 只放大位图。" — `references/animation-pitfalls.md` #22
   Translation: "Magnify the camera layer with the CSS `zoom` property (layout-level scaling: re-laid-out and rasterised at the magnified size, so text stays sharp at any ratio)." / "Chromium rasterises at the element's layout size, then enlarges the bitmap; scale only enlarges the bitmap."
   Why: fixes blurry text on HTML camera push-ins, a frequent "cheap" tell.
6. > "`#camera` 与 3D 子元素之间的**任何中间层**加了 `overflow: hidden`、`filter`、`opacity < 1`、`clip-path` 之一，都会创建新 stacking context，flatten 掉 preserve-3d。" — #23
   Translation: "Any intermediate layer between #camera and the 3D children that has overflow: hidden, filter, opacity < 1 or clip-path creates a new stacking context and flattens preserve-3d."
7. > "`#world` 四周外扩 bleed ≥ 最大 pan 振幅 + 8% 安全边距" — #24. Translation: "Extend #world on all sides with bleed ≥ the largest pan amplitude + an 8% safety margin" (prevents edges showing during pans).
8. > "所有 from 态可见的 `fromTo()` 显式加 `immediateRender: false`" — #21. Translation: "Add `immediateRender: false` to every `fromTo()` whose from-state is visible" (otherwise effects appear seconds early).
9. > "默认 60fps 用简单 `fps=60` filter（帧复制），兼容性广（QuickTime/Safari/Chrome/VLC 都能开）" — #14. Translation: "Make 60 fps by default with the plain `fps=60` filter (frame duplication): broad compatibility (QuickTime/Safari/Chrome/VLC all open it)"; minterpolate output would not open in some QuickTime/Safari versions.
10. > "| 关键结果无悬停 | 观众没反应时间 | 结果前 0.5s 悬停 |" and > "| 焦点切换只改 opacity | 非焦点元素还锐利 | opacity + brightness + **blur** |" — `references/animation-best-practices.md` §6 ("反例 · 这样做就是 AI slop" = "Counter-examples: this is AI slop")
    Translation: "No hover before the key result → the viewer has no reaction time → hold 0.5 s before the result." / "Focus switch only changes opacity → non-focus elements stay sharp → use opacity + brightness + blur."
11. > "**只写叙事+运镜的导演稿，会收到线框稿。**" — §6.5. Translation: "A director's brief that only describes story and camera gets a wireframe back." (The fix it prescribes: state a visual-density standard, a reference benchmark and an ambience-layer list in the brief.)
    **Conflict:** huashu recommends `expoOut` `cubic-bezier(0.16, 1, 0.3, 1)` as the default ease, a serif + sans pair and a logo "Morph" ending; motionmaxxing calls a lone serif-italic accent word and "a dot that becomes the logo" house-style slop.

### 2.5 Neelshah1810/Claude-Video-Skills — MIT (verified: read `LICENSE`)

Verified (read): `motion-film/SKILL.md` (§0 animation levels, §5 "Studio finish", §8 verify, §10 pitfalls). The 11 skills share most of this text.

1. > "Generated films share a look that viewers feel even when they can't name it:" followed by > "- every element fades up 24 px on the same ease;" > "- everything is centred, and every scene lasts the same time;" > "- the copy fits any brand, the palette is default SaaS blue, and the music is a loop under a slideshow." — `motion-film/SKILL.md`
2. > "- **Vary shot lengths** (long, short, short, long), never every scene at the same 2 bars. Give the film one **breath** (a 2–4 s hold) and one **burst** (3–4 cuts or builds on consecutive beats)." — same
3. > "- **Cut on action.** Start the incoming element's move 2–4 frames *before* the cut, so the first frame after it is already in motion. One frame of empty colour after a cut reads as a hiccup, and `verify.py check` flags any frame that is a single flat colour." — same
4. > "- **Give each frame one dominant element**, at least 3× the size of the next." and > "- **Build depth from overlap and scale**, never from drop shadows, glows or blur." — same
5. > "- Big display type gets tight tracking (−1 to −3%). Small caps get open tracking (+6 to +14%)." — same
6. > "- Prefer odd, plausible numbers (47, 1,240, 3.8) over round ones (50, 1,000, 4.0)." — same (Conflict: motionmaxxing wants a round hero value for a claim and un-round for data; our own rule is "real data only")
7. > "- **Keep holds alive** with a 1–3% push or a slow drift. A frame that is dead still for more than 3 s feels frozen (`verify.py` flags it), except the final end-card hold." — same
8. > "- **Check special glyphs.** `fonts.py` embeds the `latin` subset, which has no arrows (→) or ticks (✓). Draw those as SVG, or the browser silently uses a system font for them." — same
9. > "- **Silent render crashes.** An exception inside `seek()` doesn't fire page error events. Always check the `exceptionDetails` of evaluate calls, which the sweep does." — same (§10)
10. > "3. **Specificity:** could a competitor run this film by swapping the logo? If yes, the concept and copy are generic." — same (Director's review: "Score each line from 1 to 5, honestly, and ship only when every line scores 4 or 5")
    **Conflict:** it suggests "warm paper `#f4f1ea`"; Anthropic's frontend-design lists cream "near #F4F1EA" as the #1 generated-design tell.

### 2.6 artemnovitckii/claude-animation-skills — MIT + OFL fonts (verified: read `LICENSE`)

Verified (read): `skills/low-poly/SKILL.md` + `template.html` (shader patch), `skills/kurzgesagt/SKILL.md`, `skills/minecraft/SKILL.md`, `skills/zach-d-films/SKILL.md`, `kit/anim.py` header. Renders through HyperFrames 0.8.34 (`kit/anim.py`).

1. Low-poly / PS1 recipe: > "- Render the scene at 360x640 and show it 3x with nearest-neighbour scaling." > "- Snap vertices a little in the shader and dither the colours." > "- Draw textures in code at 16–64 px with nearest filtering, and keep models to a few boxes, cones and cylinders." — `skills/low-poly/SKILL.md`
2. The working shader patch: `gl_Position.xy = floor(gl_Position.xy / gl_Position.w * sn + 0.5) / sn * gl_Position.w;` (vertex snap) and `gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * 31.0 + th + 0.5) / 31.0, 0.0, 1.0);` (4×4 Bayer dither to 5 bits/channel), commented "// Internal render 360x640, shown 3x with nearest-neighbour upscaling; vertex snapping + 15-bit dither in every material." — `skills/low-poly/template.html`
   Why: a complete, copyable "named style" for three.js.
3. Kurzgesagt-style recipe: > "- Background: a vertical gradient from about `#140c3f` to `#0c0830`, a soft purple haze, small purple and white stars, and a few four-point sparkles that twinkle." > "- Bodies: a flat base colour, darker blotches or bands, a dark night side on the left (one lit direction for everything) and a blurred halo." — `skills/kurzgesagt/SKILL.md`
4. > "- Check every number. Kurzgesagt-style visuals look authoritative, so a wrong fact is worse here than anywhere." — same
5. > "- Every texture is drawn in code on a 16x16 canvas with nearest-neighbour filtering. Don't use Mojang's textures, logos or characters." — `skills/minecraft/SKILL.md`
6. > "- `update(t)` must depend only on `t`: a render can start in the middle of a shot." and > "- At 9:16 the frame is narrow (about 19° wide at fov 34). To keep a projectile in frame, ride behind it." — `skills/zach-d-films/SKILL.md`
7. > "SAFE_TOP, SAFE_BOTTOM, SAFE_SIDE = 220, 1500, 100      # Instagram covers the top ~220 px and the bottom ~420 px" — `kit/anim.py` (its contact sheet draws this red safe frame)

### 2.7 echris6/motion-video-kit — MIT (verified: read `LICENSE`)

Verified (read): `business-motion-film/references/motion-grammar.md`, `business-motion-film/references/quality-bar.md`.
File claims: "28 professionally produced SaaS launch films (48 minutes, 81,647 frames numerically analysed …)" (`motion-grammar.md`).

1. > "1. **The foreground becomes the transition.** A headline, logo or shape scales through the camera, with directional blur and stretched edges, while the next scene is already in place underneath. There's no empty gap between scenes." — `motion-grammar.md`
2. > "2. **One persistent actor.** A selected photo, cursor, card, rail or measured shape keeps its identity across shots. Unrelated reveals in sequence feel like a slideshow however well each one is animated." — same
3. > "- The lead subject fills 60–85% of the usable frame in feature beats. Empty space reads as cheap to buyers." and > "- About 12–15 compositions; beats of 1.4–3.5s; no motionless stretch over ~0.6s." — same
4. > "| Frozen time | Total stretches with frame-diff below threshold ≤ ~1s per 30s; no single hold > 0.6s except the final CTA | `scripts/frozen-time.sh` |" — `quality-bar.md`
5. > "| Determinism | Same frame rendered twice from different seek orders gives identical pixels | Seek-consistency test |" — same
6. > "| Effects vs music | ~+4 dB lift within each effect's own frequency band over the music-only mix; never inaudible, never poking out (clicks/ticks spiking 10+ dB at 2–8 kHz read as annoying) | Band-passed 50ms peak vs music-only render |" — same
7. > "- **Text over text mid-crossfade.** Check overlaps on every frame of every crossfade, not only on settled frames." — same ("Checks critics missed and clients caught")
    **Conflict:** "Lead subject fills 60–85%" vs onetake's "Small elements, big ground. The genre's frame is 70 % white." — genre-dependent (consumer launch vs minimal product film).

### 2.8 Pardesco/algorithmic-art-skill — MIT (verified: read `LICENSE`)

Verified (read): `SKILL.md`, `references/animation.md`, `references/composition.md` (failure → fix), `references/palettes.md`.

1. > "- **Anti-default rule.** The reflex tropes — Perlin flow field, particle trails, circle packing, recursive tree, plain Voronoi — are not allowed as the *sole* idea, because every unguided model converges on them and the results are interchangeable." — `SKILL.md`
2. > "- **Seed robustness** — how many of the 9 seeds are genuinely good? Target ≥7." — `SKILL.md` (critique protocol graded good/weak/fail)
3. > "- **Cyclic motion**: drive everything with `sin/cos(TAU * (t * k + offset))` where `k` is an integer — any integer multiple of the loop closes perfectly." and > "- **Looping noise**: sample noise on a circle instead of a line: `noise(cx + R*cos(TAU*t), cy + R*sin(TAU*t))`. `R` controls how much the field evolves per loop." — `references/animation.md`
4. > "2. **Never lerp raw RGB.** Midpoints go gray and muddy. Interpolate in OKLab/OKLCH (code below) or hand-pick every stop." and > "3. **Limited palette, one accent.** 3–5 colors. Roughly: 60% background/field, 30% secondary structure, 10% accent. The accent works *because* it is scarce." — `references/palettes.md` (includes drop-in OKLab code)
5. > "- **Accumulate, then tone-map.** For anything built from many overlapping marks (attractors, IFS, particle density), plot into a float buffer and tone-map it (log density + gamma), rather than clamping additive alpha on the canvas." — `SKILL.md`
6. > "| Banding in dark gradients | 8-bit quantisation | `env.grain()`; or dither in the tone map |" and > "| Loop "pops" at the seam | Something depends on time, not phase; or rejection depends on `t` | Drive everything from `sin/cos(2π·k·t)`; make seed-level decisions independent of `t` |" — `references/composition.md`
7. > "ffmpeg -framerate 60 -i out_frames/%05d.png -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -movflags +faststart master.mp4" — `references/animation.md`

### 2.9 charlie947/motion-graphics-skills — MIT (verified: read `LICENSE`)

Verified (read): `skills/motion-effects/SKILL.md`, `skills/motion-effects/references/effects.md` (01–06), `prompts/polish.md`, `skills/apple-launch-film/SKILL.md`, lessons sections of `launch-video`, `reel-export`, `loop-cover`, `milestone-reveal`.
Caveat: several effect recipes (KPI tile "+18%", "12,480", rounded result cards) are what motionmaxxing calls slop N5/N7; its engineering lessons are the value.

1. > "2. **One loop, 8 seconds.** Move from 0.0 to 2.2, hold to 6.6, return by 8.0. `seek(0)` and `seek(8)` must draw the same frame." and > "Capture frames at 0, 1, 2.2, 4.4, 6.6, 7.9 and 8 seconds and look at every one." — `skills/motion-effects/SKILL.md`
2. > "- **A ghost of the start state sells the change.** A faint outline left where the button or card began lets the eye follow the move. Without it the end state looks like it appeared from nowhere." — same
3. > "- **Frame 0 drew in the wrong font.** An embedded font does not load until something uses it, so the first frame can paint in a fallback. Load every font explicitly before the first `seek(0)`." — same
4. > "- **Chrome can draw the same frame two ways.** After repeated pixel reads it switches drawing mode, so a frame came out slightly different. Create the canvas context with `willReadFrequently: true` and every seek gives the same pixels." — `skills/milestone-reveal/SKILL.md`
5. > "- **Never measure motion at the halfway frame.** A sine is back at zero there, so a working animation reports no motion. Measure the biggest change against frame 0." and > "- **Shrink it to 240px wide and look again.** That is the size in an inbox. If the moving element disappears, it is too small." — `skills/loop-cover/SKILL.md`
6. > "- **faststart matters.** Without `-movflags +faststart` the file cannot start playing until it has fully loaded." — `skills/reel-export/SKILL.md`

### 2.10 lemomo-ai/lemo-opuscar — mixed licence (verified: read `LICENSE` at HEAD and at commit d33bdea)

Verified (read): `LICENSE`, `DIRECTOR.md` §7–11, `TECHNIQUE.md` (grep). The quoted DIRECTOR.md lines also exist, word for word, in the MIT-licensed commit `d33bdea74eeecde3922b0fbad227f0d3dc7afe75` (2026-10-16), which I fetched.
Licence: current docs = CC BY-NC 4.0 plus "permission … to read, follow, copy and adapt the docs to make your own films (commercial and client films included)"; this "does not cover sharing the docs or adapted versions with others … or selling them" (`LICENSE`). Films you make are yours. → Take text from the MIT commit (or cinecode's MIT copies), not from HEAD, if our skill may ever be published.

1. > "  - After text finishes animating in, hold it for roughly (letters ÷ 15 + 1.5) s in English, (characters ÷ 4.5 + 1.5) s in Chinese; `readcheck.mjs` checks this for you." and > "  - Hold every subtitle at least 1.8 s, and never shorter than the spoken line + 0.6 s." — `DIRECTOR.md`
2. > "- Use at least **four different camera moves** and real changes of framing. 2D has a camera too: push, pull, parallax, focus pulls, frames within frames." and > "- At key moments the subject fills at least a third of the frame height, with clear staging and a readable silhouette." — `DIRECTOR.md`
3. > "- **Not the demo again.** After the treatment, read `DEMO.md` and compare: structure, opening, signature shot, camera path, score shape, ending. At least four of the six must differ; rethink the ones that match." — `DIRECTOR.md`
   Why: a measurable guard against every film looking like the template.
4. > "  - Blend every pose with keyframes and easing; never switch poses inside an `if`. The only exception is a deliberate one-frame comic pop." — `DIRECTOR.md`
5. > "- **Animate on twos where the style wants it** (12 fps stepping for stop-motion, pixel or cel looks), but keep the camera and light smooth every frame. A stepped camera reads as lag." — `TECHNIQUE.md`
6. > "A small script (`cuecheck.py`, in `styles/<slug>/demo/tools/` of several demos) compares every visual hit with the music cue it should land on. Aim for 0 ms." — `TECHNIQUE.md`

### 2.11 Vincentwei1021/mg-styles-15 — MIT (verified: read `LICENSE`)

Verified (read): `rubric.md`, `prompts/05-cel-boil.md`. Its 15 style prompts are the "shotcraft"/mg-styles source cinecode and huashu cite.

1. > "3. Score 1–10 on each dimension (5 = competent student work; 6 = decent template level; 7 = solid professional; 8 = high-end agency work; 9 = award shortlist; 10 = best in the world). Most first renders deserve 5–7. Do not inflate." — `rubric.md` (independent jury prompt; dimensions: style_fidelity, concept_wow, motion_craft, design_typography, finish_texture, sound_sync, technical)
2. > "4. Give 5–10 fixes ordered by impact on the final impression. Each: timecode(s), what is wrong (observable), why it matters, and a concrete how-to (technique and numbers: easing curve, frame counts, px, colours, font, layout change)." — `rubric.md`
3. > "1. Treatment. Write down one clear idea: a hook in the first 0.5 s (never open on more than 0.3 s of empty or black), an escalation, one unmistakable hero moment at ~60–75 % of the runtime, and a composed end frame held ~0.8–1.2 s with living micro-motion." — `prompts/05-cel-boil.md`
4. > "smear frame：快速位移的中间帧把物体拉长 150%~300% 只保留 1 帧" — `prompts/05-cel-boil.md`. Translation: "Smear frame: on the in-between of a fast move, stretch the object 150–300% and keep it for exactly 1 frame."
5. > "关键技法 打帧节奏：24fps 下'一拍二'（实际12fps）为主，快动作切'一拍一'，静止镜头'一拍三'" — same. Translation: "Key technique, frame rhythm: at 24 fps mostly 'on twos' (effectively 12 fps), switch to 'on ones' for fast action, 'on threes' for still shots."

### 2.12 cth9191/animate — MIT (verified: read `LICENSE`)

Verified (read): `plugins/animate/skills/animate/grammar/FRAME.md`, `plugins/animate/skills/animate/craft.md` (grep).

1. > "3. **The medium shows.** Whatever the medium is — torn paper, hatching, halftone dots, graphite, pixels — it's visible at phone size in every frame. A frame that could be any style is clip art." — `grammar/FRAME.md`
2. > "- **24fps + 120 BPM:** an 8th = 6 frames, a 16th = 3 — every cut and morph is a whole frame. (30fps → 112.5 BPM; 60fps → 900/7 BPM.)" — `craft.md`
3. > "- **Captions hold:** each on screen ≥ 1.25s and ≤ 3.5 words/s; pop the year tag, write the caption on just after." — `craft.md`
4. > "- **Silence before the payoff, loudest on the payoff.** A 0.5–4s drop to near-silence on a held image, then the single loudest hit." — `craft.md`
5. > "It exists because a storyboard drawn as correct-but-plain labelled diagrams came back "pretty boring" — right beats, no life." — `grammar/FRAME.md`

### 2.13 emilkowalski/skills — MIT (verified: read `LICENSE`)

Verified (read): `skills/choreograph/SKILL.md` (hard rules, steps 1–5), `skills/review-animations/STANDARDS.md` (grep). UI-first: its "UI animations stay under 300ms" does not apply to film shots.

1. > "3. **Uniform stagger is forbidden.** If every item has the same delay, distance, duration and easing, the group moves like a metronome. Uniform delays affect the group the way `linear` easing affects a single element. Vary the timing by importance." — `skills/choreograph/SKILL.md`
2. > "1. **One entrance per container.** If the panel slides in, its content is already there. Never animate a parent's entrance *and* stagger its children." — same
3. > "- **Marketing and first-run moments get more room.** A hero or personal site can run 100–150ms steps on 0.5–0.6s entrances and read as a wave." — same
4. > "- **Land the accents with the lead.** Motion lines or sparkles around an icon should complete as the main shape finishes its move: a short, punchy burst in the last ~20% of the timeline (`times: [0.7, 0.9]`), with the most important line starting first and the others ~40ms behind." — same
5. > "| **Decoration** | Pills, badges, background accents, dividers | Fades only, no movement. Or nothing at all |" — same (Lead / Support / Decoration / Static casting table)
6. > "--ease-out: cubic-bezier(0.23, 1, 0.32, 1);        /* strong ease-out for UI */" — `skills/review-animations/STANDARDS.md`

### 2.14 anthropics/skills — algorithmic-art, canvas-design, frontend-design, slack-gif-creator, theme-factory (Apache-2.0 each; verified: read every `LICENSE.txt`, md5-compared)

Verified (read): all five `SKILL.md`; `slack-gif-creator/core/validators.py` (head); `theme-factory/themes/tech-innovation.md`; `algorithmic-art` lines 1–260. Only frontend-design is anti-slop in a concrete way; algorithmic-art and canvas-design mostly repeat adjectives ("meticulously crafted", "museum quality") and target interactive viewers or a single PDF/PNG, not frame-by-frame video. slack-gif-creator's "Making Graphics Look Good" (gradients, glows, "vibrant" colours) is advice the other packs call slop.

1. > "1. a warm cream background (near #F4F1EA) with a high-contrast serif display and a terracotta or warm-clay accent (often near #D97757 — Anthropic's own Claude-interaction accent, so on a user's brief it reads as a tell);" — `skills/frontend-design/SKILL.md` (one of five named "AI-generated design" clusters; another: "a near-black background with a single bright acid-green or vermilion accent")
2. > "- Accenting just a single word or phrase in a headline, like putting one word in italic/bold or a different color." > "- Using all caps for labels." > "- Adding unnecessary typographic labels above content." — same ("the commonest tells of a generated page")
3. > "Then review that plan against the brief before building: if any part of it reads like the generic default you would produce for any similar page (work through a similar prompt to see if you arrive somewhere similar) rather than a choice made for this specific brief — revise that part, say what you changed and why." — same
   Why: a cheap, repeatable "default detector" for a storyboard.
4. > "A single orchestrated moment — one page-load sequence or one reveal — lands better than scattered effects; fade-and-slide-up entrances on each section and hover transitions on every card are the generic default and read as AI-generated." — same
5. > "Spend your boldness in one place." — same
6. > "**Seeded Randomness (Art Blocks Pattern)**" with `randomSeed(seed);` / `noiseSeed(seed);` and > "- **Reproducibility**: Same seed ALWAYS produces identical output" — `skills/algorithmic-art/SKILL.md`
7. > "If the instinct is to call a new function or draw a new shape, STOP and instead ask: "How can I make what's already here more of a piece of art?"" — `skills/canvas-design/SKILL.md` (refine, don't add)
8. Counter-example (generic): theme "Tech Innovation" = > "- **Electric Blue**: `#0066ff` - Vibrant primary accent" > "- **Neon Cyan**: `#00ffff` - Bright highlight color" > "- **Dark Gray**: `#1e1e1e` - Deep backgrounds" — `skills/theme-factory/themes/tech-innovation.md`. Not worth borrowing.

### 2.15 erduo1998-cell/agent-motion (motion-craft) — CUSTOM NONCOMMERCIAL (verified: read `LICENSE` incl. §10, `NOTICE`, `COMMERCIAL-LICENSE.md`)

Licence, exactly: "Motion Craft Community License 1.0 … SPDX-License-Identifier: LicenseRef-Motion-Craft-Noncommercial", Apache-2.0-derived plus §10: "All permissions granted by this License … are conditioned on Noncommercial Use", and "Commercial Use includes using the Work or Derivative Works to provide paid client production, commercial advertising or business promotion, paid software or content products, or a commercial hosted service." Redistributions must keep §10 ("Renaming, translating, repackaging or modifying the Work does not remove this condition"). A product launch video is "business promotion" → **do not copy its text or code, and do not use the skill itself for our launch films without written permission.** Ideas can be re-expressed in our own words.
Verified (read): `.agents/skills/motion-craft/SKILL.md`, `references/verification.md`, `references/motion.md`, `references/twelve-principles.md`, `references/screen-score.md` (first part), `references/transitions.md` (T01–T03), `references/typography-poster-pairings.md` (font check). Few numbers; strength is acceptance criteria. Description (README claims): "Agent-driven Three.js talking-head video production."

1. > "禁止整片套统一整页滑入/淡入函数" — `SKILL.md`. Translation: "Applying one uniform whole-page slide-in/fade-in function across the film is forbidden."
2. > "代码成功、日志无错不等于画面成立。" — `references/verification.md`. Translation: "Code that runs and a log with no errors do not mean the picture works."
3. > "以实际输出帧数和宿主时间基准找首末帧；零基输出 N 帧通常检查第 N−1 帧。`duration` 可能是右端不含的边界。" — same. Translation: "Find the first and last frames from the actual output frame count and the host's time base; for a zero-based output of N frames, check frame N−1. `duration` may be an exclusive right boundary."
4. > "交付相机必须显示所设计的空间线索，例如遮挡、表面朝向、透视变化、视差或光影关系；不同 Z 值本身不算证据。" — same. Translation: "The delivery camera must show the designed spatial cues — occlusion, surface orientation, perspective change, parallax or light/shadow; different Z values on their own are not evidence."
5. > "检查交接前、内容重叠最多时、交接后，并连续播放；不能用单个漂亮转场中帧验收整段。" — same. Translation: "Check before the handoff, at maximum content overlap and after it, and play it continuously; never accept a segment on one pretty mid-transition frame."
6. > "检查交接前后各 1–2 帧，并正常速度连播。端点值相等不代表视觉连续；" — `references/transitions.md` (T02). Translation: "Check 1–2 frames either side of the handoff and play at normal speed. Equal endpoint values do not mean visual continuity;"
7. > "AE 全选 Easy Ease 会把所选关键帧速度设为 0，不是持续运动的通用修复。" — `references/motion.md` (M03). Translation: "Select-all + Easy Ease in After Effects sets every selected keyframe's velocity to 0; it is not a general fix for continuous motion" (i.e. don't make objects stop at every keyframe).
8. > "主句可从短边约 9%–16% 的字面量级试排，辅助句可从约 4%–6% 试排。**这是强包装的起步试排区间，不是所有中文/英文的固定字号。**" — `references/screen-score.md`. Translation: "Try the main line at about 9–16% of the frame's short side and supporting lines at about 4–6%. This is a starting range for strong packaging, not a fixed size for all Chinese/English."
9. > "渲染前 `await document.fonts.load('900 100px "FilmSans"', actualText)`，确认返回对应 face 且 loaded，再 `document.fonts.ready`。单独 `document.fonts.check()` 不能证明某字符由指定文件绘出；必须结合 cmap、face 加载和真实截图。" — `references/typography-poster-pairings.md`. Translation: "Before rendering, `await document.fonts.load(…, actualText)`, confirm it returns the right face and it is loaded, then `document.fonts.ready`. `document.fonts.check()` alone can't prove a glyph is drawn from the intended file; combine the cmap, face loading and a real screenshot."
10. > "不要继承“所有动作必须缓动”“所有路径必须弯曲”“必须弹跳”之类绝对表述" — `references/twelve-principles.md`. Translation: "Don't inherit absolute statements like 'every move must ease', 'every path must curve', 'it must bounce'." (Its verification page adds: "不建立一个自动分数代替审美。" = "Don't build an automatic score as a substitute for aesthetic judgment.")

### 2.16 feitangyuan/onetake — PolyForm Noncommercial 1.0.0 (verified: read `LICENSE`)

"Required Notice: Copyright (c) 2026 Patrick. onetake is free for noncommercial use only." → learn the ideas, re-implement in our own code; do not copy `probe.py` or text.
Verified (read): `SKILL.md` §8 + "Hard rules", `scripts/probe.py` header.

1. > "continuity  A boundary is a 0.4 s window in which most of the on-screen area changes identity (fades through the ground are bridged). It is CARRIED when something survives it and visibly moves or scales — the hand, the subject, a container becoming the next thing; ANCHORED when the only survivor is large and unchanged (a frame whose content swaps); BARE when nothing survives." … "score = (carried + anchored/2) / boundaries considered." — `scripts/probe.py`
2. > "**continuity** fails beats that replace each other (carry score < 0.5) — the only leg that failed both rejected Pocket Weather cuts (v1 0.00, v2 0.40) while the accepted films passed (v3 0.75; motion-web 0.56, a warning)." — `SKILL.md` (file claims a calibration on rejected vs accepted cuts)
   Why: the only automatic, calibrated "slideshow vs film" metric found.
3. > "**curves** fails fast moves (> 80 px/frame) in a film without shutter blur." and the curve metric > "Per move: path, t80 (share of the move's duration spent before 80 % of the path is covered), peak px/frame at --fps (normalised to 1920 wide), overshoot." — `SKILL.md`, `scripts/probe.py`
4. > "- **Never let the frame be always in motion.** Rests are what make the bursts land; the reference is still a third of the time." — `SKILL.md`
5. > "- **Never cut on a metronome.** Equal shot lengths read as slides no matter how good each shot is." and > "- **No particles / confetti / speck bursts.** They read as a template." — `SKILL.md`

### 2.17 op7418/guizang-product-video-skill — AGPL-3.0 (verified: read `LICENSE` head, `COMMERCIAL_LICENSING.md`, `assets/starter/NOTICE.md`, README "License")

What AGPL means for us: copying its scripts/text into our skill makes those parts AGPL; distributing the skill, or offering it as a network service, then obliges us to publish the corresponding source under AGPL. Rendered videos are not AGPL works (its NOTICE: "不将用户后来创作的所有内容或渲染的视频自动改为 AGPL 作品" = "does not turn content users create or videos they render into AGPL works"). `assets/fallback/` is separately under BSL 1.1. → Learn, don't copy.
Verified (read): `references/review.md`.

1. > "2 fps 联系表看节奏和构图：`ffmpeg -i final.mp4 -vf "fps=2,scale=384:-1,tile=6x9" -frames:v 1 sheet.png`（前后两半各一张）。" — `references/review.md`. Translation: "A 2 fps contact sheet to judge rhythm and composition … (one for each half)."
2. > "10 fps 条带看每个转场：`ffmpeg -ss <切点前0.4秒> -t 1 -i final.mp4 -vf "fps=10,scale=320:-1,tile=10x1" -frames:v 1 cut.png`。" — same. Translation: "A 10 fps strip for every transition, starting 0.4 s before the cut."
3. > "| 浅色切到深色时中间一片灰 | 长交叉淡化 | 硬切，或者前一镜的主角先模糊退场再切 |" — same. Translation: "Light-to-dark change goes grey in the middle → cause: long crossfade → fix: hard cut, or blur the previous shot's subject out first, then cut."
4. > "**不要为了让数字好看去加没意义的晃动，也不要把数字达标当成片子好看。**" — same. Translation: "Don't add meaningless wobble to make the numbers look good, and don't treat passing numbers as the film being good."

### 2.18 sandeco/mira-animator — PolyForm Noncommercial 1.0.0 + extra permission (verified: read `LICENSE`)

Extra permission (Portuguese, in LICENSE): making lessons, video lessons and social content with MIRA is allowed "inclusive quando esse conteúdo for monetizado" (even when monetised); selling or embedding MIRA itself in a commercial product is not. → Don't copy its text into our skill.
Verified (read): `agents/mira-animator/SKILL.md` ("Direção de movimento").

1. > "| Janela mínima entre eventos focais | 1200 ms | 800 ms | 500 ms |" — translation: "Minimum window between focal events: 1200 ms (serene, default) / 800 ms (natural) / 500 ms (tense)."
2. > "**Regra do repouso.** Todo ciclo contém pelo menos **um trecho de 1 segundo em que nada focal se move**. Só ambiente." — translation: "Rest rule: every cycle contains at least one 1-second stretch in which nothing focal moves. Ambient only."
3. > "1. **Uma ação por vez.** Em qualquer janela de 500 ms, no máximo um acontecimento focal. O resto apoia." — translation: "One action at a time: in any 500 ms window, at most one focal event. The rest supports."
4. > "3. **Antecipação.** Preparação curta antes da ação (recuo, compressão, inclinação, pausa), 8% a 15% do tempo dela." — translation: "Anticipation: a short preparation before the action (recoil, compression, lean, pause), 8–15% of its duration."

### 2.19 AThevon/genjutsu — MIT (verified: read `LICENSE`)

Verified (read): `skills/_jutsu/motion-principles/SKILL.md`, `skills/_jutsu/tells/SKILL.md`, headings of `canvas-generative/references/algorithms.md` (simplex noise, particle pool, flow field, L-system, Lorenz). UI-interaction timings (100–500 ms) don't transfer to film.

1. > "A tell is a default the thesis never asked for." — `skills/_jutsu/tells/SKILL.md`
2. > "| Reflex convergence | Did this choice (layout, type, palette) come from the thesis, or from the model's habit? |" — same (four tell families: invented information, decorative filler, reflex convergence, hollow copy)
   Why: a clean process idea — write the creative thesis first, then every ornament must be named in it.

### 2.20 iart-ai/explainer-video-skills — MIT (verified: read `LICENSE`)

Verified (read): `skills/isometric-animation/SKILL.md`, numeric lines of `explainer-video`, `whiteboard-animation`, `wrapped-video/references/scene-grammar.md`.

1. > "- **True isometric** — all three axes 120° apart; on screen the X/Y ground axes run at **±30° from horizontal**." and > "- **2:1 dimetric ("pixel-art iso")** — tiles drawn 2 wide : 1 tall, so axes sit at **~26.57°** (`atan(0.5)`)." — `skills/isometric-animation/SKILL.md`
2. > "A solid block is a top + two visible side faces. Shade by face so the eye reads volume — **top lightest, left mid, right darkest** (a fixed light direction). This is the single most important trick for believable iso depth." — same
3. > "- **Lift along Z, never scale** to fake height — scaling breaks parallel projection." and `cam.position.set(10, 10, 10);   // equal X,Y,Z → classic iso vantage` — same
4. > "1. **Script** — one core message. Structure: problem → solution → how → payoff. Write tight voiceover (VO); time it at ~2.3 words/second (≈140 wpm). A 60s video is ~138 words." — `skills/explainer-video/SKILL.md`
   Caveat: its iso build uses "`back.out(1.4)`, stagger 0.12s" for every layer — the uniform-stagger + overshoot pattern Emil and motionmaxxing reject.

### 2.21 Short notes (looked at, little to borrow)

- **iart-ai/motion-design-skills** (MIT): textbook UI easing tables, e.g. > "| Hero headline / full-screen | 500-800ms | easeOutExpo |" — `skills/animation-principles/references/easing-curves.md`. Generic.
- **nateherkai/herk-edit-kit** (MIT + use permission): `MOTION_PHILOSOPHY.md` is concrete but prescribes the near-black/vignette/grain-overlay/sparkle look others call slop: > "2. **Black is the canvas.** ~90% of every frame is black or near-black. Negative space is the design." One useful HyperFrames trap: > "11. **Timelines must fill their slots.** HF hides a sub-composition the moment `timeline.duration()` < `data-duration` → black-frame flash. Every timeline ends with `tl.to({}, { duration: SLOT_DURATION }, 0)`. Non-negotiable." — `MOTION_PHILOSOPHY.md`
- **kylezantos/design-motion-principles** (MIT): `references/anti-checklist.md` section "AI-Slop Motion Patterns" names: Pulsing indicators, Blur-everywhere entrances, Hover-scale-on-everything, Stagger-spam-on-every-list, Bouncy-springs-on-utility-actions, Uniform-fade-in-on-every-element, Motion-on-mount-for-static-content (headings verified). UI-only.
- **MoneyMasteryHub/free-claude-video-skills**: README only ("These skills are free for making your own videos, including monetised ones. Please don't sell or re-upload the skills themselves"). No LICENSE file. Skill content is in zips (up to 32 MB); not downloaded.

### 2.22 Awesome lists and marketplaces

- **zhuyansen/awesome-claude-video-skills** (CC0 list; verified: read `LICENSE`, `data/skills.json`, generated 2026-11-30 from agentskillshub.top, 582 entries). Strongest entries in our topic I did NOT open (README/list claims only; licence = list's field): nexu-io/openmotion (17,838★, Apache-2.0, reference video → motion graphics); alchaincyf/huashu-art-motion (8,004★, MIT, "35种艺术风格" = 35 art styles); JohnHeibel/ClaudeAnimationBase (3,375★, MIT, p5.js + p5.brush cartoons); bangtutorial/bang-motion (3,331★, MIT, kinetic type/openers); alexgreensh/anidoodle (2,447★, Apache-2.0); iart-ai/motion-skills (2,445★, MIT, 56 skills); AbubakrChan/product-launch-motion (561★, MIT); sevenevesai/riso-windowseat (328★, MIT, procedural risograph films); tugrawork-creator/saas-motion-kit (321★, NOASSERTION, "variety audit"); deenukhan/animation-styles (259★, MIT, 39 styles); kingselyjoe/video-shotcraft-dsh (195★, Apache-2.0, 152 shot cards); norahe0304-art/30x-video (65★, MIT, "16-law taste codex"). Worth a second pass if time allows.
- **travisvn / ComposioHQ / VoltAgent / hesreallyhim** lists: grep of the READMEs for motion/animation/video/generative/slop found only Anthropic's skills, HyperFrames, product-launch-motion and unrelated tools. Nothing new.
- **skills.sh**: the HTML list is filled by JavaScript (WebFetch saw an empty table), but its public search endpoint `GET https://skills.sh/api/search?q=<term>` returns JSON. Top results by installs: heygen-com/hyperframes skills (hyperframes 1,757,201; hyperframes-animation 1,005,837; motion-graphics 514,768), remotion-dev/skills, emilkowalski/skills (emil-design-eng 499,642; review-animations 351,521), greensock/gsap-skills (gsap-core 103,446; MIT, 19,390★), anthropics/skills algorithmic-art (101,874), iart-ai/motion-design-skills animation-principles (8,312), kylezantos/design-motion-principles (15,804), charlie947 motion-effects (4,881). Several "superpowers" forks with ~1M installs each are AI-video-generation wrappers, not code animation.
- **skillsmp.com**: every request returned HTTP 403 with a Cloudflare "Just a moment..." challenge page; not readable without a browser.

## 3. Looked for and could not find

- **A pure-code claymation / plasticine recipe.** Not in cinecode's 58 or lemo-opuscar's 99 style names (closest: brick-toy, memphis-diorama, paper-popup); lemomo-ai/lemo-animi does stop-motion but its puppets are "drawn by an image model" (list description).
- **Independent evidence that any of these skills produces better films.** All quality claims are self-reported: motionmaxxing calls its "9 of 10 picks" "encouraging, not a benchmark" with "One rater"; echris6's "81,647 frames" and cinecode's "703 public films" measurements are not published as data I could re-run.
- **A DOM/canvas lint that sees text inside WebGL/canvas.** motionmaxxing's lint states it cannot; onetake's probe hooks canvas `fillText`/`drawImage` calls but not WebGL. For three.js films, a check would need OCR or our own scene-graph hooks.
- **Grain/halation/chromatic-aberration values beyond a single number.** Only motionmaxxing (`--grain 0.03`, 0.03–0.06 range, seeded) and the line-boil/risograph recipes give numbers; no pack specifies halation or CA amounts.
- **skillsmp.com content** (Cloudflare challenge) and the **MoneyMasteryHub skills** (zip-only) were not read.
- **Agreement on several core defaults.** The packs contradict each other on: overshoot (motionmaxxing ≤9% late vs huashu/iart back-out everywhere), fades (motionmaxxing "almost nothing fades" vs huashu cross-fades between scenes), frame fill (echris6 60–85% vs onetake "70 % white"), UI tilt (cinecode 30–50° vs motionmaxxing slop N16), cream paper ground (Neel recommends `#f4f1ea`; Anthropic lists it as the top tell). Our skill has to choose per genre and say why.
