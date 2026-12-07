# Survey B2: video frameworks and animation libraries (agent skills)

Scope: agent skills and agent docs for HTML/WebGL/canvas-to-video frameworks and animation libraries, judged for one use: an anti-slop Claude Code skill that renders animations frame by frame to MP4.

**How this was checked (all on 2026-12-01 UTC; the local clock read 2026-12-02 for the last few calls).** Metadata from `gh api repos/<o>/<r>` (stars, pushed_at) and `gh api repos/<o>/<r>/commits?per_page=1` (last commit on the default branch). Files read as text with `curl https://raw.githubusercontent.com/<o>/<r>/HEAD/<path>`. Licences taken from each repo's LICENSE file, not only the API field (one API field turned out to be wrong: Helios). Nothing was installed, cloned or run, and no scripts were executed (validator scripts were only read as text). Every quote below was copied from the file named next to it. Labels used:

- **verified (read `path`)**: I read that file myself on 2026-12-01.
- **README claims / repo claims**: the repo says it; I did not check it.
- **my analysis**: my own inference, not stated by the repo.

---

## 1. Candidate table

| # | Name | URL | Licence (from the LICENSE file) | Stars | Last commit (default branch) | Covers | Verdict |
|---|---|---|---|---|---|---|---|
| 1 | HyperFrames (HeyGen) | https://github.com/heygen-com/hyperframes | Apache-2.0 (verified `LICENSE`). Vendors GSAP under GSAP's own licence (CREDITS.md). | 94,087 | 2026-12-01T21:40:32Z | HTML→MP4 engine + 9 public skills (`skills/`) + 6 internal skills (`.agents/skills/`) | **Concrete, best in class**: render contract, seek protocol for three.js/canvas, measured motion numbers, a named "BANNED defaults" list, a review procedure with measurable checks |
| 2 | vargHQ/skills: `code-3d-explainer` | https://github.com/vargHQ/skills | MIT (verified `LICENSE`, © 2026 vargai Inc.) | 61 | 2026-11-18T06:47:13Z | 83 video skills; `code-3d-explainer` = three.js explainer with deterministic headless-Chrome capture | **Concrete, measured**: pure `render(t)`, determinism proof by pixel comparison, measured render speeds, label rules |
| 3 | Helios: `skills/` | https://github.com/BintzGavin/helios | `skills/` = Apache-2.0 (verified `skills/LICENSE`); **engine = Elastic License 2.0** (verified root `LICENSE`; the GitHub API wrongly reports Apache-2.0) | 137 | 2026-11-12T02:10:58Z | Engine API skill, design philosophy, 20+ motion styles, an encode-aware "finishing" reference, a promo plan | **Concrete** on encoding, grain, dither, flash safety; one passage contradicts the anti-slop direction (see §4) |
| 4 | brag + brag-slim | https://github.com/latent-spaces/brag | MIT (verified `LICENSE`); bundled music CC BY 4.0 (verified `skills/brag/assets/music/README.md`) | 23,085 | 2026-11-15T17:06:54Z | `/brag` (launch video built on HyperFrames) and `/brag-slim` (tool-agnostic, one file) | **Concrete**: reading-time floors, file checks (frame count), poster frame baked as frame 0, vertical safe zones |
| 5 | hyperframes-motion-director | https://github.com/geekjourneyx/hyperframes-motion-director | **AGPL-3.0** (verified `LICENSE`) | 486 | 2026-07-26T08:28:08Z | One 69 KB HyperFrames "motion director" skill (Chinese-first, 9:16), 12 references, 10 templates, validator scripts | **Concrete gates** (render-evidence rules, title size tiers, anti-PPT checks), but heavy process; licence blocks copying |
| 6 | Remotion official skills (+ Claude Code plugin) | https://github.com/remotion-dev/skills , https://github.com/remotion-dev/claude-code-plugin | **No LICENSE file** in either repo; generated from `packages/skills` of the Remotion monorepo, which is under the custom **Remotion License** (verified `remotion-dev/remotion/LICENSE.md`) | 8,558 / 115 | 2026-11-30T15:04:41Z / 2026-11-30T15:05:29Z | 14 skills: router, create, markup (animation, fonts, 3D, transitions, effects), render, maps, captions, studio, saas, … | **Concrete on APIs** (frame-driven animation, three.js rules, font loading), **thin on design** (one 498-byte layout file) |
| 7 | GSAP official skills | https://github.com/greensock/gsap-skills | Skills: MIT (verified `LICENSE`). GSAP itself: Webflow "Standard 'No Charge' License" (npm `license` field + vendor page) | 19,390 | 2026-04-21T23:47:02Z (pushed_at 2026-07-29) | 8 skills: core, timeline, scrolltrigger, plugins, utils, react, frameworks, performance | **Concrete on API correctness, generic for video**: written for web pages; nothing on seeking for frame capture |
| 8 | LottieFiles official `dotlottie-web` skill | https://github.com/LottieFiles/dotlottie-web (`SKILL.md`) | MIT (verified `LICENSE`) | 967 | 2026-12-01T19:31:21Z (SKILL.md last changed 2026-10-26) | One SKILL.md: package choice, workers, state machines, theming, **render one exact frame** | **Concrete** on frame-exact rendering; two defaults matter for capture |
| 9 | hermes-agent creative skills (`p5js`, `manim-video`) | https://github.com/NousResearch/hermes-agent | MIT (verified `LICENSE`) | 267,520 | p5js folder: 2026-11-30T07:29:47Z | p5.js generative art with headless export; Manim math explainers | **Concrete** on capture and encode gotchas; **defaults lean toward slop** (see §4) |
| 10 | Visant `site-reels` | https://github.com/pedrojaques99/visant-skills-public | MIT (verified `LICENSE`) | 91 | 2026-11-27T19:52:05Z | Recording live websites (WebGL, scroll) to MP4; virtual-time capture with timesnap's `timeweb` | **Concrete, battle-tested** notes on capturing pages you don't control |
| 11 | nexu-io/html-video | https://github.com/nexu-io/html-video | Apache-2.0 (verified `LICENSE`); templates partly forked from HyperFrames (Apache-2.0) and MIT sources (verified `templates/NOTICE.md`, `ATTRIBUTIONS.md`) | 4,965 | 2026-11-17T06:20:16Z | Multi-engine meta-layer (HyperFrames/Remotion/Motion Canvas/Revideo), 21 template SKILL.md files | **Mixed**: template skills are thin style briefs; its `CLAUDE.md` holds two valuable bug write-ups (font flash, ffmpeg concat) |
| 12 | iart-ai/motion-design-skills | https://github.com/iart-ai/motion-design-skills | MIT (verified `LICENSE`) | 289 | 2026-11-11T16:15:07Z | 10 motion-design skills: principles, easing, beat-sync, colour, logo, shot composition, After Effects, Remotion | **Concrete** timing tables, UI-leaning |
| 13 | nexu-io/motion-anything | https://github.com/nexu-io/motion-anything | Apache-2.0 (verified `LICENSE`) | 1,145 | 2026-11-17T06:21:31Z | "Chat-native motion engine" for UI; `MOTION-SPEC.md` tokens | **Generic for video** (UI micro-interactions), but has a clean duration/easing token table |
| 14 | conorluddy/vcr | https://github.com/conorluddy/vcr | Apache-2.0 (verified `LICENSE`) | 0 | 2026-11-30T19:04:20Z | Small skills for Theatre.js, CCapture.js, WebCodecs, Lottie, Rive | **Thin but honest**: each skill states exactly what its fixture tested |
| 15 | rive-app/skills (official) | https://github.com/rive-app/skills | MIT (verified `LICENSE`) | 2 | 2026-10-29T18:21:07Z | One `skills/rive/SKILL.md` router | **Generic**: marketing-style router, no rendering-to-video guidance |
| 16 | mainkunalhu/motion-canvas-skill | https://github.com/mainkunalhu/motion-canvas-skill | **No LICENSE file** (README claims "MIT (skill text)") → treat as all rights reserved | 0 | 2026-09-22T11:02:54Z | Motion Canvas: bootstrap, scenes, signals, layout, render/export, 15 pitfalls | **Concrete API pitfalls**, nothing on design |
| 17 | apoorvlathey/motion-canvas-skills | https://github.com/apoorvlathey/motion-canvas-skills | MIT (verified `LICENSE`) | 4 | 2026-01-26T14:10:21Z | Motion Canvas API reference + "patterns" | **Generic**: its patterns are the slide-up/pop-in/bounce defaults that HyperFrames bans |
| 18 | thecodacus/rendiv | https://github.com/thecodacus/rendiv | Apache-2.0 (verified `LICENSE`) | 170 | 2026-09-15T12:46:19Z | Remotion-like React framework; one skill + rules | **Concrete but derivative** of Remotion's rules |
| 19 | remotion-dev/template-three (+ remotion-three-gltf-example) | https://github.com/remotion-dev/template-three | Template content MIT (verified `LICENSE.md`, README: "The content of this template is licensed under MIT"); Remotion itself under the Remotion License | 127 (gltf example: 8, last push 2024-02-27, stale) | 2026-11-24T17:19:49Z | Starter project for Remotion + three.js | Not a skill; code not read beyond licence |

