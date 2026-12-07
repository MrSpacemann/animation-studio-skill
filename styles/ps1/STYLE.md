# PS1 low poly

A 1990s-console 3D world: chunky faceted characters, tiny blurry-free textures, a small picture blown up into big
crisp pixels, a slight vertex wobble, dithered colour. Warm, toy-like, funny.

**Reference:** [visualizemy_ "How to make low poly videos with Claude, no Blender"](https://www.instagram.com/p/DgLKy4hTAGZ/)
(a raccoon in a yellow suit in a sunny backyard). Study pack: `~/animation-films/reference/instagram/packs/DgLKy4hTAGZ/`.
Kit: `/lib/styles/ps1.js`. Demo: `styles/ps1/demo/` (a fox in a meadow, 6 s).

**Fits:** explainers with a character or an object you can take apart (a coffee machine, a volcano, a heart), funny
how-to films, nostalgia. **Does not fit:** serious news, data-heavy stories, anything that must look premium-real.

## The numbers

| Thing | Value |
|---|---|
| Picture | 270×480 (9:16) or 480×270 (16:9), shown ×4 with no smoothing (`createPs1Renderer({ internal: [480, 270] })` for 16:9; the vertex-snap grid follows it) |
| Polygons | about 300 triangles a character (check with `triangleCount()`), props 12–80 each |
| Shading | flat (`flatShading`), Lambert; a warm sun + a hemisphere fill; no real shadows, a blob under each character |
| Textures | 64×64, painted by code (`paintTexture`), nearest filtering, affine warp on |
| Colour | 5 bits a channel, ordered 4×4 dither (`colorBits: 5`); fog to the sky colour for depth |
| Wobble | vertices snapped to a 135×240 grid (half the picture), visible when the camera moves |
| Palette | saturated and warm: grass green, sky lilac-to-peach, one bold costume colour on the character |
| Motion | poses snap on springs (stiffness 240–260, damping 15–20): "a new pose on every sentence", then hold |
| Camera | a move only when it reveals or follows; a little seeded handheld drift (`noise1`); hard cuts between sentences |
| Captions | big rounded bold (Fredoka 700–800 with a dark outline) in the middle band, or the voice's words one by one |

## Story devices that suit it

- A character who reacts ("Ew!", "Wait... hollow?"): personality carries the explainer.
- Before/after wipes (smooth vs low poly), slicing an object open with one labelled part, a numbered list on a sign
  in the world (not a floating panel).

## Mistakes specific to this look

- Smoothing anywhere: a CSS-scaled canvas without `image-rendering: pixelated`, linear texture filtering, antialiasing.
- Too many polygons (it reads as "cheap modern 3D", not PS1) or too few (abstract shapes, no character).
- A dark or cold palette: the look is daylight, toys and backyards.
- A character with no face or no pose changes; a T-pose held for seconds.
- Real shadows, bloom, depth of field: none of these existed on the console.

## Checking it

`render.mjs --stills` then look at a crop at 100 %: every 4×4 block of output pixels should be one colour (the picture
is 270×480 scaled ×4). `triangleCount(character)` ≤ about 350.
