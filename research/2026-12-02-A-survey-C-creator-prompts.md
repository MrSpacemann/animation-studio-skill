# Survey C: creator prompts and social posts about Claude code-made animation

Checked 2026-12-01/02 (UTC; the clock crossed midnight during the work). Read-only: no logins, no comments, no DMs, no email sign-ups, nothing installed or run.

Labels used below:
- **verified** = I read the page or file at the URL myself.
- **claimed** = only seen in a caption, a search snippet or another site's summary.
- Instagram was read through its public profile and reel pages (WebFetch, no login). Instagram's own "posted" date is shown only as "N days ago"; the dates below come from the thumbnail alt text ("Video by X on <date>").

---

## 1. Per creator

### @visualizemy_ — the one creator whose prompt is fully public

| | |
|---|---|
| Handle | @visualizemy_ (Instagram, 916 followers). Bio: "Free prompts, skills, and tutorials 👇". Bio link: visualizemy.com. Verified at https://www.instagram.com/visualizemy_/?hl=en |
| Other platforms | TikTok https://www.tiktok.com/@visualizemy_hq and YouTube https://www.youtube.com/@visualizemy (both linked from the site's pages; not opened). Contact hello@visualizemy.com. No GitHub found (`gh search repos visualizemy`: nothing related). |
| Website | https://visualizemy.com, "an independent project"; says it builds its styles "with AI coding tools, Claude Code among them" (https://visualizemy.com/about). The home page promo bar has a link literally named **"Low poly videos"** → /videos/low-poly, matching the caption in the brief. |
| What it shares | Free: every prompt on the page, plus a free skill zip per video (no signup). Paid: "Studio Kit · 38 modules", $39.99 ($9.99 launch price, first 100) on Gumroad https://visualizemy.gumroad.com/l/studio-kit/LAUNCH. Email asked only for "Notify me when Pro opens" / custom scenes. |
| Licence | Terms (updated 4 Nov 2026, https://visualizemy.com/terms): "The guides and the rest of the site are protected by copyright. You are welcome to read, link and quote with attribution." Templates: "Reselling the templates themselves, or extracting their images to redistribute, is not [allowed]." The free skill zip `low-poly-explainer.zip` has **no licence file** (I listed it: SKILL.md, example/low-poly-raccoon.html, scripts/render.py, synth.py, tts.py, words_to_js.py; grep for licence/copyright: none). **So: ideas and techniques are free to learn from; copying the prompt text or code into our skill verbatim is not granted. Quote with attribution only.** |

#### The low-poly prompt, in full (verified, https://visualizemy.com/videos/low-poly, page dated Nov 25 2026)

Page instruction: "Start with the first prompt, then paste the six lines into the same chat, one at a time. Change the first prompt to whatever you want to explain."

The first prompt (the page notes: "The clip is Claude's answer to the first line alone, untouched: cute, smooth, and a bath toy."):

> Make a raccoon explainer: yellow suit, backyard. three.js, one HTML file.
> One 1080 x 1920 canvas, 30 fps, opens in a browser. Draw every frame from a function drawFrame(t) in seconds, with seeded random only, so I can export it frame by frame. The raccoon stands facing the camera and talks to us; the mouth follows the voice, the head nods on stressed words, and something on him is always moving (tail, ears, breath).

The six lines (each with the page's one-line explanation, then the prompt line):

1. **Low poly** — "Few triangles, hard edges, separate parts."
   > Make it low poly: about 300 triangles for the whole character, flat shading from the face normals, one simple shape per body part (a pear for the body, a wide 8-sided head, box muzzle, box hands and feet), joints as separate rigid parts like a PS1 game. Build the yard the same way: fence planks, cone trees, trash cans, a house with lit windows.
2. **Tiny textures** — "His whole face is one 64-pixel square. Expressions are just other squares."
   > Paint every texture with code at 64 pixels or smaller, nearest-neighbour filtering, no mipmaps. The face is one 64 x 64 texture on the front of the head: mask, brows, big eyes with a highlight. Make a few versions of it (open, closed, wide, happy, smug) and swap them for expressions. Grass, wood, shingles, cut dirt with stones: a base color plus 2 to 4 shades of hand-placed pixels.
3. **Big pixels** — "Draw it small, scale it up, leave the smoothing off."
   > Render the scene at 270 x 480 and scale it up 4x with smoothing turned off, so every pixel is a clean 4 x 4 block. Draw the captions on top with the same chunky edges.
4. **The wobble** — "Corners jump from pixel to pixel as things move, and gradients break into dots."
   > In the vertex shader, snap each vertex to a grid about one low-res pixel wide, so corners jump as things move. Use affine (not perspective-correct) texture mapping on the character. In a final pass, reduce to about 23 levels per channel with a 4x4 Bayer dither, and add very light scanlines.
5. **Slice it open** — "The move that makes it an explainer. Cut the thing you're explaining and label one part."
   > Whatever we are explaining, slice it open. Cut it with a plane in the shader, open the halves a little toward the camera, paint the inside as a dark shell with its triangle edges drawn, and drop the front of the ground away to show layers of dirt. Label one part, in yellow, and nothing else.
6. **A pose on every sentence** — "Fast in, small overshoot, hold, change. Otherwise he's a statue that talks."
   > Give him a new pose on every sentence, hitting on the stressed word: ease in fast with a small overshoot, hold, then change. Captions one word at a time, big, white with a dark outline, timed to the voice.

"Make it yours" (verbatim, short): swap the subject ("make a volcano explainer", "make a heart explainer", "make a coffee machine explainer"); "The voice. Record yourself or use any text-to-speech, then give Claude the start time of each word. Ours is Drew, from ElevenLabs."; "The MP4. On claude.ai, play the artifact full screen and record it. In Claude Code, the skill's script renders it frame by frame with FFmpeg."; "Expect a few rounds. The lines set the look. Our finished video also took rounds on the raccoon, the jokes and the timing."

Downloads on the page: /downloads/low-poly-raccoon.html ("our 298-triangle raccoon, the backyard and the whole engine") and /downloads/skills/low-poly-explainer.zip (free). Its SKILL.md (read, not run) restates the six lines and adds a "Writing one" section: "One everyday question, one mechanism, one cutaway. 25 to 45 seconds." / "Something goes wrong, so you do this, but then that goes wrong: each fix is one sentence and one picture." / "The presenter reacts. A joke that comes from the mechanism beats a joke on top of it." / "First second: the finished look moving, with the question on screen." and a "Page contract": `<canvas id="c" width="1080" height="1920">`, `window.ready` (Promise), `window.drawFrame(t)` from t alone (seeded random only), `window.END`.

A Portuguese YouTube Short describes the same recipe ("Vídeo low poly com o Claude em seis linhas de prompt… 300 triângulos, texturas de 64 px, render em 270 × 480, a tremidinha, o corte ao meio e uma pose nova a cada frase") — https://www.youtube.com/shorts/NWGaHrcf8b8 (claimed: search snippet only; uploader not checked).

#### Other visualizemy prompt pages (all verified, all public, same licence)

- **"32 animation styles made with Claude"**, https://visualizemy.com/guides/animation-styles (dated Nov 8 2026). Method stated on the page: one scene + one style paragraph + one format paragraph, "sent each prompt once to a fresh Claude Opus 5.5 session that knew nothing else. The HTML it returned is what you see, unedited". "Each style took Claude between 7 and 22 minutes and roughly 100,000 to 200,000 tokens." Claymation needed a second, more specific paragraph ("Our first version came out as smooth 3D"). Every prompt is shown in full on the page (19 same-scene styles + 13 styles from their own shorts), each with a free skill zip. Their reusable **format paragraph**, verbatim:
  > Format: a single self-contained HTML file I can open in a browser. One <canvas id="c"> at 1080x1920 (9:16 vertical), scaled to fit the window. Draw everything with code, no image files. 8 seconds long, playing on loop (a cut back to the start is fine). Put all drawing in a function drawFrame(t) (t in seconds) that renders the frame for time t from t alone (seeded random, never Math.random while drawing), and play it with requestAnimationFrame. Also set window.drawFrame = drawFrame, window.END = 8 and window.ready to a promise that resolves when the page is ready to draw, so the animation can be exported frame by frame.

  Writing advice on the page: "Describe your scene the way ours is written: who and where, then what happens second by second, then one rule that keeps the important thing readable. Timestamps help more than adjectives."
  Example style paragraph (Claymation, the one they had to fix), verbatim:
  > Claymation, like a British stop-motion clay film. Everything must obviously be plasticine: chunky simplified forms, a big round head with a wide clay mouth and bead eyes, visible thumbprints, sculpting tool marks and smudges, slightly lumpy uneven surfaces, a matte satin sheen (not glossy plastic, not smooth 3D, not a flat illustration). Strong soft key light with real cast shadows on the desk and wall. The set is built from clay, felt and cardboard. Shallow depth of field, slight vignette. Animate on twos (12 fps steps) and give every object a tiny frame-to-frame wobble of position and outline, as if each frame was re-posed by hand. Hearts and bubbles are clay too and stay around the character, never over the face.

  The page's honest limits section, "Styles code can't fake": traditional cel acting, photoreal/Pixar 3D ("The low-poly example is as far as a browser page goes comfortably"), real stop motion, rotoscoping/motion capture.
  The other 18 style paragraphs (rubber hose, pop art, chalkboard, whiteboard, ink wash, anime, Van Gogh oil, paper cutout, collage, silhouette, pixel art, low-poly PS2, VHS synthwave, neon line, isometric, risograph, kinetic type, flat motion) are on that page; a local text copy is at `scratchpad/raw/vm/guides_animation-styles.txt`.
- **"How to make 3D explainer videos"**, https://visualizemy.com/videos/3d-explainer-videos (Nov 27): a first prompt plus five lines (glow + UnrealBloomPass + ACES, dark crust with glowing cracks, two-copy flow noise so it "never stretches into streaks", heat haze only in the lower frame "so faces don't warp", cutaway with clip plane). Page notes the first line alone gave "a tidy volcano slideshow with info panels, and the lava character is a tiny dot inside it".
- **"One character, six animation styles"**, https://visualizemy.com/videos/same-character-any-animation-style (Nov 30): "lock it with a character sheet, then one prompt line per style". Character-sheet line, verbatim: "Character sheet first: write the raccoon down as a short spec at the top of the file and build him only from it. … Every style below must keep all of these, so he is always the same raccoon." Advice: "three things that never change", "One style per chat turn."
- Index of all their posts with prompts: https://visualizemy.com/videos (stickman, In This Town, recap templates, lyric styles, marble music, etc.).

### @tonistelk — gated (comment → DM)

| | |
|---|---|
| Handle | @tonistelk, display name "Tonistelk \| Viral AI Tutorials", 20.2K followers. Bio: "I'm Tony. I make viral AI videos 🎬 Comment for the prompt 🔥 Tool that I use 👇". Verified at https://www.instagram.com/tonistelk/ |
| Bio link | app.gavana.ai/image?utm_source=tonistelk (an app link with his tracking tag; the page only showed "Checking session", i.e. a sign-in app, not a prompt page). No Linktree/Notion/website found. |
| Other platforms | YouTube @tonistelk: HTTP 404 (no such channel). TikTok @tonistelk: page did not render without JS, inconclusive. No GitHub (`gh search repos tonistelk`: none). |
| The posts | **"10 Animation Styles with Claude & ChatGPT 🎬🔥 / Comment "ANIMATION" and I'll send you the prompts !"** — https://www.instagram.com/tonistelk/reel/DgKRNgPSUid/ (alt text: Nov 25 2026; 18.7K likes, 13.3K comments). And **"10 Animation Styles, One Dog Walk 🐕🎬 / Comment "ANIMATION" and I'll send you the prompts !"** — https://www.instagram.com/tonistelk/reel/DgXRYUzyNF0/ (Nov 30; 312 likes, 391 comments). Both verified (captions read). Note the first says "with Claude & ChatGPT". |
| Prompt | **Gated: comment the keyword "ANIMATION" on the reel and the prompt arrives by Instagram DM** (an auto-DM flow). Not done. The visible comments are just people typing "Animation"; no public link, Notion or doc found in comments, captions or bio. Every one of his 12 latest reels uses the same gate with a different word (GUIDE for "Claude Made This Clay Animation in One Chat", EFFECTS for "24 video effects, 1 clip, 0 editing apps", PLAN, STACK, CHAT, CLONE, GTA, TV, AGENT, YOUTUBE). |
| Could not open | The DM content (by design). |

Possibly related (claimed, unverified): a blog https://bthasystem.io/en/blog/61 (Nov 10) says "I started from a screenshot I saw on Instagram, listing 10 trendy animation styles"; it does not name the account. A tool vendor page https://ootto.ai/blog/claude-animation-styles-prompts says "You commented ANIMATE, so here is every style from the reel" — that is Ootto's own reel and product (credited "The Ootto Team"), not tonistelk's; its 18 prompts are public on the page but tied to their paid connector.

### @8bit_sciences — no prompts shared

- "8bitScience", 335K followers, bio "animation about how it works", bio link ko-fi.com/8bitsciences (a tip page). Verified at https://www.instagram.com/8bit_sciences/.
- Posts are pixel-art "How X works" medical/science shorts, e.g. "How Heads Bump Work #animation #science #medical #8bit #headbump" (https://www.instagram.com/8bit_sciences/reel/DgO0hPZyRHC/, Nov 26, 540.9K likes) and "How Fracture work…" (https://www.instagram.com/8bit_sciences/reel/DgakBj6SrJj/, Dec 1). Captions are hashtags only; no prompt, no "comment for", no mention of Claude.
- Ko-fi page returned HTTP 403 (bot check), so I could not read it. TikTok @8bitsciences: did not render. No GitHub.
- **No evidence that this account uses Claude or code at all**; I only know the look.

### @animationmenu — no prompts shared

- "Animation Menu", 11.9K followers, bio "Slow spin, soft lighting, perfect plating ✨🍽️ Our 3D animated menu is here. Pick your favorite in the comments", **no bio link**. Verified at https://www.instagram.com/animationmenu/.
- Posts are animated story/fact reels: "Knight Templar Vs Samurai" and "Knight Templar Vs Janissaries" (Dec 1), "What if Elon Musk took the Ai Race to Space?" (https://www.instagram.com/animationmenu/reel/DfpxqUHDDAw/, Nov 12, 170.3K likes). Captions: titles + hashtags only. No prompt, no Claude mention, no link.

### @belltakesocial — no prompts; its format was studied by a GitHub repo

- "Belltake", 46.5K followers, bio "Every take, on a curve" / "Join the waitlist", link belltake.com. Verified at https://instagram.com/belltakesocial.
- belltake.com is a social-network startup ("A social network where you can see who liked what: by intelligence, age, gender, country…") with an email waitlist (not joined). No mention of Claude, prompts or how the videos are made.
- Reels are sourced news/satire explainers; the caption lists sources, e.g. https://www.instagram.com/belltakesocial/reel/DfxJR7IBY3-/ "Who wrote the word, and who wanted it printed?" with "Sources: The New York Times (29 Oct; 6, 8, 11, 13 Nov 2026…), …".
- **Link to GitHub:** Safiullah-Rahu/claude-video-skills' skill `explainer-paper-trail` names belltake's reel `De7LQ5tPx85` ("So you want money from war?") as its style source (verified: https://raw.githubusercontent.com/Safiullah-Rahu/claude-video-skills/HEAD/skills/explainer-paper-trail/references/sources.md). That is a format study by a third party (measured cuts/min, palette, 88 BPM, 185 WPM), not belltake's own prompt.

### @evolving.ai — the "Opus 5.6" carousel not found

- "Evolving AI", 4.9M followers, bio "👉 The No.1 AI community on Instagram / 🔥 You'll wish you'd paid more attention to this page in 12 months time / 👇 Join …". Bio link avely.me/evolvingai (+1 more not shown) and Threads @evolving.ai. Verified at https://www.instagram.com/evolving.ai/?hl=en.
- avely.me/evolvingai (read from its raw page data): "Join +100,000 newsletter readers 🧠" → https://newsletter.evolvingai.io/subscribe (email sign-up, not done), plus Instagram, LinkedIn, Threads.
- **The 26 Nov 2026 "Opus 5.6" demo carousel: not found.** The public profile shows only the latest 12 posts (Nov 27 to Dec 1); older posts need login. Public mirrors (imginn, picuki→tikvib, pixwox→pixnoy, dumpor) were 403 / bot-checked. Their newsletter posts of Nov 24–Dec 1 (titles listed at https://newsletter.evolvingai.io/) and the Nov 26 issue (https://newsletter.evolvingai.io/p/anthropic-openai-and-meta-clash-over-human-free-will) do not mention Opus 5.6, anime films or code-made animation. Threads showed nothing after Nov 20 without login.
- Context (verified via web search, third-party sources only): there is no Anthropic release called "Opus 5.6"; a kie.ai article calls it a community label for an observed Opus 5.5 routing change (https://kie.ai/blog/what-is-claude-opus-5-6). An aggregator page likely re-posts X demos; the most-shared X demos of code-made films are in section 3.

---

## 2. Creator ↔ GitHub repo mapping (all READMEs read 2026-12-01 via raw.githubusercontent.com; metadata via `gh api`)

| Repo | Owner / socials (verified) | Matches a target creator? | Licence (verified) | Contains a creator's prompt verbatim? |
|---|---|---|---|---|
| artemnovitckii/claude-animation-skills (1,620★, created 1 Nov 2026) | Artem Novitckii, Auckland; Instagram **@artem.novitckii**, TikTok @artemnovitckii, YouTube @artem.novitckii, Skool, site novitckii.com, agency moshn.co | No (none of the six). Its own reels: "From the reel: here are all 5, the prompt for each one" at https://novitckii.com/resources/animation-styles/ | **MIT** (LICENSE file; GitHub shows NOASSERTION because the file adds a line that fonts are SIL OFL) | His "prompts" are just slash commands, e.g. `/low-poly The dog who waited at the station for 10 years`, `/minecraft Build a tiny cottage block by block`, `/kurzgesagt Do all the planets fit between Earth and the Moon?`, `/dan-koe One choice, then the next`, `/zach-3d-films Could ancient armour stop an arrow?`. The novitckii.com page has a soft email box ("Unlock the install line, all 5 skills and their prompts… Free, one email a week") but the same content is public on GitHub. |
| Neelshah1810/Claude-Video-Skills (30★) | Neel Shah; no socials in profile or README | No | **MIT** | No creator prompts; 11 motion-graphics skills with "--creativity/--typography/--animation/--motion" dials and a scored "director's review" ("That review is how the films avoid looking AI-generated"). |
| MoneyMasteryHub/free-claude-video-skills (92★) | Org; YouTube "Money Mastery Hub", Telegram t.me/MoneyMasteryhubYT, Gumroad (Clipper Pro) | No | **No licence file.** README "Use": "free for making your own videos, including monetised ones. Please don't sell or re-upload the skills themselves" → **not reusable** in our skill. | No. Skills ship as zips (history, finance doc, space, etc.). |
| Imaginative-Prompting/claude-video-skills (11★) | YouTube channel "Imaginative Prompting" (music videos rendered in code: Remotion + three.js, songs in Suno) | No | **MIT** | Not a prompt; skills distilled "after my videos from the way I prompt": shot-design, animation-principles, song-timing, blocking-first, look-and-light, rendering, render-checks, directing-sessions, review-page. README: "the most important thing is your vision for the shots, rather than just taking some skill or prompt". |
| Safiullah-Rahu/claude-video-skills (2★, 61 skills) | Safiullah Rahu; "the skills behind the reels on **@whitelightai** (Instagram)"; X @safiullah_rahu | **Cites @belltakesocial** as the style source of `explainer-paper-trail` (see above). I fetched all 51 `references/sources.md` + 74 other reference files: no mention of tonistelk, visualizemy, 8bit_sciences, animationmenu or evolving.ai. | **MIT** for its own skill text and code; third-party items per THIRD_PARTY.md | No creator prompts; each skill is a measured format study ("analysed locally for reference only… nothing reused"). |
| social-media-skills/remotion-shorts-skill (28★) | Org, social-media-skills.com; posts via WoopSocial | No | **MIT**, but Remotion itself needs a company licence for companies of 4+ ("Rendering from scripts… counts as automation") | No. |
| CloudAI-X/threejs-skills (4,639★) | X **@cloudxdev** | No | **MIT** | No prompts; three.js r186 API reference skills with "Common Mistakes" lists (RGBELoader→HDRLoader, Clock→Timer, etc.). |

Also: visualizemy has **no GitHub**; its skills are zips on visualizemy.com (no licence file, site terms apply). `gh search repos` for tonistelk, 8bitsciences, belltake, "evolving ai claude": nothing related.

---

## 3. Social posts (X / Reddit / YouTube / blogs)

X posts were read through the public mirror api.fxtwitter.com (no login); text below is verbatim from it.

**Most shared code-made-film posts (no prompt in the post):**
- @kimmonismus, 23 Sep 2026, https://x.com/kimmonismus/status/2102844654169575547 — 2,741 likes, 209,574 views, 1,673 bookmarks: "This 3-minute film was made 100% in code by Claude in Claude Code: ~7,400 lines of React/TypeScript (Remotion), every image drawn in SVG and Canvas, an open-source TTS voice, and a score synthesized in Python. No stock footage. No image generators." No prompt.
- @WinterArc2125, 24 Sep 2026, https://x.com/WinterArc2125/status/2103116235009347650 (re-posted by @elonmusk) — 2,633 likes, 653,278 views: Napoleon/Austerlitz 5-minute film, "It wrote the engine, the soldiers, the score, the voice. The hills are the real battlefield from satellite data… 90 minutes to build. 4 hours to render. $40 (cloud agent credits). Code + prompt below." The prompt is in a reply I have not read yet (see section 4).
- @sai0xgen, 5 Nov 2026, https://x.com/sai0xgen/status/2118398623834878078 — 125 likes, 13,025 views: "79 second anime film using Claude Opus 5.5 … 100% code, ZERO image generation, ZERO video models. > 8 AI agents: 1 director + 7 departments working in parallel > pure Three.js > 18 shots and 1,896 code-rendered frames > original synthesized soundtrack > packed into a single HTML file that works offline". No prompt. (Re-shared by @sonuv_dev, https://x.com/sonuv_dev/status/2118494120607908048; YouMind lists that re-share as a "prompt", but its text is the hype post, not a prompt.)

**A full public prompt (verified):** @anstapnever, 8 Nov 2026, thread https://x.com/anstapnever/status/2119419733737132323 (76 likes, 8,944 views, 137 bookmarks; "full prompt in the PDF below") and the reply https://x.com/anstapnever/status/2119419739051294930 with the prompt text and "code for review: https://github.com/anstapnever/paper-plane" (repo not opened). Note it uses Blender + Python + numpy/OpenCV, not a browser canvas. Verbatim:

> Create a 2D anime short. It must look completely like real Japanese anime, as if it were taken directly from a finished theatrical anime film. This is traditional-looking, hand-drawn 2D anime, not a 3D animation, a moving illustration, or a stylized web graphic.
>
> Build everything with code: plan every move as keyed tracks in JS and bake them per frame, build the world in Blender from Python and render it in Eevee, then paint each frame in a second pass with numpy and OpenCV, and encode with ffmpeg. Deliver one 1920x1080, 24 fps MP4, 71.5 seconds, 15 shots, no voice and no text. Animate characters on twos and effects on threes; the camera and the plane move on every frame. Use any tools, libraries, references, guides, literally anything, as long as the final result looks 100% like hand-drawn 2D anime.
>
> WORLD
> A summer meadow at sunset, real scale in centimetres: grass taller than the hero, a pebble, flowers, stalks, a dragonfly, a dew web, a mound with a steep edge over a lower meadow. Painted cloud towers with golden rims. The sun sets from 9 to 0.5 degrees and the hill shadow climbs.
>
> CHARACTERS
> The hero is the Claude mascot: a tiny terracotta cube (#D97757) about 1.9 cm tall, with a big readable face. The prop is a paper plane folded from a notebook corner, 4.2 cm long, grid paper, a crayon sun drawn on the right wing. A dragonfly flies with them.
>
> STORY
> The hero stands on a pebble, arms out, jumps for a seed, flaps and flops face first into the grass. The plane crashes beside it in a burst of pollen. It climbs into the fold and a gust lifts them over the meadow. It steers round stalks, waves at a dragonfly and does not see the dew web. The wet wing droops and they spiral into the shadow of the hill. The hero tows the plane up the hill by a web thread, racing the band of light, dries the wing in the last sun and runs it off the cliff edge. The plane drops out of frame. Silence. Then the evening updraft lifts it into the sunset. The hero stands on the nose, arms out, and sneezes from the pollen.
>
> LIGHT
> The sun is in frame and behind the hero most of the time: backlight, rays through the grass, a warm rim, bloom, lens flare and bokeh. Gouache brushwork on the background, ink lines on the hero, paper texture and fine grain over everything. Light only changes with a cause you can see: the hill shadow, the sunset.
>
> SOUND
> A fully synthesized score, no samples and no voice, built on one flight theme in D major: a hopeful plucked motif when it tries to fly, a comic flop, the whoosh and the pollen burst, the theme on strings, glass and electric piano in flight, the dragonfly's buzz, a glassy shimmer and splash at the web, a minor fall in the spiral, a dark pad in the shade, a stubborn ostinato up the hill, silence at the empty edge, and the theme in full as it rises into the sunset. A sneeze and a laugh at the end.
>
> CHECKS
> Before the final render a script tests every frame: the hero, the plane and the camera never go through the ground, a stalk, the pebble or each other. Zero hits before rendering.

No licence stated on the post (an X post: quote with attribution, do not copy wholesale).

**Reddit (claimed: search snippets only; reddit.com, its API and mirrors all refused automated reads):**
- r/ClaudeAI "How are people making those insane graphic motions video that I keep seeing on instagram using claude ?" https://www.reddit.com/r/ClaudeAI/comments/1xdwfec/ — snippet fragments: "Build a Claude Motion composition: 3840x2160, 60 fps, 1200 frames (20 seconds), opaque, silent…" and "THE STYLE Silhouette animation in the tradition of the 1920s cut-paper pioneers and shadow theater…" (fragments, not full prompts).
- r/ClaudeCode "How are these viral low-poly 3D animation Reels made? Is it claude mcp?" https://www.reddit.com/r/ClaudeCode/comments/1xf0rqd/ ; r/generativeAI "How are these 3D low poly types of AI videos being made?" https://www.reddit.com/r/generativeAI/comments/1xkjlon/ ; r/ThinkingDeeplyAI "The Complete Guide to Claude Motion… plus 5 prompts" https://www.reddit.com/r/ThinkingDeeplyAI/comments/1x9o7ih/ — titles only seen.

**YouTube low-poly tutorials (claimed: search result titles/snippets, pages not opened):** "I Built a LOW-POLY 3D Video MACHINE with Claude (Full Tutorial)" https://www.youtube.com/watch?v=hXmn57Xn9uc ; "How to Make Low Poly Shorts Using Claude (Full Workflow)" https://www.youtube.com/watch?v=lBh7dN2ts88 ; "How to Make Low Poly Animated Shorts Using Claude (+Skill)" https://www.youtube.com/watch?v=h2sF53-WaWI ; "How I Created VIRAL Low Poly Animations With Claude Fable 5.2 (FREE SKILL)" https://www.youtube.com/watch?v=Cf8-N374QlE ; "How I Make Low Poly Shorts Using Free Claude In 5 Minute (Without Blender)" https://www.youtube.com/watch?v=WOJoQwyjzQE ("PS1-style 3D, blocky characters, yellow captions"). Several carry affiliate links (Higgsfield).

**Prompt-collection blogs/repos seen in search (claimed, not read):** shwetacreates.substack.com "46 AI Animation Styles" (5 s, 1080x1920, 30 fps prompts); chiefcontentmarketer.com/claude-animation-styles ("20 Claude Animation Styles to Steal"); revid.ai/claude-motion-graphics (8 style prompts); creatoros.ca/blog/motion-style-atlas (74 styles); futurepedia.io/resources/ai-style-atlas (86); promptslove.com "I Made Viral Instagram Animations With One Claude Skill"; github.com/HiAPIAI/awesome-opus-5-5-video-styles ("425 Claude Opus 5.5 video prompts sorted into 12 visual styles"); github.com/deenukhan/animation-styles (39 styles in Remotion); github.com/zhuyansen/awesome-claude-video-skills (180 repos, security-graded); postiz.com/blog/claude-animation-faceless-videos (names @ashutoshwithclaude, a low-poly character page, 41.7K followers).

---

## 4. Looked for and could not find

- tonistelk's "ANIMATION" prompts: only via comment → DM; no public copy anywhere I could find.
- evolving.ai's 26 Nov "Opus 5.6" carousel: older than the 12 posts Instagram shows without login; mirrors blocked; not in their newsletter or Threads.
- Any prompt from @8bit_sciences, @animationmenu or @belltakesocial: none shared; no sign they use Claude.
- 8bit_sciences' Ko-fi page (403 bot check); TikTok profiles (need JS).
- Reddit thread bodies (all routes blocked); YouTube video descriptions (not opened yet).
- WinterArc2125's "Code + prompt below" reply: the public mirror returns only the main post, and a web search found no copy of the prompt or a repo (checked 2026-12-02).
- Leads seen in that search but not opened (claimed only): github.com/lemomo-ai/lemo-opuscar ("43 film styles, each with a short film made entirely in code"); explainx.ai "mg-styles-15… fifteen motion films, code, prompts, MIT"; youmind.com/video-prompts (many Opus 5.5 video prompts, each crediting an X post).
- A GitHub repo by any of the six target creators: none.
