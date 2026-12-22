# Filmed 3D (filmed)

A shot that looks filmed: real materials, one sun, depth, a camera with weight. Path-traced by Blender's Cycles, driven
from Python, with every object, texture and light built in code (no photos, no downloaded models, no image generator).
Vertical, 24 fps, motion blur.

**References:** none studied yet; the look came from the subject itself (the Antikythera wreck's real cargo, the
mechanism's real dial, tooth counts and inscriptions). Study one before the next film (`references/study.md`).
Made for the Alexandria rematch (22 Dec 2026): one 6.4 s scene of the notebook film rebuilt in 3D. The owner was "very
very impressed by video quality". Kit: `styles/filmed/kit/`. Demo: `styles/filmed/demo/` (that scene).

**Fits:** a real object or place where metal, wood, glass, water, dust or light carry the feeling; a hero shot inside a
film in another look; "what did this really look like". **Does not fit:** explaining how a thing works (the notebook
page still explained the gears better), text-heavy beats, many short scenes on a deadline, faces and people (untried).

## What it costs (say this before the owner chooses it)

Measured on a cloud machine with 4 processor cores and no graphics card:

| Thing | Time |
|---|---|
| One frame, 1080×1920, 16 samples, two at a time | about 74 s |
| The 6.4 s demo (154 frames) | 3 h 9 min |
| One frame, 720×1280, two at a time | about 35 s |
| Building one scene, up to the final render | about 80 min |

So a 96 s film is about 47 h of rendering at 1080p or 22 h at 720p, plus an hour or so a scene. Use it for the scenes that gain the
most, or say the days out loud. A graphics card should be much faster (untried).

## Setup (once per machine)

`python3 -m pip install bpy OpenEXR scipy pillow numpy` (Blender as a Python module, about 430 MB; the demo was made with bpy
5.3.1 on Python 3.13, on Linux). ffmpeg as for the rest of the skill. This look does not use the browser renderer, so
`render.mjs`, `check.mjs` and `critic-pack.mjs` do not run on it: `render3d.py` below has its own checks.

## The steps

A film is a folder with `film.py` (`FPS`, `FRAMES`, `setup(work)`, `frame(t, w, h, spp, work, threads)`): copy the demo's
and change it. Every frame is built from `t` alone. Below, `R` is `python3 styles/filmed/kit/render3d.py <film>`.

1. **One still first** (`R --stills 4.5`): the most telling moment at full size, 48+ samples. Critic, fix, then Stop 2 (the look).
   Time a frame before promising anything.
2. **A small preview of EVERY frame** (`R --preview`, 306 px wide, 8 samples; the demo's 154 frames took about 17 min). Look at `film.jpg`,
   then every single frame around each hit (`--frames 90:108`). Give both to the critic with two or three full-size
   frames: it judges the movement. This is where the demo's weightless landing was caught, before 3 hours of rendering.
3. **Two or three full-size test frames** at the final sample count, one of them the fastest movement. Zoom into the
   edges: fringes and speckled bubbles do not show at preview size.
4. **The final in short batches** (`R --final --minutes 9`, again until "left 0"). Each frame is saved when it is done
   and never rendered twice. Never one long command: on the demo a two-hour command limit stopped both long runs.
   Do not touch the scene files while it runs. After a change, delete the frames it touches.
5. **`R --check`, then `R --encode out.mp4 --audio mix.wav`:** missing or jumping frames, then the MP4 and a phone copy.
   Check every sound hit against the finished frames (`references/music.md`).

## The numbers

| Thing | Value |
|---|---|
| Engine | Cycles on the processor, 16 samples a pixel + denoiser for the final (24 looked the same), 48–56 for a still, 8 for a preview; adaptive threshold 0.05; 6 bounces |
| Scale | 1 unit = 10 cm, real sizes and real proportions for every object |
| Lens | 62° vertical field (9:16), focus on the hero, f/1.05 at this scale (soft only close up and far away) |
| Shutter | half a frame (180°), rigid parts keyed at both ends (`key_shutter`) |
| Light | ONE sun, 0.12° wide, from the side so it rakes across the relief; a dim sky-and-floor world at 0.33 for the reflections; no other lamps |
| Caustics | light traced through waves in numpy, hung over the scene as a slide the sun shines through, so shadows and ripples agree |
| Haze | light lost per unit (R, G, B) .0220, .0093, .0083; sun shafts traced through the same wave picture; added after the render (`water.py`) |
| Materials | base colour + large noise + fine noise + scratches or grain + dirt in the corners (`ao`), all driving roughness too. Metal roughness .18–.33, never 0 |
| Grade | film curve, cool shade, warm light, saturation 1.14, grain 0.7 % |
| Captions | Newsreader 600, 56 px at 1080 wide, 72 px margins, two lines at 64–70 % of the height; the ground under them graded 50 % darker, only a thin shadow on the letters |
| Kit | `blend3d.py`: `lathe`, `plate` (cut metal with holes), `tube`, `box`, `mesh`; `N` (materials in a few lines); `aovs` (haze per sample); `key_shutter`; `settings` |

## What makes it look filmed

- **True facts are the detail.** Real tooth counts, the real Greek month and zodiac names, cargo the wreck really held.
  Invented decoration read as a mantel clock.
- **Three depths in every frame:** something near and soft, the hero, something far in the haze (here bowl and coins,
  the case, the ship).
- **One hero in warm metal against one cool ground.** Everything else stays duller than the hero.
- **Movement around the hero:** grass, fish, bubbles, falling cargo, drifting specks, each slow and each its own.
- **The camera follows, stops a breath early and lets the hero land into the frame.**

## Its mistakes (each one was made on the demo)

- **A landing with no weight.** The case stopped dead, sank through clean sand, and the dust came late. A hit needs, on
  the contact frame: a low corner striking first, dust and a camera jolt; then a rock back, one small overshoot, a
  raised rim of ground, and small things still coming down after it.
- **Jagged white fringes.** Haze from one depth value a pixel tore every soft edge: use `aovs`. A second cause was bare,
  over-lit ground beyond the edge of the caustics slide: make that slide far wider than the view.
- **Random numbers that change with t.** Draw all of an object's random numbers before any `continue` or `if` that
  depends on time, and re-seed at the start of every frame, or pebbles and bubbles jump about.
- **Props read as something else.** A cropped jar looked like a knee, falling jars like squid, a bowl wider than the hero
  made it a toy. Show the telling part (neck and handles), keep near props small, crop nothing at the frame edge.
- **Too much veil.** Haze, bloom and pale sand together went flat and yellow. Set the haze by one test: is the far object still
  a clear, darker shape?
- **A dead ending.** After the hit the shot was a still. Keep a slow push-in, the far object still moving, and one
  last small action near the end (the gears' last tick at 5.9 s of 6.4).
- **Square specks.** Soft dots need a drawing window at least three times their blur.

## Not solved yet

Coins fall past the caption for a moment. The Mac and graphics cards are untried. The demo's sound mix is not in the
kit; its sources and rules are in `references/music.md`.
