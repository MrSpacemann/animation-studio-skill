// voice.mjs against a stand-in server that answers in ElevenLabs' documented shapes (read 2 Dec 2026), and the
// film-side helpers. The stand-in does what the real service does that matters here: it checks the key header,
// returns real MP3 audio and a per-character alignment of the exact text it was sent, and times [tags] as characters.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { chmodSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { attachLines, wordsFromAlignment, parseFishStream, readKey, parseLocalWords, LOCAL_PYTHON } from '../scripts/voice.mjs';
import { makeVoice } from '../lib/voice.js';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
let tmp, server, base, mp3, mp3b, lastRequest;

before(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'animation-studio-voice-'));
  const f = join(tmp, 'tone.mp3');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=220:duration=3', '-c:a', 'libmp3lame', f]);
  mp3 = readFileSync(f);
  const f2 = join(tmp, 'tone2.mp3'); // a different take, so a test can tell two takes apart
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=660:duration=2', '-c:a', 'libmp3lame', f2]);
  mp3b = readFileSync(f2);
  server = createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      lastRequest = { url: req.url, key: req.headers['xi-api-key'], type: req.headers['content-type'], body: Buffer.concat(chunks) };
      if (req.url.startsWith('/v1/tts/stream/with-timestamp')) {
        lastRequest.model = req.headers.model;
        lastRequest.auth = req.headers.authorization;
        if (req.headers.authorization !== 'Bearer fish-key') { res.writeHead(401); return res.end('{"message":"invalid api key"}'); }
        const half = Math.floor(mp3.length / 2);
        const ev = (o) => `data: ${JSON.stringify(o)}\n\n`;
        res.writeHead(200, { 'content-type': 'text/event-stream' });
        // chunk 0 arrives twice (the second snapshot replaces the first), chunk 1 starts 1.2 s into the audio
        res.write(ev({ audio_base64: mp3.subarray(0, half).toString('base64'), content: 'Your agent.', alignment: { segments: [{ text: 'Your', start: 0.1, end: 0.3 }], audio_duration: 0.8 }, chunk_seq: 0, chunk_audio_offset_sec: 0 }));
        res.write(ev({ audio_base64: '', content: 'Your agent.', alignment: { segments: [{ text: 'Your', start: 0.1, end: 0.3 }, { text: 'agent', start: 0.32, end: 0.8 }], audio_duration: 0.8 }, chunk_seq: 0, chunk_audio_offset_sec: 0 }));
        res.write(ev({ audio_base64: mp3.subarray(half).toString('base64'), content: "It's paid.", alignment: { segments: [{ text: 'Its', start: 0.0, end: 0.2 }, { text: 'paid', start: 0.2, end: 0.6 }], audio_duration: 0.6 }, chunk_seq: 1, chunk_audio_offset_sec: 1.2 }));
        return res.end();
      }
      if (req.headers['xi-api-key'] !== 'test-key') { res.writeHead(401); return res.end('{"detail":"invalid api key"}'); }
      if (req.url.startsWith('/v1/text-to-dialogue/with-timestamps')) {
        const text = JSON.parse(lastRequest.body).inputs[0].text;
        if (JSON.parse(lastRequest.body).inputs[0].voice_id === 'NOALIGN') { res.writeHead(200, { 'content-type': 'application/json' }); return res.end(JSON.stringify({ audio_base64: (JSON.parse(lastRequest.body).seed % 2 ? mp3b : mp3).toString('base64'), alignment: null })); } // the seed picks the take
        const characters = [...text];
        const starts = characters.map((_, i) => i * 0.05), ends = characters.map((_, i) => i * 0.05 + 0.05);
        res.writeHead(200, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ audio_base64: mp3.toString('base64'), alignment: { characters, character_start_times_seconds: starts, character_end_times_seconds: ends }, normalized_alignment: null, voice_segments: [] }));
      }
      if (req.url.startsWith('/v1/forced-alignment')) {
        res.writeHead(200, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ words: [{ text: 'Your', start: 0.1, end: 0.3, loss: 0.1 }, { text: ' ', start: 0.3, end: 0.32 }, { text: 'agent.', start: 0.32, end: 0.8 }, { text: 'It', start: 1.0, end: 1.1 }, { text: 'pays.', start: 1.1, end: 1.5 }], loss: 0.2 }));
      }
      res.writeHead(404); res.end('{}');
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server?.close(); rmSync(tmp, { recursive: true, force: true }); });

