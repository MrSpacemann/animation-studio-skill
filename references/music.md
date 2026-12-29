# Music

Music that makes sense but does not feel like AI slop, and costs nothing. These rules came from an earlier launch-video skill (28 Nov 2026); there a check called C14 enforced them, here the agent checks them by hand before delivery.

## The default

- **Every film gets a music bed by default.** The film must still work fully muted: music never carries information.
- **A no-music version is always delivered too:** the same film with no sound track at all, running within 0.5 s of the music version's length.
- **Human-made, licensed tracks.** Never the generic "corporate upbeat" stock sound. Today's pick is no AI-generated music: our own default, open to a blind test like every other pick (`references/upgrades.md`).
- **Free sources only:** no subscriptions, no per-track purchases. The licence must allow commercial social posts. Any credit a licence asks for goes in the post text, never in the video.
- **Who downloads:** the agent only from Mixkit; the owner from Pixabay, Thematic and CC BY artists' pages. Before any download, free disk must be at least 5 GB (`df -h ~`).

## The free list

Take a track only from these, with the licence name written as shown:

| Library | `licence:` in the record | How the track is fetched | Credit |
|---|---|---|---|
| Mixkit | `Mixkit Free License` or `Mixkit Stock Music Free License` | The agent may fetch the public MP3 links (`assets.mixkit.co/music/<id>/<id>.mp3`, no login), **3 per film at most**: Mixkit's terms ban scripts or bots that mass-download. | none needed |
| Pixabay Music | `Pixabay Content License` | Use the "Authentic only" filter, and skip tracks with the Content ID shield (they may trigger claims). Pixabay has no music API and its terms (§8) ban robots, so the agent gives search terms and track links, and **the owner downloads**. | none needed |
| Thematic | the free plan only: `Thematic Free`, `Thematic Free Plan` or `Thematic Free License` (Pro, Premium and subscriptions are refused) | About 3 downloads on the free plan, from the owner's account: **the owner downloads**. X and LinkedIn are named, business accounts allowed, and the licence is permanent. | a licence link in the post text |
| CC BY, any human artist (for example Kevin MacLeod, Scott Buckley, Free Music Archive tracks marked BY) | a plain CC BY licence, version 1.0–4.0: `CC BY 4.0` or `Creative Commons Attribution 4.0 International`, optionally followed in brackets by its deed link `(https://creativecommons.org/licenses/by/4.0/)` or `(CC BY 4.0)` | From the artist's own page; the agent gives the link and **the owner downloads**. | credit in the post text |

Licence pages (28 Nov research): Mixkit https://mixkit.co/license/ and https://mixkit.co/terms/; Pixabay https://pixabay.com/service/terms/; Thematic https://help.hellothematic.com/en/creator-help-center/what-platforms-does-thematic-cover; Kevin MacLeod https://incompetech.com/music/royalty-free/faq.html; Scott Buckley https://www.scottbuckley.com.au/library/licensing/.

**Re-verify the exact licence wording on the library's own page at first real use.** The licence names come from a review of each library's licence page, not quoted in full. If a library's page words its licence differently, tell the owner before using it.

**Refused:**

- **Uppbeat:** its free Basic License 1.3.1 excludes a "Solo Professional", meaning the only employee of their own business.
- **YouTube Audio Library:** its tracks are for YouTube only.
- **NC, ND or SA licences:** non-commercial can't be used for a launch post; no-derivatives forbids cutting the track into a film; ShareAlike would bind the film's licence to the track's.
- **Any AI-music source,** today (`references/upgrades.md` says how that can change): Suno, Udio, ElevenLabs, AIVA, Soundraw, Boomy, Mubert, Beatoven, Soundful, Riffusion, MusicGen, Stable Audio, Loudly, or "AI generated", "AI made", "AI composed" or "made with AI" anywhere in the record.
- **Any library not on the free list.**

