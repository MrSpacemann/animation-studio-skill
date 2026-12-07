## 1. CloudAI-X/threejs-skills — the owner's find (read completely)

**Verified by reading every file** at commit `0e18186` (2026-10-19), checked 2026-12-01.

| Field | Value (source) |
|---|---|
| URL | https://github.com/CloudAI-X/threejs-skills |
| Licence | **MIT**, "Copyright (c) 2026 CloudAI-X" (`LICENSE`). Added 2026-10-18 (commit `9652c10`, after issue #16 "Add a LICENSE file?"); before that the repo had no licence. Copying is allowed if the copyright and permission notice travel with the copied text. |
| Stars / forks | 4,639 / 534 (`gh api repos/CloudAI-X/threejs-skills`, 2026-12-01) |
| Created / last commit | 2026-01-19 / 2026-10-19T05:17Z (`0e18186`, "docs(readme): add the performance, React Three Fiber and asset pipeline skills") |
| Target | three.js r186 (`three@0.186`), React Three Fiber 9.8, drei 10.7, gltf-transform 4.5 (README) |
| Current three.js | **r187** (`three@0.187.0`, published 2026-10-30, npm registry); the Migration Guide already lists 187 → 188 changes |

### Every file and what it covers

All 13 skills share one layout (README "Skill File Structure"): Quick Start (runnable) → topic sections → "WebGPU and TSL" → "Common Mistakes" (old code → r186 fix, with the reason) → See Also. Total 321 KB.

| File | Size | Covers |
|---|---|---|
| `README.md` | 5.3 KB | Install (`npx skills add cloudai-x/threejs-skills` or copy to `~/.claude/skills/`), skill list, verification claims |
| `LICENSE` | 1.1 KB | MIT |
| `skills/threejs-fundamentals/SKILL.md` | 23.6 KB | Scene, fog, Perspective/Ortho/Array/Cube cameras, WebGLRenderer options, tone mapping, Object3D, coordinate system, Vector3/Matrix4/Quaternion/Color/MathUtils, LoadingManager, cleanup, import maps for WebGL and WebGPU |
| `skills/threejs-geometry/SKILL.md` | 25.4 KB | Built-in shapes, TextGeometry, BufferGeometry, interleaved buffers, edges, points, lines, InstancedMesh, InstancedBufferGeometry, BatchedMesh, merge/MikkTSpace utilities, `pivot`, morph targets |
| `skills/threejs-materials/SKILL.md` | 26.7 KB | Every material type, PBR and Physical parameters, toon, points, thick lines (Line2), Shader/RawShaderMaterial, blending, stencil, multi-material, env maps, what forces a recompile, node materials |
| `skills/threejs-lighting/SKILL.md` | 23.5 KB | Light types with units (candela, nits), SunLight addon (cascaded shadows), shadow tuning, fake contact-shadow blob, helpers, IBL, light probes and LightProbeGrid, three-point rig, animating lights, WebGPU lighting (ClusteredLighting, `lightsNode`, coloured shadows) |
| `skills/threejs-textures/SKILL.md` | 22.6 KB | Loading, colour spaces, wrap/filter/anisotropy, Data/Canvas/Video/VideoFrame (WebCodecs)/HTML textures, KTX2, env maps, render targets (MSAA, MRT), CubeCamera, UV channels, atlases, memory |
| `skills/threejs-animation/SKILL.md` | 21.4 KB | AnimationClip, keyframe tracks, interpolation incl. Bezier, AnimationMixer/Action, crossfades, glTF clips, skeletal, morph targets, weight blending, additive clips, subclip, `MathUtils.damp`, TSL `time` and oscillators |
| `skills/threejs-loaders/SKILL.md` | 22.2 KB | LoadingManager and abort, Texture/Cube/HDR/EXR/UltraHDR loaders, glTF with Draco/meshopt/KTX2, OBJ/FBX/STL/PLY/USD, parallel loading, Cache, SkeletonUtils, disposal, Gaussian splats |
| `skills/threejs-shaders/SKILL.md` | 26.5 KB | ShaderMaterial vs RawShaderMaterial (GLSL ES 3.00 facts), uniforms, tone-mapping/colour-space includes, displacement, fresnel, dissolve, instanced attributes, `onBeforeCompile` injection points, chunks, debugging; TSL node materials, `Fn`, `varying`, porting GLSL |
| `skills/threejs-postprocessing/SKILL.md` | 27.1 KB | EffectComposer, pass order, MSAA buffers, selective bloom, Bokeh DoF, SSAO, outline, film/glitch/halftone/vignette, pixelation, custom ShaderPass, `renderer.setEffects()`, WebGPU RenderPipeline (bloom, dof, fxaa, ao, MRT emissive bloom) |
| `skills/threejs-interaction/SKILL.md` | 22.3 KB | Raycasting, Orbit/Map/Fly/FirstPerson/PointerLock/Trackball controls, TransformControls, DragControls, selection, box selection, screen↔world coordinates |
| `skills/threejs-performance/SKILL.md` | 25.3 KB | `renderer.info`, frame timing, draw calls (merge, instancing, BatchedMesh, LOD), culling, GPU memory, KTX2, fill rate, shadows, CPU work, `compileAsync`, WebGPU counters, compute particles |
| `skills/threejs-react-three-fiber/SKILL.md` | 30.0 KB | Canvas props (`frameloop`, `dpr`, `flat`, `shadows`), JSX scene graph, hooks, pointer events, loading, a verified drei subset, adaptive performance, disposal, WebGPU factory and which drei pieces break on WebGPU |
| `skills/threejs-asset-pipeline/SKILL.md` | 18.0 KB | gltf-transform inspect/validate/optimize, Draco/meshopt/quantize, KTX2/WebP/AVIF, weld/simplify/join/instance, loader wiring with the exact error strings, scripted pipeline, gltfjsx |

### Quality verdict

**Concrete and current: the best three.js API reference for agents found in this survey.** Every file has a runnable Quick Start, real numbers (point lights "typically run to the hundreds (the official docs' examples use 80 to 1000)", `shadow.normalBias = 0.02`, `bias = -0.0001`), the release number of every rename, and 12–25 "Common Mistakes" entries in old → new → reason form. **But it is an API reference for interactive web apps, not an art-direction or video skill:** it has nothing on composition, colour palettes, easing curves, pacing or camera language, and every animation loop runs on the wall clock. On its own it cannot stop the "AI slop" look; it can stop broken or outdated three.js code.

### Checked against current three.js (my own checks against primary sources, 2026-12-01)

Migration Guide: https://github.com/mrdoob/three.js/wiki/Migration-Guide (raw: `https://raw.githubusercontent.com/wiki/mrdoob/three.js/Migration-Guide.md`).

**Correct (verified):**
- Colour output: "`renderer.outputColorSpace` is SRGBColorSpace by default; leave it alone" (`threejs-fundamentals` L193) and the `outputEncoding = sRGBEncoding` → `outputColorSpace` entry (L476). Matches the guide (151 → 152: "`WebGLRenderer.outputEncoding` has been replaced with `WebGLRenderer.outputColorSpace` with `THREE.SRGBColorSpace` as the default value").
- Physical light units: "`physicallyCorrectLights` and `useLegacyLights` switches no longer exist" (`threejs-fundamentals` L477, `threejs-lighting` L464); candela/nits table (`threejs-lighting` L58–69). Matches 154 → 155 ("`WebGLRenderer.useLegacyLights` is now set to `false` by default and deprecated").
- Renames, each matched to its guide section: `Clock` → `Timer` (182 → 183), `PostProcessing` → `RenderPipeline` (182 → 183), `RGBELoader` → `HDRLoader` (179 → 180), async render methods deprecated (180 → 181), `PCFSoftShadowMap` deprecated (181 → 182), `PI2` → `TWO_PI` (180 → 181), `label()` → `setName()` (178 → 179), `TextureNode.uv()` → `sample()` (171 → 172), `screen()` → `blendScreen()` (170 → 171), `viewportTopLeft` → `viewportUV` and `uniforms()` → `uniformArray()` (167 → 168), `output_fragment` → `opaque_fragment` (153 → 154), `build/three.min.js` removed (160 → 161), WebGL 1 removed (162 → 163).
- In the r186 source: `Object3D.pivot` exists (`src/core/Object3D.js` L388); `MathUtils.seededRandom` exists (`src/math/MathUtils.js` L242). In React Three Fiber v9.8.2: `advance(timestamp)` takes seconds (`packages/fiber/src/core/loop.ts` L64–69: `delta = timestamp - state.clock.elapsedTime`).
- WebGPURenderer and TSL: every skill has a "WebGPU and TSL" section importing from `three/webgpu` and `three/tsl`, with `await renderer.init()` first. Correct for r186.
- ColorManagement: covered only as "Color management is on by default" (`threejs-textures` L65) and R3F's `legacy` flag; the `THREE.ColorManagement` object (`enabled`, `workingColorSpace`) is never explained. Minor gap, not an error.

**Outdated on the current release, three@0.187.0:**
1. `threejs-lighting` L441: `renderer.library.addLight(SunLightNode, SunLight);`. The guide, 186 → 187: "Instead of using `renderer.library.addLight( CustomLightNode, CustomLight );` it is now `CustomLight.registerNode( CustomLightNode );`" (PR #34622).
2. `threejs-materials` L168: `iridescenceThicknessRange: [100, 400]`. The guide, 186 → 187: "`MeshPhysicalMaterial.iridescenceThicknessRange` has been deprecated. It's now `iridescenceThicknessMinimum` and `iridescenceThicknessMaximum`" (PR #35039).
3. r187 rebuilt PMREM on cube render targets, "so materials will look slightly different" (PR #34585). The text is still right; looks lit by HDR files will shift.

**Will break in r188 (in development; already in the guide):**
4. `threejs-lighting` L67 and L315–328 (`LightProbe`, `LightProbeGenerator`): "`LightProbe` has been deprecated and no longer contributes to lighting … `LightProbeGenerator` and `LightProbeHelper` have been deprecated as well" (PR #35615).
5. `AmbientLight` and `HemisphereLight` "now also add specular reflections" (PR #35580) and multi-bounce AO "noticeably weakens occlusion" (PR #35586): the skill's three-point and hemisphere recipes will render brighter.

**Wrong for frame-by-frame rendering to MP4** (fine for interactive apps; this is the gap our skill must fill):
6. Four places tell the agent to prefer TSL's built-in `time` node over a hand-fed uniform: `threejs-shaders` L388 and L479, `threejs-animation` L491, `threejs-performance` L381 ("the built-in time and deltaTime nodes are uniforms the renderer already updates on every render, so a hand-fed copy duplicates them"). In r186 that node runs on the wall clock: `NodeFrame.update()` does `this.deltaTime = ( performance.now() - this.lastTime ) / 1000; … this.time += this.deltaTime;` (`src/nodes/core/NodeFrame.js` L306–318), and `time = uniform( 0 ).setGroup( renderGroup ).onRenderUpdate( ( frame ) => frame.time )` (`src/nodes/utils/Timer.js`). When capturing one frame takes longer than 1/fps, shader motion runs at the wrong speed and differs between runs. For video, the opposite advice applies: `const t = uniform(0)` and `t.value = frame / fps`.
7. Every loop uses `THREE.Timer` with `getDelta()`. `Timer.update(timestamp)` does accept milliseconds, but subtracts its own `performance.now()` start time (`src/core/Timer.js` L156–170), so feeding it synthetic frame times breaks the first delta. For video: no Timer; compute `t = frame / fps` and set every property as a pure function of `t`.
8. Randomness: `Math.random()` appears 14 times (geometry, performance), `MathUtils.seededRandom` never. Re-renders differ.
9. Capture: the only mention is `preserveDrawingBuffer: true, // keep the drawing buffer for readPixels / screenshots` (`threejs-fundamentals` L185). Nothing on a fixed output size, pixel ratio 1, waiting for fonts and assets before frame 0, or encoding.

### Best tips to steal (verbatim; verified by reading)

1. > "`frameloop`: … `'never'` hands the loop over (call the module-level `advance(timestamp)` export with a time in seconds; `useFrame`'s delta is the difference between successive timestamps, so milliseconds make it 1000 times too large)." — `skills/threejs-react-three-fiber/SKILL.md` L74. The deterministic stepping hook for React Three Fiber; I confirmed the seconds unit in the v9.8.2 source.
2. > "`composer.render()` drives time-based passes (FilmPass) from its own internal timer; pass a delta in seconds only if you manage time yourself." — `skills/threejs-postprocessing/SKILL.md` L92. For video: `composer.render(1 / fps)` so grain is locked to the frame.
3. > "Effects receive no delta time here: FilmPass's time uniform becomes NaN and its grain is lost, so run time-driven passes through EffectComposer." — `skills/threejs-postprocessing/SKILL.md` L356.
4. > "Build chains in this order: `RenderPass` → linear-space effects (bloom, depth of field, SSAO, outline, ...) → `SMAAPass`, after the effects whose edges it should smooth → `OutputPass` → `FXAAPass` … only when FXAA is used, because FXAA needs sRGB input." — `skills/threejs-postprocessing/SKILL.md` L53.
5. > "The composer's buffers are not multisampled; `antialias: true` on the renderer does not reach them. For MSAA on the scene render and the composer's buffers, pass your own buffer with `samples`" — `skills/threejs-postprocessing/SKILL.md` L75 (the code uses `type: THREE.HalfFloatType, samples: 4`). Jagged edges and banding are slop tells.
6. > "`material.dithering = false; // true reduces banding in gradients`" — `skills/threejs-materials/SKILL.md` L333. Gradients band badly once encoded to 8-bit H.264.
7. > "Programs build lazily: the first frame a material renders under conditions it has not seen before … stalls while its shader compiles. Build them during loading instead" + "`await renderer.compileAsync(scene, camera);`" — `skills/threejs-performance/SKILL.md` L303–307. Pre-warm before capturing frame 0.
8. > "PointLight and SpotLight intensity is candela with inverse-square falloff … useful values depend on distance and typically run to the hundreds (the official docs' examples use 80 to 1000)." — `skills/threejs-lighting/SKILL.md` L69. The most common cause of dark, flat scenes.
9. > "`flat` sets NoToneMapping; without it fiber applies ACESFilmicToneMapping — unlike plain three.js, tone mapping is on by default." — `skills/threejs-react-three-fiber/SKILL.md` L72; and "WebGPURenderer tone-maps the whole frame, background included, so the same `<color attach="background">` renders darker than under WebGLRenderer unless the Canvas is `flat`" — L454. Brand colours shift unless tone mapping is chosen on purpose.
10. > "A ShaderMaterial writes its output as-is: tone mapping and the output color space conversion happen only if the fragment shader ends with the two includes … Without them, mid-tone colors render darker than the same hex on a built-in material." — `skills/threejs-shaders/SKILL.md` L157–165.
11. > "`Text` renders SDF text (troika) …; it suspends while the font loads." and "Not WebGPU-safe: `Text` draws one untextured quad instead of glyphs" — `skills/threejs-react-three-fiber/SKILL.md` L301 and L458. Captions need a font-ready gate and the WebGL renderer.
12. > "`VideoFrameTexture` for WebCodecs: each decoded frame is pushed by hand" — `skills/threejs-textures/SKILL.md` L182–194. The frame-accurate way to put real screen recordings inside a 3D scene (a playing `VideoTexture` is not frame-accurate).
13. The "Common Mistakes" format itself: "outdated or wrong code → the r186 fix, with the reason" (README). Worth copying as the format of our own slop list.

### Two unmerged pull requests on the same repo (not part of the MIT content)

PR #11 "Add p5.js generative animation skill" and PR #12 "Add Three.js AI creative coding skill", both by `Niko77066`, opened 2026-07-17, **closed without merging** (`merged=false`). Read through the PR's raw file URLs. **Licence: none.** They were written before the upstream repo had a licence, and the fork has no LICENSE file, so all rights are reserved: learn from the ideas, do not copy the text. **Verdict:** a "creative director" layer of good process rules, with one internal contradiction.

- > "Visual thesis: / Viewer path and final feeling: / Duration / aspect / interaction: / Acts: beginning -> disruption -> turn -> resolution: / Hero object and secondary objects: / Camera language: / Light, palette, and material language: / Motion rules and triggers: / Performance budget and device target: / Export target:" — `skills/threejs-ai-creative-coding/SKILL.md` ("Start with a visual contract"), followed by "Do not add an effect without a narrative or compositional job."
- > "Block composition with primitive geometry and a fixed camera path. Verify silhouettes before materials." and "Tune exposure and contrast before bloom or chromatic aberration." — same file, "Build in reliable layers".
- > "For a repeatable final video, use fixed timestep, fixed random seed, deterministic timeline, and frame-accurate capture." — same file, "Verify the artistic system".
- > "Map depth consistently to at least two of scale, speed, opacity, saturation, detail, or layer order." — `skills/p5js-generative-animation/SKILL.md`, "Motion and Depth".
- **Contradiction to avoid:** the p5.js Quick Start computes `const t = (millis() / 1000) % CFG.duration;` (wall clock) while the same file says "For final video, lock seed, dimensions, timestep, and timeline". Copying its Quick Start gives non-repeatable captures.
