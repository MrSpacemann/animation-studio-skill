# C. Outcome survey: code-made animation videos that got real engagement (Sep–Dec 2026)

Research agent C · read 1–2 Dec 2026 · feeds one decision: which visual styles and formats the skill must be able to make, and which reference films to measure against.

## 0. How to read the numbers

- **Every number is copied as shown, with where and when it was read.** Instagram shows likes and comments to logged-out readers, never views; YouTube shows views and likes; X views come from the public fxtwitter API (read 1–2 Dec, with 1 s between calls); creators' own view counts are labelled **creator's claim**.
- **Platforms are different yardsticks and must not be compared with each other.** An X view is an impression in an AI-enthusiast feed during a model-launch week; an Instagram API view or a YouTube Shorts view is a general-audience play. Comparisons below are made only inside one list or one platform.
- **"Code-made"** means the creator (or a tool page they published) says it was made with code or an agent. Where nobody says how a film was made, it says **tool not stated**.
- Three helper researchers covered X/GitHub/HN (A), Instagram/TikTok/YouTube (B) and Reddit/prompt pages (C). All three hit a usage limit and were resumed. Their findings are merged in §2 and marked (A), (B) or (C) where only they read the source. I re-read the numbers the conclusions rest on (marked ✓). Instagram's view counts are hidden to logged-out readers, so for Instagram the comparable number is likes.

## 1. The owner's seven references: what each is and how it was made

Numbers for the six Instagram posts come from the post metadata saved in `reference/instagram/*.info.json` (likes and comment totals as Instagram served them; files saved 1 Dec 2026 23:42 local time); Instagram shows no view count to logged-out readers. "Seen" lines come from a 16-frame contact sheet of each saved file.

### 1.1 @belltakesocial — "Radar misses them. A phone on a pole hears them." (Ukraine drone detection)
- https://www.instagram.com/p/DfhNx3Lh0GP/ · 9 Nov 2026 · 84 s · 12,903 likes · 109 comments.
- Same film on YouTube: https://www.youtube.com/shorts/sCnejD9lVRo ("How drones are detected with mobile phones", 9 Nov 2026, 725 views, 25 likes, read 2 Dec). Channel @belltake.social: 223 subscribers. TikTok @belltake.social: 20.9K followers, 324.3K likes total (search-result snippet, not opened).
- Seen: a dark editorial "news explainer". Near-black ground, thin white line maps and terrain, one red-orange accent, serif captions low-centre with the key word in red ("It's **night**,", "Ukraine has about **14,000** of them."), boxed year tags (2022/2024/2025/2026), typewriter label cards ("ABOUT 14,000 SENSORS", "GEN. JAMES HECKER"), one illustrated top-down scene of hands wiring a box, a Black Sea map with red drone tracks, silhouettes in a control room. Ends on its title line: "It started with a phone on a pole." Caption lists seven dated sources.
- Who: Belltake is a pre-launch social network (belltake.com, "Every take, on a curve"); the explainers are its marketing. Its other Shorts: "The German Tank Problem" (4,570 views), "Cats that fall from higher up get hurt less" (3.6K), "Is flying really safer than driving?" (2.7K).
- How made: not stated anywhere I could read (captions, YouTube descriptions, belltake.com). One third party says so: Hunter Hemara's YouTube video "Hollywood Is Cooked" (23 Oct 2026, 85 views) says "@belltakesocial animates everything with Opus". Unverified.
- Prompt: none public.

### 1.2 @animationmenu — "What if Elon Musk took the AI Race to Space?"
- https://www.instagram.com/p/DfpxqUHDDAw/ · 12 Nov 2026 · 170 s · 170,242 likes · 711 comments. Account: 11.9K followers, bio about a "3D animated menu".
- **Probably a re-upload.** The same title at the same length (170 s) was posted six days earlier on YouTube by **Afterhour Theory**: https://www.youtube.com/shorts/znWzWYHoLOg (6 Nov 2026, 4,116,597 views, 147,092 likes, read 2 Dec). Its thumbnail shows the same launch tower, pink sky, character and caption font as the Instagram frames. Channel @afterhourtheories: 29.1K subscribers; other Shorts in the same 3D look: "Jensen Huang's Affair Rocks NVIDIA" 2.3M, "How Facebook will win the AI race?" 1.2M, "How a Russian Hacker Beat Casinos With a Phone" 1M, "Codex Gigas" 832K, "Dario Amodei: Why Claude's Creator Fears AI" 696K, "How Google will win the AI race?" 675K.
- Seen: simple toon-lit 3D (flat colours, soft light, vignette), a caricature with a big round white head and a tiny body, sets that change every sentence (stadium track, server hall, fab, rocket tower, satellites, a Moon ringed with solar panels, a "MASTER PLAN" board). Second-person narration ("you co-founded", "you hit the wall", "Now you need"), one or two words of caption at a time in the centre.
- How made: not stated by Afterhour Theory or @animationmenu. The look matches what creators now call the "Zack D. Films style" / "3D cartoon what-if explainer", which several Claude Code skills imitate (artemnovitckii/claude-animation-skills `/zach-d-films`, Lugh Xtudio, Minute Zero).
- Prompt: none public.

### 1.3 @8bit_sciences — "How Muscle Work"
- https://www.instagram.com/p/DgM1tGJS1zX/ · 26 Nov 2026 · 28 s · 275,786 likes · 190 comments. Account "8bitScience": 335K followers, follows 6, bio "animation about how it works", link https://ko-fi.com/8bitsciences (403 to my reader). Posts 2–3 a day (12 visible posts 24 Nov–1 Dec).
- Seen: pixel art with a medical-game interface. An arm curls a dumbbell → x-ray overlay labels "BICEPS" → dive into red striped muscle fibres → "MICRO TEAR" labels → white cells swarm in → "SATELLITE CELL" → a fast-forward counter steps "▶▶ DAY 0 … DAY 6 … WEEK 2" → sarcomere view with yellow filaments → "THICKER FIBER" → back to a bigger arm. Tiny monospace labels; no voice-over captions visible in the frames.
- How made: nothing public found (no site, no tool named, no other platform found by search). Whether it is code-made is unknown.
- Prompt: none public. Comments push back on the science ("Micro tears is crazy", "Day 1 of spreading misinformation").