Not confirmed by the research: whether Mixkit, Thematic or the Free Music Archive exclude AI-made tracks (Mixkit doesn't say its music is human-made), and Pixabay's AI label is the uploader's own checkbox. So the shortlist also screens for AI-music signs (below), and the owner listens before picking.

## The shortlist

1. The agent shortlists **3 tracks** that fit the film's mood and tempo: human-made, never AI-generated, never generic corporate stock.
2. The owner listens and **picks one by ear** (step 9: `music.mjs previews` makes a draft with each). The agent never picks the final track alone.

What fits (opinion, from music vendors and editors):

- Clean, minimal electronic, around 100–120 BPM. (TV ads sit at about 108–118 BPM, from a study of 95 tourism ads, not social video.)
- Avoid big orchestral builds, predictable four-on-the-floor drops and over-optimistic "corporate" melodies.
- Screen out tracks with AI-music signs: smeared highs or drum hits, metallic ringing, no development.

## Cutting to the music

- Cut to a change in the music only once or twice per sequence. The main reveal gets a stripped-back bar before it.
- Cuts land on the beat grid, measured from the track: `vendor/beats.mjs` (`beatGrid`; `scripts/music.mjs fit` uses it).
- End on the track's own final hit, edited to land on the end card, rather than a fade.
- The first and last frames still loop cleanly.
- At most 3 whole-frame beat hits per film.

## Loudness and audio format

| What | Value | Check |
|---|---|---|
| Integrated loudness | about −14 LUFS; −16 to −12 LUFS accepted (effects-only films: set by the hits, see below) | `render.mjs` brings the mix there with one fixed gain (except effects-only films); its sound check fails a final more than 2 LU off |
| True peak | at or below −2 dBTP (X re-encodes some views down to 32–64 kbps) | `render.mjs` limits to it and its sound check fails a final over it; effects-only films: `sfx-preview.mjs` prints it and says when it is over |
| Audio | AAC-LC, 48 kHz, 320 kbps (stereo when the music is) (X requires at least 128 kbps) | none |

`render.mjs --audio` mixes to these (`scripts/lib/mix.mjs`, "The mix" below); measure with ffmpeg's `ebur128=peak=true`. No platform publishes an upload loudness target; −14 LUFS is a convention, and whether X or LinkedIn normalise loudness is not confirmed.

## The mix, and the check that can fail a film

`render.mjs` makes the whole sound track before it draws the first frame, from what it measures in the files, so it does not
matter how loud a track or a voice take was delivered:

- **The volume never rides.** One fixed gain and a limiter take the film to −14 LUFS. One-pass `loudnorm`, used until
  28 Dec 2026, lifted the quiet parts: a planned 12 dB build came out as 2 dB. Now it keeps about 10, so a stripped-back bar before the reveal
  works as planned.
- **Under a voice** the music sits 7 dB below it in the pauses and steps back while somebody speaks, most in the range that
  carries words (300 Hz to 4 kHz), as far as each stretch of speech needs. Pauses under 1.2 s don't bring it back.
- **Effects** keep the gains in `effects.json`. With a voice, that gain is against a voice at −17 LUFS, before the master gain.
- Films with effects only are not touched by this (`effectsBus`, below).

After every video with a sound track `scripts/check-sound.mjs` runs by itself. A whole final that fails it ends with an
error (the video is kept); drafts and part renders only print it. Run it again with
`node scripts/check-sound.mjs <film.mp4>`; it reads `<film>.sound.json`, which `render.mjs` writes beside the video.

| FAIL | What to do |
|---|---|
| no sound; the video's sound is not the one its files make | render again |
| more than 2 LU from −14 | a track with short loud hits holds itself down: take a steadier one |
| true peak over −2 dBTP | the loudest effect or the track is too sharp |
| voice less than 10 dB over the music in the words' range, on any line | a calmer track, or a voice take with more body |
| an effect that is silent, or over before its hit | `in`, `out`, `lead` in `effects.json` |
| 1 s or more of nothing while there is music | a longer track, or plan it: `"silences": [[12, 13.5]]` in `sound/effects.json` |
| left and right cancel on one speaker | another file: a widened track |

It warns about an effect more than 80 ms off its hit and one louder than the words it falls on. It measures; it can't say
that anything sounds good, so the owner's listen stop stays. The numbers behind this: `research/2026-12-28-sound-mix.md`.

## The licence record: `music-licence.txt`

Every delivered film with music has a `music-licence.txt`. Don't deliver a film without it.

- Exactly six lines, each `key: value`, with these keys and no others: `track`, `artist`, `library`, `licence`, `url`, `downloaded`.
- No key appears twice. Any other line fails; blank lines are ignored.
- `downloaded` is the day the file was downloaded, written YYYY-MM-DD.
- `library` and `licence` must match a row of the free list above.

The shape, with each value described in words (write the real values):

```text
track: the track's title, as the library shows it
artist: the artist's name
library: Mixkit
licence: Mixkit Free License
url: the track's own page on the library
downloaded: 2026-11-28
```

## Sound effects

Every sound effect taken from a library comes from the same free list as music (refusals as for music: no AI source, no NC, ND or SA licence, no paid plan) and needs a licence record with the same six keys; read each effect's own licence. Keep one record per effect next to `music-licence.txt`, named `sfx-licence-<effect>.txt`.

- **The licence names above were checked for music only.** A library's sound effects can come under a different licence: read that licence on the effect's own page, and record its exact name.
- **An effect made by our own code** (synthesised, with no third-party audio in it) is allowed. Its record has all six keys and says so: `track:` the effect's name, `library: made in code`, `licence: made in code`, `url:` the path of the code that makes it, `artist:` who wrote that code, `downloaded:` the day it was made.
- **CC0 and public-domain recordings** are allowed too, for sound effects, and the agent may fetch them itself (the "Mixkit only" rule above is about music). CC0 asks nothing back. Fetch them from a host this machine is allowed to reach, such as a public GitHub repository that collects CC0 packs, and read the licence of each source pack, not only the repository's. In `url:` put the pack's own page; in `library:` the pack and the repository it came through. Skip packs marked as made with AI, packs whose page gives no licence, and any file a collection's notes say was generated (one collection mixed five Stable Audio clips into a Kenney folder).
- **Look for a reachable route before asking the owner for files.** Free sound sites (Pixabay, Freesound, Mixkit, OpenGameArt, archive.org) may be blocked on a cloud machine while GitHub works. Try the GitHub CC0 collections first (for example Robj1925/free-sfx-library and EternityForest/free-sfx; clone blobless and check out only the files you need). Asking the owner to download sounds is the last resort: on the Alexandria film the owner said no and the GitHub route was there all along.
- **Recorded or made in code: the better take wins,** moment by moment. The code-made sounds of one film (Alexandria, 18 Dec 2026)
  lost to recordings; that was one film with an early version of this skill, not a rule (owner, 29 Dec 2026). For a sound that
  matters, make both and compare them blind (`scripts/blind.mjs`, `references/upgrades.md`).
  Good recordings of things with a body (fire, wood, impacts, steam, footsteps, creaks, room tone) are in the foley packs: Ben Burnes's bb packs (mechanisms, toolbox, books and paper, fans and drones), Kenney Impact Sounds (footsteps on concrete, wood, carpet; heavy soft impacts), rubberduck's packs (wood, stones, air, boiling water).
- **Pick by the file, not the name.** An agent cannot listen, so look before choosing: duration, where the energy sits in time (the transient should be at the start for a hit), spectral centroid (a stone step near 1 kHz, a hiss above 3 kHz), and a spectrogram picture (`ffmpeg -i f.wav -lavfi showspectrumpic=s=600x200:scale=log:fscale=log f.png`, then look at it). A "cinematic hit" or a "dramatic hit" reads as stock; a real thud with grit after it reads as a thing landing.
- **Never loop a short bed.** A 3 s fire loop repeated for 12 s is heard as a loop. Splice random 0.5 to 1 s pieces of it with short crossfades, and scatter single transients on top (a crackle cut from another recording) at random times and levels.
- **Dry steps in a big room sound pasted on.** Add a few low-passed early reflections (20 to 100 ms) for a stone hall.
- **Give the film's own transitions a sound when the look has one.** A notebook or paper look turns pages, so each turn gets a soft page turn just below the foley (Alexandria: 15 turns at about −22.5 LUFS momentary, the swish's loudest point at the middle of the turn). Recordings of page turns hold several turns each: cut them into single turns by their energy and rotate the pieces so no two neighbouring turns are the same recording. Ben Burnes's "bb - Books, Paper, Writing" pack (CC0, in Robj1925/free-sfx-library) has page turns and real pen, pencil and felt-tip lines; use those for drawn marks rather than paper rubs.
- **Effects-only films get a room tone** under everything, about 35 dB below the loudest hit, so the gaps between hits are not dead digital silence.
- The agent checks these records by hand before delivery.

