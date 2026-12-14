#!/usr/bin/env node
// voice.mjs: makes a film's voice track and the time of every spoken word, so pictures and captions land on words.
//
//   node scripts/voice.mjs <film> [--voice-id ID] [--script voice.txt]                          generate with Fish Audio S3 Pro
//   node scripts/voice.mjs <film> --service elevenlabs --voice-id ID [--model eleven_v4]           generate with ElevenLabs
//   node scripts/voice.mjs <film> --align <recording.wav|mp3> [--script voice.txt]             time a recording you made
//   node scripts/voice.mjs <film> --align <recording.wav|mp3> --local                         the same, free, on this computer
//
// Fish Audio is the default (owner, 2 Dec 2026): its S3 Pro ties Eleven v4 in blind tests (Artificial Analysis, 1342 ± 20
// against 1340 ± 14) at about a fifth of the price, pay as you go, with word timestamps (references/voice.md).
// --align uses ElevenLabs' forced alignment (Fish has none that we found), so it needs the ElevenLabs key. With --local it
// runs NVIDIA's Parakeet on this computer instead (vendor/local_words.py; set up once with scripts/setup-local-timings.sh):
// no key, no cost, nothing uploaded, 25 European languages.
//
// Input: <film>/voice.txt, one spoken sentence per line (a beat each). Delivery tags such as [excited] or
// [whispering] may sit in a line (both services take them); they are spoken as direction, never shown or timed as words.
// Output: <film>/voice/voice.mp3 and <film>/voice/words.json:
//   { audio, duration, lines: [{ text, start, end }], words: [{ text, start, end, line }] }   (seconds)
// words are the SCRIPT's words (tags left out), each timed: split or unspoken ones share the gap between their neighbours.
// The film reads it with /lib/voice.js. The keys come from FISH_API_KEY / ELEVENLABS_API_KEY or
// ~/.config/animation-studio/fish-key / elevenlabs-key (one line, chmod 600). They are never printed.
// Fish: POST https://api.fish.audio/v1/tts/stream/with-timestamp (header model: s3-pro; Authorization: Bearer <key>):
// a Server-Sent Events stream, each event { audio_base64, alignment: { segments: [{ text, start, end }] }, chunk_seq,
// chunk_audio_offset_sec }; the audio is every chunk joined in order, and a chunk's latest snapshot holds its words,
// at segment time + the chunk's offset (docs.fish.audio, read 2 Dec 2026).
//
// Endpoints (ElevenLabs docs, read 2 Dec 2026): POST /v1/text-to-dialogue/with-timestamps (eleven_v4's long-form route:
// audio_base64 + alignment {characters, character_start_times_seconds, character_end_times_seconds}) and
// POST /v1/forced-alignment (multipart file + text → words [{text, start, end, loss}]). Whether v4 also answers on the
// older /v1/text-to-speech/{voice}/with-timestamps was not confirmed; this script does not use it.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const SERVICES = {
  fish: { name: 'Fish Audio', env: 'FISH_API_KEY', file: 'fish-key', base: 'https://api.fish.audio', model: 's3-pro' },
  elevenlabs: { name: 'ElevenLabs', env: 'ELEVENLABS_API_KEY', file: 'elevenlabs-key', base: 'https://api.elevenlabs.io', model: 'eleven_v4' },
};

/** A key is printable ASCII with no spaces; anything else would surface in a header error (and so in output). Never echoed. */
function checkKey(key, where) {
  if (!/^[\x21-\x7e]+$/.test(key)) throw new Error(`${where} is not a valid key (spaces, line breaks or other characters inside it): save it again as one line.`);
  return key;
}

/** The service's API key: from its environment variable, else its file in ~/.config/animation-studio (chmod 600). */
export function readKey(service = 'elevenlabs') {
  const sv = SERVICES[service];
  if (process.env[sv.env]) return checkKey(process.env[sv.env].trim(), sv.env);
  const file = join(homedir(), '.config', 'animation-studio', sv.file);
  if (existsSync(file)) {
    const mode = statSync(file).mode & 0o077;
    if (mode) throw new Error(`${file} can be read by other users; run: chmod 600 ${file}`);
    return checkKey(readFileSync(file, 'utf8').trim(), file);
  }
  throw new Error(`No ${sv.name} key. Put it in ${file} (one line, chmod 600) or the ${sv.env} variable.`);
}

/**
 * Fish's timestamp stream → { audio, words }. Events are separated by blank lines; their data lines hold JSON. The
 * audio is every audio_base64 joined in order; each chunk_seq's LAST alignment snapshot replaces its earlier ones, and
 * its segment times are moved by its chunk_audio_offset_sec onto the whole audio's timeline.
 */
