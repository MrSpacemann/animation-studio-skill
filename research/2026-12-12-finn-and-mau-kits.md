# Two creators' kits, compared with this skill: 12 Dec 2026

Read on 12 Dec 2026, offline, from the owner's own copies of two free downloads: Finn Ardley's "kutzergast" (a kit for
narrated 2.5D canvas explainers) and Mau Baron's "astra-edits" (a 60 fps three.js beat edit, plus a clip remix mode).
Both kits only spawn ffmpeg, ffprobe and Chrome locally; neither calls the network, except Finn's optional voice script
(an online text-to-speech service), which was not used. Their code was read, not copied: what follows is in our words.

## Taken into the skill

| Idea | Kit | Where it went |
|---|---|---|
| Effects placed so the transient lands on the contact frame, not the file's start (a boom started 0.33 s before its impact at 18.30 s); a big hit in two layers; music dipped about 140 ms before each impact; a mono and phone listen | Finn | `references/music.md` "Placing effects"; `scripts/lib/effects.mjs`; `render.mjs` mixes `sound/effects.json` |
| A nine-beat map for a 49 s explainer, at about 0 / 9 / 23 / 37 / 49 / 63 / 69 / 82 / 92 % | Finn | `recipes/social.md` "The explainer map" |
| Voice: start mid-event; a concrete noun and a visible verb in the first breath; two short reversals around the climax; slow on the last concrete noun | Finn | `recipes/social.md` "Voice and words" |
| The opening prop returns, changed; each shot changes 2–3 things, one of them the subject; one fast read plus a second detail | Finn | `references/story.md` |
| Per-shot sheet: stressed word and time, contact frame, subject change, camera move, exit pose | Finn | `templates/film/beats-social.md` (a list under the table) |
| Acting order (eyes, head, shoulders); contact locked until release; heavy starts slow, small quick; carry speed across cuts; visual on the stressed word | Finn | `references/motion.md` "Acting and contact" |
| Hit curve (3–5 frames in, 2–4 still, slower release); blur on travel, sharp on holds | Mau | `references/motion.md` "Acting and contact" |
| Match cuts: subject centre within about 3 % of frame width; one shape survives a change of scale; one steady frame of reference when rolling; give back some zoom after a push | Mau | `references/motion.md` "Match cuts and scale" |
| Release checks: frozen and black stretches | Finn | `scripts/check.mjs` warn lines |
| Release checks a script can't do: a hand through a prop, something covering the key word, the camera losing the subject | Finn | the critic's checklist (`scripts/critic-pack.mjs`) |

## Left out

- **Mau's clip remix mode** (cutting existing video clips to a beat): this skill makes drawn films from code. If the
  owner wants it for other work, it is a separate tool.
- **Finn's online voice script:** the skill already has `voice.mjs` with word timings (`references/voice.md`).
- **A whoosh or riser on transitions** (both kits offer one): against the owner's rule (`references/slop-tells.md`).

## Found while testing

`render.mjs` pads every audio stream and relies on ffmpeg's `-shortest` to end it with the video. With ffmpeg 6.1.1
(Ubuntu) that never finishes: the encoder spins and memory grows. The mix is now also cut at the film's length
(`atrim`), which ends it on every version.
