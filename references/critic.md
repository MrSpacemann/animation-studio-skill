# The critic: fresh eyes on frames, before the owner sees anything

The maker of a film cannot see its defaults; a fresh reviewer who sees only pictures can. Run the critic on the style
frames (before animating) and on every draft (before the owner sees it). Fix every P0 and P1, then run it again.

## How to run it

Prepare the folder with one command (it renders what it needs; an earlier `critic/` with a `report.md` is kept as
`critic-roundN/`, one nobody reported on is replaced):

```bash
node scripts/critic-pack.mjs <film> --refs <study pack ids, e.g. DfhNx3Lh0GP,DgM1tGJS1zX> [--format 16x9,1x1] [--stills t,t,t]
```

It writes `critic/`: `sheet.jpg` (one frame a second), `frames/` (frame 0, each line just after it lands, the last
frame), `phone.jpg` (those at 360 px wide; on 9:16 frames, what the app covers is tinted red), `strips/` (five frames around every new line: a critic of stills cannot see
a caption that changes over the old picture or a move that lags its line), `refs/` (two frames from each reference
film's study pack), `brief.md` (the beat table and the look card's numbers, nothing else) and `prompt.md`. Run
`check.mjs` first: send the critic only films whose FAIL lines are fixed, so it spends its eyes on taste.

Then send `prompt.md`'s text to a fresh subagent (Agent tool, `model: "opus"`; `effort: "max"` for the style frames
and the last draft, `"high"` in between; if Opus is unavailable, run it once without a model and say so). A round
takes 6–20 minutes. Give it files only, never your reasoning: no code, no explanation of choices, no "we decided X
because". A film in two formats gets one pack and one round: `critic-pack.mjs <film> --format 16x9,1x1`.

The prompt (`critic-pack.mjs` fills in the folder; this copy is for reading):

```text
You are a motion designer and art director reviewing a short animated film made entirely in code, before the client
sees it. You see only frames. Read every file in <film>/critic/ (contact sheet, full-size frames, phone-size sheet,
motion strips around each new line, the reference frames the client admires, and the brief). Judge the film as a
stranger scrolling past on a phone, then as a professional.
[...report: verdict, the generic version, notes P0/P1/P2 with frame time and a concrete fix, what the references do
that this film does not; the full checklist is in scripts/critic-pack.mjs]
```

## After it reports

Save its reply as `critic/report.md` (a later `critic-pack.mjs` keeps that pack as `critic-roundN/` only when it has
one). Two rounds can contradict each other (pull back from the opening close-up; don't): take the note that serves
the film's idea, and say in `NOTES.md` which you declined and why.

- Fix every P0 and P1 (re-render the frames named), then run the critic again with fresh files: **at most two rounds
  per stage.** The critic's bar rises each round, so a third round finds new things rather than confirming fixes;
  after two, the film goes to the owner with the open notes and your view on each.
- Its "generic version" list is gold: add every item you agree with to `look.md`'s banned list and fix it.
- In the example trailer's second round it measured the ink lines at #494949 instead of #111111: the bug that made
  the whole film murky. `check.mjs` now catches that class (off-palette colours); the critic is for what no script
  can judge.
- In the skill's tests the critic found what neither the maker nor the measures did: a frame 81–88 % empty paper; two
  consecutive beats that were the same picture (measured on 27×48 thumbnails); dark shapes separated only by 1.2–1.6:1
  contrast (aim for 3:1, or a thin light edge line as Belltake draws); a counting game whose first flash fired on
  frame 0; a hand drawn in another style than the chart it touched.
- A note you disagree with: write down why in the film's `NOTES.md` and tell the owner at the stop. Never silently
  drop it.
- For a slow renderer, run the critic on the MOVEMENT before the final: a sheet of the whole shot, every single frame
  around each hit, and two or three full-size frames. On the filmed demo that one-minute review found the weightless
  landing and white fringes just after a 3-hour render had started; it should have come before.
- A complaint that repeats across films becomes a line in `references/slop-tells.md` (and a check if a script can
  catch it).