export function parseFishStream(text) {
  const events = [];
  for (const block of String(text).split(/\r?\n\r?\n/)) {
    const rows = block.split(/\r?\n/);
    const type = (rows.find((l) => l.startsWith('event:')) ?? 'event: message').slice(6).trim();
    const data = rows.filter((l) => l.startsWith('data:')).map((l) => l.slice(5).replace(/^ /, '')).join('\n').trim();
    if (type === 'error') throw new Error(`Fish Audio stopped mid-stream: ${data.slice(0, 300) || 'an error event'}`);
    if (type !== 'message') continue; // as Fish's own SDK does
    if (!data || data === '[DONE]') continue;
    try { events.push(JSON.parse(data)); } catch { throw new Error(`Fish Audio sent a stream event that is not JSON: ${data.slice(0, 120)}`); }
  }
  const audio = Buffer.concat(events.filter((e) => e.audio_base64).map((e) => Buffer.from(e.audio_base64, 'base64')));
  const snaps = new Map();
  for (const e of events) {
    if (!Array.isArray(e.alignment?.segments)) continue;
    snaps.set(e.chunk_seq ?? 0, { segments: e.alignment.segments, offset: Number(e.chunk_audio_offset_sec ?? 0) });
  }
  const words = [...snaps.keys()].sort((a, b) => a - b).flatMap((k) => {
    const { segments, offset } = snaps.get(k);
    return segments.filter((sg) => /\S/.test(sg.text ?? '')).map((sg) => ({ text: String(sg.text).trim(), start: round(sg.start + offset), end: round(sg.end + offset) }));
  });
  return { audio, words };
}