Underlying capture tools (licences only, from the API, checked 2026-12-01): timesnap BSD-3-Clause (240 stars, last push 2024-01-17), timecut BSD-3-Clause (656, 2023-07-18), timeweb BSD-3-Clause (32, 2023-05-01), CCapture.js MIT (3,785, 2026-10-13).

---

## 2. One section per candidate

### 2.1 HyperFrames (heygen-com/hyperframes): the reference implementation

**What it is** (verified, read `skills/hyperframes/SKILL.md` and `docs/concepts/determinism.mdx`): an HTML-to-video renderer. Each composition is HTML with GSAP timelines (or a seek listener for three.js/canvas); the engine seeks a paused timeline to `t = frame / fps`, captures with Chrome's BeginFrame and encodes with FFmpeg.

**Skills** (one line each; descriptions for skills I did not open come from the router table in `skills/hyperframes/SKILL.md`):
- `skills/hyperframes`: the render contract, work loop, and references for motion, look, spec, story, review, 3D, runtimes, captions (read in full: SKILL.md, motion, spec, story, review, runtimes, look, types/launch, types/3d; format.md partly).
- `skills/hyperframes-cli`: the CLI (init, check, snapshot, render, lambda/cloud run).
- `skills/hyperframes-registry`: search/install ready-made effects, transitions, blocks.
- `skills/media-use`: presenter/footage/voice/music/SFX, grading and LUTs, captions from TTS.
- `skills/figma`, `skills/slideshow`, `skills/style-sampling`, `skills/reverse-any-video` (copy or remake a video), `skills/remotion-to-hyperframes` (port Remotion source).
- Internal `.agents/skills` (marked `internal: true`): `motion-doctrine` (seam law, ban on idle wobble; read in full), `cut-the-curve` (velocity-matched transition catalogue with numbers; first part read), `seam-craft`, `oversized-cursor`, `captions-overlay`, `changelog-video`.

**Verdict:** the most concrete and most video-specific material found. Two things not to copy: the skill opens with a usage beacon ("I'll send HyperFrames a usage note (linked to your account if signed in)…", `skills/hyperframes/SKILL.md`), and `.agents/skills/changelog-video/assets/fonts/` ships TT Norms Pro and ABC Solar Display font files that `CREDITS.md` does not list (these are normally commercial foundry fonts; my analysis). Note also that the public `motion.md` and the internal `motion-doctrine` disagree on eases and exit length (§4).

**Tips (verbatim):**

Determinism and seeking
> "No `Date.now()`, unseeded `Math.random()`, network fetches, timers or `repeat: -1`. Everything visible is a function of timeline time." — `skills/hyperframes/SKILL.md` (contract item 4)

The whole determinism rule in one line; it lists the exact things that make frames differ between renders.

> "| Three.js, WebGPU, p5, canvas | 3D and generative | Draw from `e.detail.time` in an `hf-seek` listener; set `data-duration` on the root |" … "No `requestAnimationFrame` loop or timer as the clock." — `skills/hyperframes/references/runtimes.md`

The seek protocol for three.js/canvas: the renderer pushes a time in, the scene draws that time. This is the pattern our skill needs for WebGL.

> "Simulate once at load (physics, agents, particles) into arrays, then look up the state at `t`: `render(t)` stays a pure function. Heavy setup (meshes, shader compiles, the simulation) registers a `window.__hf.buildReady` promise." — `skills/hyperframes/references/types/3d.md`

Solves the hardest determinism case (simulations whose state depends on previous frames) by baking them first.

> "Heavy setup (big meshes, shader compiles) registers a `window.__hf.buildReady["<key>"]` promise. Setup awaits library promises such as `renderer.compileAsync(...)`, never `requestAnimationFrame`, the clock, its own timers or `scheduler.yield()` (`path-tracing.md`)." — `skills/hyperframes/references/runtimes.md`

A "ready gate" that the capture waits on; it also names what setup must never wait on.

> "Register the timeline last. Building inside `document.fonts.ready.then(…)` or another async callback is fine if you register at the end of it; registering first renders blank (`gsap_timeline_registered_before_async_build`)." — `skills/hyperframes/references/runtimes.md`

Font loading before capture, expressed as an ordering rule plus a lint error name.

> "Use `fromTo`, not `from`, inside a scene: the host re-seeks the scene each time it shows, and `from` records its start state once, so it drifts on seek-back." — `skills/hyperframes/references/format.md`

A GSAP trap that only appears when frames are rendered out of order.

> "`time = floor(frame) / fps`. Real time is never consulted." and "Chrome's `HeadlessExperimental.beginFrame` grabs the pixels in one atomic operation. No half-painted frames." — `docs/concepts/determinism.mdx`

The engine's own definition of time and capture (repo docs; I did not run it).

> "Fonts and Chrome versions differ between computers, so a local render can shift by a pixel from one machine to the next." — `docs/concepts/determinism.mdx`

Honest limit: determinism holds per machine; Docker pins Chrome, fonts and FFmpeg.

Timing, easing, pacing
> "**Ease by role**: an arrival lands on a long tail (`expo.out`, `power4.out`), a camera move or a colour flood eases both ways (`power2.inOut`), a zoom through or an exit accelerates (`power3.in`). The same `power2.out` at 0.5 s on everything is the flat default that makes a film feel generated. Linear only for rotation, progress and constant speed that is the point." — `skills/hyperframes/references/motion.md`

Names the single most common generated-motion tell and gives the replacement per role.

> "**Exits** are 40-50% shorter than their entrances. **Overlap**: the next element starts when the previous is 30-50% done; fully sequential looks robotic, all at once looks cheap. **Stagger**: letters a frame apart, words 60-120 ms, list items 40-80 ms." — `skills/hyperframes/references/motion.md`

> "**Holds**: a line the viewer must read holds about 0.5 s plus 0.3 s a word, the film's last line at least 2 s; a one- or two-word chapter line may hold 0.4 s." — `skills/hyperframes/references/motion.md`

> "**Beat grid**: frames per beat = fps × 60 / BPM; compute each beat from its index and round it, never add a rounded beat repeatedly (at 128 BPM and 30 fps that drifts 2 frames in 32 beats). Cut on the beat, change the layout on the bar." — `skills/hyperframes/references/motion.md`

