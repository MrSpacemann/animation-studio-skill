# Product-manual line drawing (manual)

An exploded product drawing filmed with a real camera: flat two-tone fills lit from the upper left, black ink outlines
and creases, see-through glass drawn as an outline, one accent colour for the one thing that matters, printed labels,
dashed assembly guides. A cool light-grey ground, a long lens.

**References:** Teenage Engineering field guides (part drawings, one hot colour on grey, flat fills); Dyson and Braun
cutaways; exploded-view launch films (Dyson WashG1, Meta Quest 3). Made for the example launch trailer (2 Dec 2026;
`recipes/launch.md`). Kit: `/lib/styles/manual.js`. Demo: `styles/manual/demo/`
(a small appliance assembles, its jar fills and pours; 16:9 and 1:1, 6.8 s).

**Fits:** a product or a process as a machine ("one line in, a working kit out"), cause and effect you can watch, a
journey that follows one thing (a liquid, a part, a ticket) through a system, explainers of how something works.
**Does not fit:** people and feelings (no faces), atmosphere and place, news.

## The numbers

| Thing | Value |
|---|---|
| Renderer | `createManualRenderer`: sRGB out, no tone mapping, ground as the clear colour |
| Palette | `MANUAL_PALETTE`: ground #D9DAD5, part light #F4F4F1, part shade #C3C4BE, grey part shade #A9AAA4, ink #111111, paper #FBFBF8; plus ONE accent and its shade (example trailer: cyan #00B4D8 / #0E8FAE; demo: orange #E8590C / #B8460A); declare the colours the film uses in `defineFilm({ palette })` |
| Shading | `M.flat(lit, shade)`: two tones split by the angle to one light from the upper left (−0.55, 0.75, 0.45); no gradients, no glow |
| Lines | outlines and creases 3 px ink (`M.INK`), inner detail 1.6 px (`M.INK_FINE`), assembly guides 2 px dashed at 70 % |
| Glass | `M.glass()` (tint 0.1) with `part(..., { clearGlass: true })`; declare what shows through it: `throughGlass(ACCENT)` |
| Labels | `M.textTexture` on flat faces, `M.curvedLabel` round lids and cups (IBM Plex Mono Bold) |
| Camera | perspective, 85 mm (`setFocalLength(85)`); `aim(target, dir, dist)`, `cameraPath(camera, t, keys)`: move on each new line (≤ 1 s), then drift |
| Layout | 16:9: drawing in the left 60 % (`setViewOffset(W, H, W × 0.21, 0, W, H)`), caption block from x 0.69, centre y 0.47; 1:1: drawing low (`setViewOffset(W, H, 0, −H × 0.19, W, H)`), caption above at y 0.36 |
| Type | captions Archivo 800, width 112 %, 84 px (16:9) / 66 px (1:1), ink, the accent word in the accent's darker shade (text contrast) |
| Motion | parts move along their assembly axes: `assembly(...)`, power3Out over 0.6 s, no overshoot, ≤ ~300 px on screen |

## Its mistakes (each one was made, and found by the critic or by check.mjs)

- **Grey ink.** Ink lines given raw sRGB numbers rendered #494949, not #111111: the whole film went murky. The kit
  gives built-in materials managed colours; check.mjs's off-palette line names it if it comes back.
- **Smoky glass.** The black outline shell showed through the glass as grey. `clearGlass` draws it after the glass.
- **A second accent.** The liquid seen through a 0.22–0.55 glass tint became a pale second cyan. Keep the tint ≈ 0.1
  and declare `throughGlass(accent)`.
- **A black hole in a cup.** An open container's inside is not drawn by default: `DoubleSide` on its wall.
- **Empty frames and weak phone separation.** Light parts on a light ground are 1.3:1: at phone size only the outlines
  separate them, and outlines vanish. check.mjs warns on both. Fill the frame with the subject (the critic counted
  81–88 % ground as "template"), let the accent carry the story, keep labels few and big.
- **Labels as the story.** GPU, WALLET, agent printed on parts were unreadable at phone size. A label confirms what
  the picture already shows; it never carries the idea alone.
- **Captions over parts.** A waiting part, a pull-back or a square crop puts drawing under the words. check.mjs in
  every format.

## Story devices that suit it

The exploded assembly as the reveal ("Meet X." while the parts snap together); following one thing through the
machine (the liquid from servers to the cup); a before/after of the same machine; a stamp card or dial that counts
days; the whole system in one held picture as the ending (callback to where the thing came from).