### 1.4 @visualizemy_ — "How to make low poly videos with Claude, no Blender"
- https://www.instagram.com/p/DgLKy4hTAGZ/ · 25 Nov 2026 · 43 s · 7,832 likes · 160 comments. Watermark "made with visualizemy.com". TikTok: @visualizemy_hq; YouTube: @visualizemy. A Portuguese copy of the same six-line format (a capybara) exists: https://www.youtube.com/shorts/NWGaHrcf8b8.
- Seen: a PS1-style raccoon in a yellow suit in a backyard; the film is itself the tutorial: each of the six prompt lines appears as a typed line at the top ("1/6 low poly: 300 triangles, flat shading" …) while the raccoon changes to match, with one big word of caption in the centre; ends on "full prompt free, link in bio".
- How made (public, the creator's own page): Claude writing one three.js HTML file, `drawFrame(t)` with seeded randomness, exported frame by frame to MP4 with FFmpeg by their skill; voice "Drew" from ElevenLabs; "Expect a few rounds". Full prompt (first prompt + six lines) quoted in Appendix A1. Page: https://visualizemy.com/videos/low-poly (25 Nov). Free downloads: the 298-triangle raccoon HTML and a "low-poly-explainer" skill. Paid: "Studio Kit, 38 modules", $9.99 launch price on Gumroad.
- The same site has a 32-style guide with one prompt template and a paragraph per style (Appendix A2): https://visualizemy.com/guides/animation-styles (8 Nov).
- A commenter on the post: "This explains the wave of 3d low poly videos with wikipedia level material." Another: "threejs in the browser and people in the comments still think it's ai video".

### 1.5 @tonistelk — "10 Claude Animation Styles (To Go Viral)"
- https://www.instagram.com/p/DfenRsSIOqZ/ · 8 Nov 2026 · 16 s · 49,362 likes · 24,335 comments. Account: 20.2K followers; bio "I make viral AI videos 🎬 Comment for the prompt 🔥"; link in bio is an affiliate link to an AI image app (app.gavana.ai).
- Seen: black starfield, title "10 Claude ✳ Animation styles (To Go Viral)", a numbered list on the left, a phone-shaped card on the right playing the same scene (an office worker walking with a stack of papers) in each style for ~1.2 s: Pixel Art, ChalkBoard Style, Glow Sketch, PS2 Style, Comic Art, Flat Vector, Minimal Line, CGI Motion, Lego Style, Explainer 3D; then a grid of clips and "Comment 'Animation' for the Prompts".
- How made: the prompt is sent by DM to commenters (the 24K comments are mostly the keyword "ANIMATION"); not public.
- Close public equivalents: (a) nexcode.codes, 5 Nov 2026 (three days earlier), the same ten styles in the same order with a prompt per style: https://nexcode.codes/en/blog/claude-animation-styles-prompts/ ; (b) @czaar.dev's gist, 10 Nov 2026, same office-worker scene, a different ten styles and the exact compilation layout prompt (quoted in full, Appendix A3): https://gist.github.com/czaarDev/c16ef250dca60c195b925acbb7f37acd . The "N Claude animation styles" compilation is itself a November format (also @jesseeisenbart's 20-style TikTok, visualizemy's 19+13, a YouTube Short listing the same ten: https://www.youtube.com/shorts/FLxZob8EGAI).

### 1.6 @evolving.ai — "first results from Opus 5.6" carousel (19 clips)
- https://www.instagram.com/p/DgNjlQiAI29/ · 26 Nov 2026 · 17,080 likes · 276 comments. A news-page compilation; its caption credits X posts by chetaslua, N1njaCodex, fluxxrider, Mr_Salio, notjazii, LeeLinAI123, shneural, RezAIT00.
- The originals (X, read 1–2 Dec via the public fxtwitter API; all 34 in the scratchpad data, top ones in §3): chetaslua's anime short with a code-made song (24 Nov, 114 s, 689,834 views, 4,600 likes, 2,467 bookmarks), his pelican festival film (24 Nov, 82 s, three.js, 516,895 views), his fox film "The Last Page" (24 Nov, 62 s, 387,595 views), fluxxrider's self-rewriting model film (25 Nov, 124 s, 316,060 views), RezAIT00's film with its own WebGPU renderer (26 Nov, 55 s, 251,188 views), LeeLinAI123's "The Last Star" (25 Nov, 60 s, Python, 125,644 views).
- How made: "The Last Page" publishes everything: repo https://github.com/ChetasLua/the-last-page (90 stars, 19 forks, 24 Nov): 65 s, 2048×1152, 24 fps, 1,560 frames, painted and scored in pure Python (numpy, OpenCV, pycairo, numba; a gouache brush engine, cel inking, a pinhole camera, 35 mm finish), no image models, no image files. Its PROMPT.md (Appendix A4) is a full shot list (nine shots with timings), an "anime quality standard", a sound brief and an "IT MUST NOT LOOK LIKE" list, followed by a five-stage pure-Python painting pipeline. anstapnever says his 78 s three.js anime fight used "six agent teams working in parallel".
- Caveat: Anthropic has not announced "Opus 5.6" (several outlets, 28 Nov); these are users' claims about which model answered.

### 1.7 The age-gated post — https://www.instagram.com/p/Dfifv_OsUaL/
- **Creator: @speedy_devv** (Hugues Bouiss; verified; 273K followers on 1 Dec; bio "I edit all my videos using my own tool", link getkeyframes.com/products/full-visual). Read from Instagram's logged-out page: "Never miss a post from speedy_devv" above "This content is age-restricted … Log in to continue."
- **Posted 9 Nov 2026, 23:19 UTC** (decoded from the post code: the code is the media id in base64, and (id >> 23) + Instagram's epoch gives the upload time; the same decoding gives the other six posts' published times to within 3 minutes).
- **Subject: not visible without logging in.** It is not in any of his guides or Medium posts, which list reels only up to late October.
- What his reels are (his own write-ups, numbers are his Instagram API reads): since 28 Sep, "no presenter. A voice explains one thing, a caption follows it word by word, and everything under it is drawn and animated: the real interface, the real object, the real numbers. No cuts." Claude Code writes every scene, Remotion renders, ElevenLabs/OpenAI/Fish voice. Touchscreen reel (11 Oct, 84 s): 13,494,983 views, 185,776 shares, 30.5 s average watch (his API read 8 Nov); public page on 2 Dec: 674.5K likes, 2.2K comments. Keyboard reel (12 Oct, 78 s): 10,088,490 views; public page: 489.1K likes, 10.5K comments. Cloudflare Workers reel four days later: 244 views. Median of 30 posts 28 Sep–21 Oct: 69,913 views (37 earlier posts: 3,075).

## 2. What people post now, grouped by what a viewer sees

Order: groups with the largest general-audience numbers first. Inside each group, the best 2–6 examples. "IG" numbers are likes / comments as Instagram shows them; "YT" and "X" numbers are views / likes. Read dates: 1–2 Dec 2026 unless stated. Who read it: me unless marked (A) = X helper, (B) = Instagram/TikTok/YouTube helper, (C) = Reddit/prompt helper; every number a conclusion rests on was re-read by me (marked ✓).

### 2.1 Drawn "how it works" explainer: voice, word-synced caption, the real object redrawn (vertical)
- **@speedy_devv touchscreen** https://www.instagram.com/reel/DeW3kuNM2v5/ · 11 Oct · 84 s · IG 674.5K / 2.2K ✓ · creator's claim 13,494,983 views, 185,776 shares, 30.5 s average watch. **Keyboard** https://www.instagram.com/reel/DeZ-ddqMWFE/ · 12 Oct · 78 s · IG 489.1K / 10.5K ✓ · claim 10,088,490 views.
- **@statbolthq Harry Kane** (made with speedy_devv's kit) https://www.instagram.com/reel/De_p0sPOYlH/ · 27 Oct · IG 236.2K / 811 ✓ · claim 2,807,230 views by 29 Oct. Account has 14.7K followers (B): the format carried a small page.
- **@scroll.engineer** (B) AirTags https://www.instagram.com/reel/DeNQC7HSlkk/ · 7 Oct · IG 236K / 878; Google Maps traffic 206K; Mercedes headlights 176K. Postiz calls it one of two original pages of the format. Tool not stated.
- **@IterIntellectus** "a video on western civilization" https://x.com/IterIntellectus/status/2103212539895017864 · 24 Sep · 136 s · X 15,281,902 views, 61,173 likes, 33,308 bookmarks ✓. 2,500 years "told in line drawings and on-screen words, cut to the beat", "one shot", music by Claude (A). Landscape, no voice.
- Smaller, same family: @khalidxah https://www.instagram.com/reel/De4coZIFove/ (24 Oct, IG 18K, claim 228,813 views); @addyosmani "how browsers work" https://x.com/addyosmani/status/2103009037164110327 (220,802 X views) (A); @finnardley lecture reel, cream paper, presenter cartoon, word darkens as spoken, HyperFrames + Kokoro TTS https://x.com/finnardley/status/2116010421740007894 (66,470) (A, prompt in Appendix B).
- **What works:** frame 0 is the object itself with a one-line question whose obvious answer is wrong ("Your phone screen reacts to the lightest brush of your finger and ignores a pen pressed as hard as you can"); one idea per beat; each drawing enters on the word that names it; caption word by word with the spoken word boxed; dark ground; no cuts; 78–107 s. Voice: ElevenLabs/OpenAI/Fish. Sources linked per fact.
- **Tool:** Claude Code (or Codex) + Remotion + TTS with word timestamps (speedy_devv, stated). Workflow public in his Medium posts (§1.7); the kit itself is paid ($99).

### 2.2 3D "zoom inside" science and tech explainer (camera dives into the object)
- **@anxuanng** Zeno's paradox "why your fingers never really touch" https://x.com/anxuanng/status/2120088745139638375 · 10 Nov · 43.5 s · X 24,251,335 views ✓, 9,919 likes. "built with Fable 5.2 in Claude Code", real keratin structure from the Protein Data Bank, true sizes on a ruler (A).
- **@RyanSael** lens lab (camera focus) https://x.com/RyanSael/status/2102591147927654847 · 23 Sep · 32 s · X 3,590,807 ✓ · "1 hour 26 minutes in one shot, $25.66".
- **@enes_code** "How the Tesla Roadster can fly" https://x.com/enes_code/status/2110941423680061472 · 16 Oct · 38.6 s · X 2,540,924 (A) · three.js + FFmpeg, ElevenLabs voice, Sketchfab models (not pure code).
- **@konstantinsaifo** Raptor 3 engine you can cut open https://x.com/konstantinsaifo/status/2104094723887501736 · 27 Sep · X 1,188,815 ✓.
- **@charles.zhengg** (B) 530K followers, 3D explainers with the creator on camera for a few seconds: https://www.instagram.com/reel/DfiQlwOP9CX/ (9 Nov, IG 129K / 1,268). Bio names @try.montage ("a complete video production studio for your agents", launched 23 Nov).
- Also: speedy_devv's timed 3D build (Coca-Cola bottles, 55 s, 2 h 25 min, 167.8M tokens, $157.92 at list price, his claim); @lucian__03 Blackwell GPU dive to one atom (339,246) (A).
- **What works:** a scale journey (finger → skin → atoms; room → chip → transistor) with true numbers on screen; one continuous camera; short (30–45 s on X).

### 2.3 3D cartoon "what if" / biography / "how X becomes Y" (the Zack D. Films formula, vertical)
- **Afterhour Theory** "What If Elon Musk Took the AI Race to Space?" https://www.youtube.com/shorts/znWzWYHoLOg · 6 Nov · 170 s · YT 4,116,597 / 147,092 ✓ (the owner's @animationmenu post is a re-upload of it, §1.2). Same channel: 2.3M, 1.2M, 1M, 832K, 696K Shorts.
- **You Built It** "How a Strip of Dirt Becomes a Road" https://youtube.com/shorts/KYo7Vj6dT-8 · 14 Oct · 67 s · YT 5,653,341 / 102,964 ✓. Semi-real 3D, a soil block cut open like a cake, one caption word at a time over a fast calm narrator (Theo Ardley's description, via B). Theo claims 58.6M TikTok views on 48 posts since 11 Oct. Tool not stated; Theo rebuilds the look in Blender.
- **@dude_fact** "How A Hole in your yard can become a nuclear bunker" https://www.instagram.com/reel/De1wQ4IItgL/ · 23 Oct · IG 2M / 8,804 (B).
- **Minute Zero** "What If You Sped Up and Couldn't Stop?" https://youtube.com/watch?v=gpLC_ELulyg · 12 Oct · 9:00 · YT 2,507,780 (B), speed readout in the corner, "the numbers are real".
- Archetype (not code, studio-made per Postiz): @zackdfilms, 29.9M subscribers; one visible Short 17M (B).
- Japanese wave of low-poly "what if X vanished for 5 s" reels: @basuragnews (note.com claims 8 reels over 1M; numbers not verified) (B).
- **What works:** second-person narration ("you co-founded… you hit the wall"), a famous person or an everyday object, one caption word at a time centre-screen, a new set every sentence, 60–170 s Shorts or 7–9 min YouTube.
- **Tool:** not stated by the big channels. Copies sold or given as Claude Code skills: artemnovitckii/claude-animation-skills `/zach-d-films` (1,644★, created 1 Nov), Lugh Xtudio, Mr omi's free skill mromidev/claude-animated-shorts (5,912★; tutorial 1,555,459 YT views) (B).

### 2.4 2D stick-figure hero (often in 3D rooms), "what if" and survival stories
- **Ifverse** "What If Your Reaction Time Was 10x Faster?" https://youtube.com/watch?v=MroF1XmHOZw · 7 Oct · 7:13 · YT 4,773,572 / 55,684 ✓. "one stick-figure hero, dusk-lit rooms, fast cuts and a narrator talking straight to you" (FreshStack, via B). Tool not stated.
- Survival series with a rule card and an on-screen clock: @itsquarkboi, @drawn.tosurvive (Theo claims 1.7M each; unverified) (B).
- Free skill: kelano86/what-if-animation (SVG + Remotion, ElevenLabs; 436 stars) (A).
- **What works:** one recurring character, a high-concept premise, part 1/2/3 sequels.

### 2.5 Minimal faceless stick figures with two labels, no voice (life-lesson loops)
- **@neuronvisuals** (958K followers) https://www.instagram.com/reel/DeSZWn3RYFG/ · 9 Oct · IG 1.8M / 6.9K ✓ (B read 2M the same night). Also 12 Oct and 8 Oct reels at 1M likes each (B). Postiz claims 265M views on 42 reels, top 98.7M.
- **Seen (Postiz):** pure black ground, two smooth white faceless figures with a soft glow and floor reflection, two labels in spaced capitals (PERFECTIONIST / ACTION TAKER), 8–16 s, no voice, a trending sound, the winner turns yellow and raises both arms in the last two seconds.
- **Tool:** Postiz says a Python/PIL renderer Claude wrote, 30 scenes from JSON in ~13 min (unverified). Funnel: "Comment 'Animate'" → paid course.

### 2.6 8-bit / pixel-art explainer (science and engineering)
- **@8bitengineering** (259K followers) Wankel rotary https://www.instagram.com/reel/DfXWSw-B7du/ · 5 Nov ✓ · IG 892.6K / 4.6K ✓; the same film on YouTube https://youtube.com/shorts/IP7Ks7PzOvk 3.1M views (B). Sells playable engine mini-games. Tool not stated.
- **@8bit_sciences** "How Muscle Work" (owner's reference, §1.3) · 26 Nov · IG 275,786 / 190.
- **@science_in_8bit** (102K) knuckle crack https://www.instagram.com/reel/DfIqOKUCneZ/ · 30 Oct · IG 211K / 777 (B). Sells "The Animated Shorts Studio" that "runs on your own Claude plan" with six agent roles (Director, Fact-checker, Artist, Composer, Editor, QA Inspector). Captions carry 🎧: sound-led.
- On X: @DotCSV neural network training in pixel art https://x.com/DotCSV/status/2102737776219168939 (579,463) (A); @majidmanzarpour pixel wizard (463,903, 11 s, prompt in Appendix B) ✓.
- **What works:** a body or machine process shown as a game (fast-forward day counters, labels like a game HUD), 20–60 s, 2–3 posts a day, chiptune or sound effects first.

### 2.7 Hand-drawn, cel and painterly shorts (anime, old cartoon, storybook)
- **@treyscalez** old hand-inked cartoon cel look https://x.com/treyscalez/status/2126041304421323256 · 26 Nov · 102 s · **vertical** · X 1,836,223 views, 22,819 likes, 17,694 bookmarks ✓. Python → SVG → Pillow/numpy → ffmpeg; full prompt in the post (Appendix B), "focused on low end pcs".
- **@other__reality** "I'm Upping My P(doom)" music video, p5 brush strokes https://x.com/other__reality/status/2102514581684052169 · 22 Sep · 157 s · X 2,969,473 (A). Seven Opus subagents wrote scenes in parallel; source github.com/JohnHeibel/PDoomVideo (3,033★) and starter kit ClaudeAnimationBase (3,388★).
- **@claudeai / @kevin_t_ngo** "A short story about a watermelon" https://x.com/claudeai/status/2102471866635919731 · 22 Sep · 29 s square · X 1,415,353 ✓. Kevin's own "What do you love?" story short: 677,649 (A).
- **@chetaslua** anime short with a code-made song, 689,834; "The Last Page" fox film, 387,595 (repo + full prompt, Appendix A4).
- Longer: @ziwenxu_ "first ever CLAUDE MADE ANIME", 25:43, 368,524 (A); @domenic anime opening, 583,550 (A).
- **What works:** a tiny emotional story with one character, music as the spine, a strict art-direction brief (line weight, cel shading, animating on twos) and a "must not look like" list.

### 2.8 Editorial news, map and data explainer
- **@milos_gis** Portland's buses on a random Tuesday https://x.com/milos_gis/status/2103751211040317580 · 26 Sep · 48 s · X 3,789,821 ✓, 20,443 likes (prompt public, list 2).
- **@MatoToushi** Tokyo's last trains on a map https://x.com/MatoToushi/status/2103643548163928183 · X 980,156 (A).
- **@WinterArc2125** Battle of Austerlitz on real terrain, 5:01 https://x.com/WinterArc2125/status/2103116235009347650 · X 653,278 (A) · "90 minutes to build. 4 hours to render. $40" · repo public, prompt in Appendix B.
- **@treyscalez** Vox-style engraved paper map collage https://x.com/treyscalez/status/2124805520263422440 · 23 Nov · X 468,198, 8,201 bookmarks (A) · prompt in Appendix B.
- **@belltakesocial** drone detection (owner's reference, §1.1) · IG 12,903 / 109.
- **What works:** real data or terrain, a clock or counter that steps through time, sources on screen, a muted base with one accent colour.

### 2.9 Flat vector "Kurzgesagt-style" explainer
- **@WaterrrMiao** 11:32 Kurzgesagt-style film, "Opus 5.5 + HyperFrames Studio, 100% code, ~2 hours, under $50" https://x.com/WaterrrMiao/status/2114585876160455057 · 26 Oct · X 356,826 (A).
- **@finnardley** "What if the Sun vanished?" WebGL Earth + astronaut mascot, narration timed to the word https://x.com/finnardley/status/2114305886420086817 · 25 Oct · X 267,707 (A) · prompt in Appendix B.
- Styles with this name appear in most published style lists (§5) and in artemnovitckii's `/kurzgesagt` skill.

### 2.10 PS1 / PS2 low-poly and blocky 3D characters
- **@visualizemy_** raccoon (owner's reference, §1.4) · IG 7,832 / 160; full prompt public (Appendix A1).
- **@ashutoshwithclaude** (53K) low-poly character asking Claude naive questions https://www.instagram.com/reel/Dfmp-V4hDF1/ · 11 Nov · IG 53K / 11K (comment-to-DM) (B).
- @agentpoly captcha robot https://www.instagram.com/reel/DegzinhSGtF/ · IG 306K (B) · bio "Made on @higgsfield.ai" (a video model, not code).
- "In This Town" blocky 3D story format: visualizemy publishes a code version (Appendix A2); the big TikTok versions look Roblox-made (B).
- No PS1 explainer with large numbers found; the look's numbers so far are small.

### 2.11 Motion-graphics showreels, UI motion and launch films
- **@rybinfx** "Web crawlers" https://x.com/rybinfx/status/2105700296760688790 · 1 Oct · 16.7 s square · X 3,305,335 ✓, 69,118 likes; remade by @whaleyxbt with 256 agents (520,794), repo whaleyxbt/claude-motion (1,093★) (A).
- **@HeyGen** launch video built in Claude Code with HyperFrames https://x.com/HeyGen/status/2044827454460871072 · 16 Apr · X 3,021,260 (A).
- **@stephanlivera** 15 s showreel https://x.com/stephanlivera/status/2103315922098470926 · 25 Sep · X 2,331,306 ✓ (the one-line prompt everyone copied, Appendix B).
- **@uxmiles** launch video from "3 prompts" (1,817,001); **@twoclipping** one shape through 12 UI states (1,199,741, 21,338 bookmarks, prompt Appendix B); @achxvi, @crvdesign0 15 s reels ~1.1M each (A).
- Anthropic's "Introducing Claude Dashboards and Claude Motion" https://youtube.com/watch?v=en0GuyhieQk · 8 Oct · YT 1,530,236 (B): "Claude writes each one as code, with no video model involved".
- **What works on X:** 15 s, landscape or square, music-locked, "made in one prompt" framing. In list 2 the product-UI look is common but rarely watched (§3).

### 2.12 Music videos and audio-reactive films
- @anabology "Claude Pop" 20,262,004 X views (uses AI images); @donaldjewkes illustrated landscape music video 4,079,230 ✓; **Degenerative Pixels "LGTM – Claude Opus 5.5 music video"** https://youtube.com/watch?v=3TNpOD6bov8 · 5 Oct · 5:05 · YT 2,663,251 / 52,340 ✓ (three.js + Suno song); @other__reality P(doom) 2,969,473; @deedydas 72-bar house track 1,211,699; @imjustnewatai symphony 890,880 / sonata 968,108.
- visualizemy's lyric-video looks (bokeh, molten glass, card army, sign painter) are public prompts (Appendix A2 has the 19 styles; the lyric ones are on the same page).

### 2.13 Cinematic 3D worlds, scenes and playable games (recorded)
- @mattshumer_ open-world city 3,852,454; @M__Houser fantasy world 2,704,574; @yohakutoink painting copied in code 2,687,591 (A); @ebbyamir Van Gogh riding through Starry Night 2,002,351; @claudeai 3D cell 1,467,867 (all X, §3).
- These are model showcases; landscape; the audience is watching the model.

### 2.14 Model side-by-side comparisons (X only)
- @vib3coded jelly orange slice, Fable 5.2 vs Opus 5.5, 1,207,894; @kinderlayer 875,356 and 848,886. 171 of the 672 hand-picked posts are comparisons. Not a format for the owner's audience; listed for completeness.

### 2.15 "N Claude animation styles" compilations
- @tonistelk (owner's reference, §1.5) IG 49,362 likes / 24,335 comments; @officialparijain "10 CLAUDE animation styles" (14 Nov, likes hidden) (B); @czaar.dev (pinned reels 12K–20K likes with 7.5K–13K comments) (B); @jesseeisenbart 20-style TikTok (numbers not visible); YouTube Shorts versions 500–3,136 views (B).
- **What works:** it is a lead magnet. Comments are the keyword for the prompt DM, which explains comments ≈ half of likes.

### 2.16 Generative, shader, retro, ASCII
- @LCSlates glass-and-gold mosaic, WebGL2, no libraries (132,894, prompt Appendix B); @alexalbert__ San Francisco 1906 in B&W (169,002); @MiaAI_lab generative (85,957). No ASCII/terminal video with large numbers found.

### 2.17 Long films (3–25 min)
- @Skoorbkaz 11:40 "every frame drawn in code, the score written in code" (1,314,356); @eudaemonea music video 6:13 (1,108,542); @andrewjiang 4:00 (1,070,164) (A). @dotey 12-minute Transformer explainer (195,195) and @deedydas 7-minute SQLite explainer (102,785) ✓ show code-made long explainers exist; numbers are lower than the short ones.

### 2.18 Looks found mainly on Reddit (scores from the Arctic Shift archive, read once 1–9 days after posting; live numbers are higher) (C)
- **3D mascot / character film, Blender driven by code:** u/InternationalGap3698 Dodaios mascot, 1 min, 9 shots, no text https://www.reddit.com/r/ClaudeAI/comments/1xgu73u/ · 27 Oct · 2,795 / 229 ✓ (prompt Appendix C2; ~8 h EEVEE render on one RTX 5090, ~10% of a weekly $200-plan limit, creator's claim). Top comments also call it "extremely bad storytelling" (57 points). Photoreal laundromat through Blender MCP (r/TopologyAI, 492 / 60).
- **Risograph print in plain Canvas 2D:** repost of @kevin_t_ngo's animation https://www.reddit.com/r/ClaudeAI/comments/1wgvklo/ · 15 Sep · 1,573 / 83 (X original 585,215 views); a recreation with the full ~10k-character prompt https://www.reddit.com/r/ClaudeAI/comments/1wi0rhx/ (506 / 38; ~5 h 40, ~716k output tokens, contact sheets every 0.25 s around transitions).
- **Cozy real-time three.js scenes recorded as video** (closest to "isometric diorama"): r/threejs "Cozy creek" (GPT 6 Astra) 890 / 62; Moebius-style game 577 / 87; San Francisco in WebGPU 349 / 49.
- **Pixel-art character animation:** pixel ninja fight by Claude Code + Fable 5 in cosprite, r/aigamedev 401 / 36; 1-bit isometric heroes, r/proceduralgeneration 262 / 15.
- **"Satisfying" bouncing-ball audio-visual loops (Blender):** r/ClaudeAI 1xxodck, 369 / 164.
- **App trailer as a game-style UI film:** Helix Mac app, 46 s, code + ffmpeg only, sound effects done by hand "because all of Claude motion design videos sound very similar" https://www.reddit.com/r/ClaudeDesign/comments/1xmpnpc/ · 364 / 48.
- **Backlash is real and specific:** "AI slop games ruined this sub" (r/threejs, 91 / 65); a ban request for AI "engines" (r/proceduralgeneration, 141 / 128); low-poly "what if" channels called an "AI-generated content farm plague" (r/isthisAI comment, per a search snippet).

## 3. Measured: 1,344 code-made videos on X, by kind and by look

The community keeps credited lists of X posts whose makers say a model wrote every frame as code (no video model). I read the live numbers of every entry in five of them through the fxtwitter API on 1–2 Dec 2026 (all reads returned HTTP 200 except 4 deleted posts). Scripts and raw rows: scratchpad `scripts/fx_batch.py`, `lead/fx-*.jsonl`.

- **List 1, hand-picked "clearly beyond ordinary output" (672 unique posts):** github.com/hideewsj-maker awesome-opus-5-6-videos (34), awesome-fable-5-2-videos (277), awesome-gpt-6-2-videos (226), awesome-gemini-4-videos (156), 2 Oct–29 Nov 2026.
- **List 2, everything with a published prompt (672 readable of 703):** github.com/yihui-dev/awesome-opus5-5-videos (16,955 stars, 22 Sep–13 Oct 2026), joined with the 12-style labels of github.com/HiAPIAI/awesome-opus-5-5-video-styles (425 prompts sorted by look).

Yardstick: X views, read 1–2 Dec, so a September post has had ten weeks and a late-November post one week. The two lists were selected differently (list 1 by a curator's taste, list 2 by "a prompt exists"), so their levels are not comparable with each other; only rankings inside a list are.

**What the numbers say**

| | List 1 (hand-picked) | List 2 (all with prompts) |
|---|---|---|
| Median views | 31,607 | 767 |
| Posts ≥ 100K views | 137 | 20 |
| Posts ≥ 1M views | 9 | 4 |
| Landscape / vertical / square (of posts with video) | 484 / 106 / 82 | 461 / 93 / 42 |
| Median length (all / top 50 by views) | 32 s / 40 s | 32 s / 40 s |

List 1 by kind (curator's categories): 3D scenes and games median 33,396 views (n=295), motion graphics 32,333 (78), films 30,275 (71), comparisons 29,665 (171), music 22,149 (26), explainers 20,445 (31). The spread inside each kind is far larger than between kinds.

List 2 by look (HiAPI labels, n=287 with numbers): explainers & data viz has the highest median of the code-only looks (3,474, n=22), then flat cartoon 1,292 (23), hand-drawn/comic 1,263 (16), kinetic type 1,113 (31), cinematic 3D 1,098 (62), pixel 1,048 (18), low-poly/voxel 980 (22), generative 803 (22), product UI promo 766 (58), retro/terminal 732 (4). Product UI promo is the second most common prompt (80 of 425) but among the least watched. These medians are small numbers on small samples: read them as "no look wins on X by itself", not as a ranking.

**The top of each list (views, likes, bookmarks as read 1–2 Dec)**

| Views | Likes | Post | Date | Length | What it is |
|---|---|---|---|---|---|
| 20,262,004 | 16,516 | https://x.com/anabology/status/2103534482930491441 | 25 Sep | 306 s | "Claude Pop" music video, JavaScript animation "with a papery feel" (the list tags it AI-image, so not pure code) |
| 4,079,230 | 11,349 | https://x.com/donaldjewkes/status/2102801274173587569 | 23 Sep | 142 s | Illustrated landscape music video, "claude worked for 12 hours" (not in either list; read directly) |
| 3,852,454 | 7,502 | https://x.com/mattshumer_/status/2120282133503820150 | 10 Nov | 64 s | Open-world city game demo (Fable 5.2) |
| 3,789,821 | 20,443 | https://x.com/milos_gis/status/2103751211040317580 | 26 Sep | 48 s | Map/data: Portland's bus network on a Tuesday, zooming into routes |
| 2,704,574 | 3,691 | https://x.com/M__Houser/status/2124153573718307003 | 21 Nov | 90 s | Open-world fantasy game |
| 2,331,306 | 17,238 | https://x.com/stephanlivera/status/2103315922098470926 | 25 Sep | 15 s | Motion-designer showreel from a one-line prompt (Appendix A6) |
| 2,002,351 | 17,950 | https://x.com/ebbyamir/status/2120284261089673376 | 10 Nov | 53 s | Van Gogh riding through his Starry Night, playable |
| 1,467,867 | 17,654 | https://x.com/claudeai/status/2120174844822298730 | 10 Nov | 134 s | Anthropic's own: a 3D cell built one organelle at a time |
| 1,415,353 | 11,339 | https://x.com/claudeai/status/2102471866635919731 | 22 Sep | 29 s | Anthropic's own: "A short story about a watermelon" by @kevin_t_ngo, square |
| 1,211,699 | 4,048 | https://x.com/deedydas/status/2120905625852936318 | 12 Nov | 351 s | 72-bar house track with visuals |
| 1,207,894 | 1,769 | https://x.com/vib3coded/status/2121646685319221546 | 14 Nov | 17 s | Side-by-side: same prompt, Fable 5.2 vs Opus 5.5 |
| 1,199,741 | 12,882 | https://x.com/twoclipping/status/2103273003555402193 | 24 Sep | 14 s | One shape morphing through 12 UI states on a 120 BPM grid (prompt public in list 2) |
| 1,188,815 | 8,378 | https://x.com/konstantinsaifo/status/2104094723887501736 | 27 Sep | 35 s | Explainer: a Raptor 3 rocket engine you can cut open |
| 1,140,088 | 6,772 | https://x.com/suna_gaku/status/2119952985933697063 | 10 Nov | 89 s | Showcase film opening on a terminal prompt |
| 1,115,300 | 5,585 | https://x.com/anabology/status/2120010995309457643 | 10 Nov | 244 s | Storybook dream film, "two prompts and 9 hours" |
| 689,834 | 4,600 | https://x.com/chetaslua/status/2125331978891461023 | 24 Nov | 114 s | Anime short with a code-made song ("Opus 5.6") |
| 638,165 | 3,213 | https://x.com/aollivier82/status/2120260208245043663 | 10 Nov | 29 s | Explainer: the history of computer graphics |
| 463,903 | 2,574 | https://x.com/majidmanzarpour/status/2102476258948927543 | 22 Sep | 11 s | Pixel-art wizard casting a spell (128×96 logical canvas) |
| 195,195 | 1,341 | https://x.com/dotey/status/2103683057689522564 | 26 Sep | 732 s | 12-minute Transformer explainer for high-schoolers, in Chinese |
| 102,785 | 1,775 | https://x.com/deedydas/status/2104391577091407965 | 28 Sep | 450 s | 7-minute SQLite codebase explainer with TTS voice |

**Timing matters more than look on X.** Of the 30 most-viewed posts in list 1, 14 went up on 9–12 Nov (the Fable 5.2 launch days); in list 2 the top 20 are almost all 22–27 Sep (the Opus 5.5 launch week). The audience is watching the model, not the film. The skill should not take X launch-week numbers as proof that a look works for a general audience.

## 4. The three strongest patterns across the high-engagement videos

These are read off the examples above (Instagram/YouTube hits for general audiences, X hits for the AI audience). They are observations, not a controlled test.

**1. The subject carries the views, and frame 0 shows it.** The biggest general-audience hits are a question about something the viewer already holds or knows, with an obvious answer that is wrong: a touchscreen and a pen (speedy_devv, 674.5K likes), a rotary engine (8bitengineering, 892.6K likes), a hole that becomes a bunker (dude_fact, 2M likes), Elon Musk and the AI race (Afterhour Theory, 4.1M YouTube views), a dirt strip that becomes a road (You Built It, 5.65M). The clearest evidence is speedy_devv's own week: the same tools and the same care gave 13,494,983 views (touchscreen, 11 Oct) and 244 views (Cloudflare Workers, 15 Oct) (creator's claim, Instagram API). On X the subject is the model itself: most of the top posts land in launch weeks (Opus 5.5: 22–27 Sep; Fable 5.2: 9–14 Nov; "Opus 5.6": 24–26 Nov), so X numbers say little about how a general audience will react to a look.

**2. A voice (or the music) is the spine, and each picture lands on its word.** The voiced hits share one grammar: second-person or question narration, a caption one word (or one short line) at a time in the centre, the key word boxed or coloured, each object entering on the word that names it, a new picture every sentence, no idle frames (speedy_devv, scroll.engineer, Afterhour Theory, You Built It, Ifverse, belltake, visualizemy). The unvoiced hits replace the voice with sound and keep text to two labels or none (neuronvisuals' 8–16 s loops, the 8-bit pages "🎧", the music videos). speedy_devv names the missing piece in most AI videos: "without word timings the model guesses how long each part lasts, and guessed timing is most of what makes a video feel like a slideshow."

**3. One strict, nameable look per account, written as numbers and bans, repeated daily.** Every account with sustained numbers keeps one look for every post (neuronvisuals' black ground and glowing figures; the 8-bit pages; speedy_devv's dark drawn studio; Afterhour's toon 3D) and posts often (8bit_sciences 2–3 a day; neuronvisuals scripts 30 at a time; speedy_devv: "Making the next reel the same shape as the hit, the very next day, is the most useful thing I did all month"). The public prompts that produce non-generic results define the look with numbers, not adjectives: 300 triangles, 64-pixel textures, 270×480 with no smoothing, a 4×4 Bayer dither (visualizemy); a 128×96 canvas and a 24-colour palette (pixel wizard); 120 BPM with something on every beat (twoclipping); animate on twos, smears on the fastest frames (The Last Page). And they carry an explicit ban list: "IT MUST NOT LOOK LIKE… SVG or vector art… web animation… AI art… tech advertising" (The Last Page), "Banned: bouncy easing, particle bursts, glows, gradients on UI chrome… anything that looks like a template" (twoclipping), "particle explosions, RGB split, lens flare, neon glow, bouncy easing" (opus-video-prompts). A Hacker News commenter's description of what makes code-made art look cheap is the list to ban: "flattened look, use of overly simplistic gradients, bland fonts, animations that feel dead."

**Also seen, worth a rule each:**
- **Two lengths win.** Voiced explainers run long: 78–107 s (speedy_devv), 84 s (belltake), 170 s (Afterhour), 7–9 min on YouTube (Ifverse, Minute Zero). Loops run short: 8–16 s (neuronvisuals), 11–30 s (pixel, showreels). X demos sit in between: median 32 s, top 50 median 40 s.
- **Shape follows platform.** 72% of the 672 hand-picked X posts are landscape (484 landscape, 106 vertical, 82 square); every Instagram/TikTok/Shorts hit above is vertical 9:16.
- **Accuracy is checked by the audience.** 8bit_sciences' muscle reel draws "Day 1 of spreading misinformation"; speedy_devv: "a drawing can be wrong and still look right", so he checks every frame against a source. belltake puts seven dated sources in the caption.
- **Comment-to-DM funnels inflate comments, not reach.** tonistelk 24,335 comments on 49,362 likes; ashutoshwithclaude 11K comments on 53K likes; neuronvisuals, czaar.dev, agentpoly do the same. A comment count is not a quality signal for these posts.
- **"One prompt" is marketing.** The makers who publish their process describe several rounds, stills checked before rendering, and hours of agent time: 2 h 25 min and 167.8M tokens for 55 s (speedy_devv), ~5 h 40 and ~716k output tokens (riso recreation), 8 h render (Dodaios), "a few rounds" (visualizemy).

## 5. Which styles people ask for: how often a look appears in public style lists (Nov 2026)

Seven public "Claude animation styles" lists I read (tonistelk/nexcode 10, czaar.dev 10, visualizemy 19, artemnovitckii 11 skills, HiAPIAI 12, @jesseeisenbart's 20-style TikTok via chiefcontentmarketer, awesomeclaude 17). A look counts once per list. This measures what creators expect to be asked for, not what got views.

| Look family | Lists (of 7) | Has a high-engagement example above? |
|---|---|---|
| Hand-drawn line / chalkboard / whiteboard / minimal line (Dan Koe) | 5 | Yes: IterIntellectus line drawings (15.3M X), treyscalez cel |
| Paper cut-out / collage | 5 | Partly: Vox-collage explainers (treyscalez map 468K X; r/claudeskills Vox skill 441) |
| Retro: VHS, CRT, teletext, ASCII terminal | 5 | No large example found |
| Pixel art / retro game | 4–5 | Yes: 8bitengineering, 8bit_sciences, science_in_8bit |
| Flat vector / flat cartoon (Kurzgesagt) | 4–5 | Medium: WaterrrMiao 357K, finnardley 268K (X) |
| Low-poly / PS1–PS2 / voxel | 4 | Small on Instagram (visualizemy 7.8K likes); the big "low-poly what if" pages are semi-real 3D |
| Watercolour / ink wash | 4 | Small (notjazii Danny Boy 21.5K X) |
| Neon / glow line / cyberpunk / synthwave | 4–5 | No large example found |
| Clay / toy 3D / LEGO | 4 | No large code-made example found |
| Kinetic typography | 3 | X showreels (stephanlivera 2.33M) |
| Isometric | 3 | No large example found (cozy three.js scenes on Reddit, 890) |
| Comic / pop art | 3 | No large example found |
| Data story / maps / graphs / exploded view | 3 | Yes: milos_gis 3.79M X, MatoToushi 980K X, belltake |
| Anime / cel-shaded | 2 | Yes on X: chetaslua 690K, treyscalez 1.84M |
| 3D cartoon explainer (Zack D. Films) | 2 | Yes: Afterhour 4.1M YT, You Built It 5.65M YT, dude_fact 2M likes |
| Product UI / keynote | 2 | X only (twoclipping 1.2M); low median in list 2 |
| Thermal camera, risograph, blueprint, hologram, origami, op art… | 1–2 | Risograph: kevin_t_ngo 585K X / 1,573 Reddit |

Bigger catalogues exist (lemo-opuscar, 23,894★: 99 styles in 15 groups; huashu-art-motion, 8,101★: 53 style cards and 9 "explainer grammars": Kurzgesagt, Vox, whiteboard, 3Blue1Brown, storytime, kinetic type, keynote, finance chart, presenter-led finance; HyperFrames `/style-sampling`: Collage Explainer, Finance Explainer, Animated Science Explainer, 3D Brand Explainer, 3D True Crime).

## 6. Reference films to measure against (shortlist)

One or two per look, chosen for public numbers and, where possible, a public prompt or source. ★ = prompt or source code public.

| Look | Film | Numbers (read 1–2 Dec) |
|---|---|---|
| Drawn "how it works" explainer, voiced, vertical | speedy_devv touchscreen https://www.instagram.com/reel/DeW3kuNM2v5/ | IG 674.5K likes; claim 13.5M views |
| Drawn line-art history, music-cut, landscape | IterIntellectus western civilization https://x.com/IterIntellectus/status/2103212539895017864 | X 15.3M views, 61K likes |
| 3D cartoon what-if / biography (owner's ref, original) | Afterhour Theory https://www.youtube.com/shorts/znWzWYHoLOg | YT 4.1M views |
| Semi-real 3D cutaway "how X becomes Y" | You Built It https://youtube.com/shorts/KYo7Vj6dT-8 | YT 5.65M views |
| 3D zoom-inside science explainer | anxuanng Zeno's paradox https://x.com/anxuanng/status/2120088745139638375 | X 24.3M views |
| Minimal glowing stick figures, no voice | neuronvisuals https://www.instagram.com/reel/DeSZWn3RYFG/ | IG 1.8M likes |
| 2D stick hero in 3D rooms, long-form what-if | Ifverse https://youtube.com/watch?v=MroF1XmHOZw | YT 4.77M views |
| 8-bit engineering / science | 8bitengineering Wankel https://www.instagram.com/reel/DfXWSw-B7du/ ; owner's 8bit_sciences muscle | IG 892.6K likes; 275.8K likes |
| Old cel cartoon, vertical ★ | treyscalez https://x.com/treyscalez/status/2126041304421323256 | X 1.84M views, 17.7K bookmarks |
| Hand-drawn anime ★ | chetaslua "The Last Page" https://x.com/chetaslua/status/2125226204764733481 + repo | X 388K views |
| Map / data ★ | milos_gis Portland buses https://x.com/milos_gis/status/2103751211040317580 ; owner's belltake drones | X 3.79M views; IG 12.9K likes |
| Kurzgesagt-style flat explainer ★ | finnardley "What if the Sun vanished?" https://x.com/finnardley/status/2114305886420086817 | X 268K views |
| PS1 low-poly explainer ★ | owner's visualizemy raccoon (+ its source HTML) | IG 7.8K likes |
| Motion-graphics showreel / UI motion ★ | stephanlivera https://x.com/stephanlivera/status/2103315922098470926 ; twoclipping https://x.com/twoclipping/status/2103273003555402193 | X 2.33M; 1.2M |
| Music video in three.js | Degenerative Pixels "LGTM" https://youtube.com/watch?v=3TNpOD6bov8 | YT 2.66M views |

## 7. Public prompts and workflows: where each one is

| Creator / source | Look it makes | Where (full text) |
|---|---|---|
| @visualizemy_ low-poly raccoon (owner's ref) | PS1 low-poly explainer | Appendix A1 |
| visualizemy 19-style guide + "In this town" | 19 looks from one scene; blocky 3D story | Appendix A2 |
| @czaar.dev gist | 10 looks + the "N styles" compilation layout | Appendix A3 |
| @chetaslua "The Last Page" PROMPT.md | Hand-drawn Ghibli-like anime, pure Python | Appendix A4 |
| @stephanlivera, @twoclipping, @milos_gis, @majidmanzarpour, @treyscalez ×2, @finnardley ×2, and shorter ones | Showreel, UI motion, map/data, pixel, cel cartoon, Vox map, Kurzgesagt, lecture reel | Appendix B |
| HiAPIAI 12 style recipes | 12 looks | Appendix C1 |
| Reddit: Dodaios, collage site video, silhouette, five Claude Motion prompts | Blender mascot film, collage, silhouette, showreel/launch/report/kinetic/concept | Appendix C2 |
| ClaudeAnimationBase, claude-motion, what-if-animation, claude-animated-shorts, Remotion gallery, opus-video-prompts, lemo-opuscar | Painted cartoon, motion graphics, stick-figure what-if, 2D-in-3D shorts, maps/data | Appendix C3 |
| @speedy_devv's process (no prompt; the kit is paid) | Drawn voiced explainer | §1.7 and his Medium feed https://medium.com/feed/@hugues.bouiss |
| @tonistelk, @neuronvisuals, @ashutoshwithclaude, @agentpoly | — | Closed: comment-to-DM; neuronvisuals and science_in_8bit sell courses/kits |

## 8. What I looked for and could not find

- **The age-gated post's subject.** Creator (@speedy_devv) and time (9 Nov 2026, 23:19 UTC) found; the subject needs a login. Not in his guides or Medium posts (they list reels only to late October). Public mirrors (imginn, picuki, picnob, dumpor) refused or redirected.
- **How @8bit_sciences, @belltakesocial, Afterhour Theory, You Built It, @neuronvisuals, @8bitengineering, @scroll.engineer and Ifverse make their films.** None says. Only third-party claims exist (Belltake "animates everything with Opus", an 85-view YouTube video; neuronvisuals "Python/PIL", Postiz). Their numbers prove the looks work; they do not prove the looks were code-made.
- **@tonistelk's own prompt.** Sent by DM only. The public near-copies are nexcode.codes (same ten styles, same order, three days earlier; prompts summarised, not verbatim) and czaar.dev's gist.
- **Instagram view counts and all TikTok numbers.** Instagram hides views from logged-out readers; TikTok pages return a challenge page. Instagram views here are creators' claims; TikTok numbers are third-party claims or missing.
- **Live Reddit numbers.** Reddit blocks unauthenticated reading; helper C used the Arctic Shift archive (scores read once, days after posting).
- **Large-number examples of:** PS1 low-poly explainers (beyond the semi-real "how X becomes Y" pages), isometric dioramas, ASCII/terminal films, neon/synthwave, claymation, Manim/3Blue1Brown-style math explainers, "satisfying" physics simulations (one Reddit post, 369), Motion Canvas films, Product Hunt launch videos credited as code-made, and Codex/Gemini-made films above ~850K X views (the GPT-6.2 and Gemini 4 lists have medians of 13,528 and 30,684 views).
- **@iv2fi's laptop-battery original, charles.zhengg's "how the internet works" reel (claimed 11.6M), the "first anime made with Claude" from October** (an 85-view video mentions it; @ziwenxu_'s 25-min anime of Oct claims the title).
- **The "wave of 3d low poly videos with wikipedia level material"** a commenter mentioned: closest matches are You Built It, @dude_fact and the Japanese @basuragnews "what if" reels.
- **Searches not run** because the helpers' shared web-search allowance ran out: TikTok-specific searches for three.js, Remotion, HyperFrames, "vibe coded", isometric, kinetic type, ASCII and shader accounts; r/ClaudeAI titles after 29 Sep; r/ClaudeCode, r/vibecoding, r/singularity, r/ChatGPT, r/OpenAI, r/Bard, r/webdev, r/blender keyword searches.

## Method and raw data

- Owner references: metadata files in `reference/instagram/` , 16-frame contact sheets of the saved files, logged-out Instagram pages, YouTube watch pages, creators' sites, GitHub, Medium RSS.
- X numbers: public fxtwitter API, 1 request a second, 1,344 posts from five community lists plus spot reads; raw rows and scripts in the session scratchpad (`lead/fx-*.jsonl`, `scripts/fx_batch.py`, `scripts/analyze.py`); helpers' raw pages in `agentA/`, `agentB/`, `agentC/`.
- Nothing was logged into; no video was downloaded (one YouTube thumbnail was fetched to match the @animationmenu re-upload to its original).

## Appendices

The original notes quoted the creators' prompts in full. They are the creators' own text, so they are left out
of this public copy. Where §7 says "Appendix", follow the creator's own link in §1–§3 instead.