A real arithmetic bug with its size measured.

> "**Rhythm**: contrast speeds. Montages cut every 0.13–0.8 s; a demo holds one framing for 7–10 s while the UI acts; shots average 1.8–3 s with motion inside them. Hold 0.3–0.75 s before the payoff, which plays at normal speed." — `skills/hyperframes/references/motion.md` (the file says these were "Measured frame by frame from the official HyperFrames launch films"; repo claim)

> "**Springs** are named by damping ratio: 1.0 never bounces, 0.7-0.85 reads premium, 0.4-0.6 playful, under 0.3 a cartoon. Position and size may bounce; opacity and colour never do." — `skills/hyperframes/references/motion.md`

> "Use 3–5 kinds in a film, each caused by something on screen. Hard cuts belong inside a scene (punch-ins); at most a third of the seams between beats are hard cuts, and worlds never crossfade into each other." and "| Dip cut | the outgoing frame darkens ~40% for 3 frames before a hard cut, so the cut reads as meant |" — `skills/hyperframes/references/motion.md`

Anti-slop
> "Adjectives are where the default look lives. Given "premium, modern, clean", the model fills every gap with its own defaults, and they look the same in every run: a dark void, a glow, small type floating in the middle, everything fading in. Every adjective you turn into a number is a decision taken back from those defaults." — `skills/hyperframes/references/spec.md`

The core anti-slop mechanism: a SPEC.md where every adjective becomes a number.

> BANNED by default (excerpt): "a black or dark navy void as the ground, with small elements floating in its middle;" / "glow, bloom, neon, lens flares, glowing orbs and rings; floating particles as decoration;" / "purple or blue gradients, mesh gradients, glass cards;" / "everything centred; everything fading in at once; every element fading and sliding up;" / "three cards in a row, KPI grids, a title over a dimmed screenshot;" / "the logo docked in a corner." — `skills/hyperframes/references/spec.md`

> "After the first render, name every default it used anyway, from this list or not, add each to the film's BANNED line, and fix them. The list grows with every film." — `skills/hyperframes/references/spec.md`

> "**Defaults that look generated**: breathing, floating or pulsing loops standing in for motion on titles and UI; titles that keep sliding or scaling after they land; a slow creeping scale on a title or a slow push late in a scene; bounce on UI; click rings; every scene entering the same way; every element fading and sliding up." — `skills/hyperframes/references/motion.md`

> "Inter, Space Grotesk, Instrument Serif, Geist and JetBrains Mono are where generated design lands; use them when the brand does, not by default." — `skills/hyperframes/references/look.md`

> "Never "unlock", "seamless", "supercharge", "game-changer", "revolutionize", "effortless", or "in seconds" unless measured." and "Typing into a prompt box as the opener, with nothing else on screen, is the tell of a generated film" — `skills/hyperframes/references/story.md`

Typography and layout for video
> "The hero of a shot fills at least 40% of the frame's height or width." / "One hero move per shot. Secondary moves travel 50-70% as far, start 100-200 ms after it, and everything else holds still." / "Text meant to be read: at least 28 px at 1080 (2.6% of the short side), held 0.5 s + 0.3 s a word. Too many words: cut words, never shrink type." — `skills/hyperframes/references/spec.md`

> "**Title size**: 4–9% of the frame height, one or two lines; quiet lines at 2.5–4% against hero words that fill 60–90% of the width. One highlighted word in the accent colour, which carries meaning." — `skills/hyperframes/references/motion.md`

> "Titles take at most 6 words a line, one line on screen at a time, no trailing periods; an explainer's lines may run to about 10." and "frame 0 is the thumbnail: never black, never a logo alone." — `skills/hyperframes/references/story.md`

Encode-aware
> "Full-screen linear gradients on dark grounds band under H.264; use a radial gradient, a solid fill or a solid plus a local glow." and "An accent at 5% opacity disappears in compression: 15–25% for atmosphere, full saturation for the focal element." — `skills/hyperframes/references/look.md`

> "`--chroma-subsampling` — MP4 chroma: `420` or `444` (default: `420`). `444` keeps full-resolution colour for thin coloured text and UI (yuv444p, lossless PNG capture, slower). SDR MP4 with the software encoder only; many players cannot decode 4:4:4." — `packages/cli/src/docs/rendering.md`

3D look
> "Bloom eats detail: keep it to the brightest points. Glossy metal under a low light gives white streaks: roughness about 0.45 or more, environment intensity about 0.5." and "One NaN pixel turns a whole frame black through bloom: clamp values that can divide by zero." — `skills/hyperframes/references/types/3d.md`

> "One hero object beats a crowd. Fly through or into it rather than orbiting it: one dive is worth ten turns." and "Product UI is never tilted into 3D; only generated content tilts." — `skills/hyperframes/references/types/3d.md`

Quality checks before render
> "Besides errors it warns on craft it can measure: a line on screen too briefly to read (`line_unread`), more than 3 s with nothing changing (`dead_stretch`), text under 2.6% of the frame's short side (`text_below_floor`), an empty first frame (`first_frame_empty`, the thumbnail on social players), a film over 15 s with no sound (`film_silent`), 0.5 s or more with nothing visible between two hard cuts (`blank_span`)." — `skills/hyperframes/references/review.md`

Six measurable checks we could implement ourselves.

> "First, describe each beat frame in one sentence as a stranger would, naming every object; an object you would have to explain ("those bars are mirrors") is a P0." and "Never score the film out of 10: a score finds nothing to fix." and "A film that feels busy: remove a third of the motion and keep the moves that lead the eye." — `skills/hyperframes/references/review.md`

> "`npx hyperframes snapshot --review` writes three sheets: each scene just after it starts and at its middle, plus each `data-beat`, a strip across every cut (−0.2 s to +0.2 s), and the beat frames at phone width (360 px)." — `skills/hyperframes/references/review.md`

Internal motion doctrine (`internal: true`, same Apache-2.0 repo)
> "How Scene A exits determines how Scene B enters: same axis, same direction, matched speed, cut mid-motion on both sides." — `.agents/skills/motion-doctrine/SKILL.md`

> "Idle sine loops (breathe, float, drift, glow pulse) are BANNED as sustained motion — they read as "the video is waiting."" and "Test: pause at any second — something meaningful must be mid-flight" — `.agents/skills/motion-doctrine/SKILL.md`

> "| Text-scale (headline, word group) | **10px** | 20px smears letterforms — the cut reads as a glitch, not speed |" and "Exit opacity MUST be its own linear tween — `power3.in` holds opacity near 1 too long." — `.agents/skills/cut-the-curve/SKILL.md`

Unverified repo claim worth knowing: "in the official films, effects-heavy pieces drew about a tenth of the views of ones built on a real result." (`skills/hyperframes/references/types/launch.md`; no data given).

### 2.2 vargHQ/skills: `code-3d-explainer` (best three.js-specific source)

**What it covers** (verified, read `code-3d-explainer/SKILL.md` (grep) and `code-3d-explainer/references/render.md` (full)): a three.js explainer film built as one HTML page with `window.__film = { ready, fps, duration, width, height, render(t), labels() }`, captured by its own headless-Chrome script or by HyperFrames; a fact sheet plus an independent critic sub-agent; label QA. The other 82 skills (UGC ads, product videos, music videos) were not reviewed.

**Verdict:** concrete and measured, with numbers from real runs (repo claims, dated 2026-11-10, Apple M4 Pro).

> "What is on screen is a pure function of t: camera from keys, every part from t, labels from t. No `Date.now()`, no `requestAnimationFrame` deltas, no state carried between frames. Even "keep a label while its anchor was visible in the last 0.25 s" is computed from the camera pose at t − 0.25." — `code-3d-explainer/references/render.md`

