# Voice: a narrated film, with pictures on the words

The biggest code-made explainers are voiced, and each drawing enters on the word that names it ("without word timings
the model guesses how long each part lasts, and guessed timing is most of what makes a video feel like a slideshow",
speedy_devv). A voice is the owner's choice per film; a paid voice is worth it when the film is voice-led.

## The service (the default, 2 Dec 2026: Fish Audio; research in `research/2026-12-02-voice-tts-fish.md`)

- **Fish Audio S3 Pro** (`s3-pro`, released 2 Dec 2026), the default: Artificial Analysis blind arena #3, 1342 ± 20
  (1,025 votes, one day old), tied with Eleven v4 (1340 ± 14); on cloned voices it leads v4 (1189 ± 19 against
  1158 ± 11). $15 per million bytes of text (Fish: about 12 hours of speech), so 10 minutes of narration is about
  $0.14–0.21, pay as you go, no monthly fee. Word timestamps with the audio (`/v1/tts/stream/with-timestamp`).
  Delivery tags in brackets (`[happy]`). Its words come back as spoken, not as written ("Its" for "It's", "42" "50"
  for "$42.50"); `voice.mjs` matches them back to the script's lines. Commercial use is for paying customers (topping
  up API credit, by the research agent's reading of the terms). `s3-pro-free` (fair use, for testing) is not listed
  for the timestamp endpoint.
- **ElevenLabs Eleven v4** (`--service elevenlabs`): the same quality in the blind arena, about 5× the price
  ($0.08 per 1,000 characters, Starter $6/month); per-character timings; its forced alignment (`--align`) times any
  audio against its script, the owner's own recording too.
- **Also tied at the top:** Alibaba Qwen TTS (commercial terms unclear), ByteDance Seed TTS (cloned voices #1).
  Google Gemini TTS is strong and cheap but returns no timings. **Free:** Kokoro (local, word timings, clearly lower).
- **Free timings for any recording (`--align <file> --local`, 14 Dec 2026):** NVIDIA's Parakeet TDT 0.6B v3 runs on
  the Mac through sherpa-onnx (`vendor/local_words.py`, adapted from Artem Novitckii's MIT-licensed animation skills):
  no key, no cost, nothing uploaded, 25 European languages (English and Danish among them). Set up once with
  `bash scripts/setup-local-timings.sh` (Python 3.10+; a 465 MB download, about 750 MB on disk with its Python environment). It hears the words and gives each a start; the
  script's lines are matched to them as with the paid services. Use it for the owner's own recordings and for a Fish
  take that came back without timings; ElevenLabs' forced alignment stays the option when a take is heard wrongly.
- Gone: OpenAI TTS (shut down 6 Jan 2027), Hume's TTS API (ended 13 Nov 2026), PlayHT, Resemble.
- **Confirmed by a real call (Fish, 2 Dec 2026):** the stream parses as documented: 4 lines, 36 words, 15.0 s of
  timings against 15.26 s of audio, words in order, captions word by word on the voice. Made with `--model s2.1-pro-free` (free, the previous
  generation, named in Fish's own answer) because the account had no API credit yet: **API credit is separate from a
  Fish plan's credit** (an answer of HTTP 402 means none; top up at fish.audio/app/developers/billing). S3 Pro's stream
  is the same endpoint, confirmed the same evening once API credit was added: 36 words, 14.88 s of timings against
  15.23 s of audio, about $0.003 for the 4 lines. ElevenLabs is still not confirmed by a real call.

## Setup (once, by the owner)

1. A Fish Audio account with some API credit, and an API key from its developer section.
2. Save the key without it showing on screen. Copy the key, then run:
   `mkdir -p ~/.config/animation-studio && pbpaste | tr -d '\n' > ~/.config/animation-studio/fish-key && chmod 600 ~/.config/animation-studio/fish-key && echo saved`
   (ElevenLabs, only for `--service elevenlabs` or `--align`: the same with `elevenlabs-key`.) Agents never print, cat
   or echo these files.

## Making the voice

1. Write `<film>/voice.txt` from the approved beats: one spoken sentence per line, written for the ear (short
   sentences, numbers as they should be said, the stressed word at the end). Add a delivery tag only where it changes
   the meaning (`[quietly]`, `[amused]`), never on every line.
2. Pick a voice that fits the subject's world (not the default narrator): Fish's voice library gives each voice an
   id (`reference_id`); note its name and id in `NOTES.md`.
3. `node scripts/voice.mjs <film> --voice-id <id>` (Fish; `--service elevenlabs` for ElevenLabs) → `voice/voice.mp3` + `voice/words.json` (every line and word with
   start and end in seconds). It prints each line's time span: the film's length now follows the voice.
4. Listen once end to end. Fix a mispronounced word in `voice.txt` (spell it as said) and run again (with
   ElevenLabs, the same seed gives the same take for unchanged text; a Fish take can differ each run).

## Timing the film to the words

```js
import { loadVoice } from '/lib/voice.js';
let voice;                                   // setup(): voice = await loadVoice();
const t0 = voice.at('wallet');               // when "wallet" is first spoken
const k = spring(t, { t0: t0 - 0.15 });      // the wallet lands as the word is said (a hair early reads as on time)
cap.showVoice(t, voice, { mode: 'words' });  // the line being spoken, revealed word by word
```

- A picture changes on the line's first stressed word, not on the line's start.
- `showVoice` holds each line until the next starts. Word-by-word captions are a different device from the owner's
  read-twice rule: show the owner at the look stop which one the film uses.
- A new take replaces `voice/voice.mp3` and `words.json` together, only once its timings are good. Audio that came
  back without timings is kept as `voice/voice.untimed.mp3` (it was paid for); time it with `--align ... --local`.
- `render.mjs` picks up the voice by itself: the audio `voice/words.json` names (an `--align` take keeps its own file
  name), else `voice/voice.mp3`; `--voice file` overrides. It mixes it over `--audio` music, with the
  music stepping back under the words, and the whole mix at −14 LUFS (`references/music.md`, "The mix").
