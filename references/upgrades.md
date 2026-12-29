# Upgrades: how a better model or tool gets into this skill

The owner, 29 Dec 2026: "just because it sucked on the last before we improved skill doesn't mean we aren't capable to do great in
the future with better skill and models used", and "Make sure the skill is easily upgradable and/or benefit from better models or
tools we get in the future".

## How to read the picks

- **A pick is today's winner, not a rule.** Every job below has one current pick, the date, and what it won on.
- **A bad result belongs to one version on one film.** Write it down with the tool, its version, the date and what was heard or
  seen. It never becomes "we don't use X". A new version, a better model writing the code, or a better skill starts X at zero.
- **What stays whatever the tool:** the owner's own words (`references/owner-taste.md`), the licence rules, the checks and the tests.

## The jobs

| Job | Today's pick | Where it is set (change it there only) | A challenger has to |
|---|---|---|---|
| Voice | Fish Audio S3 Pro (2 Dec 2026) | `SERVICES` and `FISH_MODELS` in `scripts/voice.mjs`; one film: `--service`, `--model` | win a blind pick on the same lines, give a time for every word |
| Word timings of a recording | Parakeet TDT 0.6B v3, local (14 Dec 2026) | `MODEL` in `scripts/setup-local-timings.sh`, the folder name in `vendor/local_words.py` | time the same recording at least as closely |
| Sound effects | the best-sounding take: a free recording or one made in code | per effect, in `sound/effects.json` | win a blind pick for that moment |
| Music | human-made and free, chosen by the owner's ear | `references/music.md` | win a blind pick, be free, allow commercial use |
| Final mix | `buildMix` (28 Dec 2026) | `scripts/lib/mix.mjs` | pass `check-sound.mjs`, win a blind pick on a voiced film |
| Sound check | `check-sound.mjs` (measures) and `ears.mjs` (guesses what a sound is: YAMNet, 23 Dec 2026) | the limits in `scripts/check-sound.mjs`, the model in `scripts/setup-ears.sh` | catch the same broken films, with fewer false alarms |
| Critic | the newest Opus: the alias `opus`, never a version | `references/critic.md`, `scripts/critic-pack.mjs` | find the known faults of a film already judged |
| Drawing | three.js, canvas and SVG in Chrome | `package.json` | pass the full tests and draw the same frames |

## When to look

- The owner names a tool or a model, or a new version of a pick comes out.
- A film is held back by one job ("the voice sounds flat"): test for that job, not for all of them.
- A pick is over three months old when a film starts that leans on it: one search, ten minutes, then work on.

## How to test a challenger

1. **Take real material:** the same line, moment or scene from a film the owner knows, not a demo from the tool's own page.
2. **Read the licence and the price.** Commercial use allowed? Free, or what does it cost per film? Anything paid is the owner's call first.
3. **Blind, at the same loudness:** `node scripts/blind.mjs <now> <new> --out <folder>` makes A and B; the answers are in a file of
   their own. An agent can't hear: it runs the checks and drops what is broken, the owner's ear picks. Put the pair in the listen stop
   of the film being made, so the test costs one tap.
4. **Swap in the one place** the table names, run `npm test`, and render one draft of an older film.
5. **Write one line** in the log below, whoever won, and update the pick's date.

A better model that writes this skill's code or its sounds needs no swap: let it redo the weakest part of the last film first, and
judge that the same way.

## Log

| Date | Job | What was tried | Result |
|---|---|---|---|
| 2 Dec 2026 | Voice | Fish S3 Pro and Eleven v4 | level in a public blind test; Fish picked on price (`references/voice.md`) |
| 18 Dec 2026 | Effects | our own code-made sounds, first version of the Alexandria film | replaced by recordings. One film, an early skill: open again |
| 28 Dec 2026 | Effects | [Earshot](https://github.com/Leonxlnx/earshot) 1.0.0 (free, MIT, makes a sound from a sentence on this computer) | made all 16 sounds asked for, "cartoon boing" too. No ear has judged it: next to test |
| 28 Dec 2026 | Effects | ElevenLabs effects v3 | not tried: paid, about $0.12 a minute |
| 28 Dec 2026 | Music | Google Lyria 4 | not tried: paid, about $0.10 a song by two articles, AI-made |
| 28 Dec 2026 | Effects | HunyuanVideo-Foley (sound made from the picture) | not usable: its licence leaves out the EU. Read it again at a new version |