## Placing effects

The sound checker (`references/sound-check.md`) says what each effect is taken for and whether its attack falls on the
`hit` you wrote. It is often wrong about names and never sees the picture, so the frame check and the owner's listen stay.

From two creators' sound passes (Finn Ardley's explainer kit, Mau Baron's beat-edit kit; `research/2026-12-12-finn-and-mau-kits.md`). The owner's
rule against "a whoosh on every cut" (`references/slop-tells.md`) still holds: an effect is earned by something on
screen.

- **Only motivated sounds:** a contact, an impact, a door, a switch, a thing that lands. Nothing on a plain cut.
- **The transient lands on the contact frame,** not the file's start. Most files have silence or a swell before the
  hit; `lead` in `effects.json` is that gap (Finn's boom started 0.33 s before its impact at 18.30 s).
- **A big hit is two layers:** a low body and a short high crack, each with its own gain. One layer reads as a stock sound.
- **Dip the music before an impact,** about 140 ms, so the hit lands in a small gap (`impacts` in `effects.json`).
- **Listen in mono and on a phone speaker** before delivery: a low body that only lives in stereo or on headphones is gone.
- **Check every hit against the frames,** not the code's timings or the beat sheet: pull the frames around each hit from the rendered film (`ffmpeg -ss <hit-0.2> -t 0.5 -vf "fps=<fps>,crop=...,tile=12x1"`) and put `hit` on the first frame of contact. Check every hit, small ones too. On the Alexandria film three hits were 2 to 6 frames early in the first pass, and in the second the lamp lights were 3 frames early and the cart's peg clicks 0.7 s early and at the wrong speed, because their times came from the beat sheet. For something hard to see (nine pegs flipping), count pixels in a crop per frame, or compute the times from the film's own code (page start − LEAD + the page's local time) and check one against a frame.
- **Keep a loudness order,** and judge it by loudness, not by peak: the story's biggest hit is loudest, then the other impacts, then small foley, then beds. `scripts/sfx-preview.mjs` prints, for each effect, its peak and its loudest 400 ms (momentary LUFS) as heard in the finished mix. Once the limiter works, many hits share the same −3 dB peak; the LUFS column still shows which sounds bigger. Alexandria order that worked: roof −12 LUFS, Mars landing −14, crate −17, seabed −17.5, press and beds −18, small foley −20 to −21, steps fading from −23.
- **A short hit can't get loud under a limiter.** A dry thud is mostly transient, so raising its gain only pushes it into the limiter. To make it bigger, give it body: a longer decay on the low layer, and a gentle saturation (`tanh(2.2·x)`) on the built file. The Mars landing went from −18 to −14 LUFS that way at the same peak.
- **Check the order on a phone speaker too.** Phones play almost nothing under 150 to 200 Hz, so a thud whose weight is all low end shrinks there: in Alexandria v4 the Mars landing lost 11 dB (second loudest on headphones, below the peg clicks on a phone), an underwater box landing lost 17 dB and a crate 8 dB. `sfx-preview` prints a phone column and flags any hit that loses more than 6 dB. The fix sound designers use: copy the hit, high-pass the copy at 150 to 200 Hz, saturate it so it grows harmonics, lift 1 to 2.5 kHz a little and blend it under the original (on Alexandria about level with it). An underwater hit keeps its muffle with a low-pass on the copy at about 1.8 kHz.
- **Open with a hit.** Viewers decide in the first 1 to 3 seconds. A soft bed fading in is a weak first second; put something with an attack on the first frame that belongs to the picture (Alexandria: the fire flaring up), below the film's biggest hits.
- **The owner's listen stop:** an agent cannot hear. Before the final, send the owner a short preview (20 to 30 s with the key hits, phone size) and wait for their word, as for the story and the look.
- **No new picture render for a sound change:** `scripts/sfx-preview.mjs <film> --video <final.mp4> --out <new.mp4>` puts the new mix on the rendered film (video copied) in about a minute. Effects only: the new file has no music and no voice, so it refuses a film that has either (mix those with `render.mjs`). It never writes over the rendered film. Cut the preview from that file, or mix only a window with `--from 20 --to 37` (same levels as the full mix; the report prints film times, so subtract `--from` inside the window file).
- **Never re-encode the AAC audio for a phone copy:** a 160k re-encode of a −2.6 dBTP mix measured +2.0 dBTP. Scale the picture and copy the sound (`-c:a copy`), then measure the copy.

