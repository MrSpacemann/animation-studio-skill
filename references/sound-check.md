# Checking sound without hearing it

Two checks, two questions. `scripts/check-sound.mjs` runs after every render and FAILS a film on what can be measured
(loudness, voice over music, missing effects; `references/music.md`, "The mix"). This page is about the other one, which
guesses what a sound is taken for.

An agent cannot listen. The sound checker (`scripts/ears.mjs`) is a weak stand-in: Google's sound recogniser YAMNet
says what a sound is taken for, and the same script measures level, what a phone speaker loses and whether each hit falls
on the time written for it. Use it on films with effects, before the owner's listen. Set up once:
`bash scripts/setup-ears.sh` (about 250 MB; nothing is uploaded).

## How far to trust it

Measured on 77 recordings whose subject is known (21 on 23 Dec 2026, 56 fresh ones on 24 Dec, most of them short effects):

| What it says | How often it held |
|---|---|
| The right name is somewhere in its top five | 33 of 77 (11 of 21, then 22 of 56) |
| A wrong description passes as "ok" | about 1 in 20; words like water, car or door more often (13 or 14 of the 77) |
| Its first name, when it gives that name 0.5 or more, is right | 11 of 48 |
| Its first name, at 0.9 or more, is right | 8 of 16 |

- **"ok" means something, "LOOK" means little.** A sound that is named as what it should be probably does read that way.
  More than half of good recordings are *not* named right, however sure the wrong name looks. So **never swap, rebuild or
  drop a sound because of its name alone.** Take a LOOK as a reason to compare two candidates, or to ask the owner to
  listen to that one.
- **It names, it does not judge.** It can't say a sound is ugly, cheap or in the wrong mood. Say in the report that nobody
  has listened yet, until somebody has.
- **Better ground** (long, steady, one source): running water and taps, thunder, steam, sirens, typing, glass clinks,
  bowed strings, big animals. **Weak:** footsteps, paper, coins, doors, clocks, creaks, bells, wind, rain and fire loops,
  anything under half a second (2 of 9 right), layered hits. "Silence" only means the recording has a gap in it.
- Level and phone loss are plain arithmetic and can be trusted. Attack times are measured too, but a recording can jump up
  twice (its background noise, then the hit), so `hits` also names the loudest moment and marks it when it lies elsewhere:
  that is what a forgotten `lead` looks like. Beds get that mark too; ignore it there.
- The numpy version here gives the same answers as Google's own code (checked twice; largest difference 0.00002).

## The pass, in order

| Step | Command | What to look for |
|---|---|---|
| 1. Pick recordings by sound, not by file name | `node scripts/ears.mjs index <folder>` once, then `find "Fire+Crackle-Rain" --min 2` | the top few, then check their length and licence |
| 2. Each effect alone | `film <film>` | add `"is": "a fire crackling"` to an entry in `effects.json` (the renderer ignores it) and it says ok or LOOK (what each is worth: above) |
| 3. The mix, shot by shot | `mix <film.mp4> --cuts 3.6,7.8,12.4` | the scene's own sounds should lead; a shot far quieter than its neighbours; `LOSES ITS WEIGHT` on a phone |
| 4. A wrong name in the mix | `why <film> --from 3.6 --to 7.8 "Steam"` | it leaves out one effect at a time: the one whose absence drops the name is the cause |
| 5. Hits on their times | `hits <film>` (alone), `hits <film> --mix mix.wav` (as heard) | It compares the sound with the `hit` you wrote and never sees the picture: put `hit` on the first frame of contact by looking at the frames (`references/music.md`). In a busy mix `--mix` often finds a neighbour's attack instead, so trust the plain run and use `--mix` to find hits that are buried or missing. Over 80 ms off is marked, and so is a loudest moment far from `hit`; a swell that leads its picture on purpose may stay, and `NOTES.md` says so |

Then the owner listens to a short preview (the listen stop): the pass finds some of the wrong sounds, the owner finds the rest and the bad ones.
A film whose sound is built by its own script (no `effects.json`) can still use `name`, `mix`, `index` and `find`.

## What it named on the Alexandria 3D film (22 Dec 2026)

These are the recogniser's names, before and after each change. Nobody has compared the versions by ear, so use them as
ideas to try and put both versions to the owner; they do not prove that the changed sound is better.

- **Fire:** recordings sold as "fire loop" were named rain, but it knows small fires badly: of three real fire loops tested on
  24 Dec it named none as fire and two as rain. Crinkling plastic, low-passed at about 2.8 kHz, was named fire (0.90) and crackle (0.94). That
  shows what the recogniser listens for, not that plastic sounds more like fire than fire does.
- **One layer hid another:** the fire read 0.02 in the mix until a "flare" on top of it was taken out; then 0.78. When a
  sound has gone missing, take layers away before turning it up.
- **Wing beats read as a steam train:** soft air noise at an even 2.6 beats a second. Even noise pulses are a machine; put a
  real flap in each beat and keep the air quiet.
- **Slowed whooshes were named groans and dogs.** Keep the whoosh bright at its own speed and lay slow, low air under it for size.
- **The sea read as a flushing toilet** with one harbour recording alone. Steady surf noise that rises and falls slowly, a
  second water layer, and only a little of the harbour read as ocean.
- **Dust made of plain air read as a snort;** use small falling debris.
- **Useful swaps from the CC0 packs:** a slowed metal spring for a hinge, paper cutting for a scroll sliding on wood, a
  rolling chair for small wheels, a machine loop at its own speed for gears.
