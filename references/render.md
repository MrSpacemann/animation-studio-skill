# Rendering: the film page contract and the render command

## The film page

A film is a folder with an `index.html` (plus its own files: fonts, textures, models, data). The page declares itself
with `defineFilm()` and draws each frame from time alone:

```html
<!doctype html>
<html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block}</style>
<script type="importmap">{ "imports": { "three": "/three/build/three.module.js", "three/addons/": "/three/examples/jsm/" } }</script>
</head>
<body><canvas id="c"></canvas>
<script type="module">
import * as THREE from 'three';
import { defineFilm, track, spring, rng, noise1 } from '/lib/film.js';

// ... build the scene once, here or in setup() ...

defineFilm({
  width: 1080, height: 1920, duration: 12, fps: 30,
  async setup() { /* load fonts, textures, models; precompute any simulation */ },
  draw(t) { /* set every moving thing from t, then render */ },
});
</script></body></html>
```

What the page may load (it is served from a made-up host, offline):

| Path | Serves |
|---|---|
| `/...` | files in the film's folder |
| `/lib/film.js` | timing helpers: `track`, `tween`, `spring`, `ease`, `stagger`, `rng`, `noise1/2`, `onTwos`, `seekCss`, `defineFilm` |
| `/lib/styles/<kit>.js` | the style kits (`styles/<kit>/STYLE.md` explains each) |
| `/three/...` | three.js 0.187.0 (`three` and `three/addons/` through the import map above) |
| anything on the internet | **refused, and the render stops naming the address.** Copy fonts, textures and libraries into the film folder. |

A film may keep its own `lib/` folder; its files win over the skill's.

## The rule: every frame is a pure function of t

`draw(t)` sets everything from `t`: positions, poses, opacity, camera, text. It never reads the clock
(`Date.now`, `performance.now`, the time `requestAnimationFrame` passes), never calls `Math.random` (use
`rng(seed)`), and never carries state from the previous frame (no `x += speed`). A simulation (particles, cloth,
a crowd) is either a closed-form function of `t` or precomputed in `setup()` into an array indexed by frame.

Why: the renderer can then jump to any frame, render parts, render twice and get identical pixels, and add motion blur
by drawing between frames. Before the first frame it checks this (draws a moment, another, the first again, then the
same three moments in a fresh page load, one Chrome at a time) and stops if the pictures differ. `Math.random` is seeded the same on every
load, so props scattered once at load time agree between stills, drafts and the final; inside `draw(t)` it still
changes call to call and is refused. CSS animations are allowed if `draw(t)` calls `seekCss(t)`.

## Commands

Run from the skill folder (`cd ~/.claude/skills/animation-studio`; first time: `npm ci`).

```bash
# stills (the look stop, and every quick look): PNGs at chosen seconds
node scripts/render.mjs ~/animation-films/<film>/ --stills 0.5,3,7.2 --out ~/animation-films/<film>/stills

# a draft: half the encode time, JPEG frames, still full size
node scripts/render.mjs ~/animation-films/<film>/ --draft --out ~/animation-films/<film>/out/draft.mp4

# one part only (seconds)
node scripts/render.mjs ~/animation-films/<film>/ --from 4 --to 9 --out ~/animation-films/<film>/out/part.mp4

# the final: PNG frames, slow x264 at CRF 16, music muxed in, motion blur from 8 sub-frames (8× the render time)
node scripts/render.mjs ~/animation-films/<film>/ --blur 8 --audio ~/animation-films/<film>/music.mp3 --out ~/animation-films/<film>/out/film.mp4

# another format of the same page (defineFilm({ formats })): default names get -<format> (out/film-1x1.mp4)
node scripts/render.mjs ~/animation-films/<film>/ --draft --format 1x1
```

**Formats.** One page draws every format the film needs: `defineFilm({ formats: { '16x9': { width: 1920, height:
1080 }, '1x1': { width: 1080, height: 1080 } } })`, and the film code asks `filmFormat(FORMATS)` which one it is
drawing before it builds the scene, so the camera and the caption zone follow the format (the manual kit's demo shows
both). `render.mjs --format` sets `window.FILM_FORMAT` before the page loads; `check.mjs`, `critic-pack.mjs` and
`music.mjs` take the same flag. A format the film does not declare stops with the list it has.

Every video gets a contact sheet next to it (`film.sheet.jpg`). Output, stills included, never goes inside a git
checkout (the renderer refuses). A video is written to `<out>.partial-<pid>.mp4` and renamed over `--out` only when
it is complete, so a failed render never deletes the previous good one. Without `--out`, a part render
(`--from`/`--to`) is named `draft-<from>s-<to>s.mp4` and never replaces the full `draft.mp4`. It checks free disk (3 GB) and memory (2 GB) before starting and stops if free memory falls below
1 GB during the render: one Chrome page, frames streamed straight into ffmpeg, nothing kept on disk.

Measured on the owner's Mac (2 Dec 2026, the PS1 kit demo, 1080×1920 three.js): 6 s of film (180 frames) rendered in
11 s including Chrome start-up; three stills in 1.8 s. `--blur n` multiplies the frame time by n.

**Motion blur:** use at least 8 sub-frames (4 leaves double outlines on fast moves, per motionmaxxing's renderer
notes), and never on a stepped look (pixel art, on-twos, PS1 poses): those are meant to jump. A fast camera move (a
tilt or whip) still strobes at 8 in the skill's test: ease it with `sineInOut` and use `--blur 16` (a 12 s film took
about 20 minutes).