`<film>/sound/effects.json` (files in `<film>/sound/`, each with its licence record); `render.mjs` mixes it by itself
(`--no-effects` leaves it out), under the same loudness rule when there is music or a voice, and at the gains as written when there is neither (effects-only films, below):

```json
{
  "impacts": [18.3],
  "effects": [
    { "file": "boom-low.wav", "hit": 18.3, "lead": 0.33, "gain": -2.5, "out": 3.2, "fadeOut": 0.6 },
    { "file": "crack.wav", "hit": 18.3, "lead": 0.01, "gain": -8 }
  ]
}
```

Before agreeing to an effects-only film, tell the owner what it costs: channels in this genre (Kurzgesagt with Epic Mountain, for example) score every video, and the music carries the mood; without it the film plays about 7 dB quieter than most posts in the feed (Alexandria: −21.5 LUFS against about −14). Effects-only films (no music, no voice) are not normalised to −14 LUFS: loudnorm lifted the gaps and the limiter flattened every hit to the same peak. Their mix keeps the gains as written, with one `masterDb` on the whole mix (default 0) and a limiter at −3 dB (`effectsBus` in `scripts/lib/effects.mjs`, shared by the renderer and `sfx-preview.mjs`). Set the level by the hits, not the integrated figure: a mix with every hit under the limiter was too quiet on a phone (Alexandria v2, the roof at −17 LUFS momentary). Raise `masterDb` until the top hits just touch the limiter (the biggest near −12 LUFS momentary), then set the order with each effect's gain by the LUFS column. Short hits may lose 2 to 4 dB of peak to the limiter, which was fine on Alexandria. A very sharp hit can still leave the AAC encoder over −2 dBTP (white-noise bursts measured −0.1): when `sfx-preview` says so, lower `masterDb` or that hit. Don't put a compressor on the bus: on Alexandria a slow one changed little and a fast one (15 ms) pulled the roof below the stool.

