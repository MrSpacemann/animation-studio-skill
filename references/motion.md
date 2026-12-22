# Motion and camera

How things move. Most rules come from an earlier launch-video skill (built from three open motion guides and reviewed films,
28 Nov 2026); the camera facts from this skill's
three.js research (`references/threejs-craft.md` §6–7). Everything is computed from `t` (`/lib/film.js`).

## Staging: one thing at a time

- **One action per sentence** (the beat sheet's "what moves" column). The eye follows one thing; everything else holds
  or moves slowly behind it.
- **Never everything in lockstep.** Separate things start, peak and stop on different frames: stagger words 60–120 ms,
  list items 40–80 ms, letters about a frame apart (`stagger(i, step)`).
- **Overlap:** the next element starts when the previous one is 30–50 % done.
- **Landed text and graphics are dead still.** The motion moves on to the next element, the camera, or the world
  behind it. No "breathing" loops or idle floating on text, labels, cards or UI.
- **A character is never a statue.** Something small always lives: breath, a blink every 2–5 s (seeded), a tail or an
  ear. Small: a few percent of its size, on noise, never in time with anything else.
- **Every transition has a cause on screen:** an object becomes the next shot, a line leads to the next place, a
  cut lands on the end of a sentence.

## Easing by role (names as in GSAP and `/lib/film.js`)

| Role | Ease | Duration |
|---|---|---|
| An arrival (a thing lands) | `expoOut`, `power3Out` (long tail) | 0.4–0.8 s; landing takes longer than leaving |
| An exit | `power2In`, `power3In` | 40–50 % shorter than its entrance, one smooth motion |
| A camera move, a colour flood | `power2InOut`, `sineInOut` | the move to a new line's picture lands within about 1 s of the line (story.md: move with the line, then hold); a drift or a reveal inside one line 1.5–4 s |
| A pose change (character) | `spring` stiffness 240–260, damping 15–20 (a small overshoot) | settles in about 0.3 s |
| A small UI-like change | `power2Out` | under 0.3 s |
| A big scale change | in log space: `s = s0 * (s1 / s0) ** k`, never linear in scale | — |
| Material 3 alternatives | `ease.enter` = cubic-bézier(0.05, 0.7, 0.1, 1); `ease.exit` = (0.3, 0, 0.8, 0.15); `ease.standard` = (0.2, 0, 0, 1) | entrances outlast exits (225 ms in, 195 ms out for UI) |

The same `power2Out` at 0.5 s on everything is the flat default that makes motion look generated.

**Sourced numbers** (`research/2026-12-02-D-styles-and-slop.md`, read 2 Dec 2026):
- A move the viewer must follow takes about 1 s (Heer & Robertson); interface-sized moves 100–500 ms (NN/g).
- Never grow from zero: start a scale-in at 0.9 or more (Emil Kowalski).
- Springs barely overshoot in product motion: Material 0.15–1.5 %, Apple's bounce presets 0 / 0.15 / 0.3. Characters
  and toys may overshoot more (PS1 poses, toon); text and UI may not.
- One focal point at a time, about 1 s per stage. Staggers of 2–3 frames; for objects the eye must follow, a stagger
  can hurt more than help (Heer & Robertson's tests).
- Frames per beat = fps × 60 / BPM; a visual hit lands 2–4 frames before the beat.
- Choose one: smooth motion with blur (180° shutter, `--blur 8`), or stepped motion without blur (on twos: Spider-Verse;
  Aardman poses at 12 a second while the camera moves at 24).

**Springs** (`spring(t, { t0, stiffness, damping })`): damping ratio below 1 overshoots; position and size may bounce,
opacity and colour never do. A target that must land at time T is started about 0.3 s earlier.

## Acting and contact

From Finn Ardley's and Mau Baron's kits (`research/2026-12-12-finn-and-mau-kits.md`):

- **Eyes lead, then the head, then the shoulders and body.** A character that turns all at once reads as a cutout.
- **Contact stays locked until it is released:** a hand on a lever, a foot on the ground, a finger on a button does
  not slide. Plan the release frame as carefully as the contact frame.
- **Weight shows in the start:** a heavy object starts slow and keeps going; a small one starts and stops quick.
- **A hit has three parts:** 3–5 frames accelerating into it, 2–4 frames nearly still at contact, then a slower release.
- **A heavy thing never stops dead.** On the contact frame: a low corner strikes first, the dust starts, the camera
  jolts. After it: a rock back over about 10 frames, one small overshoot, then small things still settling (the filmed
  demo's first landing had none of this and read as clipping, not impact).
- **Carry speed across a cut:** an object leaving fast enters the next shot fast, in the same screen direction.
- **Blur on travel, sharp on holds:** eyes and lettering are sharp whenever the shot rests.
- **Land the visual on the stressed word:** the contact or the change sits on the stressed syllable's frame
  (`at(word)`); more than a few frames early or late reads as out of sync.

## Match cuts and scale

- **A match cut keeps the subject's centre in place:** compare where the subject sits in the last frame of one shot
  and the first of the next; a shift over about 3 % of the frame width is visible as a jump.
- **One shape survives a change of scale** (a circle stays a circle from planet to cell to coin), so the eye has
  something to hold across the jump.
- **When the camera rolls, keep one frame of reference steady** (the horizon, the table, a wall).
- **After a big push in, give some of it back,** then let the new subject read before the next move.

## Holds and rhythm

- A caption stays fully on screen at least 2.5 s + 0.3 s per word (owner's rule; `holdFor(words)`).
- Hold 0.3–0.75 s before a payoff; the payoff itself plays at normal speed.
- Contrast speeds: long calm moves, then one quick decisive one.
- Owner says "too fast": slow every zoom and pan to 0.7× of its speed first, then re-check the captions.

## The mistakes that look generated (a motion-feel list, short)

1. Stopping between keys: easing every keyframe in and out. Real motion keeps moving through the middle.
2. Everything starting, peaking and stopping together.
3. Settling too fast: premium motion has a long, soft tail.
4. Linear scale for big zooms.
5. One start frame for many things: stagger.
6. Easing in at the start of a shot: shots cut in on motion.
7. Putting everything inside the camera transform: only what moves with the camera belongs there.
8. Crossfading solid shapes of the same colour (a grey flash).
9. Smooth motion where the style animates on twos (pixel art, hand-drawn): use `onTwos(t)`.
10. Guessing instead of measuring: compare with the reference film frame by frame.

## Camera

- **three.js `fov` is vertical.** The default 50° in 16:9 is about a 21 mm wide lens (reads "CG demo"); the same 50°
  in 9:16 is about 37.5 mm. Frame each format on its own; `camera.setFocalLength(mm)` sets a lens directly. Long lenses
  (50–85 mm) compress perspective and read as product photography (a photography convention, not verified here).
- **Orthographic** for isometric dioramas, pixel art and blueprints; perspective for everything with depth.
- **Move the camera along an eased path:** position and look-at target are two separate tracks, each a function of t.
  Never OrbitControls damping (it steps per call, so 30 and 60 fps renders differ).
- **A camera move you can justify in one sentence** (it reveals something, follows something, or compares two
  things). A slow push-in on every shot is a tell. One move per sentence at most; cut between sentences, on action, not
  on a fixed clock. A little seeded handheld drift (`noise1(t * 0.5, seed) * small`)
  makes a static 3D shot feel filmed; keep it under 1 % of the frame.
- A pixel or PS1 camera pans in whole pixels; its "zoom" is a cut.

**Camera by feeling (for films with characters; a launch or product film rarely needs it).** A menu, not a rule for
every shot. Pick the angle the beat's feeling asks for (ZelvaStudio's grammar, `research/2026-12-12-zelvastyle.md`):

| The beat | The shot |
|---|---|
| power, threat | low angle looking up at the one who has it |
| helplessness, irony | high angle or straight down on the one who lacks it |
| tension, a decision | a slow push in to the face across its one line, starting as the line starts (a few per film at most) |
| a reveal, scale | pull back or pan across a wide shot (one or two per film is enough) |
| who watches whom | over the shoulder, the near head soft |
| a key object | extreme close-up (a coin, a fist, a bottle) |
| shock | one fast push into the face; at most once or twice a film |

A new place opens wide, then goes closer; back to wide when the place changes. In a pixel or PS1 kit a push is a
cut to the closer framing.

## Driving other animation systems from t

- three.js clips: `mixer.setTime(t)` (never `update(delta)`).
- Shaders: `uniform uTime = t`.
- CSS/Web Animations: `seekCss(t)` from `/lib/film.js`.
- GSAP (free for commercial use since 3.13): a paused timeline and `tl.seek(t)`, or `gsap.ticker.remove(gsap.updateRoot)`
  then `gsap.updateRoot(t)`. Copy `gsap.min.js` into the film folder (the renderer is offline).
- Effects that keep their own clock (`composer.render()` without a delta, `FilmPass`, any `Clock`): pass the frame's
  delta yourself or avoid them; the renderer's determinism check fails a film that uses them.
