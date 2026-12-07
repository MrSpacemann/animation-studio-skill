# Voice services, re-checked the day Fish Audio released S3 Pro (2 Dec 2026)

Question: for English narration in 30–90 s voice-led shorts, which text-to-speech service gives the best quality for the
price, with word or character timings from an API? Researched by a subagent (all sources read 2 Dec 2026); Fish's
price and its timestamp endpoint re-checked by the lead in Fish's own docs the same evening. The owner chose Fish.

| Service / model | Blind arenas (AA = Artificial Analysis) | 10 min (~9,000 chars) | Plan | Timings | Commercial |
|---|---|---|---|---|---|
| Fish S3 Pro (`s3-pro`, out 2 Dec) | AA #3, 1342 ± 20 (1,025 votes); cloned-voice board #4, 1189 ± 19 | $0.135 ($15 / M UTF-8 bytes) | pay as you go | word: `POST /v1/tts/stream/with-timestamp` | paying users (terms' "Paid Services", inferred) |
| ElevenLabs Eleven v4 | AA #4, 1340 ± 14; cloned #9, 1158 ± 11; DesignArena 1358 | $0.72 ($0.08 / 1K) | Starter $6 | character: `text-to-dialogue/with-timestamps`; forced alignment | Starter and up |
| Eleven v4 Turbo | AA #2, 1345 ± 14; cloned #8 | $0.36 | Starter $6 | WebSocket only; not checked | Starter and up |
| Alibaba Qwen-Audio-3.1-TTS-Plus | AA #1, 1349 ± 19; cloned #2, 1209 ± 17 | $0.27* | pay as you go | word, streaming only* | unclear* |
| ByteDance Seed TTS 3.0 | cloned #1, 1216 ± 17 | $0.18* | pay as you go | word* | yes* |
| HeyGen Voice / Turbo | cloned #3, 1192 / #6, 1185 | $0.27 / $0.135* | per character | character* | yes* |
| Speechify Simba 3.5 | AA #7, 1296 ± 15; cloned #5 | $0.09–0.135* | free tier | word* | yes* |
| Google Gemini 3.8 Flash TTS | AA #8, 1285 ± 12; DesignArena #1, 1490 | $0.135 ($0.27 from 1 Jan)* | $0 | none | yes* |
| Cartesia Sonic 3.6 | AA #6, 1297 ± 12 | $0.45* | Pro $5* | word* | Pro and up* |
| Inworld TTS-2 | AA #11, 1272 ± 12 | $0.18–0.225* | $0* | word or character* | yes* |
| Kokoro 82M (open) | AA 1060 ± 10; TTS Arena V2 1476 ± 20 | $0, local | none | its pipeline computes word times | Apache-2.0 |
| Fish Drama 3 (open weights, 35B) | AA 1282 ± 15 | $0 (or $50 / M via API) | none | needs an aligner* | free under $500k revenue a year |

\* from a second research agent reading the vendors' docs; not re-checked.

**Reading the numbers:** AA's ± is a 95 % interval; Qwen 3.1, v4 Turbo, S3 Pro and v4 overlap, so the top is a tie
(a 9-point gap is about a 51 % preference). On cloned voices S3 Pro leads v4 by 31 points; the intervals just miss
overlapping. S3 Pro's rating is one day old.

**Gone or unusable:** OpenAI TTS (shutting down 6 Jan 2027), Hume's TTS API (closed 13 Nov 2026), play.ht (no longer
loads), Resemble (stopped selling voice AI). Also with word timestamps, not compared: Gradium, Azure HD, Typecast, Murf,
Rime. Creators name ElevenLabs most (12 of ~590 Claude video skills on one GitHub list).

**Fish's stream (docs.fish.audio):** Server-Sent Events; each event `{ audio_base64, content, alignment: { segments:
[{ text, start, end }], audio_duration }, chunk_seq, chunk_audio_offset_sec }`. Join every audio chunk in order; for
each chunk_seq keep the LATEST alignment snapshot (it replaces, not appends); absolute time = segment time + the chunk's
offset. Words come back as spoken ("its" for "it's", "Ive" for "I've"). Header `model: s3-pro`, `Authorization: Bearer`.

**Not found:** S3 Pro or v4 on TTS Arena V2 (old Fish S2: 1554 ± 36); S3 Pro on DesignArena; whether `s3-pro-free`
works with timestamps (not in that endpoint's model list); whether v4 Turbo's WebSocket returns timestamps; Alibaba's
commercial terms; who makes "Aurora" (anonymous #1 on TTS Arena V2); measured speeds of open models on a Mac.

**Sources:** artificialanalysis.ai/text-to-speech/leaderboard and /controlled-voice; fish.audio/blog/fish-audio-s3-pro/;
docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits;
docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech-stream-with-timestamps; fish.audio/terms (18 Aug
2024); elevenlabs.io/pricing/api; elevenlabs.io/docs/overview/models;
elevenlabs.io/docs/api-reference/text-to-dialogue/convert-with-timestamps; tts-agi-tts-arena-v2.hf.space/api/leaderboard;
designarena.ai/leaderboard/tts; huggingface.co/fishaudio/drama-3; github.com/hexgrad/kokoro.
