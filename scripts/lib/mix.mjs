// The final mix of a film that has music or a voice: voice, music and effects become one track at the owner's loudness.
// Everything is measured from the files first, so a loud or a quiet track, or a quiet voice take, ends up in the same place:
//
//   voice    set to VOICE_LUFS, evened out by a gentle compressor
//   music    alone: as it is. Under a voice: BED_DB below it in the pauses, and lowered while somebody speaks, most in the
//            range that carries the words (300 Hz to 4 kHz), only as far as each stretch of speech needs
//   effects  at the gains written in sound/effects.json, the music's dips before an impact included
//   master   ONE fixed gain to the target loudness, then a limiter. No loudnorm: its one-pass mode rides the volume, and
//            a planned 12 dB build in the music came out as 2 dB (28 Dec 2026, research/2026-12-28-sound-mix.md)
//
// Films with effects only do not come here: effectsBus (effects.mjs) keeps their gains as written.
// scripts/check-sound.mjs rebuilds the same parts from the recipe beside the video and fails a film whose voice drowns.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dipChain, effectChain } from './effects.mjs';

const RATE = 48000;
const TEXT = { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 };
export const PEAK_MAX = -2;       // dBTP in the finished file (references/music.md)
const VOICE_LUFS = -17;           // where the voice sits before the master gain
const BED_DB = 7;                 // music this far under the voice while nobody speaks
export const WORDS_CLEAR_DB = 12; // aimed at: voice over music in the speech range, on every stretch of speech
const DUCK_MIN = 4, DUCK_MAX = 20; // the music always steps back a little, and never vanishes
const DOWN = 0.25, UP = 0.6;      // s: how fast the music steps back before a word, and returns after the last one
const AHEAD = 0.1;                // s: the music is down this long before the first word, and stays down this long after
const BRIDGE = 1.2;               // s: a shorter pause does not bring the music back (it would pump)
const SPEECH = 'highpass=f=300,lowpass=f=4000';
const STEREO = `aformat=sample_rates=${RATE}:channel_layouts=stereo`;