test('character alignment becomes words; [tags] are skipped; lines are matched in order', () => {
  const text = '[excited] Your agent pays. It is free.';
  const chars = [...text];
  const w = wordsFromAlignment({ characters: chars, character_start_times_seconds: chars.map((_, i) => i), character_end_times_seconds: chars.map((_, i) => i + 1) });
  assert.deepEqual(w.map((x) => x.text), ['Your', 'agent', 'pays.', 'It', 'is', 'free.']);
  const { lines, words } = attachLines(['[excited] Your agent pays.', 'It is free.'], w);
  assert.deepEqual(words.map((x) => x.line), [0, 0, 0, 1, 1, 1]);
  assert.equal(lines[0].text, 'Your agent pays.');
  assert.equal(lines[1].start, w[3].start);
});

test('a word the service normalised ("$5" spoken as "five dollars") does not derail the lines after it', () => {
  const timed = ['It', 'costs', 'five', 'dollars.', 'Then', 'it', 'pays.'].map((t, i) => ({ text: t, start: i, end: i + 0.9 }));
  const { words } = attachLines(['It costs $5.', 'Then it pays.'], timed);
  // words.json holds the SCRIPT's words, each timed: "$5." spans the spoken "five dollars." (between "costs" and "Then")
  assert.deepEqual(words.map((x) => [x.text, x.line]), [['It', 0], ['costs', 0], ['$5.', 0], ['Then', 1], ['it', 1], ['pays.', 1]]);
  assert.deepEqual([words[2].start, words[2].end], [1.9, 4]);
});

test('generates voice.mp3 and words.json through the documented endpoint, with the key in xi-api-key', async () => {
  const film = join(tmp, 'film');
  mkdirSync(film, { recursive: true });
  writeFileSync(join(film, 'voice.txt'), '[warm] Your agent has a wallet.\nIt pays by itself.\n');
  const { stdout } = await run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--service', 'elevenlabs', '--voice-id', 'VOICE1', '--api-base', base], { env: { ...process.env, ELEVENLABS_API_KEY: 'test-key' } });
  assert.match(lastRequest.url, /^\/v1\/text-to-dialogue\/with-timestamps\?output_format=mp3_44100_128/);
  const body = JSON.parse(lastRequest.body);
  assert.equal(body.model_id, 'eleven_v4');
  assert.equal(body.inputs[0].voice_id, 'VOICE1');
  assert.ok(existsSync(join(film, 'voice', 'voice.mp3')));
  const j = JSON.parse(readFileSync(join(film, 'voice', 'words.json'), 'utf8'));
  assert.equal(j.lines.length, 2);
  assert.equal(j.words.filter((w) => w.line === 1).map((w) => w.text).join(' '), 'It pays by itself.');
  assert.doesNotMatch(stdout, /test-key/, 'the key is never printed');
});

