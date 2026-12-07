# A. Survey of agent skills and prompt packs for code-made animation (summary)

Researched 1–2 Dec 2026 by a lead agent and four helpers (read-only: `gh api`, raw files; nothing installed). The
detail is in the five `2026-12-02-A-*.md` files beside this one: `section-A-cloudai.md` (CloudAI-X/threejs-skills read
completely), `survey-B1-threejs-family.md`, `survey-B2-video-frameworks.md`, `survey-B3-motion-packs.md`,
`survey-C-creator-prompts.md`. 77 candidates were tabled; 35 load-bearing quotes and 13 licence files were re-checked
against the live files. Every "measured" number inside these skills is its author's claim; none published data that
can be re-run, and no skill has independent evidence that its films are better.

## Top 5 sources to learn from

| Rank | Source | Licence | Why |
|---|---|---|---|
| 1 | heygen-com/hyperframes `skills/hyperframes/` | Apache-2.0 (keep notice; not its beacon or fonts) | Render contract (time = frame/fps), seek protocol for three.js/canvas, a ready gate for fonts and assets, motion numbers, a SPEC that turns adjectives into numbers, a BANNED-defaults list that grows each film, measurable review checks (`line_unread`, `dead_stretch`, `text_below_floor`, `first_frame_empty`) |
| 2 | Tejashmakwana/motionmaxxing | Apache-2.0 (vendored GSAP under Webflow's licence) | Durations in frames (entries 12 f, opacity 6 f, median move ~10 f, one visible spring per film); a slop catalogue incl. the "premium pastiche" and the over-correction trap; 180° shutter blur with ≥ 8 sub-frames; seeded grain 0.03 |
| 3 | sarpstar/cinecode | MIT | Motion as physics with numbers (timing × material, overshoot by tone), a cliché table, automatic checks (motion in the first 2 s, camera-only "scenes", too-even shot lengths), 58 style recipes |
| 4 | scottstts/Threejs-Awesome-Graphics-Agent-Skills | MIT prose only (examples bundle GPL) | The three.js look layer: exposure and grading, bloom as veiling glare, the order to build an image in, judging moving clips not stills |
| 5 | CloudAI-X/threejs-skills (the owner's find) | MIT | The most correct current three.js API reference for agents (r186), ~200 "old code → fix → reason" mistakes. **Not safe for video as is:** wall-clock loops (TSL `time`, `THREE.Timer` use `performance.now()`), unseeded `Math.random()`, two r187 breaks (`renderer.library.addLight`, `iridescenceThicknessRange`) |

Runners-up (MIT): kohryan/unrealmotion-skill (seek-order test), k4878337-lang/inkbeat-shorts (determinism rules,
flicker detector, GPU lock), vargHQ `code-3d-explainer` (forward-vs-reverse pixel proof), gokayfem/shader-skills
(integer hashes), Imaginative-Prompting/claude-video-skills, latent-spaces/brag-slim; Helios `skills/` (Apache-2.0,
engine under the Elastic License).

## Licence problems

- **AGPL-3.0** (learn, never copy text): hyperframes-motion-director, guizang-product-video-skill, OpenMontage.
- **Non-commercial** (do not copy; agent-motion counts "business promotion" as commercial): agent-motion, onetake,
  mira-animator, lemo-opuscar's current docs (its older MIT commit `d33bdea` is fine).
- **No licence file** (read only): Remotion's official skills (Remotion is paid for companies of 4+), dgreenheck's
  WebGPU skill, EnzeD's R3F skills, BunsDev, MoneyMasteryHub.
- **visualizemy.com**: "read, link and quote with attribution" only.
- This skill copies no text from any of them: its code and words are its own; ideas are credited where used.

## The 15 most valuable tips (as relayed; sources in the section files)

1. Every frame a pure function of `t = frame/fps`; particles as `(t·rate + hash(i)) % 1`.
2. Test determinism by seeking out of order (`[300, 1, 180, 20, 180]`) and comparing pixels.
3. three.js clocks to avoid: TSL `time`, `THREE.Timer`; use a uniform set to t, `mixer.setTime(t)`, `composer.render(1/fps)`.
4. A ready gate before frame 0: load each font face explicitly, `await renderer.compileAsync(...)`, bake simulations.
5. `setPixelRatio(1)`, fixed size, local libraries; text as HTML over the canvas.
6. Ease by role, not `power2.out` everywhere; entries ~12 frames, opacity ~6 frames, one visible spring per film.
7. Exits 40–50 % shorter than entrances, 30–50 % overlap, uneven staggers; twice the distance ≈ 1.3× the time.
8. Weight is timing: metal 1.2× and no overshoot, rubber 0.8× with 15–25 %, paper 1.0× with 3–5 %.
9. Turn adjectives into numbers; keep a BANNED list (dark navy void, decorative bloom/neon/particles, purple
   gradients, glass cards, everything centred and sliding up, the "premium pastiche": near-black + glow + one
   serif-italic word), add every default a render still used, and watch the over-correction (a giant cropped word in
   every film, a wipe between every beat).
10. 180° shutter blur with ≥ 8 sub-frames (4 leaves double outlines); never on a stepped (on-twos) film; grain ~0.03
    changing 12×/s.
11. Encode-aware finishing: ±1/255 dither before rounding on dark gradients; no full-screen linear gradients on dark
    grounds; accents ≥ 15–25 % opacity; detail under ~3 px dies in 4:2:0; below RGB(8,8,8) crushes to black.
12. Fix the image in order: framing → scale → material → light → atmosphere → post. A later layer never repairs an
    earlier one; one hero object.
13. Text ≥ 2.6 % of the short side; motion from frame 1; frame 0 is the thumbnail.
14. Check the MP4, not the preview: frame count, dead stretches (> 3 s), flicker spikes, camera-only scenes, too-even
    shot lengths, text over text in crossfades.
15. Integer hashes in shaders (`fract(sin(x)·43758.5453)` differs between GPUs); never two renders on one GPU at once.

## Where sources disagree (this skill chooses per look and says so)

Reading time per line (the owner's rule wins: 2.5 s + 0.3 s/word); idle "breathing" motion (allowed for characters,
banned for text and UI here); overshoot and elastic eases; crossfades; dark grounds; frame fill; UI tilted in 3D;
cream paper grounds (recommended by one pack, listed as an Anthropic-look tell by another).