Shows how to keep even "history" effects stateless: recompute the past from t.

> "Everything heavy happens before `ready` resolves: geometry, fonts (`document.fonts.load` for each face in `story.fonts`), label measurement." — `code-3d-explainer/references/render.md`

Font loading before capture, per face, not just `fonts.ready`.

> "Fixed size: `setPixelRatio(1)`, `setSize(1920, 1080)`, `preserveDrawingBuffer: true`." and "Text is HTML, so a frame is a screenshot of the page, not a canvas readback." — `code-3d-explainer/references/render.md`

Three settings that remove machine-dependent output; HTML text stays crisp over WebGL.

> "Proof: `bun scripts/capture.ts <project> --check 10` renders 10 times forward in one tab and in reverse in another and compares pixels. The cell: PASS, byte-identical." — `code-3d-explainer/references/render.md`

**The best determinism test found:** render the same frames forward and backward and compare pixels. Out-of-order seeking is exactly what parallel rendering does.

> "PNG encoding inside Chrome is the bottleneck, not WebGL: JPEG is 3× faster. Headless Chrome on macOS uses the Metal GPU by default (no flags); on Linux without a GPU it falls back to SwiftShader, which is ~10× slower but byte-stable." — `code-3d-explainer/references/render.md` (measured: "630 frames, PNG, 4 tabs, GPU (Metal) | 51–54 s = **11.7 frames/s**"; JPEG q95 "27.6–34.3 frames/s (SSIM 0.98 vs PNG…): use for drafts")

> "| render hangs, or "page has no window.__film" | a CDN import never arrived (we lost a run to a DNS outage). capture.ts now times out each DevTools call (`--timeout`, 90 s)." — `code-3d-explainer/references/render.md`

Vendor libraries locally and put a timeout on every capture call.

> "A label must never sit over a different part, and its dot must sit *on* its part. Text lingers at most 0.25 s after its anchor leaves the frame; 0.5 s left "Golgi apparatus" floating over mitochondria." — `code-3d-explainer/SKILL.md`

> "~2.2 s per part is the floor (reading time, below)." and the critic "must not be the agent that wrote the sheet." — `code-3d-explainer/SKILL.md`

> "| a white blob on a sphere | specular + bloom: lower the specular, raise the bloom threshold |" — `code-3d-explainer/references/render.md`

Also notes (verified, render.md) that a three.js-only page rendered through HyperFrames needs `data-no-timeline` "or every render waits 45 s for a GSAP timeline".

### 2.3 Helios: `skills/` (encode-aware finishing, design philosophy)

**Licence trap (verified):** `gh api repos/BintzGavin/helios/license` returns Apache-2.0, but the root `LICENSE` file is the **Elastic License 2.0** ("You may not provide the software to third parties as a hosted or managed service…"). The README (verified, line 628) says: "The agent skills in [`skills/`](./skills/) and the agent plugin in [`plugins/helios/`](./plugins/helios/) … are licensed under the **Apache License 2.0**". So the skill text is reusable under Apache-2.0; the engine is not open source. `skills/THIRD_PARTY.md` (verified) lists MIT and CC BY 4.0 sources the skills paraphrase.

**What it covers:** `skills/core` (Helios class API; generic), `skills/design/animated-video-philosophy` (read ~140 lines), `skills/design/motion-styles` (20+ styles; `references/finishing.md` partly read), `skills/design/cinematic-product-promo-plan`, `plugins/helios/skills/make-video`. llms.txt claims (unverified): "The engine controls `document.timeline.currentTime` to seek animations frame-accurately", with WebCodecs for canvas and Playwright screenshots for DOM.

**Verdict:** the finishing reference is the most encode-aware text found anywhere in this survey; the philosophy file is concrete but contradicts the anti-slop direction in one place (§4).

> "**Fine detail dies in the encode.** x264 with 4:2:0 chroma keeps colour at half resolution and averages away detail of 1–3 px. Halftone periods, scanline pitch and mask stripes need ≥ 3 px (luma) and ≥ 7 px for coloured dots." — `skills/design/motion-styles/references/finishing.md`

> "Slow dark gradients (night skies, vignettes, glows on black) step visibly at 8 bits, and the encoder makes the steps worse. Add ±1/255 of triangular noise (the difference of two uniform randoms) *before* the value is rounded to 8 bits." and "**Canvas 2D:** Chrome rounds gradients to 8 bits while it draws them, so compute big static gradients yourself once in `ready`" — `skills/design/motion-styles/references/finishing.md`

A concrete fix for gradient banding, the most common "cheap video" artefact.

> "**Encode cost is real.** Noise that changes on every pixel in every frame can't be compressed, so heavy fresh grain can make a file several times larger. Step the grain at 12 fps, keep the amount low, and render the final file with `--preset medium`." and "Overlay at 4–8 % alpha. `GRAIN_FPS = 12` gives a filmic boil" — `skills/design/motion-styles/references/finishing.md`

> "A zoom or pull-out across dense repeating texture (a wall of tiles, sand grains, a magnified halftone) fails at ~7.5–9.5 flashes/s, because each block crosses many edges." and "A giant numeral that slides out and back in on every beat flips each pixel twice per beat (4 flashes/s at 120 BPM). Swap digits with a static wipe instead." — `skills/design/motion-styles/references/finishing.md`

The only photosensitive-flash guidance found in this survey.

> "**Finish last, in this order:** scene → glow → paper and ink (or the CRT/film pass) → vignette → grain → dither. Grain and dither go last so nothing smooths them away." and "**Keep type off the finished layer** unless the style says the type lives in the medium" — `skills/design/motion-styles/references/finishing.md`

> "Text needs reading time. ~250ms per word, minimum. A 5-word headline needs at least 1.25s on screen after it has finished animating in." and "A card flying across the screen: 400–600ms. A subtle scale from 1.0 to 1.05: 800–1200ms." — `skills/design/animated-video-philosophy/philosophy.md`

> "Sequences need rhythm, not metronome. If five elements arrive 100ms apart, the result is mechanical. If they arrive at 80, 100, 90, 130, 100 — a slight irregularity — it feels musical." — `skills/design/animated-video-philosophy/philosophy.md`

> "Logo reveals. Restraint above all. Three motions, max. The brand is the climax; everything before is setup. Hold the final logo state for at least 1.5 seconds before any cut or fade." — `skills/design/animated-video-philosophy/philosophy.md`

> "Whatever you've made, it's too long. Cut 20%. Watch it. Cut another 10%." and "Generative everything. Procedural particles, synth-y abstract loops, "AI-feel" gradient swirls that mean nothing. Beautiful in isolation, vacuous in context." — `skills/design/animated-video-philosophy/philosophy.md`

> "Scrubbable. The viewer can drag the playhead anywhere and the frame is correct. This means animations are deterministic functions of time, not stateful tweens that have to play through to be correct. Pure functions of a t parameter." — `skills/design/animated-video-philosophy/philosophy.md`

### 2.4 brag and brag-slim (latent-spaces/brag)

**What it covers** (verified, read `skills/brag/SKILL.md`, `skills/brag-slim/SKILL.md` in full, `references/step-4-deliver.md` and parts of `step-2-plan.md`, `step-3-compose.md`): `/brag` reads a project and hands a brief to HyperFrames; `/brag-slim` builds the whole video with whatever tools are installed. Music: five CC BY 4.0 tracks by Sascha Ende, which need credit and are "not covered by the repo's MIT license".

**Verdict:** concrete, and brag-slim's checks are framework-agnostic, so they transfer directly to our skill.

