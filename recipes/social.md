# Recipe: social short

A short story for Instagram Reels, TikTok and YouTube Shorts: 9:16, 30–90 s, usually voice-led, watched with sound
by people who did not come for it. These are the owner's own reference films (`references/owner-taste.md`; contact
sheets in `~/animation-films/reference/instagram/sheets/`): Belltake's drone mystery, visualizemy's raccoon how-to,
8bit_sciences' muscle journey, animationmenu's AI-race what-if. They are good stories first; the look comes second.

## Story shapes that work (from the references)

**The mystery (Belltake, 84 s, editorial):** a strange picture → the question it raises → the answer → why the
obvious answer fails ("Why not radar?") → the origin ("In 2022, two engineers tried something cheap") → how it works,
one step per sentence → the payoff, which repeats the opening picture with the question answered → scale, with
sourced numbers → the twist → a last line that echoes the title ("It started with a phone on a pole").

**The how-to with a character (visualizemy, 43 s, PS1):** the promise in the title ("How to make low poly videos
with Claude") → numbered steps, each a before/after the character reacts to ("Ew!", "Crunchy", "Wait... hollow?")
→ generalise ("Swap the raccoon for a volcano") → the call to action.

**The journey through scales (8bit_sciences, 28 s, pixel):** the everyday thing (an arm lifting) → zoom in, in, in,
labelling each level with one word → a process over time with a counter (DAY 0 … WEEK 6) → zoom back out → the
everyday thing, changed (a bigger arm). Ends where it began; works as a loop.

**The what-if with a metaphor per line (animationmenu, 170 s, 3D cartoon):** second person ("you launch", "you
sell") → each sentence turned into a physical metaphor (the AI race is a running track; "AI is starving" is a tank
labelled FEED ME DATA) → escalation → a wink at the end.

**Same scene, many looks (tonistelk, 16 s):** a list film; the scene stays, the style changes per item.

## Someone to follow

Every reference has a character or one object the viewer follows through every scene (the raccoon, the muscle, the
"you" of the what-if). Decide it in `brief.md` ("The idea") before the beats. A film with none reads as a slideshow of
diagrams, however good each frame is (critic, example trailer: "no protagonist until 20 s").

## The explainer map (a 45–60 s voice-led film)

Finn Ardley's explainers run nine beats at nearly the same places every time (a 49 s film measured, `research/2026-12-12-finn-and-mau-kits.md`). Use
it as a starting map, then let the story move the lines:

| At | Beat |
|---|---|
| 0 % | an interruption: something breaks the normal picture within the first 2 s |
| ~9 % | a sudden change of scale (in close, or far out) |
| ~23 % | the mechanism, speeding up |
| ~37 % | the first change that cannot be undone |
| ~49 % | pull out to explain the whole |
| ~63 % | the trigger, in close-up |
| ~69 % | the consequences, in waves |
| ~82 % | movement and sound drop away |
| ~92 % | the payoff: the opening object returns, changed (`references/story.md`, Endings) |

## Hooks (the first 2 seconds)

- Open on the strangest true picture, not a logo or a title card.
- The first line is a question the picture raises, or a claim that sounds wrong ("Radar misses them.").
- Frame 1 already moves (motion in the first second; the subject on screen by 2 s).
- At most 3 words of text on frame 1.

## Voice and words

- Voice-led: `references/voice.md` (Fish Audio S3 Pro by default, ElevenLabs as the backup; every word timed). Pictures land on words (`at('drone')`).
- About 2.3–2.5 spoken words a second: 60 s ≈ 140 words. Captions follow the voice (`showVoice`, word by word at
  most 2.5 words a second, the owner's maximum), or show only key words.
- Second person where it fits ("you launch"); the rare, specific fact ("for a few hundred dollars", "14,000 of them")
  with its source on screen or in the post; never "revolutionary", "unlock", "seamless", "Not just X, but Y".
- Start the voice in the middle of the event, not before it. The first breath has a concrete noun and a verb the
  viewer can see ("The bridge snapped at 4 a.m."). Two short, opposite lines around the climax; slow down on the last
  concrete noun (Finn Ardley's voice rules; `research/2026-12-12-finn-and-mau-kits.md`).
- Without a voice (the owner's choice): the launch recipe's word budget applies (2.5 s + 0.3 s per word per caption).

## Format and safe zones (9:16, 1080×1920)

- The platform's own text covers about the bottom fifth; its buttons sit along the right edge (x above ~900).
  Keep captions and key action out of both.
- Captions centred between 35 % and 65 % of the height; the subject above or below them, planned per beat in
  `beats.md` ("Text zone vs subject zone").
- A 16:9 or 1:1 version is a second format of the same page (`defineFilm({ formats })`), framed for it, not a crop.

## Retention, beat by beat

- A new pose, angle or object on every sentence; a shot that stays the same through two sentences reads as a
  slideshow. Shrink two consecutive stills to thumbnails: if you can't tell them apart, change one.
- If the film asks the viewer to do something (count, spot, compare), give them the time: never on frame 0.
- The payoff repeats the opening picture, now understood. The last frame cuts cleanly back to frame 1.

## Sound

Voice over a music bed 14 dB under it (`render.mjs` mixes and normalises to −14 LUFS). Effects only on contacts and
impacts, each landing on its contact frame (`references/music.md`, "Placing effects"). Music human-made and free
(`references/music.md`); `scripts/music.mjs previews` for the owner to choose by ear.