/** Script lines without their [delivery tags], for showing and timing. */
export const spokenText = (line) => line.replace(/\[[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();
// letters and digits only: the services rewrite apostrophes (Fish returns "Its" for "It's", "Ive" for "I've")
const norm = (w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Character alignment → words. Characters inside [tags] are skipped; a word is a run of non-space characters.
 * Returns [{ text, start, end, charIndex }].
 */
export function wordsFromAlignment({ characters, character_start_times_seconds: starts, character_end_times_seconds: ends }) {
  if (!Array.isArray(characters) || characters.length !== starts?.length || characters.length !== ends?.length) {
    throw new Error('The voice service returned no usable alignment (characters and times differ in length).');
  }
  const out = [];
  let cur = null, inTag = false;
  for (let i = 0; i < characters.length; i++) {
    const ch = characters[i];
    if (ch === '[') { inTag = true; if (cur) { out.push(cur); cur = null; } continue; }
    if (inTag) { if (ch === ']') inTag = false; continue; }
    if (/\s/.test(ch)) { if (cur) { out.push(cur); cur = null; } continue; }
    if (!cur) cur = { text: '', start: starts[i], end: ends[i], charIndex: i };
    cur.text += ch;
    cur.end = ends[i];
  }
  if (cur) out.push(cur);
  return out;
}

/**
 * Assigns each timed word to its script line by walking both in order (robust to the service normalising text, e.g.
 * "$5" → "five dollars": an unmatched word keeps the current line). Returns { lines, words }.
 */
export function attachLines(scriptLines, timed) {
  // words.json holds the SCRIPT's words, each with a time, so captions show one word per timed word. A spoken word that
  // matches a script word (within a few words ahead, so one rewritten word does not derail the rest) gives it its time;
  // script words the service split ("$42.50" → "42" "50") or never says ("—") share the gap between their neighbours.
  const expected = [];
  scriptLines.forEach((l, li) => spokenText(l).split(' ').filter(Boolean).forEach((text) => expected.push({ text, w: norm(text), line: li, start: null, end: null })));
  let e = 0;
  for (const tw of timed) {
    const n = norm(tw.text);
    if (!n) continue;
    for (let j = e; j < Math.min(expected.length, e + 4); j++) {
      if (expected[j].w === n) { expected[j].start = round(tw.start); expected[j].end = round(tw.end); e = j + 1; break; }
    }
  }
  const matched = new Set(expected.filter((x) => x.start !== null).map((x) => x.line));
  const missing = scriptLines.findIndex((_, li) => !matched.has(li));
  if (missing >= 0) throw new Error(`No spoken words were matched to line ${missing + 1} ("${spokenText(scriptLines[missing])}"). Check the script and the audio match.`);
  for (let i = 0; i < expected.length;) {
    if (expected[i].start !== null) { i++; continue; }
    let j = i;
    while (j < expected.length && expected[j].start === null) j++;
    const prev = expected[i - 1], next = expected[j], m = j - i;
    const t0 = prev ? prev.end : Math.max(0, next.start - 0.3 * m);
    const t1 = next ? next.start : t0 + 0.3 * m;
    for (let k = 0; k < m; k++) { expected[i + k].start = round(t0 + ((t1 - t0) * k) / m); expected[i + k].end = round(t0 + ((t1 - t0) * (k + 1)) / m); }
    i = j;
  }
  const words = expected.map(({ text, start, end, line }) => ({ text, start, end, line }));
  const lines = scriptLines.map((l, li) => {
    const ws = words.filter((w) => w.line === li);
    return { text: spokenText(l), start: ws[0].start, end: ws[ws.length - 1].end };
  });
  return { lines, words };
}
const round = (x) => Math.round(x * 1000) / 1000;

/** Where setup-local-timings.sh puts the Python environment for --local. */
export const LOCAL_PYTHON = join(homedir(), '.cache', 'animation-studio', 'timings', 'venv', 'bin', 'python');

/** vendor/local_words.py's output (JSON [{ text, start, end }]) → timed words, checked; the same shape the services give. */
export function parseLocalWords(stdout) {
  let j;
  try { j = JSON.parse(String(stdout)); } catch { throw new Error('The local word timer printed something that is not JSON.'); }
  if (!Array.isArray(j)) throw new Error('The local word timer gave no list of words.');
  return j.filter((w) => /\S/.test(w?.text ?? '') && Number.isFinite(w.start) && Number.isFinite(w.end))
    .map((w) => ({ text: String(w.text).trim(), start: w.start, end: w.end }));
}

/** Times a recording on this computer (Parakeet via sherpa-onnx). Returns timed words as heard. */
export function localTimings(rec, { python = LOCAL_PYTHON } = {}) {
  if (!existsSync(python)) throw new Error('Free local timings are not set up yet: run  bash scripts/setup-local-timings.sh  once (a 465 MB download, about 750 MB on disk).');
  const script = join(dirname(fileURLToPath(import.meta.url)), '..', 'vendor', 'local_words.py');
  const r = spawnSync(python, ['-I', script, rec], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`The local word timer stopped: ${(r.stderr || r.stdout || '').trim().slice(-400)}`);
  return parseLocalWords(r.stdout);
}

async function post(url, key, body, isForm = false) {
  const res = await fetch(url, {
    method: 'POST',
    headers: isForm ? { 'xi-api-key': key } : { 'xi-api-key': key, 'content-type': 'application/json' },
    body: isForm ? body : JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`ElevenLabs answered HTTP ${res.status} at ${new URL(url).pathname}: ${text.slice(0, 300)}`);
  try { return JSON.parse(text); } catch { throw new Error(`ElevenLabs answered with something that is not JSON at ${new URL(url).pathname}`); }
}

async function main() {
  const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: {
    'voice-id': { type: 'string' }, model: { type: 'string' }, script: { type: 'string', default: 'voice.txt' },
    align: { type: 'string' }, 'api-base': { type: 'string' }, seed: { type: 'string', default: '7' },
    service: { type: 'string', default: 'fish' }, local: { type: 'boolean', default: false },
  } });
  const fail = (m) => { console.error(m); process.exit(1); };
  if (positionals.length !== 1) fail('Usage: node scripts/voice.mjs <film> [--service fish|elevenlabs] [--voice-id ID] [--model s3-pro] | --align <recording> [--local]');
  if (values.local && !values.align) fail('--local times a recording you already have: use it with --align <recording>.');
  if (!SERVICES[values.service]) fail(`--service must be fish or elevenlabs, got ${values.service}`);
  const service = values.align ? 'elevenlabs' : values.service; // forced alignment is ElevenLabs'
  const sv = SERVICES[service];
  const model = values.model ?? sv.model;
  // Fish quietly uses another model for a name it does not know (its docs), so a typo would change the voice unseen
  const FISH_MODELS = ['s3-pro', 's3-pro-free', 's2.1-pro', 's2.1-pro-free', 's2-pro', 'drama-3', 's1']; // s2.1-pro-free: free, named in Fish's own 402 answer (2 Dec 2026)
  if (service === 'fish' && !FISH_MODELS.includes(model)) fail(`--model must be one of ${FISH_MODELS.join(', ')} for Fish (got ${model})`);
  const film = resolve(positionals[0]);
  const scriptPath = join(film, values.script);
  if (!existsSync(scriptPath)) fail(`No ${values.script} in ${film}: write one spoken sentence per line first.`);
  const scriptLines = readFileSync(scriptPath, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);
  const outDir = join(film, 'voice');
  mkdirSync(outDir, { recursive: true });
  const key = values.local ? null : readKey(service);
  const base = (values['api-base'] ?? sv.base).replace(/\/$/, '');
  let timed, audioName, saveAudio;

  if (values.align) {
    const rec = resolve(values.align);
    if (!existsSync(rec)) fail(`No recording at ${rec}`);
    const form = new FormData();
    const recBytes = readFileSync(rec); // read once: what is timed is what is saved
    if (values.local) {
      timed = localTimings(rec);
    } else {
      form.append('file', new Blob([recBytes]), basename(rec));
      form.append('text', scriptLines.map(spokenText).join(' '));
      const j = await post(`${base}/v1/forced-alignment`, key, form, true);
      if (!Array.isArray(j.words)) fail('The alignment answer has no words list.');
      timed = j.words.filter((w) => /\S/.test(w.text ?? '')).map((w) => ({ text: String(w.text).trim(), start: w.start, end: w.end }));
    }
    // the kept-aside scratch file becomes the film's voice.mp3 once timed, so a later take can never overwrite a timed file
    audioName = basename(rec) === 'voice.untimed.mp3' ? 'voice.mp3' : basename(rec);
    saveAudio = () => { // only once its timings are good; written aside, then renamed, so a cut-off write never replaces a good file
      const t = join(outDir, `.${audioName}.${process.pid}.tmp`);
      writeFileSync(t, recBytes);
      renameSync(t, join(outDir, audioName));
    };
  } else if (service === 'fish') {
    const text = scriptLines.join(' ');
    const res = await fetch(`${base}/v1/tts/stream/with-timestamp`, {
      method: 'POST',
      headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json', model },
      body: JSON.stringify({ text, format: 'mp3', normalize: true, latency: 'balanced', ...(values['voice-id'] ? { reference_id: values['voice-id'] } : {}) }),
    });
    const body = await res.text();
    if (!res.ok) fail(`Fish Audio answered HTTP ${res.status} at /v1/tts/stream/with-timestamp: ${body.slice(0, 300)}`);
    const { audio, words: fishWords } = parseFishStream(body);
    if (!audio.length) fail('Fish Audio sent no audio.');
    // Paid for, so saved at once, but aside: voice.mp3 + words.json stay a matching pair until the new timings are good.
    const untimed = join(outDir, 'voice.untimed.mp3');
    writeFileSync(untimed, audio);
    if (!fishWords.length) fail(`Fish Audio sent audio but no timings. The audio is saved at ${untimed}; time it with: node scripts/voice.mjs ${film} --align ${untimed} --local (free, on this computer; or without --local, with the ElevenLabs key)`);
    audioName = 'voice.mp3';
    saveAudio = () => renameSync(untimed, join(outDir, audioName));
    timed = fishWords;
  } else {
    if (!values['voice-id']) fail('Pick a voice: --voice-id <id> (from the ElevenLabs voice library; note the choice in NOTES.md).');
    const text = scriptLines.join(' ');
    const j = await post(`${base}/v1/text-to-dialogue/with-timestamps?output_format=mp3_44100_128`, key, {
      inputs: [{ text, voice_id: values['voice-id'] }], model_id: model, seed: Number(values.seed),
    });
    if (!j.audio_base64) fail('The answer has no audio.');
    // Paid for, so saved at once, but aside: voice.mp3 + words.json stay a matching pair until the new timings are good.
    const untimed = join(outDir, 'voice.untimed.mp3');
    writeFileSync(untimed, Buffer.from(j.audio_base64, 'base64'));
    if (!j.alignment) fail(`The answer has audio but no timings. The audio is saved at ${untimed}; time it with: node scripts/voice.mjs ${film} --align ${untimed} --local`);
    audioName = 'voice.mp3';
    saveAudio = () => renameSync(untimed, join(outDir, audioName));
    timed = wordsFromAlignment(j.alignment);
  }
  const { lines, words } = attachLines(scriptLines, timed);
  // the audio and its timings change together: words.json is ready on disk before the audio is swapped in
  const wordsTmp = join(outDir, `words.json.${process.pid}.tmp`);
  const duration = words.length ? words[words.length - 1].end : 0;
  try {
    writeFileSync(wordsTmp, JSON.stringify({ audio: audioName, duration, lines, words }, null, 1));
    saveAudio();
    renameSync(wordsTmp, join(outDir, 'words.json'));
  } catch (e) {
    rmSync(wordsTmp, { force: true });
    throw e;
  }
  console.log(`${join(outDir, audioName)}\n${join(outDir, 'words.json')}  (${words.length} words, ${lines.length} lines, ${duration.toFixed(2)} s)`);
  for (const l of lines) console.log(`  ${l.start.toFixed(2)}–${l.end.toFixed(2)}  ${l.text}`);
}

// Run as a command (also through the ~/.claude/skills symlink: Node gives import.meta.url the real path), not when imported.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main().catch((e) => { console.error(e.message); process.exit(1); });