**Music:** `--audio track.mp3 [--audio-from 12.5] [--fade 0.5] [--loudness -14]` starts the track 12.5 s in, fades
the last 0.5 s, brings the mix to −14 LUFS with true peak at most −2 dBTP (the owner's rule), and cuts it to the film. Then the sound check runs
(`references/music.md`, "The mix").
Sources and the licence record: `references/music.md`. Beat grid: frames per beat = fps × 60 / BPM; land
visual hits 2–4 frames before the beat.

**One render at a time:** the renderer takes a lock (two WebGL renders on one GPU can give dark frames; two Chromes
double the memory). A second render waits up to 15 minutes (`--lock-wait s`), then stops with a plain message.

**One render at a time on this Mac.** `render.mjs`, `check.mjs` and `critic-pack.mjs` share one lock (memory: a
second Chrome render once took the machine down). Agents working in parallel queue ("Waiting for another render"),
by design; `--lock-wait` sets how long.

## The automatic checks (`scripts/check.mjs`)

`node scripts/check.mjs <film> [--format 1x1]` samples the film (6 frames a second, plus just after every mark) and
draws each sample twice, with and without the caption layers, so it sees the drawing under the words:

| Line | Level | What it means |
|---|---|---|
| caption over the drawing | FAIL | a caption's text box covers drawing (> 4 % of the box): moments, caption and box are printed |
| caption in a covered zone | FAIL | 9:16 only: a caption's text enters what the app covers with its own text and buttons (top 14 %, bottom 20 %, sides 6 %, the button column on the lower right; `scripts/lib/safezone.mjs`) |
| palette | FAIL | a colour in `defineFilm({ palette })` never renders exactly (±3 per channel) |
| off-palette colours | warn | colours over 0.3 % of the pixels the palette does not name: a converted colour, a tint, or one to declare |
| shades of palette colours | note | lit bands, grain or shadow of a palette colour (fine when the look means them) |
| mostly empty | warn | over a fifth of the frames are ≥ 80 % ground |
| phone-size separation | warn | at 360 px wide, under half of the drawing differs from the ground by 1.5:1 (outlines vanish on a phone) |
| main fill vs ground | warn | in over a tenth of the frames, the drawing's largest colour is under 1.3:1 against the ground (the subject melts into the page) |
| frozen picture | warn | the picture does not change for 2 s or more (a scene that stalled; a held last frame is fine) |
| black frames | warn | a frame is ≥ 98 % near-black on a light ground (a scene that failed to draw, or a cut to nothing) |

Every colour in `defineFilm({ background })` (a place's ground, grout, a paper's second tone) is a declared ground.
Each frame is judged against the declared ground that covers most of it, so a face close-up in the night place is still
judged against night; a frame where none covers 1 % is judged against `ground`.

Run it on every draft and every format. Fix every FAIL; write a sentence in `NOTES.md` for every warn (fixed, or why
it stays). Declare the palette with the colours that should appear exactly on screen (fills, ink, ground, accent),
not tints and not material inputs a light will change (lit 3D: `styles/toon/STYLE.md`, "Exact colours"). An exact
palette does not mean even light: a lamp pool or a shadow side can be a declared colour of its own. Background colours
beyond `ground` (a wall's grout lines, a paper's second tone) go in `defineFilm({ background: ['grout'] })`: every
other palette colour counts as drawing, so pale subject colours near the ground (wax on cream) are not "empty".
Text drawn into the picture (canvas, WebGL) reports itself with `captionBox()` and skips drawing while
`captionsHidden()` (`/lib/film.js`; the editorial kit does both), or the caption check cannot see it. For the caption
check in a 3D set, plan a caption zone the set keeps empty (a wall, a sky) at the look stage and check style frames
early: in the Tidepool test every hit was real (an antenna, a tossed photo's arc, a mug), and each cost a reframe.
Captions must come from `lib/captions.js`, or a film's own text layer carries `data-captions` (blocks:
`data-caption-block`).

Calibrated on the example trailer (2 Dec 2026): the square cut's three known overlaps came out exactly (14.3–15.0 s
"One line.", 20.7–23.0 s "Every day.", 23.2–24.0 s the URL); the version whose outlines rendered #494949 instead
of ink #111111 is named by "off-palette colours" (#494949, 1.0 % of pixels), and its fixed version is not; the toon
demo's caption over the mailbox, which nobody had noticed, failed until it moved. "palette" alone missed the ink bug,
because solid black parts still rendered #111111: that is why the off-palette line exists. A 26 s 1080p film checks
in about 20 s at `--fps 3`.

## Errors and what they mean

| Message | Fix |
|---|---|
| `not a pure function of time` | find the clock read, `Math.random`, or carried state in `draw(t)` (see the rule above) |
| `different picture on two loads` | something read at load time changes per load (the clock, outside data): compute it from a fixed seed |
| `The video came out short` | ffmpeg ended early, usually an audio input; the previous `--out` is kept |
| `never defined window.film` | the page must call `defineFilm({...})` from `/lib/film.js`; check the browser console errors printed with it |
| `tried to load https://... from the internet` | copy that file into the film folder |
| `missing file: /...` | a path typo, or the file is outside the film folder |
| `seek(4.200) failed: ...` | the page's own error at that time; fix the scene |
| `Refusing to write ... inside the git checkout` | write films under `~/animation-films/<film>/` |
