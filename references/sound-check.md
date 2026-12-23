# Checking sound without hearing it

An agent cannot listen. The sound checker (`scripts/ears.mjs`) is the next best thing: Google's sound recogniser YAMNet
names what a sound is taken for, and the same script measures level, what a phone speaker loses and whether each hit falls
on its frame. Use it on every film with effects, before the owner's listen. Set up once: `bash scripts/setup-ears.sh`
(about 250 MB; nothing is uploaded).

## How far to trust it

- **It names, it does not judge.** It can say "that fire sounds like rain". It can't say a sound is ugly, cheap or in the
  wrong mood. A person's ears decide: say in the report that nobody has listened yet, until somebody has.
- **It is often wrong.** On 21 recordings with a known subject the right name was in its top five 11 times (23 Dec 2026).
  Sure ground: thunder, steam, sawing, strings, ratchets and gears, glass. Weak: footsteps, paper, coins, creaks, alarms,
  short loops of rain or water, anything under half a second, and layered hits.
- **So a wrong name is a question, not a verdict.** Act when it is confident (over about 0.5) *and* the name is something a
  viewer could plausibly hear too: rain for fire, a train for wings, a toilet for the sea. Ignore odd names for clicks.
- The numpy version here gives the same answers as Google's own code (60 windows, largest difference 0.000003).

## The pass, in order

| Step | Command | What to look for |
|---|---|---|
| 1. Pick recordings by sound, not by file name | `node scripts/ears.mjs index <folder>` once, then `find "Fire+Crackle-Rain" --min 2` | the top few, then check their length and licence |
| 2. Each effect alone | `film <film>` | add `"is": "a fire crackling"` to an entry in `effects.json` (the renderer ignores it) and it says ok or LOOK |
| 3. The mix, shot by shot | `mix <film.mp4> --cuts 3.6,7.8,12.4` | the scene's own sounds should lead; a shot far quieter than its neighbours; `LOSES ITS WEIGHT` on a phone |
| 4. A wrong name in the mix | `why <film> --from 3.6 --to 7.8 "Steam"` | it leaves out one effect at a time: the one whose absence drops the name is the cause |
| 5. Hits on their frames | `hits <film>` (alone), `hits <film> --mix mix.wav` (as heard) | over 80 ms off is marked; a swell that leads its picture on purpose may stay, and `NOTES.md` says so |

Then the owner listens to a short preview (the listen stop): the pass finds the wrong sounds, the owner finds the bad ones.
A film whose sound is built by its own script (no `effects.json`) can still use `name`, `mix`, `index` and `find`.

## What it caught on the Alexandria 3D film (22 Dec 2026)

- **Fire:** recordings sold as "fire loop" were heard as rain. Crinkling plastic, low-passed at about 2.8 kHz, was heard as
  fire (0.90) and crackle (0.94). Foley beats the real thing when the real recording is mostly hiss.
- **One layer hid another:** the fire read 0.02 in the mix until a "flare" on top of it was taken out; then 0.78. When a
  sound has gone missing, take layers away before turning it up.
- **Wing beats read as a steam train:** soft air noise at an even 2.6 beats a second. Even noise pulses are a machine; put a
  real flap in each beat and keep the air quiet.
- **Slowed whooshes become groans and dogs.** Keep the whoosh bright at its own speed and lay slow, low air under it for size.
- **The sea read as a flushing toilet** with one harbour recording alone. Steady surf noise that rises and falls slowly, a
  second water layer, and only a little of the harbour read as ocean.
- **Dust made of plain air reads as a snort;** use small falling debris.
- **Useful swaps from the CC0 packs:** a slowed metal spring for a hinge, paper cutting for a scroll sliding on wood, a
  rolling chair for small wheels, a machine loop at its own speed for gears.