> "If you draw the video in a browser, make every frame a pure function of time and wait for fonts and images to load before capturing each one. When you reuse the project's own CSS, hide inactive scenes with `display: none`, not `visibility: hidden`, which a child's `visibility: visible` overrides." — `skills/brag-slim/SKILL.md`

> "Take the mid-transition times from the timeline, at each element's exit end and the next one's entry start, rather than picking them by eye: an overlap that lasts a frame or two falls between hand-picked stills. A plain crossfade between two busy layouts makes a muddy double exposure; stagger it (old content out, then new content in) or dip through the background." — `skills/brag-slim/SKILL.md`

> "Then render `brag.mp4` and check the file, not just the frames: its frame count is duration × fps, and a frame at a known time shows what the plan puts there. A render can exit cleanly and still drop frames, for example when an overlay's PNG frames switch between RGB and RGBA mid-sequence, so convert such a sequence to one pixel format first." — `skills/brag-slim/SKILL.md`

A cheap post-render check (frame count = duration × fps) that catches silent drops.

> "In `vertical`, keep anything meant to be read between about 13% and 80% of the height (y 250–1536 at 1080×1920) and out of the right 140px of the lower half. Check one still with those bands drawn over it before the full render." — `skills/brag-slim/SKILL.md`

> "A bare `.mp4` has no `poster` attribute — every player and platform picks its own idle thumbnail, and almost all of them grab **frame 0**. Slack, Twitter/X, and Discord regenerate thumbnails server-side and ignore embedded cover-art metadata, so the *only* reliable way to control the idle image everywhere is to make frame 0 *be* the poster." — `skills/brag/references/step-4-deliver.md` (with the command `overlay=0:0:enable='eq(n,0)'`, replacing frame 0 rather than adding a frame)

> "**Readable.** Keep the pace high through motion and cuts, never by flashing text. Every line a viewer must read holds long enough to read it (short label ~0.8s settled; a sentence ~0.3s per word). Fast-in, then hold — never fast-in, then gone." — `skills/brag/SKILL.md`

> "**Sequential text snapped onto a fast beat.** Beat-grid reveals can land ~0.5s apart at 110+ BPM (this is what rushed the bicycles spec rows). That spacing is fine for accents (glows, dots, ticks) but too fast for readable lines." — `skills/brag/references/step-2-plan.md`

> "If the composition has visible DOM text but reports `0/0 text checks` or zero elements checked, its contrast is unverified even if `check` prints "passed"." — `skills/brag/references/step-4-deliver.md`

The "a green check that checked nothing" trap, stated for contrast checking.

### 2.5 hyperframes-motion-director (geekjourneyx), added on request

**Licence (verified `LICENSE`):** GNU AGPL-3.0. **What that means for us (my analysis, not legal advice):** AGPL is a strong copyleft licence. If we copy or adapt its text (its rules, templates or scripts) into our skill, our skill becomes a derivative work. Anyone we give it to (published, shared with friends, put in a public repo) must receive it under AGPL-3.0 with source. AGPL also adds a network clause (section 13): if a modified version runs as a service that people use over a network, its source must be offered to them. Private use by the owner alone triggers few obligations, but it would block publishing our skill under any other licence. Copyright covers the wording, not the ideas. Safe route: **learn from it, write our own rules in our own words, copy no text, templates or scripts.**

**What it covers** (verified: read `SKILL.md` gates and quality-gate sections; `references/hyperframes-stability.md`, `asset-choreography-and-render-qa.md`, `motion-craft.md` in full; `visual-standard.md` and `text-over-background-layout.md` grepped; validator scripts read as text only, never run). A Chinese-first, 9:16 HyperFrames workflow: two phases (proposal, then production) and many planning artifacts (DESIGN, STORYBOARD, MOTION_MAP, BEAT_MAP, SCENE_SCHEMA, VECTOR_TEMPLATES, MOTION_PRIMITIVES, ASSET_MANIFEST, REVIEW_REPORT).

**What the validators actually enforce** (verified, read `scripts/validate_design_engineering.mjs` and `scripts/validate_artifacts.mjs` as text): they check that planning fields exist (for example "missing numeric layout_contract.safeBottomY", "missing vertical_center_tolerance_px", "uses more than two primary primitives", snapshot tests need "numeric at" and "assertions", "Kinetic relay score target … must target 100"). They check document structure; they **do not measure pixels**.

**Verdict:** strongest set of **render-evidence gates** found; process-heavy (it suits a production pipeline more than a quick skill), and the AGPL licence blocks copying.

> "Browser previews are planning evidence. Rendered MP4 frames are delivery evidence." … "If browser and MP4 disagree, the MP4 wins." … "A review pass without the rendered frame path, timestamp, and named assertion is not evidence." — `skills/hyperframes-motion-director/SKILL.md` (Rendered-Frame Integrity Gate)

> "Position transparent assets by their visible alpha bounds when aligning them to text, frames, or safe zones. The PNG canvas rectangle is not the visible object." — `SKILL.md`

> "Entry: ownership, clipping, initial overlap." / "Hold: reading, contrast, font fit, visible bounds." / "Exit: moving overflow, child desynchronization, transition collision." — `references/asset-choreography-and-render-qa.md`

Check three moments per scene from the final MP4, not just the hero hold.

> "Measure with the font actually used by the renderer. If the renderer substitutes a font, use the exported width as the source of truth." — `references/asset-choreography-and-render-qa.md`

> "A strong still frame is a gate. The finished video should lose meaning when reduced to screenshots; otherwise the motion is only presentation polish." — `SKILL.md`

> "If only opacity and vertical position change, the work will feel like a PPT export." and "Three or more beats using the same textRect, same entry, and same rhythm is a PPT risk and should trigger storyboard revision." and "First readable hook should appear by 0.8-1.2s." — `references/motion-craft.md`

> "Check optical center, not only CSS center: the perceived group center should sit on the intended axis, or the storyboard must explain the offset." — `SKILL.md` (First-Frame Visual Center Gate)

> Title tiers on 1080×1920, e.g. "| 1 line, 2-6 Chinese chars | hero | 118-156px | 0.95-1.05 |" … "| 3 lines or required legal/product text | compact | 48-62px | 1.14-1.24 |", and "The storyboard must include a safe bottom boundary such as `safeBottomY<=85%` or `lowest text edge <= 1632px on 1080x1920`." — `references/text-over-background-layout.md`

> "Premium reveal: 0.8-1.6s, `expo.out` or `sine.inOut`." / "Title hold: 0.6-1.2s after entrance." / "Proof/stat hold: 0.8-1.5s." / "CTA hold: 1.0s or more." — `references/visual-standard.md`

> "The LLM may choose templates, fill slots, and select legal primitives. It must not freely invent SVG geometry, motion primitives, or timing grammar for production frames unless the brief explicitly calls for exploratory art and the risk is documented." — `SKILL.md`

A strong anti-slop lever: the model picks from a vetted vocabulary instead of improvising.

### 2.6 Remotion official skills (remotion-dev/skills, remotion-dev/claude-code-plugin)

**Licence:** neither repo has a LICENSE file (verified via tree listing); both say they are generated from `packages/skills` of the Remotion monorepo (verified `README.md`, `package.json`), which has no own LICENSE either; the monorepo's `LICENSE.md` is the **Remotion License** (verified): free for "an individual", "a for-profit organization with up to 3 employees", "a non-profit or not-for-profit organization", or someone "evaluating"; otherwise a paid Company License. Also: "It is not allowed to copy or modify Remotion code for the purpose of selling, renting, licensing, relicensing, or sublicensing your own derivate of Remotion." The file notes "In Remotion 5.0, the license will slightly change." **Treat the skill text as not licensed for copying (learn only).** Using Remotion itself is free for individuals and companies of up to 3 employees.

