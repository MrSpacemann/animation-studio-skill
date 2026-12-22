# animation-studio

A [Claude Code](https://claude.com/claude-code) skill that makes animated videos in code (three.js, canvas, SVG) that
don't look like AI slop: product launch films, explainers, and social shorts for Reels, TikTok and YouTube Shorts.
Every frame is rendered by a real browser (or, for the filmed look, by Blender driven from Python) and stitched to MP4.

What makes it different from "ask Claude for an animation":

- **It bans the default first.** Before any art, a fresh subagent writes the film a model *would* make from the bare
  brief; everything in it is off-limits for this film.
- **Looks are numbers, not adjectives.** Six ready kits (PS1 low poly, pixel art, newspaper explainer, 3D cartoon,
  exploded product drawing, realistic filmed 3D), each with its palette, resolution and rules written as numbers.
- **Scripts check every frame:** captions over the drawing, off-palette colours, empty frames, phone-size readability,
  and a measured "dark and cold" score that flags the typical generated look.
- **Three stops for you:** the story (storyboard), the look (still frames), the rough cut. Nothing gets animated
  before you have seen the cards.
- **Voice with word timings** (Fish Audio or ElevenLabs) so captions and pictures land on the spoken word.

## Install (Mac)

Needs Node 22.12+, Google Chrome and ffmpeg (`brew install node ffmpeg`). For studying reference films, also
Python 3 and yt-dlp (`brew install yt-dlp`).

```bash
git clone https://github.com/MrSpacemann/animation-studio-skill ~/.claude/skills/animation-studio && cd ~/.claude/skills/animation-studio && npm ci
```

Then start Claude Code and ask for an animation, for example *"make a 30 s explainer on why bees build hexagons, in the
pixel look"*. The skill loads by itself. Films are saved in `~/animation-films/<film>/`.

The style cards name the reference reel each kit was built from. Their study packs (measured frames) are not
included: make one with `python3 vendor/youtube_study.py` (`references/study.md`) when you want to compare.

Optional: the filmed 3D look needs `python3 -m pip install bpy OpenEXR scipy pillow numpy` and a lot of render time
(`styles/filmed/STYLE.md`).

Optional: a voice needs a `FISH_API_KEY` (or `ELEVENLABS_API_KEY`) in your environment; see `references/voice.md`.

## What's inside

| Folder | What |
|---|---|
| `SKILL.md` | The workflow Claude follows (start here) |
| `recipes/` | Launch film and social short: story shape, word budget, formats |
| `references/` | Story, looks, motion, three.js craft, slop tells, the critic, rendering, voice, music, studying references |
| `styles/` | The six kits, each with a style card and a demo |
| `lib/`, `scripts/` | The film helpers, renderer and checks |
| `vendor/` | A music beat finder and a script that measures reference videos |
| `research/` | The dated research behind the rules |

Tests: `npm test` (about 4 minutes; renders real frames).

## Licence

Code and text: MIT (`LICENSE`). Fonts in `lib/fonts/`: SIL Open Font License, each with its own licence file.
`research/` quotes short passages from other people's pages, which stay theirs. Reference films named in the notes
belong to their creators: study them, never reuse their footage.
