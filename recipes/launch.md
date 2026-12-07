# Recipe: launch film

A short film that launches a product: 15–30 s, posted on X (and LinkedIn, the landing page), autoplaying **muted**.
It must work with no sound and be understood by someone who has never heard of the product or its world. Worked
example below: a 26 s trailer for an app that gives AI agents free compute ("the example trailer"). Real product
screens and terminal runs are better filmed as screen recordings; a launch film can mix them with animated scenes from here.

## The owner's launch rules (`references/owner-taste.md`; they bind every launch film)

- Text in the middle band of the frame (centre between 35 % and 65 % of the height), never across the top.
- No constant disclaimer banner. The film sells the value; the fine print goes in the post.
- Each caption is held long enough to read twice: at least 2.5 s + 0.3 s per word (`holdFor(words)`).
- A few words at a time: 2–4 per caption. A whole sentence on screen at once is too big.
- Copy for someone who has never heard of the product or its ecosystem: what is in it for them, no insider terms.
- Never a placeholder box or an internal note. A scene that cannot be made yet is cut, and the owner is told.
- Music human-made, licensed and free, never AI-generated (`references/music.md`).
- Some audiences are never named on screen: the example trailer spoke to its real audience through a quiet signal
  they recognise (a daily stamp) instead of naming them. Ask the owner what must not be said.

## Story shape

| Beat | Job | Example trailer (approved) |
|---|---|---|
| 1 | The payoff first, as a picture | "Free AI." a drop forms at a GPU server |
| 2 | What it is, for a stranger | "From real GPUs." pull back: the rack, the drops gather in a pipe |
| 3 | The problem | "Setup is a hassle." the pipe ends in a tangle of loose tubes |
| 4 | The reveal, by name | "Meet <Product>." the machine assembles under the pipe |
| 5–7 | How it works, one step per line | "One line." "Its own wallet." "Every day." |
| 8 | The call to action, and the whole system in one held picture | "product.com" |

Two critic rounds called "Setup is a hassle → Meet X" the most default launch turn. Use it only when the idea step
(`brief.md`, "The idea") has found nothing sharper. A question or a strange true picture is a stronger opening.

**One concrete picture for every abstract noun.** AI is a liquid; a setup is a tangle; one line is a ticket into a slot;
a wallet is a tank labelled WALLET; every day is a stamp card. Follow one thing through the whole film (the liquid),
so the viewer has a thread. The caption's accent word names something on screen.

## Words and time (captions only)

| Length | Captions × words | Seconds |
|---|---|---|
| 15 s | 4 × 2–3 | 4 × 3.1–3.4 |
| 26 s (example trailer) | 8 × 1–4 | 2.8–3.7 each |
| 30 s | 8 × 3–4 | 3.4–3.7 each |

## Formats

16:9 for X's timeline, plus 1:1 when the owner wants it. Plan both from the first frame: one film page with
`defineFilm({ formats })`, the layout chosen per format (16:9: drawing in the left 60 %, captions in the right third;
1:1: drawing low, captions above it), `render.mjs --format` and `check.mjs --format` for each. A square cut made after
the fact put captions over the drawing in three places (example trailer): close-ups need their own square framing.

## Ending

The whole system in one held picture, the URL as the last caption, held still for about 1 s, looping cleanly to frame 1.
The post text carries the one line a viewer acts on (e.g. one instruction and the URL).

## Sound

Music bed, ducked under nothing (no voice). Choose with `scripts/music.mjs fit` so the main section lands on the
reveal; the owner listens and picks from three previews (`music.mjs previews`). Deliver a no-music copy too.