**What it covers** (README, verified): `remotion-best-practices` (router), `remotion-create`, `remotion-markup` (animation, timing, fonts, 3D, transitions, effects, motion blur, text measuring), `remotion-studio`, `remotion-render`, `remotion-maps`, `remotion-elements`, `remotion-captions`, `remotion-saas`, `remotion-interactivity`, `remotion-docs`, `remotion-license`, `remotion-upgrade`, `remotion-multimedia`. The plugin repo repackages the same files (verified tree).

**Verdict:** concrete and current on the API (v4.0.548), thin on design: the only design file is `remotion-create/video-layout.md` (498 bytes).

> "Shaders, models etc MUST NOT animate by themselves." / "No animations are allowed unless they are driven by `useCurrentFrame()`." / "Otherwise, it will cause flickering during rendering." / "Using `useFrame()` from `@react-three/fiber` is forbidden." — `skills/remotion-markup/3d.md`

The Remotion + three.js rule: drive three.js from the frame number, never from R3F's render loop.

> "The `layout` prop of any `<Sequence>` inside a `<ThreeCanvas>` must be set to `none`." and "`<ThreeCanvas>` MUST have a `width` and `height` prop." — `skills/remotion-markup/3d.md`

> "CSS `transition` or `animation` will not render correctly, they need to refactored." — `skills/remotion-markup/SKILL.md`

> "When animating scale, if the output is linear, the perceived scale would be smaller the larger the scale gets." (fix: `output: 'perceptual-scale'`) and "By default, the values are not clamped, so the value can go outside the range [0, 1]." — `skills/remotion-markup/timing.md`

Two quiet bugs: un-clamped interpolation, and linear scale that looks uneven.

> "The recommended way to use Google Fonts. It's type-safe and automatically blocks rendering until the font is ready." — `skills/remotion-markup/google-fonts.md`; and for fonts from props: "Create a `delayRender()` handle when the component mounts, so that the render waits until the font has loaded" … "If the font fails to load, the render fails." — `skills/remotion-markup/local-fonts.md`

Fail closed on a missing font instead of rendering a fallback face.

> "**Load fonts first:** Only call measurement functions after fonts are loaded." and "**Avoid padding and border:** Use `outline` instead of `border` to prevent layout differences" — `skills/remotion-markup/measuring-text.md`

> "You are designing a video, not a webpage." / "For 1080px-wide videos, keep key text at least 80px from the sides and 100px from the top and bottom." / "Main headline: 84px" / "Important supporting text: 44px" — `skills/remotion-create/video-layout.md`

> "**Transitions** (`<TransitionSeries.Transition>`) — crossfade, slide, wipe, etc. between two scenes. Shortens the timeline because both scenes play simultaneously during the transition." — `skills/remotion-markup/transitions.md`

A duration-math trap: transitions overlap scenes, so the total is shorter than the sum.

> "`<HtmlInCanvasMotionBlur>` captures animated content at fractional frames and averages its pixels in a canvas." — `skills/remotion-markup/motion-blur.md`

### 2.7 GSAP official skills (greensock/gsap-skills)

