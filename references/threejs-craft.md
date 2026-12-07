# three.js craft: what makes a code-made render look intentional

Use this when a film is three.js (the ps1 kit, a toon or painterly 3D film, anything with a camera and lights). The
summary below is the short list; the full research follows (sourced, dated 2 Dec 2026, three.js r187 pinned in this
skill, r188 in the migration guide). Every setting in it was read from the named source; nothing was measured here.

## The 25 settings that change the picture most

1. **Tag colours right:** colour maps `SRGBColorSpace`; normal, roughness, AO maps `NoColorSpace`. A frame that looks too light had sRGB applied twice.
2. **Tone map once, at the end:** `OutputPass` (required since r155) or pmndrs `ToneMappingEffect` with the renderer on `NoToneMapping`. A custom `ShaderMaterial` adds `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`, or converts by hand (the ps1 kit does).
3. **Neutral tone mapping when brand colours must stay true** (Khronos PBR Neutral: no hue shift).
4. **AgX plus a LUT instead of ACES:** ACES turns oranges yellow and blues cyan, the "CG" look.
5. **Grade with a 3D LUT:** `LUTPass` with a `.cube` file after `OutputPass`.
6. **Light with an environment, not lamps:** `pmrem.fromScene(new RoomEnvironment(), 0.04)`, or soft "lightformer" panels.
7. **Bake light when possible** (`lightMap`/`aoMap`, `channel = 1`).
8. **Soft grounding shadows:** contact shadows (512² depth from below, blurred) or accumulated shadows finished before frame 0.
9. **Shadows:** `PCFShadowMap` (soft since r182), `bias` ≈ 0.0001, `normalBias` against acne, a tight frustum, 2048–4096 maps.
10. **Restrained AO:** N8AO radius 1/10–1/100 of scene scale, intensity ≈ 2 soft, 5 strong.
11. **Selective, subtle bloom:** threshold 1, only `toneMapped: false` emissives above 1 glow; mix ≈ 0.04. The examples' threshold 0 is the generic glow we were rejected for.
12. **Choose the lens:** default `fov: 50` in 16:9 is about a 21 mm wide lens. three.js fov is vertical: frame 9:16 and 16:9 separately.
13. **Supersample offline:** `SSAARenderPass` sampleLevel 3–5; `SMAAPass` before `OutputPass`, FXAA after it.
14. **Motion blur by accumulation:** 5–10 sub-frames over a 180° shutter (the renderer's `--blur n` does this on whole frames).
15. **Every frame from `t`:** `mixer.setTime(t)`, `uTime = t`, GSAP only with its ticker removed and `updateRoot(t)`.
16. **Hidden wall clocks:** `composer.render()` without a delta uses its own timer; `FilmPass` accumulates; OrbitControls damping steps per call. The renderer's determinism check catches these.
17. **Seeded randomness per system** (`rng(seed)` from `/lib/film.js`; `MathUtils.seededRandom` shares one global state).
18. **Springs and eases from the frame** (`spring`, `track` in `/lib/film.js`).
19. *(Remotion/HyperFrames notes: not used by this skill's renderer.)*
20. **Never record in real time:** seek each frame (this skill's renderer does).
21. **Encoding:** H.264 High, `yuv420p`, progressive, `+faststart`, 30 or 60 fps (the renderer does).
22. **Painterly:** Kuwahara (8 sectors, kernel 6), quantise to 16 levels, saturation 1.5, a paper texture.
23. **PS1 and pixel:** snap vertices in clip space; true affine UVs multiply by w per vertex and divide by the interpolated w per pixel (the ps1 kit does; a popular gist cancels itself out). Or `RenderPixelatedPass(6)` with a pixel-snapped orthographic camera.
24. **Toon and line art:** `gradientMap` with `NearestFilter`; Sobel outlines from depth×25 + normals; `EdgesGeometry`/`LineMaterial` for blueprint.
25. **Halftone and dither:** CMYK screens at 15/75/0/45°; Bayer 4×4/8×8.

Lusion's lesson from their 2026 launch film: the best shots "rely less on technical novelty and more on timing,
composition, and motion … the challenge is often not adding more, but knowing when to stop."

---

# B. three.js craft: what makes a code-made render look intentional, and how to render it to video deterministically

Research for the animation skill's "craft" reference. Written 2026-12-02. Nothing was installed or run: every setting below was read from the source named next to it.

**How to read each item.** Each item gives the setting, then the source, the date I read it, and a label:
- `docs/core-dev`: three.js source, docs, official examples, the migration guide, forum posts by core developers (Mugen87, donmccurdy), or a library's own maintainer docs (pmndrs, Remotion, GSAP, MDN, Khronos, X, Meta, FFmpeg, Chromium).
- `expert blog`: Maxime Heckel, Inigo Quilez, The Book of Shaders, LearnOpenGL, Roman Liutikov, Utsubo, Lusion, Codrops, Three.js Journey.
- `forum anecdote`: forum posts by people who are not core developers, and gists.
- **Synthesis**: my own combination of sourced parts. No single source states it. These are marked as synthesis every time.

**Dates.** The session ran past midnight, so dates read "12-01" or "12-02" (both 2026).

**Version baseline.** The newest release in the official Migration Guide is **r188** (checked 12-01). Every API below exists in current source unless a version note says otherwise.

**Key version changes, from the Migration Guide** ([wiki](https://github.com/mrdoob/three.js/wiki/Migration-Guide), 12-01/12-02, docs/core-dev):
- **r152:** colour management on by default; `outputEncoding` became `outputColorSpace`.
- **r153:** the EffectComposer's default buffer became HalfFloat.
- **r154:** `encodings_fragment` became `colorspace_fragment`.
- **r155:** `useLegacyLights` is false by default (it was removed in r165), and the renderer's inline tone mapping only applies when drawing to the screen, so a post-processing chain needs `OutputPass`.
- **r160:** `GTAOPass` replaced HBAO.
- **r163:** WebGL 1 removed.
- **r164:** `scene.environmentIntensity` added.
- **r171:** the `three/webgpu` and `three/tsl` imports.
- **r175:** the `SMAAPass` and `HalftonePass` constructors changed.
- **r179:** `Timer` moved into core.
- **r180:** `RGBELoader` renamed `HDRLoader`.
- **r182:** `PCFSoftShadowMap` deprecated with WebGL (`PCFShadowMap` is now soft).
- **r183:** `Clock` deprecated; WebGPU `PostProcessing` renamed `RenderPipeline`; `RoomEnvironment` moved (its lighting looks different).
- **r186:** `Object3D.dispose()` added.
- **r187:** `iridescenceThicknessRange` replaced by Minimum/Maximum.
- **r188:** Ambient and Hemisphere lights now add specular; multi-bounce AO weakens occlusion.

---

## 0. Why the last globe read as generic (synthesis, each part sourced below)

The rejected film used a dark navy background, cyan glowing arcs, bloom and particles. Each of those, used at full strength, is the "default" look the sources below warn against:
- **Bloom with threshold 0 on everything.** The official examples ship `threshold: 0, strength: 1`. The physically based reference instead mixes bloom in at about **0.04** (§4).
- **A wide default lens.** A default `fov: 50` in 16:9 equals about a 21 mm lens (§6).
- **No real light source.** There was no environment map, so nothing gave the shapes form (§2).

Lusion's own lesson from their 2026 launch film: the later shots "rely less on technical novelty and more on timing, composition, and motion … the challenge is often not adding more, but knowing when to stop" ([Lusion Oryzo BTS pt 2](https://blog.lusion.co/oryzo-bts-part-2-7-3d-design-and-motion-graphics), 12-01, expert blog).

---

## 1. Colour pipeline

**Colour spaces**
- **Working space is Linear-sRGB.** Colour textures (`.map`, `.emissiveMap`, PNG/JPEG) need `texture.colorSpace = THREE.SRGBColorSpace`. Data textures (normal, roughness, metalness, AO) stay `NoColorSpace`. EXR/HDR files are `LinearSRGBColorSpace`. Source: [three.js manual, Color Management](https://raw.githubusercontent.com/mrdoob/three.js/dev/manual/pages/color-management.html), 12-02, docs/core-dev.
- **Hex and CSS colours are read as sRGB** and converted for you. `color.setHex(0x808080)` gives `r ≈ 0.214`. To mean linear, pass `setHex(0x808080, LinearSRGBColorSpace)`. Vertex colours are always linear. Same manual, plus [donmccurdy, "Updates to Color Management in r152"](https://discourse.threejs.org/t/updates-to-color-management-in-three-js-r152/50791), 12-01, docs/core-dev.
- **Output:** `renderer.outputColorSpace = THREE.SRGBColorSpace` (the default since r152). Same sources.

**Symptoms of a wrong setting** (same manual)
- One colour or texture tagged wrong: it alone looks too dark or too light.
- Output tagged wrong: the whole frame is darker (sRGB conversion missing) or washed out (sRGB applied twice, typically with post-processing).
- Turning lights up does not fix either.

**Custom shaders.** A `ShaderMaterial` must do its own output conversion: add `#include <tonemapping_fragment>` and `#include <colorspace_fragment>` at the end of `main()`. The second chunk was called `encodings_fragment` before r154. Sources: the manual and the r152 post, 12-01/02, docs/core-dev.

**Buffers.** Linear colour needs at least 12 bits per channel, so post-processing runs in HalfFloat. The EffectComposer has used HalfFloat by default since r153 ([EffectComposer.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/EffectComposer.js), 12-02, docs/core-dev). In pmndrs postprocessing, set `new EffectComposer(renderer, { frameBufferType: HalfFloatType })`, because its 8-bit default bands in dark scenes ([pmndrs/postprocessing README](https://github.com/pmndrs/postprocessing), 12-01, docs/core-dev).

**Where tone mapping happens**
- **three.js EffectComposer:** since r155, tone mapping and sRGB conversion happen only in `OutputPass`, which reads `toneMapping`, `toneMappingExposure` and `outputColorSpace` from the renderer. It goes at the end of the chain; passes that need sRGB input (FXAA) go after it. Source: [OutputPass.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/OutputPass.js), 12-01, docs/core-dev.
- **pmndrs postprocessing:** keep `renderer.toneMapping = NoToneMapping` and put a `ToneMappingEffect` last. The library follows the renderer's `outputColorSpace` automatically. Source: pmndrs README, 12-01, docs/core-dev.

**Tone mapper options.** The constants are `NoToneMapping`, `LinearToneMapping`, `ReinhardToneMapping`, `CineonToneMapping`, `ACESFilmicToneMapping`, `AgXToneMapping` (r160, with a fix in r161 per Mugen87), `NeutralToneMapping` (r162) and `CustomToneMapping`. Source: [constants.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/constants.js), 12-01, docs/core-dev.

**Which tone mapper to use**
- **Neutral (Khronos PBR Neutral)** when brand or product colours must stay true. Base colours between 0.08 and 0.8 are reproduced exactly under unit white light, with no hue shift; it only compresses highlights (Ks = 0.76, Kd = 0.15). It is the default in the current [webgl_tonemapping example](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_tonemapping.html) (exposure 1, `backgroundBlurriness` 0.3) and is used in the selective-bloom example. Sources: [Khronos PBR Neutral README](https://github.com/KhronosGroup/ToneMapping/blob/main/PBR_Neutral/README.md), 12-01, docs/core-dev; the examples, 12-01, docs/core-dev.
- **AgX** for HDR-heavy scenes where highlights should fade to white gracefully.
  - donmccurdy: "less saturated than ACES Filmic by design", "a significant improvement on ACES Filmic", but "you may want to bump the contrast", and it is "a foundation for color grading". three.js has no AgX "Looks"; Punchy was only proposed in PR #27618.
  - Practical fix: add contrast with a LUT (§4).
  - Source: [forum, "Is AgX implemented correctly?"](https://discourse.threejs.org/t/is-agx-tonemapping-implemented-correctly/60609), Jan 2024, read 12-01, docs/core-dev.
- **ACES Filmic** gives a contrasty, darker, hue-shifting "CG" look: bright oranges turn yellow and water turns cyan. Use it deliberately, or keep it for a scene already lit for it. Source: [Usnul, "Tone Mapping Overview"](https://discourse.threejs.org/t/tone-mapping-overview/75204), Dec 2024, read 12-01, forum anecdote. donmccurdy notes ACES "shifts hue more than you may want" ([pmndrs tone mapping thread, via search snippet](https://discourse.threejs.org/t/pmndrs-post-processing-tone-mapping-guidance/59374), 12-01, docs/core-dev).
- **None or Linear** only when light never clips. Source: Usnul, as above (forum anecdote).
  - For palette-locked styles (pixel art, toon, riso), quantise after `OutputPass` so the tone curve does not move the palette (synthesis).

**Exposure**
- `renderer.toneMappingExposure` defaults to 1. The official sliders map `pow(v, 4)` (bloom examples) or `pow(v, 5)` (physical lights example, default 0.68), which gives finer control near 1. Source: examples, 12-01, docs/core-dev.
- Tone mapping is "practically free", so leave it on (Usnul, forum anecdote).

**Abandoned option.** donmccurdy's Blender-Filmic emulation `three-filmic` was archived on 2023-09-30 ("Future work is planned around AgX") ([repo](https://github.com/donmccurdy/three-filmic), 12-02, docs/core-dev).

**Outdated advice.** The Discover three.js "Tips and Tricks" colour section (`gammaFactor`, `outputEncoding`, `sRGBEncoding`, `physicallyCorrectLights`) predates r152 and is wrong for r170+ ([page](https://discoverthreejs.com/tips-and-tricks/), 12-01, expert blog, outdated).

---

## 2. Lighting that reads as real or as designed

**Environment maps (image-based lighting)**
- **Neutral studio light in three lines:**
  ```js
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  ```
  - The second argument, `sigma`, is a Gaussian blur radius in radians (default 0, clamped to π).
  - `RoomEnvironment()` takes no arguments. Its emissive panels act as softboxes: top 100, two sides 50 each, +x 17, +z 43, −z 20, plus a 900 cd point light. Call `.dispose()` when done.
  - Its position changed in r183, so the lighting looks different from older tutorials.
  - Sources: [RoomEnvironment.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/environments/RoomEnvironment.js), [PMREMGenerator.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/extras/PMREMGenerator.js), 12-01, docs/core-dev.
- **HDRI:** load it with `HDRLoader` (called `RGBELoader` before r180), or `UltraHDRLoader` for HDR JPEGs. Set `mapping = EquirectangularReflectionMapping` and assign it to `scene.environment`; three.js prefilters it internally. Source: webgl_tonemapping example, 12-01, docs/core-dev.
- **Scene controls:**
  - `scene.environmentIntensity` (r164) and `scene.environmentRotation`. A material's `envMapIntensity` now only affects its own `envMap`.
  - `scene.backgroundBlurriness` (0–1) and `backgroundIntensity`.
  - Background and environment rotation were aligned with object rotation in r184.
  - Sources: [Scene.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/scenes/Scene.js), 12-02, docs/core-dev; Migration Guide.
- **Designed light without light cost (R3F):** drei `<Environment>` with `<Lightformer form="rect|circle|ring" intensity color scale target/>` children are rendered once into a cube map. "It will act like a real light without the expense, you can have as many as you want." drei warns that `preset` loads from a CDN and is "not meant to be used in production", so ship your own HDR file. Sources: [drei Environment](https://drei.docs.pmnd.rs/staging/environment), [drei Lightformer](https://drei.docs.pmnd.rs/staging/lightformer), 12-02, docs/core-dev.
  - Synthesis: one large rect as key, thin strips behind the subject as rim, low-intensity ring as fill. The docs show only one Lightformer.

**Physical light units** (since r155)
- Point and spot intensity is in candela; keep `decay = 2`; use 1 unit = 1 m.
- Ambient, hemisphere and directional lights are not in SI units. When migrating old scenes, multiply their old intensities by π.
- Source: [Mugen87, "Updates to lighting in r155"](https://discourse.threejs.org/t/updates-to-lighting-in-three-js-r155/53733), 12-01, docs/core-dev.

**Reference values** from [webgl_lights_physical](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_lights_physical.html) (12-01, docs/core-dev)
- `bulbLight.power` in lumens: 400 lm (40 W) is the default, 800 lm is a 60 W bulb, 1700 lm a 100 W bulb.
- Hemisphere light in lux: 50 lx living room, 350 lx office, 1000 lx overcast, 18 000 lx daylight, 50 000 lx direct sun.
- The example uses Reinhard tone mapping and `exposure = 0.68^5`.

**r188 change.** `AmbientLight` and `HemisphereLight` now add specular reflections to Standard and Physical materials. Re-check any scene lit mainly by ambient light after upgrading (Migration Guide, docs/core-dev).

**Shadow types**
- `BasicShadowMap`: hard.
- `PCFShadowMap`: soft since r182, so use it in place of `PCFSoftShadowMap`, which is deprecated with WebGL (r182) and removed from WebGPU (r186).
- `VSMShadowMap`: blurred, but "all shadow receivers will also cast shadows".
- Source: constants.js and Migration Guide, 12-01, docs/core-dev.

**Shadow settings** from [LightShadow.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/lights/LightShadow.js) (12-01, docs/core-dev)
- `bias`: adjust in steps "in the order of 0.0001".
- `normalBias`: fights shadow acne "especially in large scenes".
- `radius` above 1 blurs the edge, but high values band; it has no effect with Basic.
- `blurSamples` (VSM only): default 8.
- `mapSize`: default 512.
- `intensity`: 0–1.
- For static shots: `autoUpdate = false` and `needsUpdate = true` once.

**Shadow resolution and frustum**
- Shadow map size: 1024–2048 on desktop, 4096 for "quality-critical" work. Fit the directional light's orthographic shadow frustum tightly to the subject. Source: [Utsubo, "100 Three.js Tips" (updated 2026-09-11)](https://www.utsubo.com/blog/threejs-best-practices-100-tips), 12-01, expert blog.
- The manual checks the frustum with `CameraHelper` (about 30 × 30 units in its demo). It also calls fake blob shadows (a soft texture on a plane with `depthWrite: false`) "effective and cheap". Source: [manual, Shadows](https://raw.githubusercontent.com/mrdoob/three.js/dev/manual/pages/shadows.html), 12-02, docs/core-dev.

**Soft grounding shadows**
- **Contact shadows** ([webgl_shadow_contact](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_shadow_contact.html), 12-01, docs/core-dev):
  - An orthographic camera looks up from the floor and renders the scene's depth into a 512² target, alpha = `(1 - depth) * darkness`.
  - Blur it horizontally then vertically twice, with `blur = 3.5`, then `3.5 * 0.4`.
  - Show it on a plane (`depthWrite: false`, `scale.y = -1`). Example values: camera height 0.3, plane 2.5 × 2.5.
- **Accumulated soft shadows** ([drei AccumulativeShadows](https://drei.docs.pmnd.rs/staging/accumulative-shadows), 12-01, docs/core-dev):
  - Defaults: `frames = 40`, `alphaTest = 0.65`, `colorBlend = 2`, `resolution = 1024`, paired with `<RandomizedLight amount={8}/>`.
  - `temporal` mode builds up over real frames, which breaks determinism; for video, accumulate fully before the first captured frame, or keep the scene static (synthesis).
- **Baked lighting** (the most "premium" option): bake lightmaps and AO in Blender onto a second UV set and set `lightMap`/`aoMap` with `texture.channel = 1` (Utsubo, expert blog). Three.js Journey's "Portal Scene" chapter teaches baking "to get the best looking lights and shadows" ([Three.js Journey](https://threejs-journey.com/), 12-02, expert blog; lesson content is paywalled).

**Ambient occlusion**
- **N8AO** ([README](https://github.com/N8python/n8ao), 12-01, docs/core-dev; WebGL 2, three.js r161+):
  - `aoRadius` in world units, about 1/10 to 1/100 of scene scale (0.1–1 for a 10-unit scene).
  - `intensity` default 5 is strong; about 2 is soft. `distanceFalloff` 1.
  - With `screenSpaceRadius`, the radius is in pixels (16–64).
  - `setQualityMode('High'|'Ultra')`: 64 AO samples.
  - `aoTones > 0` quantises AO, useful for toon looks.
  - `accumulate` only works with a still camera.
  - Watch for double gamma: washed out means set `gammaCorrection=false`.
  - Hardware AA does not apply; use SMAA (`SMAAPreset.ULTRA`).
- **GTAOPass** ([webgl_postprocessing_gtao](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_postprocessing_gtao.html), 12-01, docs/core-dev):
  - Order: `RenderPass` → `GTAOPass(scene, camera, w, h)` → `OutputPass`.
  - Values: `radius 0.25`, `samples 16`, `thickness 1`; denoise `rings 2`, `samples 16`.
  - The example starts in an AO-only debug view (`OUTPUT.Denoise`); use `OUTPUT.Default` for the final image.
- **AO in WebGPU:**
  - The `ao()` (GTAO) node result is fed into lighting through `scenePass.contextNode = builtinAOContext(...)`, so it affects how the scene is lit instead of being multiplied over the finished frame (`webgpu_postprocessing_ao` example).
  - GTAONode became darker and wider in r185 (lower `radius` and `scale`).
  - r188 multi-bounce AO weakens all occlusion, and the guide says not to raise `aoMapIntensity` above 1.
  - Sources: example and Migration Guide, 12-02, docs/core-dev.

---

## 3. Materials

**MeshPhysicalMaterial defaults and rules** ([MeshPhysicalMaterial.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/materials/MeshPhysicalMaterial.js), 12-01, docs/core-dev)
- `ior` 1.5 (range 1–2.333); `reflectivity` 0.5 equals ior 1.5.
- `clearcoat` and `clearcoatRoughness`: 0–1.
- `transmission` 0–1: keep `opacity = 1`. `thickness` is in the mesh's own units. Use `attenuationColor` + `attenuationDistance` to tint glass.
- `dispersion` only works on transmissive materials.
- `sheen` needs a non-black `sheenColor` (`sheenRoughness` defaults to 1).
- `iridescence`: `iridescenceIOR` 1.3, thickness 100–400 nm via `iridescenceThicknessMinimum/Maximum` (r187+).
- `anisotropy` 0–1, with `anisotropyRotation`.
- Each feature costs extra and is off by default. Moving a feature between 0 and non-zero bumps the material version, which appears to recompile the shader.

**Glass recipe** ([webgl_materials_physical_transmission](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_materials_physical_transmission.html), 12-01, docs/core-dev): `transmission 1, roughness 0, metalness 0, ior 1.5, thickness 0.01, specularIntensity 1`, with an HDR environment and ACES tone mapping.

**Matcaps** ([MeshMatcapMaterial.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/materials/MeshMatcapMaterial.js), [webgl_materials_matcap](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_materials_matcap.html), 12-01, docs/core-dev)
- `MeshMatcapMaterial` "does not respond to lights": the lighting is baked into the image.
- A PNG/JPG matcap needs `SRGBColorSpace`; an EXR matcap is linear.
- It casts shadows but never receives them.
- This is the cheapest "designed" look, and fully deterministic.

**Toon materials**
- `MeshToonMaterial.gradientMap` requires `minFilter = magFilter = NearestFilter`; it is non-colour data ([MeshToonMaterial.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/materials/MeshToonMaterial.js), 12-01, docs/core-dev).
- The official example builds the ramp in code: `new DataTexture(Uint8Array tones, n, 1, RedFormat)` with `needsUpdate = true` ([webgl_materials_toon](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_materials_toon.html), 12-02, docs/core-dev).
  - Synthesis: 3–5 tones with NearestFilter set explicitly, which the example omits.

**Flat shading.** `material.flatShading = true` gives faceted low-poly shading (Material docs, 12-01, docs/core-dev).

**Banding.** `material.dithering = true` "removes the appearance of banding" ([Material.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/materials/Material.js), 12-02, docs/core-dev). This matters for smooth gradients going into H.264.

**Material values I could not source.** No three.js primary source gives a table of "good PBR values". The glTF convention that metalness is 0 or 1 (rarely in between) was not re-fetched in this pass: treat it as a convention.

---

## 4. Post-processing with restraint

**Pass order**
- **three.js EffectComposer:**
  - `RenderPass` (or `N8AOPass`, which replaces it) → AO → `SMAAPass`, which "operates in linear-srgb so this pass must be executed before OutputPass" ([SMAAPass.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/SMAAPass.js), 12-02).
  - → bloom / DOF in linear HDR → `OutputPass` (tone map + sRGB) → `LUTPass` (the official 3D-LUT example puts it after OutputPass) → `FXAAPass`, which needs sRGB input, so it goes after OutputPass ([OutputPass.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/OutputPass.js)).
  - All docs/core-dev.
- **pmndrs:** one `EffectPass` merges many effects into a single shader, so fewer passes ([README](https://github.com/pmndrs/postprocessing), 12-01, docs/core-dev). Recommended renderer: `{ powerPreference: "high-performance", antialias: false, stencil: false, depth: false }`.

**Bloom: why it is overused, and settings that stay subtle**
- The physically based method (Jorge Jimenez, SIGGRAPH 2014, as explained by LearnOpenGL) blooms everything with **no threshold**, then mixes it in with "a strong bias (~0.04) towards the HDR color buffer", "which means that only very bright pixels will bloom noticeably". It uses 5–6 mips and a Karis average against fireflies. Source: [LearnOpenGL, Phys. Based Bloom](https://learnopengl.com/Guest-Articles/2022/Phys.-Based-Bloom), 12-02, expert blog.
- **UnrealBloomPass:** `new UnrealBloomPass(res, strength, radius, threshold)`; "tone mapping must be enabled"; 5 mips. The official examples run `threshold 0, strength 1, radius 0.5`, which makes everything glow: the generic look. Sources: [UnrealBloomPass.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/UnrealBloomPass.js), [webgl_postprocessing_unreal_bloom](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_postprocessing_unreal_bloom.html), 12-01/02, docs/core-dev.
- **Selective bloom, the restrained version:**
  - Set `luminanceThreshold = 1` so nothing glows unless pushed above 1.
  - On the glowing material: `emissive` + `emissiveIntensity = 2` + `toneMapped = false`.
  - pmndrs defaults: threshold 0.9, smoothing 0.025, mipmapBlur, radius 0.85, levels 8.
  - Source: [react-postprocessing Bloom](https://react-postprocessing.docs.pmnd.rs/effects/bloom), 12-01, docs/core-dev.
  - The plain three.js route uses layers plus black-material swapping plus a mix pass ([webgl_postprocessing_unreal_bloom_selective](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_postprocessing_unreal_bloom_selective.html), 12-01, docs/core-dev).
- **Utsubo's ranges:** bloom intensity 0.5–2.0, threshold 0.8–1.0, radius 0.5–1.0 (expert blog, 12-01).

**Depth of field**
- `BokehPass(scene, camera, { focus, aperture, maxblur })`. The official GUI uses focus 500, aperture 5 × 1e-5, maxblur 0.01 ([webgl_postprocessing_dof](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_postprocessing_dof.html), 12-02, docs/core-dev).
- Physical-camera version (BokehShader2): `fstop 2.2`, `focalLength 35`, `rings 3`, `samples 4`, with optional `noise` and `fringe` ([webgl_postprocessing_dof2](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_postprocessing_dof2.html), 12-02, docs/core-dev).
- WebGPU's `DepthOfFieldNode` has a new API since r180 (Migration Guide).

**Film grain.** `FilmPass(intensity = 0.5, grayscale = false)`; its `time` uniform does `+= deltaTime`, so it is only repeatable if every render gets a fixed delta ([FilmPass.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/FilmPass.js), 12-02, docs/core-dev).

**Vignette and chromatic aberration.** three.js has `VignetteShader` and `RGBShiftShader`, and pmndrs has `VignetteEffect` and `ChromaticAberrationEffect`, but **their parameters were not verified in this pass**.

**Colour grading with LUTs.** `LUTPass` loads `.cube` (`LUTCubeLoader`), `.3dl` or image LUTs, with `intensity` 0–1, placed after `OutputPass` ([webgl_postprocessing_3dlut](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_postprocessing_3dlut.html), 12-02, docs/core-dev). This is the way to give AgX/Neutral a "look" without changing materials.

**Anti-aliasing**
- **SSAARenderPass, best for offline frames:** it "re-renders the scene once for each sample with camera jitter and accumulates" via `camera.setViewOffset`. `sampleLevel` n gives 2ⁿ samples (default 4 = 16, maximum 5 = 32), and it accumulates in RGBA16F. Source: [SSAARenderPass.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/SSAARenderPass.js), 12-02, docs/core-dev.
- **TAARenderPass** only works "when there is no motion" (no reprojection) ([TAARenderPass.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/TAARenderPass.js), 12-02, docs/core-dev).
- **MSAA in composer targets:** `WebGLRenderTarget({ samples: 4 })`, as in the selective-bloom example.
- Utsubo: with post-processing, set `antialias: false` and add SMAA/FXAA (expert blog).

---

## 5. Stylised looks and their recipes

**PS1 / low-poly** ([Roman Liutikov, "PS1 style graphics in three.js", 2023-03-11](https://romanliutikov.com/blog/ps1-style-graphics-in-threejs), 12-01, expert blog)
- **Vertex snapping in clip space:**
  ```glsl
  clip.xyz /= clip.w; clip.xy = floor(resolution * clip.xy) / resolution; clip.xyz *= clip.w;
  ```
  with `resolution = vec2(320, 240)`.
- Render at 1/2–1/4 resolution and upscale with `image-rendering: pixelated`.
- Textures 128–256 px with `magFilter = NearestFilter`.
- 15-bit colour plus an 8×8 ordered dither in YUV.
- **Affine (warping) textures:** vertex shader `vUv = uv * gl_Position.w; vW = gl_Position.w;`, fragment shader `texture2D(map, vUv / vW)` ([forum, Iona, 2025-03-31](https://discourse.threejs.org/t/affine-texture-mapping-in-shader-ps1-style-graphics/5945), 12-01, forum anecdote).
  - The popular [gist](https://gist.github.com/bandinopla/497bcd86ba2bb662e0ab4cb47190748e) multiplies and divides by the same `1/w`, which cancels out: it is **not** affine (forum anecdote; the cancellation is my own derivation from how the GPU interpolates).
  - The older trick `gl_Position /= gl_Position.w` glitches when vertices leave the screen (same thread).

**Pixel art / 8-bit**
- **RenderPixelatedPass** ([webgl_postprocessing_pixel](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_postprocessing_pixel.html), 12-01, docs/core-dev):
  - `RenderPixelatedPass(6, scene, camera)` → `OutputPass`, with `normalEdgeStrength 0.3` and `depthEdgeStrength 0.4`.
  - Orthographic camera; textures `NearestFilter`, `generateMipmaps = false`.
  - The camera snaps its frustum to whole pixels every frame (`pixelAlignFrustum`) so panning doesn't shimmer.
- **Quantise and dither** ([Maxime Heckel, "The Art of Dithering and Retro Shading", 2024-08-06](https://blog.maximeheckel.com/posts/the-art-of-dithering-and-retro-shading-web/), 12-01, expert blog):
  - `c = floor(c * (n - 1) + 0.5) / (n - 1)` after adding a Bayer threshold (2×2, 4×4 or 8×8), or a 128 px blue-noise texture with `RepeatWrapping`.
  - Palette lookup: `texture2D(palette, vec2(lum))`.
  - Pixelate by snapping UVs to `pixelSize / resolution`.

**Toon / cel shading plus outlines**
- **Inverted hull:**
  - `OutlineEffect(renderer)`: `defaultThickness 0.003`, black, per-material `userData.outlineParameters`. WebGL only; use `ToonOutlinePassNode` on WebGPU ([OutlineEffect.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/effects/OutlineEffect.js), 12-01, docs/core-dev).
  - drei `<Outlines thickness={0.05} screenspace angle/>` ([docs](https://drei.docs.pmnd.rs/abstractions/outlines), 12-02, docs/core-dev).
- **Screen-space edges** ([Heckel, "Moebius-style post-processing", 2024-03-26](https://blog.maximeheckel.com/posts/moebius-style-post-processing/), 12-01, expert blog):
  - Sobel 3×3 on depth plus a normal pass, `outlineThickness 3.0`, `outline = gradientDepth * 25.0 + gradientNormal`.
  - A hand-drawn wobble from hashed sin/cos UV offsets (about 0.08 frequency).
  - Hatching from luma thresholds (about 0.35/0.45/0.6/0.75), with a period of 8 px and 1 px stripes.
  - Highlights forced to white above specular 0.25.
  - Pitfall: geometry displaced in the vertex shader needs a matching normal material or its outlines go missing.
- **Outlines on see-through parts (measured in the example trailer, 2 Dec 2026):**
  - A black inverted hull behind a transparent mesh shows THROUGH it: glass at 55 % read as murky grey smoke.
  - Fix: make the hull material `transparent: true` and give the hull mesh `renderOrder = 2`. It is then drawn after the glass, whose depth hides it everywhere but the rim, so the glass reads clear.
  - Keep the glass tint low (opacity about 0.2). At 0.5 the liquid inside turned a pale second cyan next to the solid one elsewhere.
  - Crossing see-through tubes made light flecks where one tube's outline met another's. Hoses with nothing inside them should be opaque.
- **Colour of built-in materials next to a custom shader (measured, 2 Dec 2026):** a `ShaderMaterial` without
  `#include <colorspace_fragment>` writes its colour as is, so it takes the raw sRGB numbers. `LineMaterial` and
  `MeshBasicMaterial` convert linear to sRGB on output, so give them `new THREE.Color('#111111')`. Raw sRGB numbers
  there come out lighter: ink #111111 rendered as #494949 and the whole drawing went murky. Sample one rendered pixel
  of every palette colour before the style frames.
- **Open containers (cups, jars):** with `FrontSide` the inside is not drawn, so the hull's black back faces show as a hole. `DoubleSide` on the wall draws the inside in the shade tone.
- **Printed labels on round objects:** a flat plane on a cylinder pokes out or clips. Use a slightly larger open `CylinderGeometry` segment with `thetaStart`/`thetaLength` and a transparent canvas texture.
  - `u` runs with theta (x = r·sin θ), so text reads left to right from +z.
  - Centre the segment on the angle the camera sees it from, not on +z.
  - Size the canvas to the arc's aspect ratio (arc length : height), or the letters stretch.

**Halftone and risograph**
- **Halftone** ([Heckel, "Shades of Halftone", 2026-02-10](https://blog.maximeheckel.com/posts/shades-of-halftone/), 12-01, expert blog):
  - `cellUv = fract(uv * grid)` with a 16–32 px cell; dot radius `uRadius * (0.1 + luma)` with `uRadius 0.40`.
  - Anti-alias the dot edge with `aa = fwidth(d)` and `smoothstep`.
  - CMYK screens at C 15°, M 75°, Y 0°, K 45°, multiplied together; check the 3×3 neighbouring cells so dots aren't clipped at cell edges.
- **Built-in `HalftonePass`:** shape 1–5 (dot, ellipse, line, square, diamond), `radius 4`, R/G/B rotation 15°/45°/30°, `blending 1`. The constructor changed in r175 ([webgl_postprocessing_rgb_halftone](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/webgl_postprocessing_rgb_halftone.html), 12-02, docs/core-dev).
- **Risograph:** grain from 2D noise modulated by Lambert light, on a limited palette ([Robin Payot repo](https://github.com/Robpayot/risograph-grain-shader) plus his Codrops tutorial of March 2022 (Codrops refused automated reading; summary via search snippet), 12-02, expert blog).

**ASCII**
- `AsciiEffect` (charSet `' .:-=+*#%@'`, resolution 0.15) writes a DOM `<table>`, not canvas pixels, so it cannot be captured as video frames directly ([AsciiEffect.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/effects/AsciiEffect.js), 12-01, docs/core-dev).
- For video, use a GPU version: a glyph atlas texture (pmndrs `ASCIITexture`, or the react-postprocessing ASCII effect) sampled per cell in a fragment shader. Only search snippets were seen ([pmndrs ASCIITexture](https://pmndrs.github.io/postprocessing/public/docs/class/src/textures/ASCIITexture.js~ASCIITexture.html), 12-01, docs/core-dev, not opened).

**Painterly / Kuwahara** ([Heckel, "On Crafting Painterly Shaders", 2024-10-29](https://blog.maximeheckel.com/posts/on-crafting-painterly-shaders/), 12-01, expert blog)
- Papari's Kuwahara: 8 circular sectors, kernel 6, polynomial weights (`eta 0.1`, `lambda 0.5`).
- Anisotropic version: Sobel structure tensor, `alpha 25`.
- Finishing pass: grey quantisation `n = 16` clamped to 0.2–0.7, saturation 1.5, ACES, then paper texture.

**Isometric diorama with an orthographic camera**
- True isometric is a 45° turn about the vertical axis plus a tilt of arctan(1/√2) ≈ 35.264°: `rotation.order = 'YXZ'; rotation.y = -Math.PI/4; rotation.x = Math.atan(-1/Math.SQRT2)`. Equivalently, place the camera at equal x, y, z and `lookAt(0,0,0)`. Source: WestLangley's Stack Overflow answer, seen only as a search snippet of a mirror (12-01, docs/core-dev, unverified); the angle cross-checked with Wikipedia's isometric projection article.
- Pixel art needs the frustum snapping described above.

**Clay / toy** (synthesis of sourced parts)
- Matte `MeshStandardMaterial` (high roughness, metalness 0) or a soft matcap.
- RoomEnvironment PMREM (sigma 0.04) as the only light, plus contact or accumulated shadows.
- N8AO at intensity about 2, Neutral tone mapping, gentle BokehPass.
- No three.js-specific clay tutorial was found.

**Paper cut-out** (synthesis; no direct source found)
- Stacked planes with `alphaTest` cutouts, an orthographic camera or long lens.
- Two-tone `MeshToonMaterial`, contact shadows between layers.
- A paper texture overlay (as in Heckel's painterly finish), and stepped motion (GSAP `steps` ease).

**Blueprint / line art**
- `EdgesGeometry(geometry, thresholdAngle)` (default 1°; raise it to keep only hard edges) inside `LineSegments` ([EdgesGeometry.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/geometries/EdgesGeometry.js), 12-02, docs/core-dev).
- Thick lines: `LineMaterial` (`linewidth` in CSS px, or `worldUnits: true`; dashed; `alphaToCoverage`) with `LineSegments2`. WebGL only; use `Line2NodeMaterial` on WebGPU ([LineMaterial.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/lines/LineMaterial.js), 12-02, docs/core-dev).
- Silhouettes on smooth shapes: gkjohnson's conditional lines, where a line is collapsed in the vertex shader when hidden ([forum, July 2020](https://discourse.threejs.org/t/ldraw-like-edges/17100), [sandbox](https://gkjohnson.github.io/threejs-sandbox/conditional-lines/), 12-01, docs/core-dev).
- True vector drawings: [three-edge-projection](https://github.com/gkjohnson/three-edge-projection) `ProjectionGenerator.generateAsync(scene)` → `getVisibleLineGeometry()` (12-01, docs/core-dev).

**Procedural colour and shape**
- **Cosine palettes:** `col(t) = a + b·cos(2π(c·t + d))`, e.g. `a = b = (0.5, 0.5, 0.5)`, `c = (1, 1, 1)`, `d = (0, 0.33, 0.67)`. Keep `c` an integer (or half-integer) so the palette loops ([Inigo Quilez, palettes](https://iquilezles.org/articles/palettes/), 12-02, expert blog).
- **Signed distance functions:** `opSmoothUnion(a, b, k)` with `k` in distance units. Smooth operations give bounds, not exact distances, so they need more ray-marching steps ([IQ, distfunctions](https://iquilezles.org/articles/distfunctions/), 12-02, expert blog).
- **fBm and domain warping:** fBm with frequency ×2 and amplitude ×0.5 per octave; domain warping `fbm(p + fbm(p + fbm(p)))` ([Book of Shaders 13](https://thebookofshaders.com/13/), 12-02, expert blog).

**Light effects**
- **Volumetric light** (Heckel, 2025-06-10, [article](https://blog.maximeheckel.com/posts/shaping-light-volumetric-lighting-with-post-processing-and-raymarching/), 12-02, expert blog):
  - 50 steps of 0.5 (instead of 250 × 0.05) plus a blue-noise start offset.
  - Henyey-Greenstein phase function, Beer's-law absorption, a 512² light shadow map.
  - Its jitter uses `frame % 32`: for video, feed it the output frame index.
- **Caustics** ([Heckel, 2024-01-23](https://blog.maximeheckel.com/posts/caustics-in-webgl/), 12-02, expert blog):
  - Capture normals from the light into a 2000² target, `refract(lightDir, n, 1/1.25)`, intensity = area ratio from `dFdx`/`dFdy`, 16-tap chromatic spread.
  - He recommends drei `<Caustics>` for production.

---

## 6. Camera and composition

**What `fov` means in three.js** ([PerspectiveCamera.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/cameras/PerspectiveCamera.js), 12-01, docs/core-dev)
- `fov` is **vertical**, in degrees (default 50).
- `filmGauge` (35 mm) applies to the **larger** axis: the width in 16:9, the height in 9:16.
- `setFocalLength(mm)` and `getFocalLength()` convert between FOV and focal length.
- `setViewOffset()` renders a sub-window of a larger frustum. Use it for jitter (SSAA) or for tiled high-resolution frames.

**The default camera is a wide lens** (computed by me from the code's formula, `focal = 0.5 · filmHeight / tan(fov/2)`)
- `fov 50` in 16:9 is about **21 mm**: a wide lens, with strong perspective, which reads as "CG demo".
- The same `fov 50` in 9:16 is about 37.5 mm.
- So the same lens number frames differently in portrait: pick framing per format.
- For portrait, keep the horizontal framing with `vfov = 2·atan(tan(hfov/2)/aspect)` ([forum, "visible width/height"](https://discourse.threejs.org/t/functions-to-calculate-the-visible-width-height-at-a-given-z-depth-from-a-perspective-camera/269), 12-02, forum anecdote).

**Lens choice.** There is no three.js primary source for which focal lengths look good. Long lenses (50–85 mm "equivalent") compress perspective and read as product photography. That is a photography convention, **not verified in this pass**.

**Orthographic vs perspective.** Use orthographic for isometric scenes, pixel art and blueprints (frustum = ±aspect × size). Use perspective plus a long lens for "real" product shots (synthesis).

**Camera moves and damping**
- **Never use OrbitControls damping in renders.** Damping is applied once per `update()` call, with no time delta (`sphericalDelta *= (1 - dampingFactor)`, default 0.05), so 30 fps and 60 fps renders move differently ([OrbitControls.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/controls/OrbitControls.js), 12-02, docs/core-dev).
- **camera-controls:** `smoothTime 0.25 s` (a time-based SmoothDamp), with `setLookAt(..., enableTransition)`, `lerpLookAt(t)`, `fitToBox`, `dolly`, `truck`, `rotateTo`, and `update(delta)` takes the delta ([yomotsu/camera-controls](https://github.com/yomotsu/camera-controls), 12-02, docs/core-dev). For video, prefer `lerpLookAt(eased(t))` over transitions (synthesis).
- **Frame-rate independent damping:** `THREE.MathUtils.damp(x, y, lambda, dt)` ([MathUtils.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/math/MathUtils.js), 12-02, docs/core-dev).
- **Recommended approach (synthesis):** move the camera along an eased path (curve position + separately eased look-at target), each a pure function of `t`.

**Framing for 9:16 and 16:9**
- X recommends 16:9 or 1:1 ([X media best practices](https://docs.x.com/x-api/media/quickstart/best-practices), 12-01, docs/core-dev).
- Reels accept 1.91:1 to 9:16, at least 720 px ([Meta Help Center via search snippet](https://help.instagram.com/1038071743007909), 12-01, docs/core-dev; the page did not render).
- Reels UI safe-zone percentages: **not found**.

---

## 7. Motion

**Easing**
- GSAP's default ease is `power1.out`. Core eases: power1–4, back, bounce, circ, elastic, expo, sine, steps, each with in / out / inOut ([GSAP Eases](https://gsap.com/docs/v3/Eases/), 12-02, docs/core-dev).
- All GSAP plugins, including CustomEase, SplitText and MorphSVG, have been free for commercial use since 3.13 (Webflow, about April–May 2025; [Webflow blog](https://webflow.com/blog/gsap-becomes-free), seen as a search snippet, 12-02, docs/core-dev).
- Smoothing helpers: `MathUtils.smootherstep` (zero 1st and 2nd derivatives at the ends) and `smoothstep` (MathUtils.js, docs/core-dev).

**Springs as a function of frame number**
- Remotion `spring({ frame, fps, config: { mass: 1, damping: 10, stiffness: 100, overshootClamping: false }, durationInFrames, delay })`; raise `damping` to remove the bounce ([Remotion spring](https://www.remotion.dev/docs/spring), 12-02, docs/core-dev).
- Because it is a pure function of the frame, it is deterministic.

**Driving GSAP from your own clock**
- Paused timeline plus `tl.seek(t)`: seconds, `suppressEvents` true by default ([seek](https://gsap.com/docs/v3/GSAP/Timeline/seek()/), 12-02).
- Or take over the global clock: `gsap.ticker.remove(gsap.updateRoot)` then `gsap.updateRoot(t)` ([updateRoot](https://gsap.com/docs/v3/GSAP/gsap.updateRoot()/), 12-02). Use `gsap.ticker.lagSmoothing(0)` if the ticker stays active ([ticker](https://gsap.com/docs/v3/GSAP/gsap.ticker/), 12-01).
- All docs/core-dev.

**Theatre.js**
- `sheet.sequence.position = t` (settable, seconds). In production, load saved keyframes with `getProject(id, { state })` ([API](https://www.theatrejs.com/docs/latest/api/core), 12-01, docs/core-dev).
- **Risk:** latest docs are v0.7 (Aug 2023), and the public repo was last pushed in Aug 2024 (search snippet). Treat it as stalled.

**Secondary motion from noise.** Use fBm or domain-warped noise on `t`, with seeded values: the Book of Shaders `rand()` is deterministic ([BoS 10](https://thebookofshaders.com/10/), 12-02, expert blog).
- `THREE.MathUtils.seededRandom(s)` is Mulberry32 with a **single shared state** (MathUtils.js, docs/core-dev). Give each system its own seeded generator so call order cannot change results (synthesis).

**Crowds and particles**
- `InstancedMesh(geo, mat, count)`: `setMatrixAt` then `instanceMatrix.needsUpdate = true`; `setColorAt`; `setMorphAt` ([InstancedMesh.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/objects/InstancedMesh.js), 12-02, docs/core-dev).
- `BatchedMesh` for different geometries sharing one material: `addGeometry` (r159), and you must call `addInstance` (r166) (Migration Guide).

**Skinned and morph animation.** `AnimationMixer.setTime(seconds)` "jumps to an exact time"; it is scaled by `timeScale` ([AnimationMixer.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/animation/AnimationMixer.js), 12-01, docs/core-dev). Use it instead of `update(delta)` for frame-exact seeking.

**Timer replaces Clock.** `THREE.Timer` (in core since r179) with `timer.update(timestampMs)` accepts an explicit timestamp. `Clock` has been deprecated since r183 ([Timer.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/core/Timer.js), [Clock.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/src/core/Clock.js), 12-01, docs/core-dev).

---

## 8. Deterministic rendering to video

**Rule: every frame is a pure function of `t = frame / fps`.**
- Remotion: "animations that run independent of `useCurrentFrame()` will break"; components should show the same output for the same frame regardless of order ([flickering](https://www.remotion.dev/docs/flickering), 12-01, docs/core-dev).
- `Math.random()` differs between parallel render tabs; use `random(seed)` ([using-randomness](https://www.remotion.dev/docs/using-randomness), 12-01, docs/core-dev).

**Hidden clocks inside three.js that read wall time**
- `EffectComposer.render()` without an argument uses its own `Timer`: always call `composer.render(1/fps)` ([EffectComposer.js](https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/jsm/postprocessing/EffectComposer.js), 12-02, docs/core-dev).
- `FilmPass` time accumulates the delta.
- `OrbitControls` damping is per call.
- `AccumulativeShadows temporal`, `TAARenderPass` and N8AO `accumulate` assume a still scene.

**Loop sketch** (synthesis of the APIs above)
```js
gsap.ticker.remove(gsap.updateRoot);
for (let f = 0; f < fps * seconds; f++) {
  const t = f / fps;
  gsap.updateRoot(t); mixer.setTime(t); uniforms.uTime.value = t; // pure functions of t
  composer.render(1 / fps);
  await captureFrame(f);   // in the same task, right after render
}
```

**Capturing the canvas**
- Read the canvas in the same task as the render, or set `preserveDrawingBuffer: true`. By default "the browser will clear a WebGL canvas's drawing buffer after you've drawn to it" ([manual, Tips](https://raw.githubusercontent.com/mrdoob/three.js/dev/manual/pages/tips.html), 12-02, docs/core-dev).
- Leave `preserveDrawingBuffer` off unless needed, for performance (Discover three.js tips, expert blog).

**Capture tools, best to worst for this job**
- **Remotion `<ThreeCanvas>`** ([three-canvas](https://www.remotion.dev/docs/three-canvas), [three](https://www.remotion.dev/docs/three), 12-01, docs/core-dev):
  - It "synchronizes with Remotion's `useCurrentFrame()`" and forces `frameloop='never'` during rendering. Instead of `useFrame()` "you can (and must)" animate from `useCurrentFrame()`.
  - Async textures need `advance(performance.now())`. Wrap `<Sequence>` with `layout="none"`. `<ThreeWebGPUCanvas>` exists.
  - Encoding: H.264 CRF default 18 (range 1–51); `x264Preset` default medium; frames are JPEG at quality 80 by default, so use PNG frames plus color space `bt709` (the default from Remotion 5.0) for best colour ([encoding](https://www.remotion.dev/docs/encoding), [config](https://www.remotion.dev/docs/config), 12-01, docs/core-dev).
- **HyperFrames (HeyGen, Apache 2.0):**
  - The page is HTML; timelines are registered on `window.__timelines` (paused GSAP).
  - "The renderer seeks each frame in headless Chrome" and encodes with FFmpeg. Three.js is listed as an adapter, but the README does not describe how it works.
  - Source: [repo](https://github.com/heygen-com/hyperframes), 12-01, docs/core-dev.
- **CCapture.js 2.x** ([repo](https://github.com/spite/ccapture.js), 12-01, docs/core-dev):
  - Fakes `performance.now`, rAF, timers and `Date.now`, then call `capture(canvas)` after each render.
  - Outputs mp4/webm through WebCodecs, or png/jpg as a TAR. `framerate 60`; `motionBlurFrames` averages sub-frames.
  - Does not cover CSS animations or the Web Animations API.
- **timecut / timesnap** ([repo](https://github.com/tungs/timecut), 12-01, docs/core-dev): Puppeteer with a virtual timeline (Date, performance.now, rAF, timers). Screenshot mode by default, or `--canvas-capture-mode`; `--pix-fmt yuv420p`; CSS animations are not covered.
- **Playwright `page.clock`:** controls Date, timers, rAF, `performance` and more ([clock](https://playwright.dev/docs/clock), 12-02, docs/core-dev).
- **In-browser WebCodecs via Mediabunny:**
  - Pass explicit times in seconds: `await new CanvasSource(canvas, { codec: 'avc', bitrate }).add(f/fps, 1/fps)`. Awaiting `add` applies backpressure. `keyFrameInterval` defaults to 2 s.
  - `Mp4OutputFormat({ fastStart: 'in-memory' })` puts the index at the start of the file.
  - Sources: [media sources](https://mediabunny.dev/guide/media-sources), [output formats](https://mediabunny.dev/guide/output-formats), 12-01, docs/core-dev.
  - WebCodecs options: `bitrateMode`, `latencyMode: 'quality'` (default), `hardwareAcceleration` ([MDN configure](https://developer.mozilla.org/en-US/docs/Web/API/VideoEncoder/configure), 12-02, docs/core-dev).
  - Quality compared with x264 CRF 18: **not measured**.
- **Avoid real-time capture:** Puppeteer `page.screencast()` records 30 fps WebM and is "now obsolete" ([pptr](https://pptr.dev/api/puppeteer.page.screencast), 12-02, docs/core-dev). `canvas.captureStream` is also real-time, so slow frames drop.
- **Chrome BeginFrame / virtual time:** frame-exact control is available only in `chrome-headless-shell` (the old headless mode; a separate binary since Chrome 132) ([Chrome headless](https://developer.chrome.com/docs/chromium/headless), 12-02, docs/core-dev; the "only in headless shell" claim comes from a 2024 headless-dev thread seen only as a search snippet).

**Motion blur by sub-frame accumulation**
- Render K sub-frames across the shutter: times `t + (k/K)·(shutterAngle/360)/fps`, each with a sub-pixel jitter via `setViewOffset` like SSAARenderPass.
- Average them in a HalfFloat target **before** `OutputPass` (linear light), then tone map once. This is synthesis of SSAARenderPass (accumulates in RGBA16F) and the CameraMotionBlur settings below.
- Remotion's CameraMotionBlur: `shutterAngle 180` (180° and 90° are common film values), `samples 10` (5–10 recommended); it notes the method is "destructive to colors" because it blends layers in the page ([docs](https://www.remotion.dev/docs/motion-blur/camera-motion-blur), 12-02, docs/core-dev). Accumulating in WebGL avoids that.

**30 vs 60 fps**
- X: 30 or 60 fps recommended; must be 60 or below.
- Meta: Reels at least 30 fps.
- Synthesis: at 30 fps use a 180° motion blur; at 60 fps, less blur is needed for the same smoothness.

**Encoding for Instagram and X**
- X: H.264 **High Profile**, YUV **4:2:0** only, progressive, no open GOP, AAC-LC, pixel aspect 1:1. Recommended minimum bitrate "5,000 kbps", although its own table lists 1280×720 at 2048K. Premium accounts can upload 1080p (X docs, 12-01, docs/core-dev).
- Meta: High profile, progressive, 4:2:0, CABAC.
- FFmpeg `-movflags +faststart` "moves the index (moov atom) to the beginning of the file" ([ffmpeg-formats](https://ffmpeg.org/ffmpeg-formats.html), 12-01, docs/core-dev).
- Synthesised command (not run):
  ```
  ffmpeg -framerate 30 -i f_%05d.png -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 18 -preset slow -movflags +faststart out.mp4
  ```

---

## 9. Performance pitfalls that break long renders

**Freeing GPU memory** ([manual, How to dispose of objects](https://raw.githubusercontent.com/mrdoob/three.js/dev/manual/pages/how-to-dispose-of-objects.html), 12-02, docs/core-dev)
- Removing an object from the scene frees nothing. Call `dispose()` on geometries, materials (shader programs are freed when their last material is), textures (disposing a material does not free them), render targets, skeletons and passes.
- `ImageBitmap.close()` must be called by you.
- `renderer.info.memory` keeps counting the environment and background textures, which are reused, not leaked.
- r186 adds `Object3D.dispose()`.

**Budgets** (Utsubo, expert blog, relayed)
- donmccurdy's rule of thumb: under 100 draw calls and under 100 000 vertices.
- A 4096² RGBA texture is 64 MiB (85 MiB with mipmaps; arithmetic checked).
- KTX2 textures use 4–8× less GPU memory.
- Watch `renderer.info.render.calls`.

**Headless GPU**
- "In headless mode, Chromium disables the GPU" ([Remotion GPU](https://www.remotion.dev/docs/gpu), 12-01, docs/core-dev).
- Remotion `--gl` options ([gl-options](https://www.remotion.dev/docs/gl-options), 12-01, docs/core-dev):
  - `angle` on a desktop; it becomes the default in Remotion 5.
  - `angle-egl` on a Linux machine with a GPU.
  - `swangle` without a GPU (slow).
  - "Memory leaks are a known problem with angle": split long renders into parts.
  - GitHub Actions has no GPU.

**Software WebGL (SwiftShader)**
- Chrome is removing the automatic fallback to software WebGL. Force it with `--use-gl=angle --use-angle=swiftshader-webgl --enable-unsafe-swiftshader`, and handle context-creation failure ([Chromium SwiftShader doc](https://chromium.googlesource.com/chromium/src/+/main/docs/gpu/swiftshader.md), 12-02, docs/core-dev).
- The exact Chrome version that removes the fallback (137, 138 or 139) is contested.

**Depth precision.** `reversedDepthBuffer: true` (WebGLRenderer, called `reverseDepthBuffer` before r179) avoids z-fighting on long lenses and large scenes (Migration Guide; Utsubo).

**Shadows.** Point-light shadows render 6 times; static shadows: `autoUpdate = false` (Discover three.js tips, Utsubo).

**R3F pitfalls**
- Don't create objects inside `useFrame`; don't `setState` per frame.
- Use `visible` instead of mounting and unmounting, which recompiles shaders.
- Their example `lerp(vec, 0.1)` is frame-rate dependent: never use it in a render.
- Source: [R3F pitfalls](https://r3f.docs.pmnd.rs/advanced/pitfalls), 12-01, docs/core-dev.

**Load everything before the first frame.** Textures and fonts must finish loading before frame 0 (Remotion flickering docs: `delayRender`).

---

## What I looked for and could not find

- **Codrops tutorials** (PS1 jitter shader, real-time dithering 2025, ASCII/CRT, risograph): the site answered 403 to automated reads, so only search snippets were seen.
- **FFmpeg's H.264 wiki** (CRF guidance, `-tune animation`/`grain`) was blocked by a bot check. x264 tune and preset advice is unverified from a primary source.
- **Instagram/Meta Help Center:** the page did not render, so the specs come from a search snippet. Meta states no bitrate, and the Reels safe-zone percentages were not found.
- **Not found:** Active Theory talks or case studies, Bruno Simon talks, and Lusion's three.js technical part (Oryzo part 4). My web-search budget ran out partway through the research, which limited these.
- **Three.js Journey:** lesson bodies are paywalled; only the titles were seen.
- **Missing numbers:** no primary three.js source for numeric key/fill/rim ratios, for focal-length choices in 3D films, or for "good" PBR value tables.
- **Not opened:** pmndrs DepthOfField, Vignette, ChromaticAberration and Noise defaults, and three.js VignetteShader/RGBShiftShader parameters.
- **Not verified:** the release in which `dispersion`, `anisotropy` and `iridescence` were added, and HyperFrames' three.js adapter internals (the README only lists it).
- **Not measured:** whether browser WebCodecs H.264 matches x264 CRF 18, and how platform re-encoding treats added grain or dither. Measure before relying on either.
- **Outdated:** the Discover three.js tips page; treat its colour and light settings as wrong for r170+.
