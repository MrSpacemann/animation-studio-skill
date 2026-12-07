# 3D cartoon (toon)

Toy-like 3D with flat cel shading in 2–3 bands, dark ink outlines, soft grounding shadows, a warm key and a cool
fill, saturated but harmonious colour, and round-headed characters with big readable poses.

**References:** [Afterhour Theory "What If Elon Musk Took the AI Race to Space?"](https://www.youtube.com/shorts/znWzWYHoLOg)
(4.1M views; re-uploaded by the owner's @animationmenu reference, study pack
`~/animation-films/reference/instagram/packs/DfpxqUHDDAw/`: brightness 93, contrast 126, warmth −8, motion 231);
the "Explainer 3D" and "Lego" items of tonistelk's 10 styles. Kit: `/lib/styles/toon.js`. Demo: `styles/toon/demo/`
(a postman finds a letter for himself, 16:9, 7 s).

**Fits:** "what if" stories, a character the viewer follows through many places, a physical metaphor per sentence
(the AI race as a running track), product-as-toy. **Does not fit:** serious news, data, anything that must look real.

## The numbers

| Thing | Value |
|---|---|
| Renderer | `createToonRenderer`: sRGB out, Neutral tone mapping (soft highlights; it shifts colours, see "Exact colours"), soft PCF shadows |
| Shading | `toonMaterial(color, { steps: 3 })` (2 = hard, 4 = softer); no PBR, no reflections |
| Outlines | `outlineAll(scene, { thickness })`: about 1 % of the character's height (0.018 for a 1.7-unit character); warm near-black #2a1d1a, never pure black |
| Light | `threePointLights`: warm key #fff1dc from front-left above, casting soft shadows; cool sky fill; warm rim from behind |
| Palette | 5–7 saturated colours with distinct values; the background two steps lighter or darker than the character; one colour reserved for the story's key object |
| Characters | `makeCharacter`: head about a third of the height, eyes with a glint, stick limbs on pivots; one silhouette per pose that reads at phone size |
| Motion | poses on springs (stiffness 160–260, damping 15–20); characters always have small life (breath, a blink every 2–5 s); text never bounces |
| Camera | a 35–50 mm lens (`camera.setFocalLength`); one move per sentence that reveals or follows; cut between sentences |
| Captions | rounded bold (Fredoka 700) with an outline, in the middle band beside the character (`createCaptions({ x })`) |

## Exact colours, or mood from light (choose one per film)

The kit's warm key, cool fill and Neutral tone mapping shift every colour: in the Tidepool test (2 Dec 2026) a mint
table rendered lime and table, aluminium, claw and lamp measured 30–90 off the look card. Two ways that work:

- **Exact:** a white key plus white ambient light whose intensities sum to π, and `toneMapped: false` on every
  material: the lit band then IS the declared colour (Tidepool: check.mjs proved all 10 palette colours exact). Mood
  comes from the palette itself (a night room is a dark plum wall and a warm lamp-pool colour, declared like any other),
  not from coloured light.
- **Mood by light** (warm key, cool fill, tone mapping on): declare in `defineFilm({ palette })` the colours as they
  render, sampled from an approved style frame, not the material inputs.

Mixing the two (declaring material inputs, lighting for mood) fails check.mjs's palette line every time.

## Story devices that suit it

- Second person ("you launch", "you sell") with one recurring character.
- A new set for every sentence; a physical object for every abstract idea (a tank labelled FEED ME DATA for "AI is
  starving").
- Reactions: eyes, eyebrows (pupil position), mouth scale, a head tilt on the stressed word.

## Mistakes specific to this look

- Glossy PBR materials or bloom on a toon scene (it turns into "cheap CG").
- Outlines in pure black or of different weights on different objects.
- A character who stands still (no blink, no breath) or moves only its arms.
- Grey, desaturated sets: the look is bright toy colour.
- Captions over the character (the demo needed two reframings: plan the layout before the camera).
- Arms that aim at things by eye: for a hand that must reach a slot or hold an object, solve the two bones (shoulder
  and elbow) for the target point, or keep the target where the arm naturally ends.

## Checking it

Stills at phone size (`sheet.mjs --width 360`): each pose readable as a silhouette; the key object in its reserved
colour; outlines the same weight everywhere.
