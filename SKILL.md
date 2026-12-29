---
name: animation-studio
description: Use when the owner wants an animated or drawn video made in code - a product launch film or trailer, an explainer, or a social short for Instagram Reels, TikTok or YouTube Shorts - in three.js, canvas or SVG; asks for an animation look (pixel art, PS1 low poly, newspaper-style explainer, 3D cartoon, exploded product drawing, realistic filmed 3D, kinetic type); or says an animation looks like AI slop or generic. Renders frame by frame to MP4 on the Mac. Not for films made only from a product's real screen recordings.
---

# animation-studio

Makes animated films in code that look made by a person with taste, not filled in by a model.

**Why generated films look generated:** wherever nobody decided anything, a model falls back on the most common choice
(dark navy, glowing lines, a globe, particles, Inter, everything fading up). The owner rejected exactly that
(`references/owner-taste.md`). So every choice here is **decided from the subject's own world, written as numbers,
proven on stills beside reference films, checked by scripts on every frame, then judged by fresh eyes** before the
owner sees anything. And avoiding defaults is not enough: every film starts from an idea (a hook, someone to follow,
one surprising image).

"The owner" in these files means the person you make films for (the user). `references/owner-taste.md` holds the
taste this skill was built on: treat it as the starting default and add the owner's own reactions to it.

Setup (once): `cd ~/.claude/skills/animation-studio && npm ci` (Node 22.12+, Google Chrome, ffmpeg; Python 3 and
yt-dlp for studying references with `vendor/youtube_study.py`, see `references/study.md`). Run every script from that
folder. Films live in `~/animation-films/<film>/`, never in a git checkout.

## First: which kind of film?

| Recipe | What | Read |
|---|---|---|
| `launch` | a product launch or trailer: 15–30 s, 16:9 (+1:1), muted, 2–4 words a caption | `recipes/launch.md` |
| `social` | a short story for Reels/TikTok/Shorts: 9:16, 30–90 s, voice-led, someone to follow | `recipes/social.md` |

The recipe holds the story shape, word budget, formats, hooks and ending; `references/story.md` holds what both share.
Films of different kinds use different tools: a rule that names a story shape or a kind of film applies to that one only.

## The workflow: every step leaves a file in the film folder

1. **Scaffold:** `node scripts/new-film.mjs <name> --recipe launch|social [--format 16:9,1:1]` (the kit comes at step 5).
2. **`brief.md`**, including **the idea**: the hook, someone to follow, one surprising image (`references/story.md`).
   A thin line → the idea pass in `references/story.md` (ten options, a fresh subagent picks), or ask the owner.
3. **`generic.md`:** the film a model would make from the bare brief, from a fresh subagent given only the brief's
   first lines (it inherits the owner's rules, so ask it to answer as a typical AI video tool for an anonymous client;
   add the known defaults from `references/slop-tells.md`). Everything in it is banned for this film.
4. **`beats.md`** (one sentence, one picture, one action, a text zone, times), then **`storyboard.mjs`**: timed cards
   at real reading speed; it names every beat held under the reading time.
   **Stop 1, the story:** the owner sees the storyboard (MP4 + sheet) before any art.
   Show the boldest version of the idea, not the safe one: the owner can always tone it down, and a tame first draft
   costs a round (Alexandria: the owner had to ask for "the cooler the better").
