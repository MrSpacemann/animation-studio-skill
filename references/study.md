# Studying a reference film (vendor/youtube_study.py)

Turns one video into a **study pack**: one frame per shot, contact sheets, YouTube's own transcript lined up with the shots, and measured numbers. Answers "why does that video look better than ours?" with evidence (shot lengths, light, palette, motion, pacing, what the narrator says) instead of an impression.

**Private study only.** Never use another creator's footage, frames or music in the owner's own films. Cite what was learned (a technique, a number, a structure), not the pixels.

## When to use

- A YouTube link (or video file) the owner wants studied, compared or learned from.
- Measuring the owner's own film with the same yardstick as the references (`--from-file`), then `--compare`.

Not for: downloading videos to reuse, transcribing audio that has no subtitles (no speech-to-text here, on purpose), or judging motion design frame by frame in a short launch film.

## Commands

```bash
# a YouTube video (pack goes to ~/animation-films/reference/<video-id>/)
python3 vendor/youtube_study.py 'https://www.youtube.com/watch?v=CCUSpJkAfgU'

# a local file, no network at all (a sidecar <name>.info.json / <name>*.vtt beside it is used if present)
python3 vendor/youtube_study.py --from-file ~/films/ours.mp4 --out ~/animation-films/reference/ours

# side-by-side numbers of finished packs (same script = same yardstick)
python3 vendor/youtube_study.py --compare ~/animation-films/reference/{ours,CCUSpJkAfgU,ZxaMmG71g8c}
```

Options: `--out DIR` · `--keep-video` (keep `<id>.mp4`; default deletes it, 100–160 MB each) · `--dense 12` or `--dense 04:10-04:20` (many frames across one shot or time range; repeatable) · `--auto-dense 30` (a dense sheet of every shot ≥ 30 s; 0 = off) · `--threshold 0.25` (cut score) · `--subs FILE.vtt` · `--max-height 1080`.

A 12-minute video takes about a minute. **Re-running is cheap and safe:** every step skips itself when its output exists (details, transcript, measurements in `analysis/`, frames), and a filled "How this video is built" section is kept. A `--dense` or `--threshold` change after the video was deleted downloads it again (about 30 s); pass `--keep-video` if you expect several.

YouTube may answer HTTP 429 for subtitles: the script waits 90 s, repeats the same request once, then marks the transcript unavailable and finishes the pack. Re-run later to fetch it.

## The pack

| File | What |
|---|---|
| `study.md` | Everything below in one page: measurements, pacing by minute, shot list with thumbnails, transcript by shot, chapters, description |
| `sheets/page-NN.jpg` | 30 shots per page, labelled `#shot start length`, colour strip under each. **Read these.** |
| `sheet.jpg` | All shots, small |
| `dense/shot-NNN-long.jpg` | Frames across every long shot (what happens inside it) |
| `frames/`, `thumbs/` | Full-resolution and 320 px frame at each shot's midpoint |
| `measurements.json`, `shots.csv` | Every number, per video, per minute, per shot |
| `transcript.txt` | `time  #shot  words`, one phrase per line |

## Step 3: write "How this video is built"

After the run, read `study.md`'s numbers, open every `sheets/page-*.jpg` and the `dense/` sheets, and read the opening of the transcript. Then replace the placeholder between the `youtube-study:built` markers in `study.md` with this, in this order (every claim cites a shot `#n`, a time or a number from the pack):

1. **Format**: one line (e.g. "talking head in a lit room, cut against white motion-graphic cards with the presenter in a corner box").
2. **Opening**: what the first 10–30 s show and say, with shots and words.
3. **Structure**: the sections (chapters or what the pacing table shows), and how it ends.
4. **Pacing**: cuts per minute, median shot, where it speeds up or slows down, what the long shots hold (dense sheets).
5. **Look**: light, contrast, palette, warmth, set; name the numbers.
6. **Motion**: camera and graphics motion, with the motion and still numbers.
7. **Words and sound**: words per minute, how narration lines up with pictures (a time and shot), loudness and music.
8. **Worth borrowing**: three techniques (never footage, frames or music).

Reading the numbers right:
- **Shots are hard cuts only** (the whole picture changes). Before stating a pace, read the *Cut sensitivity* row and the dense sheets: a big rise below 0.25 means softer changes the count leaves out (dark title cards, jump cuts, layout animations, scrolls). Labelled check on three videos (30 Nov 2026): about half of the 0.15–0.25 changes were real cuts, half were scrolls or animations, which is why the default stays 0.25.
- **A cut inside a screen recording or a showcased clip is that clip's edit**, not the creator's. Say which shots those are.
- `NO CUT FOUND` means the "shots" are a fixed grid; shot lengths then say nothing about the edit.
- Bitrate and codec are YouTube's re-encode, not the creator's export. Loudness and true peak are of that re-encode too.
- Auto-captions mishear names ("3.js" for Three.js) and have no speaker labels; "[music]" marks are not counted as words.
- Compare packs only on the same measure: everything comes from this script at 320 px, so packs compare with each other; numbers from another tool do not.

## Known limits

- Transcript = YouTube's own subtitles (the creator's, else auto-captions; marked when machine-translated). No subtitles → no transcript; nothing is transcribed locally.
- Palette is k-means on small frames: good for "dark navy and warm skin tones", not exact brand colours.
- yt-dlp may print "n challenge solving failed"; downloads still worked on 30 Nov 2026. If a download fails outright, `brew upgrade yt-dlp` is the usual fix.

Needs Python 3, ffmpeg and yt-dlp (`brew install yt-dlp ffmpeg`). An Instagram reel: download it yourself, then `--from-file`.