Check the quiet parts as well as the hits:
- **Long gaps:** `sfx-preview` lists every stretch of 5 s or more where only room tone is left. On a phone those sound like the sound dropped out. Fill the longest with a quiet sound for something on screen (water against a quay, a pen drawing a cross, a scholar's chair), not with a bed under everything. Keep room tone around −33 LUFS momentary (gain about −30 at `masterDb` 11). Raising the room tone lowers the integrated LUFS figure because the gaps now count; the hits haven't changed, so go by their LUFS column.
- **One recording per moment:** using the same steam recording for two different machines reads as a repeat. Give each moment its own sound, built for what is on screen (Alexandria: the steam ball's hiss alone, then the same jets swishing past over rolling wheels for the cart).
- **Fades that vanish:** footsteps fading away should end around −30 LUFS momentary, not −37; below that a phone speaker loses them.
- **Overlaps skew the column:** a hit's LUFS reading covers everything playing in its window. The pegs read 7 dB louder once the cart's rolling ran under them; check the bed's own level before turning the hit down.

`hit`: the film second of the contact frame. `lead`: seconds from the clip's start (after `in`) to its transient.
`in`/`out`: trim of the file. `gain` in dB; `fadeIn`/`fadeOut` in s. `dipDb` (default −6) and `dipLead` (default 0.14)
set the music dip.