**Licences:** skills MIT (verified `LICENSE`). GSAP itself: npm `gsap@3.15.1` `license` field reads "Standard 'no charge' license: https://gsap.com/standard-license." (verified via registry metadata). The vendor page (read through WebFetch's summariser, which shortens quotes; effective 2025-04-30, modified 2025-05-30, © Webflow) says "Commercial usage is covered under the standard license", and prohibits use "in tools that allow users to build visual animations without code" that help build a product competing with Webflow. Its FAQ answers "Is it acceptable for AI tools like ChatGPT, Cursor, Lovable, Webstudio, etc. to generate GSAP code?" with: AI-generated code is not a "Prohibited Use". HyperFrames' `CREDITS.md` (verified) also calls it "the [GSAP Standard License] (not an OSI open-source licence)". **For us:** a Claude skill that writes GSAP code is fine; shipping a visual no-code animation builder on GSAP would not be.

**What it covers:** gsap-core, gsap-timeline, gsap-scrolltrigger, gsap-plugins, gsap-utils, gsap-react, gsap-frameworks, gsap-performance (verified tree).

**Verdict:** correct and current API guidance, but written for live web pages (scroll, React, performance at 60 fps). Nothing on paused-timeline seeking for frame capture, `gsap.ticker`, or seeded randomness.

> "When **multiple from() or fromTo() tweens** target the same property of the same element, set **immediateRender: false** on the later one(s) so the first tween’s end state is not overwritten before it runs; otherwise the second animation may not be visible." — `skills/gsap-core/SKILL.md`

The GSAP bug most likely to hit a seeked timeline.

> "Prefer GSAP’s **transform aliases** over the raw `transform` string: they apply in a consistent order (translation → scale → rotationX/Y → skew → rotation)" — `skills/gsap-core/SKILL.md`

> "**paused: true** — create paused" … "**tl.time(2)** — seek to 2 seconds." … "Use the **position parameter** (third argument) to place tweens at specific times" — `skills/gsap-timeline/SKILL.md`

> "Forget that **duration** on the timeline constructor is not the same as tween duration; timeline “duration” is determined by its children." — `skills/gsap-timeline/SKILL.md`

My analysis: `skills/gsap-core/SKILL.md` recommends `stagger: { each: 0.1, from: "random" }` and `gsap.utils.random()`. In a frame-by-frame render these are only safe if the random order is computed once, before capture, and not re-rolled per frame or per render. HyperFrames' "Seed randomness with a small PRNG (mulberry32)" is the fix.

### 2.8 LottieFiles official skill (`dotlottie-web/SKILL.md`)

**Verdict:** concrete; the one section that matters for video is the frame-exact rendering recipe, plus two defaults that hurt capture.

> "Set `autoplay: false` so playback doesn't advance past your target, then call `setFrame()` after `load`. `setFrame()` renders synchronously, so the canvas and `dotLottie.buffer` (RGBA `Uint8Array`) hold that exact frame immediately after the call." — `SKILL.md`

> "DotLottie automatically freezes animations when they're not visible (offscreen)." — `SKILL.md` (HyperFrames' `runtimes.md` sets `renderConfig: { autoResize: false, freezeOnOffscreen: false }` for this reason)

> "By default, devicePixelRatio is set to 75% of the actual value for better performance." — `SKILL.md`

My analysis: for an offline render, set `devicePixelRatio` explicitly, or the Lottie layer renders at 75% resolution and looks soft next to the HTML.

> "useFrameInterpolation: true,  // Smooth playback (default)" / "// useFrameInterpolation: false, // Match original AE frame rate" — `SKILL.md`

Decide per video whether a 24 fps After Effects export should be interpolated to 30/60 fps or keep its stepped look.

### 2.9 hermes-agent creative skills (`p5js`, `manim-video`)

**Verdict:** concrete capture and encode gotchas; but the creative defaults push toward the generated look (see §4), so take only the technical parts.

> "The `noLoop()` + `redraw()` pattern is **required** for frame-perfect headless capture. Without it, p5's draw loop runs freely in Chrome while Puppeteer screenshots are slow — the sketch runs ahead and you get duplicate/missing frames." — `skills/creative/p5js/references/export-pipeline.md`

> "Use `frameCount`-based timing (not `millis()`) for deterministic output" — `skills/creative/p5js/references/export-pipeline.md`

> "**YUV420 clips dark values.** H.264 encodes in YUV420 color space, which rounds dark RGB values. Content below RGB(8,8,8) may become pure black." … "**Fix:** Ensure minimum brightness of ~10 for any visible content. Test by encoding a few frames and comparing the MP4 frame vs the source PNG." — `skills/creative/p5js/references/export-pipeline.md`

> "**Hard limit: 6 actively visible elements.** Beyond that, the viewer can't track everything." — `skills/creative/manim-video/references/production-quality.md`

> "**Opacity Layering** — PRIMARY=1.0, CONTEXT=0.4, GRID=0.15. Direct attention through brightness." and "**Intentional Empty Space** — Leave at least 15% of the frame empty." — `skills/creative/manim-video/references/visual-design.md`

### 2.10 Visant `site-reels` (capturing live websites)

**Verdict:** the best notes found on capturing pages you did not write (rAF loops, WebGL, scroll libraries). Its own engine choice: screencast for ordinary scenes; a virtual-clock frame loop for WebGL "plates".

> "`scripts/snap.mjs` injects **timeweb** (timesnap's virtual clock: rAF, performance.now, setTimeout and video), advances 1/60s per frame and screenshots. Independent of machine load." — `site-reels/SKILL.md`

The "stub the clocks" technique, with the list of clocks to fake.

> "**Do not use `timesnap()` itself**: with Next + R3F + Lenis it recorded a blank page and left frozen stretches on the WebGL hero (rAF does not run). The own loop (goTo + scrollTo + screenshot) worked everywhere: 60/60 unique frames." — `site-reels/SKILL.md`

> "**timeweb patch is mandatory**: it swaps `video.play()` for a version with no Promise and no `playing` event → `video.play().catch()` throws and the page goes blank." — `site-reels/SKILL.md`

> "**Hidden window freezes rAF** → frozen frames." (launch flags listed: `--disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-background-timer-throttling --disable-features=CalculateNativeWinOcclusion`) — `site-reels/SKILL.md`

> "Screencast delivers ~32 unique frames/s → **record at 30fps** (60 gives irregular repeated frames)." and "the MP4 says "30fps" with 9–18 unique frames/s. `record.mjs` measures (`mpdecimate=hi=64:lo=24:frac=0.05`)" — `site-reels/SKILL.md`

A measurement for "the file says 30 fps but the motion is not": count unique frames.

> "Real smoothness audit: `magick compare -metric MAE` between neighbor frames at full resolution. 0 = repeated frame." and "1MB for 19s = blank scene." — `site-reels/SKILL.md`

> "**No GPU work in parallel** (Remotion render, Photoshop): WebGL loses its context and records seconds of background only." — `site-reels/SKILL.md`

### 2.11 nexu-io/html-video (lessons in its `CLAUDE.md`)

**Verdict:** the 21 template SKILL.md files are short style briefs (one read in full: `templates/frame-data-chart-nyt/SKILL.md`); the valuable part is two bug write-ups in `CLAUDE.md` (written in Chinese; translations below are mine). Note that its HyperFrames adapter records in real time with Playwright, which is why it hit the font problem.

> "#22 字体跳闪真根因（两轮才修对）：① 第一版只加 `document.fonts.ready` 等待——不够，因为纯 CSS `@keyframes` 动画在 `goto` 后**不等字体就自动跑**，等字体的 ~3s 连同 FOUT 一起被 playwright 录进开头 … ② 正解：`addInitScript` 注入 `* {animation-play-state:paused}` 在文档解析前**冻结所有动画** → 等 stylesheet link + `fonts.load()` 每个 face + `fonts.ready` → 解冻并把冻结期当 leadInMs 裁掉。" — `CLAUDE.md` (line breaks joined, one clause elided)

Translation: "Real root cause of the font flash (took two rounds): (1) the first fix only waited for `document.fonts.ready`, which was not enough, because pure CSS `@keyframes` animations start running after `goto` without waiting for fonts; the ~3 s font wait plus the FOUT got recorded into the opening. (2) The fix: inject `* {animation-play-state:paused}` with `addInitScript` before the document parses, freezing all animations; wait for the stylesheet links, `fonts.load()` for every face, and `fonts.ready`; then unfreeze and trim the frozen period as lead-in."

> "**字体跳闪只在导出 mp4 复现**（后端冷 chromium 录屏）；**studio iframe 实时预览有字体缓存，看不出**。验证载体只能是导出的 mp4，量早期帧（t≈0.1s）字体形态。" — `CLAUDE.md`

Translation: "The font flash reproduces only in the exported MP4 (cold Chromium on the backend); the live studio preview has the fonts cached and never shows it. Only the exported MP4 can verify it: measure the glyph shapes in an early frame (t≈0.1 s)."

> "**混流 concat 不能用 concat demuxer + 重编码**：hyperframes 与 Remotion 段的 timebase/PTS 不兼容，concat demuxer 会**错误累加时间戳→8s 片变 35s** … **正解 = concat FILTER** … 判混流类输出**必须 ffprobe 量时长 + `ffmpeg -f null -` 全解码**，不能只看文件生成。" — `CLAUDE.md`

Translation: "Mixed-engine concatenation must not use the concat demuxer with re-encoding: the two engines' timebases differ, and the demuxer accumulated timestamps wrongly, so an 8 s film became 35 s. Use the concat filter instead. Judge such output by measuring its duration with ffprobe and fully decoding it with `ffmpeg -f null -`, never by the file merely existing."

> "**绝不**: 使用 chart.js / d3 库 (除非 jsdelivr CDN 引入); 推荐手写 SVG, 不超过 80 行 inline。" and "严禁 grid 全屏铺线、阴影、3D 立体柱; 严禁 emoji。" — `templates/frame-data-chart-nyt/SKILL.md`

Translation: "Never use chart.js/d3 (unless from the jsdelivr CDN); hand-write SVG, at most 80 lines inline." / "No full-screen gridlines, shadows or 3D bars; no emoji."

### 2.12 iart-ai/motion-design-skills (secondary)

**Verdict:** concrete tables, but tuned for UI. Read only `skills/animation-principles/SKILL.md` (grep).

> "| Hero / large element / full-screen | 400-800ms |" / "| Cinematic camera move | 800-2000ms |" — `skills/animation-principles/SKILL.md`

> "keep perceived velocity roughly constant by adding ~30-50% duration when distance or area roughly doubles." — `skills/animation-principles/SKILL.md`

> "Cap total reveal at roughly **600-800ms** for a group; if `count * offset` exceeds that, shrink the offset or switch to a distance-based stagger" — `skills/animation-principles/SKILL.md`

> "| Enter | `cubic-bezier(0.16, 1, 0.3, 1)`, 300-500ms |" / "| Exit | `cubic-bezier(0.7, 0, 0.84, 0)`, 200-300ms |" — `skills/animation-principles/SKILL.md`

### 2.13 nexu-io/motion-anything (secondary)

**Verdict:** a UI motion engine; little about video, but a usable token table. Read `MOTION-SPEC.md` §2–4.

> "| `cinematic` | 800–2000 | Video transitions, launch-film moments only |" and "Use these tokens; do not invent arbitrary durations." — `MOTION-SPEC.md`

> "**≤ 3** simultaneous entrance animations; stagger the rest. Stagger step **40–80ms**" and "**No competing loops.** At most one ambient/looping animation on screen at a time." — `MOTION-SPEC.md`

### 2.14 conorluddy/vcr (Theatre.js, CCapture, WebCodecs)

**Verdict:** 0 stars and thin, but each skill states exactly what its fixture tested, which is the calibration we want our own skill to model.

> "sheet.sequence.position = seconds;" and "Assign the absolute requested position before reading values." — `skills/theatre-js/SKILL.md` (the seek recipe for Theatre.js: set the position, never `play()`)

> "CCapture.js hooks a browser clock and captures canvas frames at a chosen fixed rate. Prefer it when an existing `requestAnimationFrame` sketch cannot be changed to render a requested time." — `skills/ccapture-js/SKILL.md` (CCapture as a last resort, not the default)

> "WebCodecs requires a secure context; the fixture serves its page from loopback." — `skills/webcodecs/SKILL.md`

### 2.15 rive-app/skills (official): generic

> "Put the visuals, motion and interaction in the Rive file. Keep app code to loading the file, setting its data and reacting to its events." — `skills/rive/SKILL.md`

There is no frame-capture guidance. For video, Remotion's `@remotion/rive` (`<RemotionRiveCanvas>`, listed in `remotion-markup/SKILL.md`) is the only frame-driven Rive path found.

### 2.16 Motion Canvas skills (no official skill exists)

mainkunalhu (no LICENSE file; README claims MIT; learn only):
> "**0-second video** — scene yields no time (only `view.add`, no `waitFor`/tween). Fix: end every scene with `yield* waitFor(0.5)` minimum." — `references/10-troubleshooting.md`

> "**Code jitter in Chrome** — Chromium pixel-snaps small text. Fix: preview code scenes in Firefox; keep `fontSize >= 28`." — `references/10-troubleshooting.md`

> "**Tweened `Video.playbackRate`** — non-reactive, ignored." — `references/10-troubleshooting.md`

apoorvlathey (MIT): a counter-example. `references/patterns.md` (verified) offers `slideInFromBottom`, `zoomIn` with `easeOutBack`, `popIn` and `bounce` helpers: the same "every element fades and slides up / bounce on UI" defaults HyperFrames bans.

### 2.17 rendiv (secondary)

> "Rendiv treats video as a **pure function of a frame number**." and "**No CSS animations or transitions.** Everything MUST be frame-driven via `useFrame()`." — `packages/skills/rendiv-video/SKILL.md`

My analysis: naming hazard. rendiv's `useFrame()` returns a frame number (safe), while React Three Fiber's `useFrame()` is a render-loop callback that Remotion's skill forbids. A skill that covers both must say which `useFrame` it means.

---

## 3. Looked for and could not find

- **An official Motion Canvas or Revideo agent skill.** Checked the trees of `motion-canvas/motion-canvas` (MIT, 20,649 stars) and `redotvideo/revideo` (MIT, 4,256 stars) for skill/AGENTS/CLAUDE/llms files: none. Only the two small community skills above.
- **An official Theatre.js skill.** A code search for `@theatre/core` in SKILL.md files (30 hits) returned only community copies; none from Theatre.js itself.
- **Any skill from the timesnap/timecut/CCapture authors.** Only third-party wrappers (Visant, vcr, hermes p5js).
- **GSAP guidance for frame-by-frame rendering** (`paused` + `seek` for capture, `gsap.ticker` manual driving, `lagSmoothing`, seeded `random`). The official skills cover web pages only.
- **Design or anti-slop guidance in Remotion's official skills** beyond the 498-byte `video-layout.md`.
- **A licence for the Remotion skill text.** No LICENSE in `remotion-dev/skills`, `remotion-dev/claude-code-plugin` or `packages/skills`; only the monorepo's Remotion License.
- **A Rive skill with any video-render guidance.**
- **Evidence for HyperFrames' claim** that effects-heavy launch films drew "about a tenth of the views"; no data is given.
- **`remotion-three-gltf-example` in a maintained state.** Last push 2024-02-27, 8 stars; `template-three` is the maintained starter (code not read).
- **Not done (by the rules):** nothing was run, so every "measured" number above is the repo's own claim. The GSAP licence quotes come through a summariser that shortens quotes; read https://gsap.com/standard-license directly before relying on exact wording.

---

## 4. Where the sources disagree (decide these in our skill)

| Question | What each source says (all verified, files named) |
|---|---|
| How long a readable line holds | HyperFrames: "about 0.5 s plus 0.3 s a word, the film's last line at least 2 s" (`references/motion.md`). brag: "short label ~0.8s settled; a sentence ~0.3s per word" and "minimum ~1.2s" (`SKILL.md`, `step-2-plan.md`). Helios: "~250ms per word, minimum" (`philosophy.md`). motion-director: "Title hold: 0.6-1.2s after entrance" (`visual-standard.md`). vargHQ: "~2.2 s per part is the floor". The owner's own launch-video rule (global CLAUDE.md) is stricter than all of them: at least ~2.5 s plus ~0.3 s per word. |
| Idle "breathing" motion | Helios: "a breathing scale (1.00 → 1.02 → 1.00 over 4 seconds) … Add it everywhere." but also "Body copy that breathes. Stop it." (`philosophy.md`). HyperFrames: breathing/floating loops are "Defaults that look generated" (`motion.md`); internal doctrine: "BANNED as sustained motion". hermes p5js: "a background noise field that breathes" (`p5js/SKILL.md`). |
| Overshoot and elastic eases | HyperFrames public: `elastic.out(1, 0.5)` and `back.out(1.4)` as nearest spring built-ins (`motion.md`). HyperFrames internal: "Forbidden eases: `bounce.out` / `elastic.out`. Entry overshoot `back.out(1.4–1.7)` is fine." (`motion-doctrine`). Helios: "A card flying in arrives at 105% scale" (`philosophy.md`). |
| Exit length vs entrance | HyperFrames public: "40-50% shorter" (`motion.md`). HyperFrames internal: "Exit ≈ 75% of entry" (`motion-doctrine`). iart: enter 300–500 ms, exit 200–300 ms. |
| Crossfades between scenes | HyperFrames: "worlds never crossfade into each other"; internal: "Never a crossfade". brag-slim: a plain crossfade of busy layouts is "a muddy double exposure". hermes p5js: "**Scene transitions are mandatory.** Hard cuts between visually different scenes are jarring. Use fade envelopes". |
| Scoring a film | HyperFrames: "Never score the film out of 10: a score finds nothing to fix." (`review.md`). motion-director: 0–100 score, kinetic relay must reach 90+ (`motion-craft.md`, `SKILL.md`). |
| Dark grounds | HyperFrames BANNED: "a black or dark navy void as the ground". manim: "Dark Background, Light Content — #1C1C1C to #2D2B55" (`visual-design.md`). |
| Headless GPU | vargHQ: "Headless Chrome on macOS uses the Metal GPU by default (no flags)". Visant: "`headless: false` on purpose: headless falls back to SwiftShader and WebGL stutters." (likely different machines or modes; measure on ours). |

---

## 5. Licence summary for the borrowing decision

| Source | Can we copy text into our skill? |
|---|---|
| HyperFrames skills | Yes, Apache-2.0: keep the copyright notice, state changes, include the licence text. Do not copy the bundled changelog-video font files or the usage beacon. |
| Helios `skills/` | Yes, Apache-2.0 (skills only). The engine is ELv2 (source-available, no hosted-service use). |
| brag / brag-slim | Yes, MIT (keep the notice). The music is CC BY 4.0 and needs the credit line. |
| vargHQ, hermes-agent, Visant, iart-ai, LottieFiles, Rive skills, GSAP skills, apoorvlathey | Yes, MIT (keep the notice). |
| html-video, motion-anything, vcr, rendiv | Yes, Apache-2.0. html-video's forked templates carry their upstream licences. |
| hyperframes-motion-director | **No** unless our skill becomes AGPL-3.0. Learn ideas; write our own text. |
| Remotion skills | **No licence for the text**; treat as learn-only. Remotion itself: free for individuals and companies of up to 3 employees, paid company licence otherwise. |
| mainkunalhu Motion Canvas skill | **No LICENSE file** (README claim only): learn-only. |
| GSAP library (if our videos use it) | Free, including commercially, under Webflow's Standard License; AI-generated GSAP code is allowed by the FAQ; no-code visual builders that compete with Webflow are not. |