function ffmpeg(args, opts = TEXT) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-nostdin', ...args], opts);
  if (r.error) throw new Error(`ffmpeg could not start: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`the sound could not be mixed: ${String(r.stderr).trim().split('\n').slice(-3).join(' ')}`);
  return r;
}

/** Integrated loudness (LUFS) and true peak (dBTP) of a file, or of a part of it. -Infinity when there is nothing to hear. */
export function measure(file, { from = 0, length, filter } = {}) {
  const { stderr } = ffmpeg(['-ss', String(from), ...(length ? ['-t', String(length)] : []), '-i', file, '-vn', '-af',
    `${filter ? `${filter},` : ''}ebur128=peak=true`, '-f', 'null', '-']);
  const s = stderr.slice(stderr.lastIndexOf('Summary:'));
  const num = (re) => { const n = Number(s.match(re)?.[1]); return Number.isFinite(n) ? n : -Infinity; };
  const lufs = num(/I:\s+(-?[\d.]+) LUFS/);
  return { lufs: lufs <= -70 ? -Infinity : lufs, peak: num(/Peak:\s+(-?[\d.]+) dBFS/) }; // the meter's floor is -70
}

/** Samples of a file, mixed to mono unless `channels` says otherwise. */
export function samples(file, { filter, channels = 1, rate = 16000 } = {}) {
  const { stdout } = ffmpeg(['-v', 'error', '-i', file, '-vn', ...(filter ? ['-af', filter] : []), '-ac', String(channels), '-ar', String(rate),
    '-f', 'f32le', '-'], { maxBuffer: 2 ** 31 - 1 });
  return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length - (stdout.length % 4)));
}

/** Level in dB (RMS) of samples between two times. */
export function level(s, rate, a, b) {
  const i = Math.max(0, Math.round(a * rate)), j = Math.min(s.length, Math.round(b * rate));
  if (j <= i) return -Infinity;
  let e = 0;
  for (let k = i; k < j; k++) e += s[k] * s[k];
  return e > 0 ? 10 * Math.log10(e / (j - i)) : -Infinity;
}

/**
 * When somebody speaks: [[start, end], ...] in seconds, read from the voice itself (its level in 20 ms steps), so a
 * recording without word timings works too. Quiet is 25 dB under the voice's own loud parts.
 */
export function speech(voice, rate = 16000) {
  const step = 0.02, n = Math.floor(voice.length / (rate * step));
  const lv = Array.from({ length: n }, (_, i) => level(voice, rate, i * step, (i + 1) * step));
  const loud = lv.filter((x) => x > -70).sort((a, b) => a - b);
  if (!loud.length) return [];
  const floor = loud[Math.floor(loud.length * 0.9)] - 25;
  const out = [];
  for (let i = 0; i < n; i++) {
    if (lv[i] < floor) continue;
    const a = i * step, last = out[out.length - 1];
    if (last && a - last[1] < 0.25) last[1] = a + step; else out.push([a, a + step]);
  }
  return out.filter(([a, b]) => b - a >= 0.08).map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]);
}

/** Stretches of speech, with the short pauses between them closed: the music stays down through those. */
export function windows(spoken) {
  const out = [];
  for (const [a, b] of spoken) {
    const last = out[out.length - 1];
    if (last && a - last[1] < BRIDGE) last[1] = b; else out.push([a, b]);
  }
  return out;
}

/** How far voice is above music in the speech range, for each piece of speech (long ones in pieces of at most 3 s). */
export function clearance(voice, music, rate, spoken) {
  return spoken.flatMap(([a, b]) => {
    const n = Math.ceil((b - a) / 3);
    return Array.from({ length: n }, (_, i) => {
      const from = a + ((b - a) * i) / n, to = a + ((b - a) * (i + 1)) / n;
      return { from, to, db: level(voice, rate, from, to) - level(music, rate, from, to) };
    });
  });
}

/** ffmpeg expression: the gain over time that lowers the music by each window's depth × share. */
export function duckExpr(wins, share = 1) {
  if (!wins.length) return '1';
  const f = (x) => x.toFixed(3);
  return `pow(10,-(${wins.map(({ from, to, depth }) => `${(depth * share).toFixed(2)}*clip(min((t-${f(from - AHEAD - DOWN)})/${DOWN},(${f(to + AHEAD + UP)}-t)/${UP}),0,1)`).join('+')})/20)`;
}

/**
 * Builds the mix as a WAV. inputs: { audio, audioFrom, voice, voiceOffset, sfx (loadEffects), length (s), fade (s), loudness }.
 * Returns { file, report, parts, cleanup() }: parts are the voice and music as they went into the mix (check-sound.mjs
 * measures them), report the numbers. The caller calls cleanup() when it has read the file.
 */
export function buildMix({ audio, audioFrom = 0, voice, voiceOffset = 0, sfx = null, length, fade = 0.5, loudness = -14 }) {
  if (!(length > 0)) throw new Error('the mix needs the length of the film');
  if (!audio && !voice) throw new Error('buildMix is for films with music or a voice');
  const dir = mkdtempSync(join(tmpdir(), 'film-mix-'));
  const cleanup = () => rmSync(dir, { recursive: true, force: true });
  try {
    // rounded UP to the millisecond: a mix 0.3 ms shorter than the film made -shortest drop the last frame (14 Dec 2026)
    const end = (Math.ceil(length * 1000 - 1e-6) / 1000).toFixed(3);
    const cut = `apad,atrim=end=${end}`;
    const wav = (name) => join(dir, `${name}.wav`);
    const write = (args, graph, file, map = '[o]') => ffmpeg(['-v', 'error', '-y', ...args, '-filter_complex', graph, '-map', map, '-c:a', 'pcm_f32le', file]);
    const report = { length: Number(end), loudness };
    let spoken = [], wins = [];

    if (voice) {
      const v = measure(voice, { from: voiceOffset, length });
      if (v.lufs === -Infinity) report.voiceSilent = true;
      const gain = v.lufs === -Infinity ? 0 : VOICE_LUFS - v.lufs;
      write(['-ss', String(voiceOffset), '-i', voice],
        `[0:a]${STEREO},highpass=f=80,volume=${gain.toFixed(2)}dB,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=1.6,alimiter=limit=0.4:level=0:attack=3:release=80,${cut}[o]`, wav('voice'));
      spoken = report.voiceSilent ? [] : speech(samples(wav('voice')));
      report.spoken = spoken;
    }

    if (audio) {
      const from = ['-ss', String(audioFrom), '-i', audio];
      if (!voice || !spoken.length) write(from, `[0:a]${STEREO},${cut}[o]`, wav('music'));
      else {
        const m = measure(audio, { from: audioFrom, length });
        const bed = m.lufs === -Infinity ? 0 : VOICE_LUFS - BED_DB - m.lufs;
        write(from, `[0:a]${STEREO},volume=${bed.toFixed(2)}dB,${cut}[o]`, wav('bed'));
        // how far each stretch of speech needs the music to step back
        const heard = samples(wav('voice'), { filter: SPEECH });
        // three bands that add up flat again: the words' range steps back fully, the lows and highs less, so the bed stays full
        const band = (i, name, share) => `[${i}]asetnsamples=n=256,volume='${duckExpr(wins, share)}':eval=frame[${name}]`;
        const lower = () => write(['-i', wav('bed')], `[0:a]acrossover=split=300 4000:order=4th[a][b][c];${band('a', 'lo', 0.45)};${band('b', 'mi', 1)};${band('c', 'hi', 0.65)};[lo][mi][hi]amix=inputs=3:normalize=0,${cut}[o]`, wav('music'));
        const worst = (gaps, w) => Math.min(...gaps.filter((g) => g.from >= w.from - 0.01 && g.to <= w.to + 0.01).map((g) => g.db));
        const clamp = (d) => Math.min(DUCK_MAX, Math.max(DUCK_MIN, d));
        const bare = clearance(heard, samples(wav('bed'), { filter: SPEECH }), 16000, spoken);
        wins = windows(spoken).map(([a, b]) => ({ from: a, to: b, depth: 0 }));
        for (const w of wins) w.depth = clamp(WORDS_CLEAR_DB - worst(bare, w));
        lower();
        // the ramps and the gentler lows and highs leave a little: measure once more and take off what is still missing
        const left = clearance(heard, samples(wav('music'), { filter: SPEECH }), 16000, spoken);
        const short = wins.map((w) => WORDS_CLEAR_DB - worst(left, w));
        if (short.some((x) => x > 0.3)) { wins.forEach((w, i) => { if (short[i] > 0) w.depth = clamp(w.depth + 1.5 * short[i]); }); lower(); }
        report.duck = wins.map((w) => ({ from: w.from, to: w.to, db: +w.depth.toFixed(1) }));
      }
    }

    // everything together, at the gains above
    const inputs = [], graph = [], ins = [];
    const add = (file, chain) => { graph.push(`[${inputs.length / 2}:a]${chain}[i${ins.length}]`); ins.push(`[i${ins.length}]`); inputs.push('-i', file); };
    if (voice) add(wav('voice'), 'anull');
    if (audio) add(wav('music'), sfx?.dips?.length ? dipChain(sfx.dips, sfx.dipDb) : 'anull');
    for (const e of sfx?.effects ?? []) add(e.file, effectChain(e));
    graph.push(`${ins.join('')}amix=inputs=${ins.length}:duration=first:normalize=0,atrim=end=${end}[o]`);
    write(inputs, graph.join(';'), wav('raw'));

    // master: one fixed gain, then the limiter at 4x the sample rate so it sees the peaks between samples. The limiter
    // takes a little loudness and AAC adds a little peak, so both are measured on an AAC copy and corrected.
    const raw = measure(wav('raw')).lufs;
    let gain = raw === -Infinity ? 0 : loudness - raw, limit = 0.7, got = null;
    const fadeOut = fade > 0 ? `afade=t=out:st=${Math.max(0, length - fade).toFixed(3)}:d=${fade},` : '';
    for (let i = 0; i < 6; i++) {
      write(['-i', wav('raw')], `[0:a]volume=${gain.toFixed(2)}dB,${fadeOut}aresample=${RATE * 4},alimiter=limit=${limit.toFixed(3)}:level=0:attack=2:release=60,aresample=${RATE}[o]`, wav('mix'));
      ffmpeg(['-v', 'error', '-y', '-i', wav('mix'), '-c:a', 'aac', '-b:a', '320k', join(dir, 'mix.m4a')]);
      got = measure(join(dir, 'mix.m4a'));
      if (raw === -Infinity) break;
      const off = loudness - got.lufs, over = got.peak - (PEAK_MAX - 0.2);
      if (Math.abs(off) <= 0.3 && over <= 0) break;
      if (over > 0) limit *= 10 ** (-over / 20);
      // past +6 dB of extra push the limiter only flattens; a spiky track may stay quieter instead (check-sound says so)
      gain = Math.min(gain + off, loudness - raw + 6);
    }
    Object.assign(report, { gain: +gain.toFixed(1), lufs: got.lufs, peak: got.peak });
    return { file: wav('mix'), parts: { voice: voice ? wav('voice') : null, music: audio ? wav('music') : null }, report, cleanup };
  } catch (e) { cleanup(); throw e; }
}

/** Voice over music in the speech range for a built mix: [{ from, to, db }], [] without both. */
export function voiceClearance({ parts, report }) {
  if (!parts.voice || !parts.music || !report.spoken?.length) return [];
  return clearance(samples(parts.voice, { filter: SPEECH }), samples(parts.music, { filter: SPEECH }), 16000, report.spoken);
}
