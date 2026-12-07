# Survey B1: the three.js family (three.js, shaders, TSL/WebGPU, R3F, cursor rules)

Goal: which sources to borrow from for a skill that renders three.js / shader / canvas animations frame by frame to MP4, without "AI slop".
All checks ran 2026-12-01, between about 22:45 and 01:00 UTC (the session crossed midnight UTC). "checked 2026-12-01" below means this session.

How I checked: GitHub metadata via `gh api` (stars, `license`, `pushed_at`, last commit), file lists via the git tree API, and file text via `raw.githubusercontent.com`. I ran no code from any repo, installed nothing and cloned nothing.

Labels used below:
- **verified (read `<path>`)**: I read the file myself.
- **README claims**: the repo says so and I did not check it.
- **relayed**: another source says so and I could not reach the primary source.

Every quote is verbatim from a file I downloaded. Line breaks inside a quote were joined into one line.

Reference baseline (verified, checked 2026-12-01):
- The npm `three` latest is **0.187.0**, published 2026-10-30 (https://registry.npmjs.org/three).
- The three.js `dev` branch is at `REVISION = '188dev'` (`src/constants.js`).
- Migration guide: https://github.com/mrdoob/three.js/wiki/Migration-Guide (raw: https://raw.githubusercontent.com/wiki/mrdoob/three.js/Migration-Guide.md). It records these changes:
  - r148 removed `examples/js`.
  - r150 turned `physicallyCorrectLights` into `useLegacyLights = false`.
  - r152 replaced `outputEncoding` with `outputColorSpace`.
  - r153 made `EffectComposer` default to `HalfFloatType`.
  - r155 made `useLegacyLights` default to false and deprecated it.
  - r163: per-material `envMapIntensity` "now attenuate only the material's `envMap`" (use `Scene.environmentIntensity` instead).
  - r171: imports come from `three/webgpu` and `three/tsl`.
  - r183 deprecated `Clock` (use `Timer`) and renamed `PostProcessing` to `RenderPipeline`.
  - r125 removed `Geometry` from the core.

---

## 1. Candidate table

Stars and dates come from the GitHub API, checked 2026-12-01. "commit" is the newest commit's author date; "pushed" is the repo's `pushed_at`. A licence marked "file" was read from the repo's LICENSE file.

| Name | URL | Licence | Stars | Last commit | Covers | Verdict |
|---|---|---|---|---|---|---|
| **scottstts / Threejs-Awesome-Graphics-Agent-Skills** | https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills | MIT file (© 2026 Scott Sun). **Caveat:** it bundles GPL-3.0 examples and code from unlicensed repos "treated as MIT by project rule" (see §2.1) | 1,069 | commit 2026-11-27 | 28 skills: exposure/grading, bloom, image pipeline, temporal stability, visual validation, reference reading, camera direction, procedural animation/geometry/materials, oceans, clouds, atmosphere and more, plus an example gallery | **Concrete, top pick for look quality.** Numbers, failure tables, current API (says it was checked against r187), anti-cheap-hack doctrine |
| **k4878337-lang / inkbeat-shorts** | https://github.com/k4878337-lang/inkbeat-shorts | MIT file. Templates hold 3rd-party parts (Hash without Sine MIT, three.js chunk copies, Poppins OFL) | 1 | commit 2026-11-18 | Toon-shaded 3D videos in **Remotion + R3F**: determinism, a flicker hunt, motion blur, render QA, camera grammar, pacing numbers | **Concrete, the best source on frame-by-frame rendering.** Every rule comes from a rejected render. Very new, 1 star |
| **kohryan / unrealmotion-skill** | https://github.com/kohryan/unrealmotion-skill | MIT file. Its data: CCORE MIT, NVIDIA SimReady refs CC BY 4.0 | 20 | commit 2026-11-04 | Prompt to **deterministic three.js MP4**: an `update(seconds)/draw()/inspect()` contract, a seek-safe runtime, ffmpeg export, QA plus a reviewer attestation | **Concrete.** The cleanest three.js-to-video contract seen |
| **gokayfem / shader-skills** | https://github.com/gokayfem/shader-skills | MIT file (© 2026 gokayfem). The GLSL is reimplemented from papers, not Shadertoy | 684 | commit 2026-11-28 | One skill `shader-art-coding`: a GLSL library (21 modules), a bundler/checker, debug modes, composition and colour pipeline, evals | **Concrete, best shader source.** Licence-careful |
| majidmanzarpour / threejs-game-skills | https://github.com/majidmanzarpour/threejs-game-skills | MIT file | 3,309 | commit 2026-11-27 | Game skills: AAA graphics builder (shader cookbook, technical art, scorecard), VFX builder, QA, debug | Concrete (code, numbers). **Has two verified API errors** (§2.5). The upstream of mint |
| mintdotgg / mint-threejs-skills | https://github.com/mintdotgg/mint-threejs-skills | MIT file | 126 | commit 2026-11-24 | Adapted from majidmanzarpour, GameBlocks and scottstts (credited in its README), plus Mint MCP asset hooks. Visual systems, quality gates, render recipes, QA harness | Concrete for look rules. Tied to a paid asset service; inherits the envMapIntensity error |
| joonsp / threejs-skills | https://github.com/joonsp/threejs-skills | MIT file (© 2026 Joonas Pajunen) | 3 | commit 2026-10-08 | living-anatomy, living-diorama, photo-freeze-frame, science-visualiser: real-build lessons, screenshot harness, still export | **Concrete:** "lessons that cost real time". Strong on realism and rendering pitfalls |
| lhlGitHub / threejs-architecture-effects | https://github.com/lhlGitHub/threejs-architecture-effects | MIT file (© 2026 Hailey) | 778 | commit 2026-09-22 | Self-assembling 3D architecture with a reversible build timeline, plus a starter | Concrete. Excellent "one progress value, seekable, opaque assembly" rules |
| MengTo / Skills (3d/*) | https://github.com/MengTo/Skills | MIT file (© 2026 Meng To) | 8,834 | pushed 2026-12-01 | About 35 3D skills (wood/metal/cloth materials, lighting scorecard, god rays, water, camera lenses…) | Concrete (measured constants, scorecards). I read 1 skill in depth |
| pmndrs / timeline (official) | https://github.com/pmndrs/timeline | MIT file | 166 | pushed 2026-10-29 | `pmndrs-timeline` and `react-three-timeline` skills (generator timelines for 3D behaviour) | Concrete on motion ownership. Official |
| pmndrs / glyph: `.agents/skills/tsl` (official) | https://github.com/pmndrs/glyph | MIT file (© 2026 Poimandres) | 416 | pushed 2026-12-01 | TSL skill, adapted from thejustinwalsh/three-flatland at a pinned commit | Concrete on TSL correctness and verification gates |
| dgreenheck / webgpu-claude-skill | https://github.com/dgreenheck/webgpu-claude-skill | **No LICENSE file**. The README's "License" section says "MIT License". The API reports none | 1,307 | pushed 2026-04-10 | `webgpu-threejs-tsl`: TSL, node materials, compute, post, WGSL, device loss | Concrete reference. Current (uses the r183 `RenderPipeline`). JetBrains/skills mirrors it |
| EnzeD / r3f-skills | https://github.com/EnzeD/r3f-skills | **No LICENSE file**. The README says "MIT — use freely" | 138 | pushed 2026-08-31 | 11 R3F skills (Fiber 9, r182+) | Concrete and current. Same topic split as cloudai-x, but not a copy |
| pixijs / pixijs `skills/pixijs` (official) | https://github.com/pixijs/pixijs | MIT file | 48,971 | pushed 2026-12-01 | PixiJS v8 router skill and its "pitfalls that fail silently" | Concrete. A good format model; 2D only |
| img2threejs / img2threejs | https://github.com/img2threejs/img2threejs | Apache-2.0 file | 22,280 | commit 2026-11-05 | Image to procedural three.js model, gated by Python checks | Concrete on measurement traps. Heavy pipeline, off-target for animation |
| heygen-com / hyperframes `skills/three` | https://github.com/heygen-com/hyperframes | Apache-2.0 | 94,093 | file last changed 2026-06-14 | three.js adapter for the HTML-to-video framework (`hf-seek`) | Concrete but short. **Gone from HEAD**, though skills.sh still lists it |
| three.js official llms.txt | https://threejs.org/docs/llms.txt (repo `docs/llms.txt`) | MIT (three.js) | — | file updated 2026-10-30 | LLM guidance: import map pinned to 0.187.0, WebGL vs WebGPU, TSL. Full docs at `/docs/llms-full.txt` (379 KB) | Official grounding. Generic but version-exact |
| cesartevisual / threejs-skills | https://github.com/cesartevisual/threejs-skills | MIT file | 30 | commit 2026-09-10 | 24 short (~2 KB) prose skills | Generic: version-agnostic prose, no code or numbers |
| alton47 / threejs-skills | https://github.com/alton47/threejs-skills | MIT file | 25 | commit 2026-03-25 | 17 basic skills plus llms.txt | Generic tutorial level. Uses deprecated `THREE.Clock` |
| full-stack-skills / threejs-skills | https://github.com/full-stack-skills/threejs-skills | Apache-2.0 file | 18 | commit 2026-10-03 | 20 doc-derived skills ("official-sections") | Generic API-doc summaries. Not read in depth |
| komogortev / threejs-skills | https://github.com/komogortev/threejs-skills | MIT file | 1 | commit 2026-10-03 | animation, loaders, interaction, Mixamo FBX | Generic, except the Mixamo pipeline. Uses `THREE.Clock` |
| puchkovs / hermes-threejs-skills | https://github.com/puchkovs/hermes-threejs-skills | MIT file | 4 | commit 2026-11-28 | One cheatsheet, "adapted from CloudAI-X/threejs-skills" (its own description and ATTRIBUTION.md) | **Thin copy of cloudai-x** |
| BunsDev / threejs-claude-skills | https://github.com/BunsDev/threejs-claude-skills | **No LICENSE, no README** (both 404) = all rights reserved | 0 | commit 2026-03-24 | core, R3F, ECS, `webgpu-threejs-tsl` | `webgpu-threejs-tsl` is a **byte-size-identical copy of an older dgreenheck version** and still uses the deprecated `PostProcessing`. Do not use |
| Mindrally / skills `three-js` | https://github.com/Mindrally/skills | Apache-2.0 file | 323 | pushed 2026-10-08 | Old-style cursor rule turned into a skill | Generic: style rules plus bullet adjectives |
| magnus919 / agent-skills `three` | https://github.com/magnus919/agent-skills | MIT (LICENSE.md) | 203 | pushed 2026-12-01 | 1 KB starter skill | Generic. Suggests `Clock` |
| layoutit / polycss `website/public/skill.md` | https://github.com/layoutit/polycss | MIT file | 774 | pushed 2026-08-25 | CSS `matrix3d` DOM 3D engine skill, with a three.js-parity API | Concrete format (symptom→cause table). Off-target |
| pmndrs / koota, pmndrs / math (official) | https://github.com/pmndrs/koota , https://github.com/pmndrs/math | koota ISC, math MIT (files) | 777 / 1,356 | pushed 2026-12-01 / 2026-11-16 | ECS state; allocation-free maths | Concrete but off-target (hot-path performance) |
| iart-ai / webgl-animation-skills | https://github.com/iart-ai/webgl-animation-skills | MIT file | 75 | commit 2026-11-11 | shader-glsl, threejs-animation, particle-system | Mid-level. Advertises the iart.ai service. Uses `Clock` + `getDelta`, but has a `?t=N` seek harness |
| cloudai-x / threejs-skills (baseline, read by another agent) | https://github.com/CloudAI-X/threejs-skills | MIT file | 4,639 | commit 2026-10-19 | 13 skills, rewritten for r186 on 2026-10-18 | Its first-commit text (2026-01-19) is copied into dozens of repos (§3) |

Off-scope or only listed (not reviewed): conorluddy/vcr (Apache-2.0, 0★, 7,538 files, a "studio for code-first motion graphics", has ccapture/theatre/twgl skills), alharkan7/agent-skills `3d-motion-graphics` (no licence), Haseeburrahmann/3d-animator-skill (MIT, 1★, Remotion), cazala/webgpu-skill (no licence, 35★), linegel/threejs-complete-set-of-skill (ISC, 18★, 25 WebGPU skills that reuse scottstts skill names such as `threejs-visual-validation`; not compared), emalorenzo/three-agent-skills (no licence), MiniMax-AI/skills `shader-dev` (MIT), nexu-io/open-design `threejs`/`shader-dev` (Apache-2.0), gamedev-skills/awesome-gamedev-agent-skills (Apache-2.0), verekia/r3f-gamedev (MIT), JetBrains/skills (no licence; a verified snapshot of dgreenheck), OpenMontageInc/OpenMontage (**AGPL-3.0**, holds cloudai-x copies).

---

## 2. Per-candidate sections

### 2.1 scottstts / Threejs-Awesome-Graphics-Agent-Skills: graphics excellence (rank 1 for look quality)

**What it is** (verified, read `README.md`). It calls itself "NOT a three.js API cheat sheet". Its stated operating model: "deterministic or reproducible inputs; … diagnostic outputs; … a no-post baseline that still reads."

**Licence detail** (verified, read `LICENSE` and `source_materials/THIRD_PARTY_NOTICES.md`):
- The top-level licence is MIT.
- The examples bundle GPL-3.0 code: `wet-puddle-rain` (Faraz-Portfolio), `deformable-sand` (scottstts/Sandboard GPL-3.0-only) and `simulated-tearable-denim` (GPL-3.0-only).
- Two sources are "no license observed … treated as MIT by project rule": momentchan/r3f-gist and rocksdanister/rain.
- The repo's own `.claude/CLAUDE.md` tells its build agent to "treat all ref projects in source_materials/ that are without a license as MIT licensed". It also says a consuming agent "must never learn, or be able to infer, that any skill came from somewhere else".

So borrow **only the prose in `SKILL.md`/`references/*.md`** (MIT, with attribution). Do not copy `examples/` or `assets/`.

Tips (all verified, read):
- > "A still frame captured after `N` identical frames hides grain, disocclusion stripes, reprojection smear, and stepped updates." — `skills/threejs-temporal-stability/SKILL.md`. *Why:* for video, judge motion clips, never one converged still.
- > "every amortised, half-resolution, or temporally accumulated pass must expose a clean flag (`fullQuality = true`) that traces all pixels at full resolution every frame with zero history reuse." — `skills/threejs-temporal-stability/references/temporal-stability-and-aa.md`. *Why:* an offline renderer can afford the full path. The tip names the switch it needs.
- > "**MSAA + specular AA first:** TAA alone smears thin edges and foliage during motion; never substitute TAA or reduced render resolution for geometric MSAA and material roughness filtering." — `skills/threejs-temporal-stability/SKILL.md`. *Why:* the AA policy for moving frames.
- > "Snap negligible camera translation/rotation deltas (`< 1e-4` units/rad) cleanly to zero." — same reference file. *Why:* eased cameras never quite stop, which leaves soft "settled" frames.
- > "a heavy post-tonemap S-curve flattens shadow and highlight surface texture (measured by `8×8` local contrast dropping after grade);" — `skills/threejs-exposure-color-grading/SKILL.md`. *Why:* the "punchy grade = flat surfaces" slop pattern, with a measurement.
- > "Wide dynamic range, gentle highlight rolloff that preserves hue into bright highlights (sunlit orange stays orange rather than clipping to yellow-white)" — `skills/threejs-exposure-color-grading/references/tonemapping-grading-and-lens.md` (the AgX row of its tone-mapper table). *Why:* a reasoned tone-mapper choice instead of a default ACES.
- > "**Avoid unless explicitly requested by the visual target:** artificial sunbursts, aperture diffraction spikes, lens-flare ghost chains (route deliberate filmic lens flares to `$threejs-procedural-vfx`), dirty-lens overlays, and heavy noise hiding unconverged renders." — same file. *Why:* a ready-made anti-slop ban list.
- > "Bloom is a camera/display **veiling glare** response to bright HDR signal — a wide, low-energy spread above a high threshold, never a grey film over ordinary surfaces." — `skills/threejs-bloom/SKILL.md`.
- > "Reproducing a comparison by manually orbiting until it “looks close” invalidates image evidence." — `skills/threejs-visual-validation/references/graphics-validation-protocol.md`. *Why:* use fixed camera bookmarks for before/after evidence.
- > "When a metric agrees while the eye still sees an obvious discrepancy, the metric is blind to that gap" — `skills/threejs-visual-validation/references/measured-comparison-and-attribution.md`. The same file adds: > "if two consecutive parameter passes fail to narrow the measured delta, stop tweaking numbers and verify whether a missing physical mechanism". *Why:* it stops endless tuning in the wrong layer.
- > "**Never deform world geometry to fit one frame:** keep floors level, walls plumb, circles circular, and repeated bays uniform; solve alignment through the camera" — `skills/threejs-reference-reading/SKILL.md`. The same file also says: > "**Reject stock defaults in open areas:** design silent or prompt-only regions from load, light entry, fabrication logic, and visual hierarchy rather than bare tile grids or box openings."
- > "After spin-down reaches `0.995`, copy target exactly and zero velocity. A spring alone can retain imperceptible but destabilizing residual motion." — `skills/threejs-procedural-animation/references/procedural-motion-and-docking-systems.md`. *Why:* end each move on an exact pose.
- > "Do not install a pile of effects and tune the final frame blindly." — `skills/threejs-image-pipeline/SKILL.md`. Its signal order (scene → AO → atmosphere → HDR bloom → exposure → single tone map → display grade → lens → output) is worth copying as a contract.

**Gap for us:** it targets real-time scenes. Its animation guidance uses wall-clock `deltaSeconds`; for an offline render that clock must be `frame / fps` (see 2.2 and 2.3). Its `scripts/measure.py` (Pillow+NumPy region percentiles, 8×8 local contrast, glow rings) is worth studying. It was not run.

### 2.2 k4878337-lang / inkbeat-shorts: frame-by-frame determinism (rank 2)

Verified, read `references/flicker-and-determinism.md`, `references/render-and-qa.md` and `SKILL.md`.
- > "No `Math.random`, `Date`, `performance.now`, `useFrame` deltas or accumulated physics. Derive everything from `t = frame / fps`: positions, cycles, flames (`sin(t·k + seed)`), particles (`(t·rate + hash(i)) % 1`)." — `references/flicker-and-determinism.md`. *Why:* this is the core rule of our skill.
- > "No caches keyed by `Object3D.id` (a global counter that differs per tab)." — same file. *Why:* a non-obvious bug in multi-tab or parallel renders.
- Its flicker table gives > "walls ending exactly on another wall's plane | stop the walls 6 mm short" and > "cycles ≤ ~2 Hz, big moves ≥ ~0.85 s" for 30 fps (≈4 Hz cycles strobe) — same file. *Why:* concrete z-fighting and strobing fixes for video.
- > "It measures each frame on a 4×3 luma grid and reports frames that differ from **both** neighbors while the neighbors agree (a one-frame spike)." — same file (its `scripts/flicker.py` also tests strides 2–16 for a broken tab). *Why:* automatic flicker QA on the MP4.
- Motion blur: > "A second composition at **4× fps and 4× frames**. Sub-frame k of output frame n renders at time `(n + ((k + 0.5) / 4) · 0.5 − 0.25) / fps`: four samples across a **180° shutter** centered on the frame." It is averaged with ffmpeg `tmix` — `references/render-and-qa.md`. *Why:* real shutter blur is an anti-slop marker that one-sample renders lack.
- > "Two renders sharing the GPU lost GL state and produced dark frames." — `references/render-and-qa.md` (it fixes this with a GPU lock).
- > "Review their work yourself at full resolution: half-scale previews hide flicker." — `references/render-and-qa.md`.
- Pacing grammar (README claims, from "a sample of popular 3D cartoon Shorts"). For Shorts: > "About **56 beats/min** (range 45–66), a new framing every ~0.86 s, hard cuts ≈ 0 per video." For long form: > "**Long form (16:9), a calm film:** the Shorts cadence on a long film reads as cheap and tiring." and > "**Hold each framing ~3–6 s**" — `SKILL.md`.
- **Conflict to resolve:** it recommends the sine hash `fract(sin(n·127.1 + 311.7)·43758.5453)`. gokayfem bans that hash because its pattern "already differs between GPUs" (relayed, gokayfem `SKILL.md`; I did not test it). For renders on more than one machine, prefer integer hashes.

### 2.3 kohryan / unrealmotion-skill: deterministic three.js to MP4 contract (rank 3)

Verified, read `SKILL.md`, `references/runtime.md` and `references/quality.md`.
- > "`update` must be safe for requests such as `[300, 1, 180, 20, 180]`. Set `rotation.y = t * rate`, not `rotation.y += delta`." — `references/runtime.md`. *Why:* the seek-order test is a cheap, decisive determinism check.
- > "Seek animation mixers with absolute `setTime`, taking care with loops and root motion; do not call `update(delta)`." — same file.
- > "`renderFrame` awaits the scene update, then draws and returns after GPU completion." — same file.
- > "It does not record playback, skip frames, or depend on wall-clock performance." and > "Output is H.264, yuv420p, BT.709, CRF 17, faststart." — same file. *Why:* exact export settings to adopt or compare against.
- > "Small raster differences across GPUs are expected; repeat visual review after a backend change when they matter." — same file.
- > "A pile of primitives, stick anatomy, floating pieces, broken rigs, or a rotating generic object does not satisfy a detailed brief." — `SKILL.md`. *Why:* names the classic three.js slop.
- > "Camera orbit and drifting particles alone are insufficient. Avoid rigid constant-speed transforms; use acceleration, follow-through, stagger where motivated, and velocity-continuous camera paths." — `SKILL.md`.
- Its `lateMotion` check passes only if > "A subject/structural change is visible in the latter half, beyond camera/text/particle noise" — `references/quality.md`. *Why:* it catches "everything happens in the first 5 s, then drift".
- > "This is a reviewer attestation, not machine vision. Never populate it before inspecting frames or pass a failed criterion to unlock a render." — `references/quality.md` (its `review.json` is tied to a source hash).

### 2.4 gokayfem / shader-skills: shaders (rank 4)

Verified, read `SKILL.md`, `references/composition-and-debugging.md`, `CREDITS.md` and `references/research-studies.md`.
- > "No `fract(sin(...) * 43758.5453)` hashes. Use `hash12` / `hash22` / `hash33` (integer PCG)." and "the sine hash's exact pattern already differs between GPUs" — `skills/shader-art-coding/SKILL.md`. *Why:* frames that reproduce across machines.
- > "**Color pipeline:** light in linear and decode picked colors with `srgbToLinear`. Then exposure, then the tonemap (`tonemapAgX` by default, per AA sample), then the average, then `linearToSrgb` once, then `ditherTPDF`." — `SKILL.md`. *Why:* tone map per AA sample, then dither, which prevents banding in gradients (common in explainer backgrounds).
- > "**Refine in order:** proportions, composition, material separation, lighting, atmosphere, color, antialiasing, performance." — `SKILL.md`.
- > "Keep large forms stable; animate small details unless the scene is about motion." and > "Dead noise: high-frequency noise is added before the large form works." — `references/composition-and-debugging.md`.
- > "Temporal shimmer: noise or thresholds change abruptly with time or distance." — same file.
- > "Do not debug a full shaded image when the broken term can be displayed directly." — same file, with a 7-mode `DEBUG_MODE` convention (distance, normals, ids, steps, masks, lighting terms).
- > "Value pass: convert mentally to grayscale; focal contrast should survive." — same file.
- Licence lesson (relayed; the Shadertoy terms page returned 403 to curl and WebFetch): > "Shadertoy shaders default to CC BY-NC-SA 3.0, which is incompatible with MIT." — `CREDITS.md`. *Why:* our skill must not paste Shadertoy code into commercial videos.
- Offline-render note: > "In a 100-frame check on Chromium SwiftShader at 480 × 270, the direct and cached outputs matched in all 8-bit RGB channels." — `skills/shader-art-coding/references/research-studies.md`. This is a README-level claim; I did not rerun it.

### 2.5 majidmanzarpour / threejs-game-skills and mintdotgg / mint-threejs-skills (concrete, but fix their errors)

Mint's `shader-cookbook.md` shares 176 of its 288 lines with majidmanzarpour's (my line diff, checked 2026-12-01). Mint credits it in its README. Cite majidmanzarpour as the origin for those parts.

Tips (verified, read):
- > "Improve the image in order: framing and silhouette, scale and depth, material identity, lighting hierarchy, atmosphere, then post-processing and VFX. Do not use a later layer to repair an unreadable earlier layer." — mint `skills/mint-threejs-skills/skills/threejs-visual-systems/SKILL.md`. *Why:* the best one-line anti-slop rule in this family.
- > "Glow, fog, darkness, and bloom cannot substitute for form, composition, material craft, interaction clarity, or UI." — same file.
- > "A single favorable screenshot is supporting evidence, not a complete visual validation." and > "The reduced quality tier, confirming it preserves the defining visual mechanism rather than merely disabling it." — mint `…/threejs-visual-systems/references/quality-gates.md`.
- > "Apply tone mapping and output color conversion exactly once." and > "Chromatic aberration: only brief event-driven impacts or very subtle style." — mint `…/references/render-recipes.md`.
- > "a raw `ShaderMaterial` bypasses tone mapping and sRGB conversion — author colors in display space" — in both cookbooks (majid `skills/threejs-aaa-graphics-builder/references/shader-cookbook.md`). *Why:* the classic "my shader colours look wrong" trap.
- > "threshold > 1.0: ONLY true HDR emissives bloom, never white walls/skies" — majid shader-cookbook (UnrealBloomPass threshold 1.05). Mint changed this to 0.85, which by its own rule lets bright lit surfaces bloom. That is my judgment; I did not measure it.
- > "Build procedural material variation from shared causes rather than unrelated noise in every channel" — mint `…/references/technical-art.md`.
- > "Keep hooks real as the project evolves; silent no-op hooks capture live animation and create meaningless diffs." — mint `skills/mint-threejs-skills/skills/threejs-qa-release/references/visual-test-harness.md`.

**Errors against current three.js** (verified against three.js source and the migration guide, checked 2026-12-01):
1. Both cookbooks, line 25: > "scene.environmentIntensity = 1.0; // r184 global multiplier over per-material envMapIntensity". **This is wrong since r163.**
   - The migration guide (162 → r163) says per-material `envMapIntensity` "now attenuate only the material's `envMap`".
   - `src/renderers/WebGLRenderer.js` (dev) sets `envMapIntensity = scene.environmentIntensity` whenever `material.envMap === null && scene.environment !== null`.
   - So their recipe values (for example rubber `envMapIntensity: 0.35`, fake glass `1.5`) do nothing with the `scene.environment` setup they prescribe.
   - MengTo gets this right (§2.8).
2. majid: > "default `new EffectComposer(renderer)` allocates an 8-bit `UnsignedByteType` buffer that clamps HDR `emissiveIntensity > 1.0` to `1.0` before `UnrealBloomPass` sees it". **This is outdated since r153.**
   - The migration guide (152 → 153) says the default is `HalfFloatType`.
   - `examples/jsm/postprocessing/EffectComposer.js` creates `{ type: HalfFloatType }`.
   - Passing an explicit target is still useful for `samples: 4` (MSAA).
3. Both, `onBeforeCompile` cache key: they say that without `customProgramCacheKey` "three can hand back a cached program compiled from a different (un-injected) material". **The rationale is overstated.** `src/materials/Material.js` defaults `customProgramCacheKey()` to `this.onBeforeCompile.toString()`. A collision needs identical function source whose closure changes the injected code. The advice itself is harmless.

### 2.6 joonsp / threejs-skills: lessons from real builds

Verified, read the `lessons.md` files, `photo-freeze-frame/references/rendering.md`, `living-anatomy/references/realism.md` and `post/export.ts`.
- > "**The three clocks** (`dt` visual, `dtSim` logic, `dtMotion` movement)." — `skills/living-diorama/references/lessons.md`. *Why:* name which clock each system follows.
- > "Use a fixed pool of 6–8 real point lights moved to the lamps nearest the view centre, never toggled on and off, so shaders never recompile." — same file.
- > "**SwiftShader is not a GPU.**" and > "**The fps metric bug:** averaging 1/frame-time overstates badly when frames are uneven." — same file.
- > "Give numeric targets in the prompts (for example: lateness under 5 min, give-ups under 7%, pop-ins = 0, shed trip under 20 min). Agents converge on stated numbers." — same file. *Why:* advice on how to write the skill's own prompts.
- > "Keep radiance about 8–30. Above about 16 AgX flattens it to white and all structure is lost; let bloom carry the glow." and > "**Warmth comes from light energy, not tint.**" — `skills/photo-freeze-frame/references/rendering.md`.
- > "Make quality octaves uniforms, not defines, so switching tier does not recompile." and > "`clone()` does not copy onBeforeCompile, so re-apply the hook on clones." — same file. The second is verified true: `Material.copy()` in three.js `dev` does not copy `onBeforeCompile`.
- Still export: > "read the canvas back with toBlob IN THE SAME" … "TASK as the last render (the app's renderer may have preserveDrawingBuffer = false)" — `skills/photo-freeze-frame/assets/example-starship/src/post/export.ts`. *Why:* the standard capture trap when you avoid `preserveDrawingBuffer`.
- > "**Name the anatomy.** Prompts that list named structures get them" … > "\"Realistic iris\" alone gets a radial gradient." — `skills/living-anatomy/references/realism.md`. *Why:* a general anti-slop prompting principle.
- > "**Contact shading is where realism lives.**" — same file.
- > "**Double correction.** If the global grade and a local material are tuned at the same time towards the same swatch, both overshoot. Freeze the grade in local rounds." and > "Sandboxes used ACES while the app uses AgX + grade, so builders tuned against the wrong look." — `skills/photo-freeze-frame/references/lessons.md`.

Cost (README claims): "A flagship `living-anatomy` run took about 4M subagent tokens and 5–6 hours".

### 2.7 lhlGitHub / threejs-architecture-effects: reversible assembly animation

Verified, read `SKILL.md`, `references/construction-principles.md` and `references/verification.md`.
- > "Drive the whole scene from one normalized progress value shared by color and depth shaders. Seeking backward, pausing, and replaying must remain deterministic." — `SKILL.md`.
- > "Pieces under construction stay opaque — do not fade walls in with alpha." and > "Color and shadow-depth materials use the same displacement. Otherwise unfinished parts cast shadows early." — `references/construction-principles.md`.
- > "Easing and a small landing bounce should feel like weight, not a spring toy." — same file.
- > "Color maps use sRGB. Roughness and micro-height maps do not." — same file.
- > "Do not hide crude geometry with fog, bloom, or excessive brightness." — `SKILL.md`.
- > "An MP4 needs a separate deterministic frame capture and its own review; the template is an interactive site, not a video exporter." — `references/verification.md`.

### 2.8 MengTo / Skills: `3d-wood-lighting-scorecard` (one skill read)

Verified, read `agent-skills/3d/3d-wood-lighting-scorecard/SKILL.md`.
- > "**`envMapIntensity` does nothing and tuning \"works\" on paper.** With three r163+ the material value is only read when `material.envMap` is set; `scene.environment` alone ignores it." I confirmed this in three.js source (§2.5).
- > "Sum them in linear HDR, then run ACES once" (for god-ray planes).
- > "A +-0.0015 hash dither (`(hash - 0.5) * 0.003`) after the sRGB encode removes it" (banding in dark gradients).
- > "Grooves under 12 px per period alias in the bump and sparkle against a bright environment."
- > "The ablation is the check on the metrics: a layer whose removal raises the total is either measured wrongly or not earning its cost."
- > "Look at a 2x crop after every metric-driven change; three of this demo's \"improvements\" raised a number and made the board look worse"
- > "For a score that means \"looks right\", hand the captures and the rubric to a fresh judge that has not seen the numbers, and take the lower of the two."

The repo has about 35 more 3D skills (metal, cloth, paper, water, god rays, camera lenses, retina resolution, browser video recording). I only listed them; they are worth a follow-up read.

### 2.9 pmndrs official: `timeline` (motion) and `glyph/tsl` (TSL)

Verified, read `packages/timeline/skills/pmndrs-timeline/SKILL.md` and `packages/react/skills/react-three-timeline/SKILL.md`.
- > "Give each animated property one writer at a time."
- > "A spring at every waypoint creates repeated stops."
- > "Step a timeline with explicit deltas to check simulation outcomes"
- > "a flyover must cross above its subject, not merely keep it visible." … > "a screenshot only verifies one instant."

Verified, read `pmndrs/glyph` `.agents/skills/tsl/SKILL.md`. Its own provenance note says it is adapted from thejustinwalsh/three-flatland `skills/tsl` at commit 2935a89.
- > "TSL JavaScript builds a node graph; the generated shader runs later on the GPU."
- > "Call `.toVar()` before mutation, then use `.assign()` or compound assignment methods."
- > "Await `renderer.init()` before the first WebGPU render or compute dispatch."
- > "the test asserts the selected backend instead of treating a fallback as WebGPU or WebGL2 evidence;" *Why:* WebGPURenderer silently falls back to WebGL2 in headless capture.
- > "compute and render ordering is causal rather than coordinated by sleeps or arbitrary frame counts;"

Also official: `pmndrs/klipp` is a Cinemachine-like camera library, pre-1.0. It ships version-matched docs with an `AGENTS.md` inside the npm package. Its `docs/getting-started/ai-agents.mdx` tells Claude Code users to add `@node_modules/@pmndrs/klipp/dist/docs/AGENTS.md` to CLAUDE.md. This is a pattern worth copying: version-matched docs instead of a remembered API.

### 2.10 dgreenheck / webgpu-claude-skill (TSL reference); BunsDev is a copy

Verified, read `skills/webgpu-threejs-tsl/SKILL.md` and `docs/post-processing.md`.
- It is current: > "**Note:** `PostProcessing` was renamed to `RenderPipeline` in r183." The migration guide's 182 → 183 section confirms the rename.
- Licence: the README says "MIT License", but there is no LICENSE file. That is weaker; quote with attribution.
- JetBrains/skills holds a "JetBrains-verified snapshot" whose `metadata.source` points to dgreenheck (README claims). JetBrains/skills has no licence.
- BunsDev's `webgpu-threejs-tsl` files have the same byte sizes as dgreenheck's (for example `device-loss.md` 9198 and `earth-shader.js` 8568). It still uses `const postProcessing = new THREE.PostProcessing(renderer);` (`webgpu-threejs-tsl/docs/post-processing.md`). It is an older, unlicensed copy.

### 2.11 EnzeD / r3f-skills (R3F, current)

Verified, read `skills/r3f-fundamentals/SKILL.md` and `skills/r3f-animation/SKILL.md`.
- > "Default WebGL Canvas uses sRGB output and ACES filmic tone mapping." *Why:* R3F silently applies ACES. Decide the tone mapper on purpose.
- > "A positive priority disables automatic rendering: its owner must render, and must coordinate with any composer." *Why:* this is how to take manual control of rendering for frame capture.
- > "simulations needing reproducibility require a fixed-step design, not arbitrary delta clamping."
- > "Fiber 9 still supplies `state.clock`; do not replace Fiber internals because Three.js deprecated new standalone `Clock` instances."

### 2.12 PixiJS official skill (2D canvas; a format model)

Verified, read `skills/pixijs/SKILL.md`.
- > "`app.ticker.update()` already renders, even with `autoStart: false`; skip the extra `app.render()`."
- > "It runs on `Ticker.shared`, so `app.ticker.stop()` doesn't pause it." This is about `AnimatedSprite`, and it is a determinism trap when stepping frames.
- > "Read canvas pixels from a listener at `UPDATE_PRIORITY.UTILITY`, which runs after the render."

Its "Pitfalls that fail silently" router format is a good model for our skill's structure.

### 2.13 img2threejs (measurement traps)

Verified, read `SKILL.md`.
- > "Silhouette IoU reads ~11% of figure cells: a model with its face deleted scored the same 0.8803 as the finished face."
- > "Divine Eye's SSIM/tonal/edge signals run on a 64×64 luma grid, so a detail a few pixels wide is absent before any comparison happens."
- > "A clip that exists is not a clip that plays"
- > "Local state enforces 3 corrections per pass and 6 total by default; reaching either limit is a hard stop."
- > "never claim \"done\" when only \"improved\"."

Licence: Apache-2.0. If we copy text, we must keep the NOTICE and state our changes.

### 2.14 HyperFrames `three` skill (official, now removed)

Verified, read the file at commit `8662598a3a`, dated 2026-04-30. `gh api commits?path=skills/three/SKILL.md` shows a last change on 2026-06-14 ("video-creation workflow suite"). The file is absent at HEAD, though skills.sh still lists it with 69,321 installs. The adapter `packages/core/src/runtime/adapters/three.ts` remains.
- > "Pin renderer size and pixel ratio for video renders."
- > "Avoid `requestAnimationFrame` or `renderer.setAnimationLoop` as the source of truth for render-critical motion."
- > "Post-processing passes that depend on previous frame history unless you can reconstruct state from time." (from its "Avoid" list)

It pins `three@0.181.2`, which is outdated against 0.187.0.

### 2.15 three.js official agent resources

Verified with `gh api repos/mrdoob/three.js/contents/...` and curl, checked 2026-12-01.
- There is no `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `skills/` or `.github/copilot-instructions.md` in mrdoob/three.js.
- There is `llms.txt` (274 B) and `docs/llms.txt` (5,404 B). threejs.org serves `/llms.txt` (200), `/docs/llms.txt` (200) and `/docs/llms-full.txt` (200, 378,970 B). `/llms-full.txt` at the root returns 404.

Quotes:
- > "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js" — `docs/llms.txt` (its import-map example).
- > "- No string manipulation or onBeforeCompile hacks" — `docs/llms.txt` (a TSL benefit).

Use: have our skill ground itself in `llms-full.txt` for the pinned version instead of memory.

### 2.16 Generic or thin candidates (one line each)

- **cesartevisual** (verified, read `skills/threejs-animation/SKILL.md`): prose only. Best line: > "Blend or hand off explicitly when two systems would otherwise write the same transform." Also: > "Do not accumulate scroll deltas as if all input arrived continuously."
- **alton47**: tutorial level. `skills/threejs-core/SKILL.md` has `const clock = new THREE.Clock();`, deprecated in r183 (migration guide 182 → 183; `src/core/Clock.js` warns). It lists `sRGBEncoding` only as "removed in r152", which is correct.
- **komogortev**, **puchkovs** and **BunsDev** `threejs/SKILL.md` also use `new THREE.Clock()`.
- **iart-ai** `skills/threejs-animation/SKILL.md`: drives motion with `clock.getDelta()` (a determinism risk). Its best line: > "`?t=N` freezes a reproducible frame (same N → same pixels; randomness seeded)."
- **Mindrally** `three-js/SKILL.md`: > "You are an expert in React, Vite, Tailwind CSS, Three.js, React Three Fiber, and Next UI." It is a cursor-rule-style persona with generic bullets. Nothing to steal.
- **magnus919** `three/SKILL.md`: 1 KB, generic.
- **full-stack-skills**: Apache-2.0 summaries of official docs. Not read in depth.
- **polycss** `website/public/skill.md`: an official DOM/CSS 3D engine skill. Useful only as a format (symptom → cause troubleshooting table).
- **pmndrs/koota** and **pmndrs/math**: official, but about allocation-free hot paths. Not relevant to offline renders.

---

## 3. Copies of cloudai-x (row summary)

These were found by code search, checked 2026-12-01.
- A search for its first-commit description "Object3D hierarchy, coordinate systems" hit 100+ files. They include antigravity-awesome-skills mirrors, `diegosouzapw/awesome-omni-skills`, `OpenMontage` (**AGPL-3.0** repo), `aiskillstore/marketplace`, and `asgeirtj/system_prompts_leaks` (a "Meta/muse-code" plugin).
- A search for its r186 text "Targets three.js r186. Examples use WebGLRenderer" hit `acastro2/alex-skills`, `aiskillstore/marketplace`, `bg-szy/TOP-SKILLS` and others.
- Self-declared adaptations: `puchkovs/hermes-threejs-skills` and `r-y-ren/threejs-skills` ("cloudai-x/threejs-skills 的 ZCode 插件包装", i.e. "a ZCode plugin wrapper of cloudai-x/threejs-skills").
- None of these add content. Skip them.

## 4. Marketplaces

- **skills.sh**: the website works without JS, and `https://skills.sh/api/search?q=<term>` returns JSON (verified). By installs summed over my 9 queries (skills.sh counter):
  - cloudai-x: 302k over 13 skills.
  - mengto/skills: 76k over 34 hits.
  - pixijs/pixijs-skills: 60k (a separate pixijs repo with 9 skills).
  - majidmanzarpour: 42k.
  - enzed/r3f-skills: 27k.
  - cesartevisual: 22k.
  - img2threejs: 3.6k.
  - linegel/threejs-complete-set-of-skill: 4.6k.
  - HyperFrames' `three` is still listed (69k installs) although removed from the repo.
- **skillsmp.com**: the web pages return 403 (bot wall). The JSON at `https://skillsmp.com/api/v1/skills/search?q=<term>` works, but results are ranked by repo stars, not skill quality. Top three.js hits: nexu-io/open-design `threejs`/`shader-dev` and webgl examples (Apache-2.0), OpenMontage copies (AGPL-3.0), pixijs, MiniMax-AI `shader-dev`, millionco/react-doctor `improve-threejs`. None of these were reviewed in depth.

---

## 5. Looked for and could not find

- **An official three.js skill or agent file**: there is no `AGENTS.md`, `CLAUDE.md` or skills folder in mrdoob/three.js. Only the `llms.txt` files exist (§2.15).
- **cursor.directory**: every page (`/`, `/rules/threejs`, `/rules/react-three-fiber`, `/rules/webgl`, `/rules/glsl`, `/rules/gsap`, `/sitemap.xml`) returns HTTP 429 with `x-vercel-mitigated: challenge` (a Vercel Security Checkpoint that needs JavaScript). WebFetch got 429 too. The source repo (pontusab/directories, which now redirects to cursor/community-plugins, 4,027★, no licence) says "All data lives in the database — there is no local data in the repo." Not read.
- **PatrickJS/awesome-cursorrules** (41,207★, CC0-1.0): none of its 258 rule files and nothing in its README mention three.js, R3F, WebGL, shaders, GLSL, WebGPU, Pixi or GSAP (tree and README grep).
- **pmndrs official R3F / drei / postprocessing / react-spring skills**: none found. Code search (`--owner pmndrs`, SKILL.md and AGENTS.md) found only timeline, uikit, xr, viverse, koota, math, glyph (TSL, evidence-first and others), klipp, claude-code-plugin, examples AGENTS.md and jotai's skill doc. uikit and viverse have NOASSERTION licences; they and claude-code-plugin/examples were not read in depth.
- **HyperFrames `three` skill at HEAD**: removed (§2.14).
- **Shadertoy terms page**: 403 to curl and WebFetch, so the CC BY-NC-SA 3.0 default stays relayed.
- **Code searches with no hits**: `"name: webgpu-threejs-tsl"` and `"VideoEncoder three"` (SKILL.md files, checked 2026-12-01).
- **Not reviewed for lack of time**: conorluddy/vcr, alharkan7 `3d-motion-graphics`, Haseeburrahmann/3d-animator-skill, cazala/webgpu-skill, linegel (possible derivative of scottstts), MiniMax `shader-dev`, nexu-io, gamedev-skills, verekia/r3f-gamedev, emalorenzo, zebbern `three-best-practices`, millionco `improve-threejs`, wolffe/three.js-skills, devallibus/shaderbase-skills, AndrewBlumson/replit-webgpu-skills, m4bwav/threewright, abalesluke/cinematic-webgl-skill, the other ~34 MengTo 3D skills.