test('a bad key stops with the service\'s answer, and aligning a recording uses the forced-alignment endpoint', async () => {
  const film = join(tmp, 'film2');
  mkdirSync(film, { recursive: true });
  writeFileSync(join(film, 'voice.txt'), 'Your agent.\nIt pays.\n');
  await assert.rejects(run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--service', 'elevenlabs', '--voice-id', 'V', '--api-base', base], { env: { ...process.env, ELEVENLABS_API_KEY: 'wrong' } }), /HTTP 401/);
  const rec = join(tmp, 'tone.mp3');
  await run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--align', rec, '--api-base', base], { env: { ...process.env, ELEVENLABS_API_KEY: 'test-key' } });
  assert.match(lastRequest.url, /^\/v1\/forced-alignment/);
  assert.match(lastRequest.type, /multipart\/form-data/);
  const j = JSON.parse(readFileSync(join(film, 'voice', 'words.json'), 'utf8'));
  assert.deepEqual(j.lines.map((l) => [l.start, l.end]), [[0.1, 0.8], [1, 1.5]]);
});

test('the film side: at() finds when a word is spoken, lineAt holds a line until the next one', () => {
  const v = makeVoice({ lines: [{ text: 'Your agent.', start: 0.1, end: 0.8 }, { text: 'It pays.', start: 1, end: 1.5 }], words: [{ text: 'Your', start: 0.1, end: 0.3, line: 0 }, { text: 'agent.', start: 0.32, end: 0.8, line: 0 }, { text: 'It', start: 1, end: 1.1, line: 1 }, { text: 'pays.', start: 1.1, end: 1.5, line: 1 }] });
  assert.equal(v.at('agent'), 0.32);
  assert.equal(v.lineAt(0.05), -1);
  assert.equal(v.lineAt(0.9), 0);
  assert.equal(v.lineAt(1.2), 1);
  assert.equal(v.spokenIn(1, 1.05), 1);
  assert.throws(() => v.at('wallet'), /never says "wallet"/);
});

test('an answer with audio but no timings keeps the paid audio aside, and leaves the film\'s timed voice untouched', async () => {
  const film = join(tmp, 'film3');
  mkdirSync(join(film, 'voice'), { recursive: true });
  writeFileSync(join(film, 'voice.txt'), 'Your agent.\n');
  // the film already has a timed take: a failed re-run must not leave new audio under the old timings
  writeFileSync(join(film, 'voice', 'voice.mp3'), 'old take');
  writeFileSync(join(film, 'voice', 'words.json'), '{"audio":"voice.mp3","words":[]}');
  await assert.rejects(run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--service', 'elevenlabs', '--voice-id', 'NOALIGN', '--api-base', base], { env: { ...process.env, ELEVENLABS_API_KEY: 'test-key' } }), /--align/);
  assert.ok(existsSync(join(film, 'voice', 'voice.untimed.mp3')), 'the paid audio was saved aside');
  assert.equal(readFileSync(join(film, 'voice', 'voice.mp3'), 'utf8'), 'old take');
  assert.equal(readFileSync(join(film, 'voice', 'words.json'), 'utf8'), '{"audio":"voice.mp3","words":[]}');
});

test('timing the kept-aside audio with --align makes it the film\'s voice.mp3, so the next take cannot overwrite a timed file', async () => {
  const film = join(tmp, 'film4');
  mkdirSync(film, { recursive: true });
  writeFileSync(join(film, 'voice.txt'), 'Your agent.\nIt pays.\n');
  const env = { env: { ...process.env, ELEVENLABS_API_KEY: 'test-key' } };
  const voice = join(here, '..', 'scripts', 'voice.mjs');
  await assert.rejects(run(process.execPath, [voice, film, '--service', 'elevenlabs', '--voice-id', 'NOALIGN', '--seed', '2', '--api-base', base], env), /--align/);
  await run(process.execPath, [voice, film, '--align', join(film, 'voice', 'voice.untimed.mp3'), '--api-base', base], env);
  const j = JSON.parse(readFileSync(join(film, 'voice', 'words.json'), 'utf8'));
  assert.equal(j.audio, 'voice.mp3', 'the timed take is the film\'s voice.mp3, not the scratch file');
  const timed = readFileSync(join(film, 'voice', 'voice.mp3'));
  await assert.rejects(run(process.execPath, [voice, film, '--service', 'elevenlabs', '--voice-id', 'NOALIGN', '--seed', '3', '--api-base', base], env), /--align/); // a different take
  assert.ok(readFileSync(join(film, 'voice', 'voice.mp3')).equals(timed), 'a failed new take left the timed voice alone');
  assert.equal(JSON.parse(readFileSync(join(film, 'voice', 'words.json'), 'utf8')).audio, 'voice.mp3');
});

// ---- Fish Audio (the default since 2 Dec 2026: S3 Pro ties Eleven v4 in blind tests at about a fifth of the price) ----

test('parseFishStream: audio chunks joined in order, the latest snapshot per chunk, times moved by the chunk offset', () => {
  const ev = (o) => `data: ${JSON.stringify(o)}\n\n`;
  const body = ev({ audio_base64: Buffer.from('ab').toString('base64'), alignment: { segments: [{ text: 'Hi', start: 0, end: 0.2 }] }, chunk_seq: 0, chunk_audio_offset_sec: 0 })
    + ev({ audio_base64: '', alignment: { segments: [{ text: 'Hi', start: 0, end: 0.2 }, { text: 'there', start: 0.2, end: 0.5 }] }, chunk_seq: 0, chunk_audio_offset_sec: 0 })
    + 'event: message\n' + ev({ audio_base64: Buffer.from('cd').toString('base64'), alignment: { segments: [{ text: 'again', start: 0.1, end: 0.4 }] }, chunk_seq: 1, chunk_audio_offset_sec: 2 });
  const r = parseFishStream(body);
  assert.equal(r.audio.toString(), 'abcd');
  assert.deepEqual(r.words.map((w) => [w.text, w.start, w.end]), [['Hi', 0, 0.2], ['there', 0.2, 0.5], ['again', 2.1, 2.4]]);
});

test('a word the service rewrote without its apostrophe ("Its" for "It\'s") still lands on its line', () => {
  const { lines } = attachLines(['Your agent.', "It's paid."], [{ text: 'Your', start: 0, end: 0.3 }, { text: 'agent', start: 0.3, end: 0.8 }, { text: 'Its', start: 1.2, end: 1.4 }, { text: 'paid', start: 1.4, end: 1.8 }]);
  assert.deepEqual(lines.map((l) => l.start), [0, 1.2]);
});

test('Fish by default: s3-pro, the key as a Bearer token, voice.mp3 + words.json with absolute times', async () => {
  const film = join(tmp, 'fishfilm');
  mkdirSync(film, { recursive: true });
  writeFileSync(join(film, 'voice.txt'), "Your agent.\nIt's paid.\n");
  const { stdout } = await run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--voice-id', 'REF1', '--api-base', base], { env: { ...process.env, FISH_API_KEY: 'fish-key' } });
  assert.match(lastRequest.url, /^\/v1\/tts\/stream\/with-timestamp/);
  assert.equal(lastRequest.model, 's3-pro');
  const body = JSON.parse(lastRequest.body);
  assert.equal(body.reference_id, 'REF1');
  assert.equal(body.format, 'mp3');
  assert.ok(readFileSync(join(film, 'voice', 'voice.mp3')).equals(mp3), 'the chunks joined are the whole audio');
  const j = JSON.parse(readFileSync(join(film, 'voice', 'words.json'), 'utf8'));
  assert.deepEqual(j.lines.map((l) => [l.start, l.end]), [[0.1, 0.8], [1.2, 1.8]]);
  assert.doesNotMatch(stdout, /fish-key/, 'the key is never printed');
});

// ---- from the review of the Fish change (2 Dec 2026) ----

test('every script word gets a time, also one the service split ("$42.50" → "42" "50") or never says ("—")', () => {
  const timed = [['Pay', 0, 0.3], ['42', 0.35, 0.6], ['50', 0.65, 0.9], ['now', 1.0, 1.3], ['Done', 2, 2.4]].map(([text, start, end]) => ({ text, start, end }));
  const { words, lines } = attachLines(['Pay $42.50 — now.', 'Done.'], timed);
  assert.deepEqual(words.map((w) => w.text), ['Pay', '$42.50', '—', 'now.', 'Done.']);
  assert.ok(words.every((w) => Number.isFinite(w.start) && Number.isFinite(w.end)), JSON.stringify(words));
  assert.ok(words[1].start >= 0.3 && words[2].end <= 1.0, 'the unspoken words sit between "Pay" and "now"');
  assert.deepEqual(lines.map((l) => [l.start, l.end]), [[0, 1.3], [2, 2.4]]);
});

test('an error event in Fish\'s stream stops the run with its message (a cut-off take is never saved as the voice)', () => {
  const body = `data: ${JSON.stringify({ audio_base64: 'YWI=', alignment: { segments: [{ text: 'Hi', start: 0, end: 0.2 }] }, chunk_seq: 0, chunk_audio_offset_sec: 0 })}\n\nevent: error\ndata: {"message":"quota exceeded"}\n\n`;
  assert.throws(() => parseFishStream(body), /quota exceeded/);
  const other = `event: ping\ndata: {}\n\ndata: ${JSON.stringify({ audio_base64: 'YWI=', chunk_seq: 0 })}\n\n`;
  assert.equal(parseFishStream(other).audio.toString(), 'ab', 'events of other types are skipped');
});

test('the film side matches words without apostrophes too (Fish says "Its")', () => {
  const v = makeVoice({ lines: [{ text: "It's paid.", start: 0, end: 1 }], words: [{ text: "It's", start: 0, end: 0.4, line: 0 }, { text: 'paid.', start: 0.4, end: 1, line: 0 }] });
  assert.equal(v.at('its'), 0);
  assert.equal(v.at("it's"), 0);
});

test('a key with spaces or line breaks inside is refused without being printed', () => {
  const saved = process.env.FISH_API_KEY;
  process.env.FISH_API_KEY = 'secret-part\nmore';
  try {
    assert.throws(() => readKey('fish'), (e) => /not a valid key/.test(e.message) && !e.message.includes('secret-part'));
  } finally { if (saved === undefined) delete process.env.FISH_API_KEY; else process.env.FISH_API_KEY = saved; }
});

test('an unknown Fish model stops at once (Fish would quietly fall back to another model)', async () => {
  const film = join(tmp, 'fishfilm2');
  mkdirSync(film, { recursive: true });
  writeFileSync(join(film, 'voice.txt'), 'Your agent.\n');
  await assert.rejects(run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--model', 's3-pr', '--api-base', base], { env: { ...process.env, FISH_API_KEY: 'fish-key' } }), /--model must be one of/);
});

test('parseLocalWords: the local timer\'s JSON becomes timed words; blanks and broken entries are dropped', () => {
  assert.deepEqual(parseLocalWords('[{"text":"Ask","start":0,"end":0.4},{"text":" ","start":0.4,"end":0.5},{"text":"not","start":0.4},{"text":"you,","start":1.68,"end":2.08}]'),
    [{ text: 'Ask', start: 0, end: 0.4 }, { text: 'you,', start: 1.68, end: 2.08 }]);
  assert.throws(() => parseLocalWords('Traceback (most recent call last)'), /not JSON/);
  assert.throws(() => parseLocalWords('{"words":[]}'), /no list/);
});

test('--align --local times a recording on this computer: no key, words.json from what the local timer heard', async () => {
  const home = join(tmp, 'home-local');
  const py = join(home, '.cache', 'animation-studio', 'timings', 'venv', 'bin', 'python');
  mkdirSync(dirname(py), { recursive: true });
  // a stand-in for the venv's python: prints what local_words.py prints, as heard (lower case, no apostrophe)
  writeFileSync(py, '#!/bin/sh\necho \'[{"text":"your","start":0.1,"end":0.3},{"text":"agent.","start":0.3,"end":0.8},{"text":"its","start":1.0,"end":1.2},{"text":"pays.","start":1.2,"end":1.5}]\'\n');
  chmodSync(py, 0o755);
  const film = join(tmp, 'film-local');
  mkdirSync(film, { recursive: true });
  writeFileSync(join(film, 'voice.txt'), 'Your agent.\nIt\'s paid.\n');
  const env = { ...process.env, HOME: home };
  delete env.ELEVENLABS_API_KEY;
  const { stdout } = await run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--align', join(tmp, 'tone.mp3'), '--local'], { env });
  assert.match(stdout, /2 lines/);
  const j = JSON.parse(readFileSync(join(film, 'voice', 'words.json'), 'utf8'));
  assert.equal(j.audio, 'tone.mp3');
  assert.deepEqual(j.words.map((w) => [w.text, w.start]), [['Your', 0.1], ['agent.', 0.3], ["It's", 1], ['paid.', 1.2]]);
  assert.ok(existsSync(join(film, 'voice', 'tone.mp3')));
});

test('--local without --align, or before the setup, stops with a plain message', async () => {
  const film = join(tmp, 'film-local2');
  mkdirSync(film, { recursive: true });
  writeFileSync(join(film, 'voice.txt'), 'One line.\n');
  const env = { ...process.env, HOME: join(tmp, 'home-empty') };
  await assert.rejects(run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--local'], { env }), /use it with --align/);
  await assert.rejects(run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--align', join(tmp, 'tone.mp3'), '--local'], { env }), /setup-local-timings\.sh/);
  assert.ok(!existsSync(join(film, 'voice', 'words.json')));
});

// The real recogniser, only where setup-local-timings.sh has run (it brings its own test recordings).
const realModel = join(dirname(dirname(dirname(LOCAL_PYTHON))), 'models', 'sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8');
test('the real local timer hears an English test recording word by word', { skip: !existsSync(join(realModel, 'test_wavs', 'en.wav')) && 'local timings not set up' }, async () => {
  const film = join(tmp, 'film-real');
  mkdirSync(film, { recursive: true });
  writeFileSync(join(film, 'voice.txt'), 'Ask not what your country can do for you,\nask what you can do for your country.\n');
  await run(process.execPath, [join(here, '..', 'scripts', 'voice.mjs'), film, '--align', join(realModel, 'test_wavs', 'en.wav'), '--local']);
  const j = JSON.parse(readFileSync(join(film, 'voice', 'words.json'), 'utf8'));
  assert.equal(j.words.length, 17);
  assert.equal(j.lines.length, 2);
  assert.ok(j.lines[1].start > 1.5 && j.lines[1].start < 2.5, `second line starts at ${j.lines[1].start}`);
  for (let i = 1; i < j.words.length; i++) assert.ok(j.words[i].start >= j.words[i - 1].start);
});