5. **`look.md`:** read `references/owner-taste.md`; choose a kit or a new craft tradition (`references/looks.md`),
   2–3 reference films with study packs (`references/study.md`), the numbers table, a layout plan per format, the banned
   list. Numbers, never adjectives. With a kit, start the page from its demo (`cp styles/<kit>/demo/index.html
   <film>/index.html`; set its `FORMATS` to the film's: only the manual demo draws two). Put the palette in
   `defineFilm({ palette })`. Then the generic test on the look itself (a fresh subagent: "describe the look you would
   choose").
6. **Style frames** in the real engine at full size (`render.mjs --stills`, every format), **`check.mjs`** (fix every
   FAIL), **`critic-pack.mjs --stills <the style frames' times>`** + the critic (`references/critic.md`, at most two
   rounds per stage). A short motion test is allowed.
   **Stop 2, the look:** stills sheet, phone sheet, five lines of `look.md`.
   When the owner wants to choose a look, offer five or six that differ in kind (medium, era, dimension, colour), not
   neighbours of one idea, each with one line on why it suits the story (Alexandria took three rounds to find one).
7. **Voice** (social films, or when the owner chooses): `voice.txt` from the approved beats, then `voice.mjs` for the
   voice with word timings (`references/voice.md`); the film's timing follows the voice.
8. **Animate** (`references/motion.md`; three.js: `references/threejs-craft.md`). Draft per format, then
   `check.mjs` per format, `compare.mjs` against the references, `critic-pack.mjs` + the critic. Every warn line gets
   a sentence in `NOTES.md` (fixed, or why it stays). `compare.mjs` flags are questions, not rules: when one pulls
   against `look.md` (e.g. "more motion" against a still, held look), `look.md` wins and `NOTES.md` says why. Update
   `beats.md` and `look.md` whenever the film changes: the critic's brief is built from them.
   **Stop 3, the rough cut:** the drafts and their sheets.
9. **Sound:** `music.mjs previews` with three human-made, free tracks (`references/music.md`); the
   owner picks by ear. A voice is mixed over the music by itself, and so are effects placed in
   `sound/effects.json` (contacts and impacts only, each on its contact frame: `references/music.md`). Check them with
   `ears.mjs` before the owner listens (`references/sound-check.md`): it names what each effect is taken for (an "ok" is worth something; a wrong name alone is no reason to change a sound).
10. **Final:** `render.mjs --blur 8` per format (not for stepped looks: pixel, PS1), a no-music copy for launch films,
    `check.mjs` once more, a still of frame 1, a two-line summary. Lessons go in the film's `NOTES.md` ("Lessons for
    the skill": the owner's reactions verbatim and dated, defaults the film still had); only the agent working with the
    owner moves them into the skill.

**Better models and tools:** every tool here is today's pick, not a rule. `references/upgrades.md` has the current pick for each job,
the one place it is set, and how a challenger is tested. Never write "we don't use X" from one bad result.

## Kits

| Kit | Look | Reference | Start from |
|---|---|---|---|
| `ps1` | 1990s console 3D: 270×480 ×4, ~300-triangle characters, 64-px code-painted textures, vertex wobble, dithered colour | visualizemy raccoon | `styles/ps1/` |
| `pixel` | hand-made pixel art: 180×320 ×6, ramped palette, dithered gradients, 5×7 bitmap labels with leader lines, on twos | 8bit_sciences muscle | `styles/pixel/` |
| `editorial` | newspaper explainer: warm neutrals + ONE accent, flat two-tone shapes, diagram lines, serif captions, year chips, grain | Belltake drones | `styles/editorial/` |
| `toon` | 3D cartoon: cel shading in 3 steps, ink outlines, soft shadows, round-headed characters, big poses | Afterhour Theory "what if" | `styles/toon/` |
| `manual` | exploded product drawing: flat two-tone fills, black ink outlines, clear glass, one accent, labels, assembly guides | an example launch trailer; TE field guides | `styles/manual/` |
| `filmed` | realistic 3D, path-traced by Blender from Python: real materials, one sun, haze, motion blur. Own renderer; about 74 s a frame on a 4-core cloud machine, so days for a whole film | none yet; the Alexandria rematch scene | `styles/filmed/` |

`filmed` does not use the browser: skip `render.mjs`, `check.mjs` and `critic-pack.mjs` for it and follow the steps in
`styles/filmed/STYLE.md` (its runner is `styles/filmed/kit/render3d.py`). The stops stay the same.

Each `styles/<kit>/STYLE.md` holds the numbers, the story devices that suit it, its own mistakes and how to check it.
Shared helpers: `/lib/film.js` (time, easing, springs, seeded noise, `defineFilm` with formats/palette/marks),
`/lib/captions.js` (middle-band captions, accent words, word by word, voice-synced, cut or fade), `/lib/voice.js`,
open-licence fonts in `lib/fonts/`.

## Commands

| What | Command |
|---|---|
| New film | `node scripts/new-film.mjs <name> --recipe launch --format 16:9,1:1` (`--dir` for another folder than ~/animation-films) |
| Storyboard (Stop 1) | `node scripts/storyboard.mjs <film>` |
| Stills / draft / final | `node scripts/render.mjs <film> --stills 0.5,4,9.2` · `--draft` · `--blur 8 --audio <track> --audio-from s`, each with `--format 1x1` for another format (`sound/effects.json` is mixed in; `--no-effects` leaves it out) |
| Automatic checks | `node scripts/check.mjs <film> [--format 1x1]` (caption over drawing, caption in the app's covered zones on 9:16, palette, off-palette colours, empty frames, phone-size separation, frozen picture, black frames) |
| Critic's folder | `node scripts/critic-pack.mjs <film> --refs <study pack ids> [--format 16x9,1x1] [--stills t,t]` then send `critic/prompt.md` to a fresh Opus subagent |
| Music | `node scripts/music.mjs fit <film> --track a.mp3` · `node scripts/music.mjs previews <film> --tracks a.mp3,b.mp3,c.mp3` |
| Sound check that can fail a film | `node scripts/check-sound.mjs <film.mp4>` (loudness, peak, voice over music, silences, effects; `render.mjs` runs it after every video, and a final that fails ends with an error) |
| Sound checker | `node scripts/ears.mjs film <film>` (each effect: what is it taken for?) · `mix <film.mp4> --cuts 3.6,7.8` · `why` · `hits <film>` · `index <folder>` and `find "Fire+Crackle-Rain"` to pick recordings by sound (once: `bash scripts/setup-ears.sh`; `references/sound-check.md`) |
| New effects on a rendered film | `node scripts/sfx-preview.mjs <film> --video <film.mp4> --out <new.mp4> [--from 20 --to 37]` (effects-only films; no new picture render; prints how loud each hit is) |
| Is the new one better? | `node scripts/blind.mjs <now> <new> --out <folder>`: a sound, a voice line, a mix or a film as A and B, same loudness, answers apart (`references/upgrades.md`) |
| Voice with word timings | `node scripts/voice.mjs <film> --voice-id <id>` (Fish Audio S3 Pro; `--service elevenlabs`, or `--align <recording> --local` to time a recording free on the Mac: once `bash scripts/setup-local-timings.sh`) |
| Filmed 3D | `python3 styles/filmed/kit/render3d.py <film> --stills 4.5` · `--preview` (every frame, small) · `--final --minutes 9` (repeat until "left 0") · `--check` · `--encode out.mp4 --audio mix.wav` |
| Measure against references | `node scripts/compare.mjs <film.mp4> --refs <pack or id>,<pack or id>` (same format and brightness as the film) |
| A sheet of images | `node scripts/sheet.mjs <folder> --out <sheet.jpg> --width 360` (`--safe` tints what the app covers on 9:16) |
| Study a reference | `python3 vendor/youtube_study.py '<url>'` (or `--from-file <video.mp4>`; `references/study.md`) |

The film page contract (every frame a pure function of `t`, offline, the determinism check, formats) and every
renderer error: `references/render.md`.

## Sending a video to the owner (every stop and the final)

- **Review it yourself first.** Before each stop, write your own feedback on what you are about to send: what is weak,
  what you did not check, what you would change with more time. Fix what you can, then send it with the rest named.
  On the Alexandria film every self-review the owner asked for found real problems that could have been fixed first.
- **Say only what you checked.** "Every hit is on its frame" means every one was looked at; otherwise name the ones
  you checked.
- **Send a phone copy with it,** about 10 MB: `ffmpeg -i film.mp4 -vf scale=720:-2 -c:v libx264 -crf 28 -preset medium
  -pix_fmt yuv420p -c:a copy -movflags +faststart film-phone.mp4` (copy the sound, never re-encode it: `references/music.md`).
  A full-size file of 100 MB or more may not load on the owner's phone.

## Red flags: stop and re-decide

| The thought | What it means |
|---|---|
| "A dark background with glowing lines will feel premium / techy / like night" | That is the rejected default. Light the subject; take the palette from the subject's world. |
| "I'll add bloom, particles or a lens flare to make it pop" | Filler. Add a real object, a place or detail instead. |
| "The subject is abstract (AI, data, a network), so abstract shapes are fine" | Draw the physical thing it stands for: a liquid, a ticket, a tank labelled WALLET. |
| "It avoids every default, so it's good" | Tidy and safe is the next default. Where is the hook, who do we follow, what is surprising? |
| "I'll see how the look works once it's animated" / "the story will come together in 3D" | Storyboard cards first, stills second. |
| "The caption can sit over it; it's readable" | `check.mjs` fails it. Move one of them, in every format. |
| "The still is approved, so start the long render" | Preview every frame small first and show the critic the movement; a slow render is where a weak landing gets expensive. |
| "One long command will render it overnight" | Commands get stopped. Short batches that save every finished frame lose minutes, not hours. |
| "It looks fine to me; skip the critic" | The maker cannot see its own defaults. Run it. |
| "The owner will tell me what's wrong" | Do the self-review before sending; the owner's time is the most expensive check. |
| "I'll ask the owner to download the sounds" | Look for a route you can reach yourself first (CC0 collections on GitHub). Ask last. A reference film you can't open is different: ask for the file, never guess what is in it. |
| "Most of the frame is ground, but the subject is clear" | The references fill the frame. `check.mjs` warns at 80 %. |
| "The file is called fire.wav, so it sounds like fire" | File names are not evidence. Run `ears.mjs` on every effect, then let the owner listen. |
| "The sound checker says rain, so I'll replace the fire" | It misnames more than half of good recordings. Compare candidates or ask for an ear; don't swap on a name alone. |
| "These two beats look alike, but the words differ" | One sentence, one picture: if thumbnails can't tell them apart, change one. |
| `look.md` says "modern", "sleek", "cinematic", "clean" | Adjectives are where defaults hide. Write numbers. |
| "The square version is just a crop" | Close-ups need their own square framing; check every format. |

## When not to use

- A film built only from the product's real screens and terminal runs: screen recordings, edited. A launch film can
  combine both (animated scenes from here, real captures from there); the owner's launch rules bind either way.
- Studying someone else's video on its own: `references/study.md`.

## Files

`recipes/launch.md` · `recipes/social.md` · `references/owner-taste.md` (reference films, a rejected trailer, the rules) ·
`references/story.md` · `references/looks.md` · `references/motion.md` · `references/data.md` · `references/voice.md` ·
`references/threejs-craft.md` · `references/slop-tells.md` · `references/music.md` · `references/sound-check.md` · `references/study.md` · `references/critic.md` · `references/render.md` · `references/upgrades.md` ·
`styles/<kit>/STYLE.md` · `templates/film/` · `vendor/` (the beat finder and the study script) · `research/` (the dated research behind all of it).
