# Artem Novitckii's animation skills and arjun988's Blender skills (read 14 Dec 2026)

Compared against this skill at main 3aad259.

## artemnovitckii/claude-animation-skills (MIT, e225238, 14 Dec 2026)

Sixteen one-command skills for vertical reels (ps2, sims, roblox, vox, low-poly, minecraft, kurzgesagt, graph, ...): a
spec.json of words and colours fills an HTML template (GSAP or three.js), HyperFrames renders it, and a contact sheet
marks Instagram's safe area. Two full voiced reels (stick-figure, a 3D "what if" engine) with a free local voice
(Kokoro) and local word timings (Parakeet through sherpa-onnx, `kit/words.py`).

Taken (this branch):
- **Free local word timings:** `vendor/local_words.py` (adapted from `kit/words.py`), `voice.mjs --align <file> --local`,
  `scripts/setup-local-timings.sh`. Uses Parakeet TDT 0.6B **v3** (25 European languages) where Artem uses v2 (English).
- **The app's covered zones on 9:16:** Artem's sheet draws top 220 px / bottom 420 px / sides 100 px. Here:
  `scripts/lib/safezone.mjs` (Meta's top 14 % and sides 6 %, the skill's bottom fifth, the button column), a
  `check.mjs` FAIL for captions inside them, red tint on `sheet.mjs --safe` and the critic's phone sheet.

Not taken yet (the owner's call):
- A parts library for characters: faces that switch (calm, focus, grit, smug, shock), whole-body moves (idle, walk,
  cheer, panic), two-bone arm reach so hands hold props, cars and buildings (`skills/ps2/template.html`).
- A PS2-era kit: soft low-res render, wet mirrored ground, fog, ghost trail, interlace (between `ps1` and `toon`).
- A quick re-cut mode: an approved film's words and colours in a spec, re-rendered in seconds (skips the stops).

Where this skill is ahead: timing by spoken word (`voice.at()`), so a new take needs no re-timing (Artem warps shots
from an old take's words); the generic film, critic, `check.mjs` and `compare.mjs` against study packs (Artem has a
contact sheet only); licence records; motion blur; the limiter tuned to −2 dBTP; one page for several formats.

## arjun988/blender-skills (MIT, 7b6c2b1, 10 Dec 2026)

About 95 skills for building game assets in Blender through the Blender MCP server (modelling, UVs, LODs, export to
Unity/Unreal, style and genre notes). Nothing for this skill: it makes no films, and its camera and console-era notes
are one-liners (`.claude/skills/visual-console-eras/references/ps1-ps2.md` is two sentences) that `references/threejs-craft.md`
covers in more depth.
