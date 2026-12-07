# Pixel art

Hand-made-looking pixel art: a small picture of whole pixels from a fixed palette, shaded with hue-shifted ramps,
gradients made by dithering, tiny bitmap labels with leader lines, motion in whole pixels and "on twos".

**Reference:** [8bit_sciences "How Muscle Work"](https://www.instagram.com/p/DgM1tGJS1zX/) (276k likes): arm → x-ray →
muscle → fibre → cells → proteins → back out to a bigger arm, with a "▶▶ DAY 0 … WEEK 6" counter. Study pack:
`~/animation-films/reference/instagram/packs/DgM1tGJS1zX/`. Measured: about 6 output pixels per art pixel at 1080
wide (180 art pixels across), the same as this kit's default. Kit: `/lib/styles/pixel.js`. Demo: `styles/pixel/demo/`.

**Fits:** science and "how it works inside" films, processes over time (growth, repair, a journey through scales),
anything with a counter. **Does not fit:** films that need faces with subtle emotion, or photographic detail.

## The numbers

| Thing | Value |
|---|---|
| Picture | 180×320 (9:16) or 320×180 (16:9), scale 6 (`createPixelCanvas({ scale: 6 })`) |
| Palette | 24–40 colours in ramps of 3–5; shadows shift toward purple/blue, lights toward yellow (`PALETTE`, or your own) |
| Shading | every surface gets its ramp: light from one side, a 1-pixel highlight, the ramp's darkest step as outline |
| Gradients | ordered dithering between ramp steps (`dither`, `rampV`), never smooth blending |
| Motion | whole pixels only; animation on twos (`onTwos(t, 12)`) or 8 drawings a second for sprites |
| Text | the 5×7 bitmap font (`text`, `label`): small capitals, leader lines to the thing named |
| Camera | pans in whole pixels; a "zoom" is a cut to the same subject drawn bigger, never a smooth scale |

## Detail density (where pixel films go wrong)

The reference fills the frame: fibres shaded as cylinders with striations, cells with nuclei, texture everywhere. A
pixel film made of flat rectangles reads as a placeholder. Rules: the subject takes at least a third of the frame; no
flat single-colour area bigger than about an eighth of the frame unless it is deliberate negative space; every
surface has its ramp and some texture (speckles, striations, cracks). The kit's own demo (a seed in soil) is the
minimum, not the bar: it is too empty.

## Story devices that suit it

- One continuous journey through scales (in → in → in → back out, changed).
- A time counter (DAY, WEEK, YEAR) carrying a process.
- Labels instead of captions: one word with a leader line, drawn line-first, letter by letter.

## Mistakes specific to this look

- Mixed pixel sizes (art drawn at different scales in one frame), sub-pixel motion, smooth scaling.
- Unlimited colours or browser antialiasing (text drawn with a TrueType font at small sizes is blurry: use the bitmap font).
- Neon-on-black "retro" clichés: scanlines, CRT curvature, glitch — only if the subject is a screen.

## Checking it

A still at full size: count distinct colours (should not exceed the palette) and confirm every 6×6 output block is one
colour (`render.mjs --stills`, then inspect).
