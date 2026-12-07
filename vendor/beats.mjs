// Beat grid of a music track, so cuts can land on the beat. Pure Node, no audio library:
//   1. ffmpeg decodes the track to mono 32-bit float at 22,050 Hz;
//   2. onset envelope = energy flux: the rise in (log-compressed) energy from one 256-sample block (11.6 ms) to the next;
//   3. tempo = the autocorrelation peak of that envelope over 70-180 BPM, then refined to 0.01 BPM by scoring a beat
//      comb over the whole track (an integer lag alone is up to 1 BPM off);
//   4. phase = where that comb lines up best; the first beat is the first grid point where the music has started.
// A library's listed BPM, when known, is passed as `hintBpm`. It never overrules what the track itself shows:
//   - it settles a half/double-tempo choice: within ±3% of half or double the measured tempo, that octave is used
//     (the measured value halved or doubled, so the grid keeps the measured precision; it may leave 70-180 BPM);
//   - within ±3% of the measured tempo, it wins only when its fit score is at least the measured tempo's.
// The fit score of a tempo is the mean onset strength at the points of its best-aligned beat comb.
// Vendored from an earlier launch-video skill by the same author; runChild is inlined from its pixels/frames.mjs.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const BIG = 1 << 30;
const tooLong = (what, ms) => new Error(`${what} took longer than ${ms / 1000} s and was stopped, so nothing was judged from it.`);
const failed = (what, e) => new Error(`${what} failed: ${(e.stderr?.toString() || e.message).trim().split('\n').slice(-3).join(' ')}`);
async function runChild(cmd, args, { what, timeoutMs, onSpawn, ...opts }) {
  try {
    const p = run(cmd, args, { maxBuffer: BIG, timeout: timeoutMs, killSignal: 'SIGKILL', ...opts });
    onSpawn?.(p.child);
    return await p;
  } catch (e) {
    if (e.killed || e.code === 'ETIMEDOUT') throw tooLong(what, timeoutMs);
    throw failed(what, e);
  }
}

export const SR = 22_050;
export const HOP = 256; // samples per envelope block: 11.6 ms
export const BPM_RANGE = [70, 180];
export const HINT_TOLERANCE = 0.03;
const DECODE_MS = 5 * 60_000;
// Only the first 10 minutes are read (a launch film's track is 2-4 min): that caps the decoded sound at about 53 MB
// and the beat search at a few seconds of work, however long the file is.
export const MAX_SECONDS = 600;
const FPS = SR / HOP; // envelope blocks per second

/** Mono f32 samples of `file` at 22,050 Hz. */
export async function decodeMono(file) {
  const { stdout } = await runChild('ffmpeg', ['-nostdin', '-v', 'error', '-i', file, '-map', '0:a:0', '-t', String(MAX_SECONDS), '-ac', '1',
    '-ar', String(SR), '-f', 'f32le', '-'], { what: `Reading the music in ${file} (ffmpeg)`, timeoutMs: DECODE_MS, encoding: 'buffer' });
  const buf = Buffer.from(stdout); // a fresh copy is 4-byte aligned for the Float32Array view
  return new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
}

/** Energy-flux onset envelope: o[n] = max(0, log(1 + C·E[n]) − log(1 + C·E[n−1])), E = mean square of block n. */
export function onsetEnvelope(samples) {
  const n = Math.floor(samples.length / HOP);
  const logE = new Float64Array(n);
  for (let b = 0; b < n; b++) {
    let s = 0;
    for (let i = b * HOP; i < (b + 1) * HOP; i++) s += samples[i] * samples[i];
    logE[b] = Math.log1p(1000 * (s / HOP));
  }
  const o = new Float64Array(n);
  for (let b = 0; b < n; b++) o[b] = Math.max(0, logE[b] - (b ? logE[b - 1] : 0)); // silence before the file starts
  return o;
}

export function smooth(o, sigma = 1) {
  const r = Math.ceil(3 * sigma), k = [];
  for (let i = -r; i <= r; i++) k.push(Math.exp(-(i * i) / (2 * sigma * sigma)));
  const out = new Float64Array(o.length);
  for (let i = 0; i < o.length; i++) {
    let s = 0;
    for (let j = -r; j <= r; j++) { const x = i + j; if (x >= 0 && x < o.length) s += o[x] * k[j + r]; }
    out[i] = s;
  }
  return out;
}

const at = (o, x) => { // linear interpolation, 0 outside
  const i = Math.floor(x), f = x - i;
  return (i >= 0 && i < o.length ? o[i] * (1 - f) : 0) + (i + 1 >= 0 && i + 1 < o.length ? o[i + 1] * f : 0);
};

/** Best phase (in blocks, 0 ≤ φ < period), its score (sum over the comb) and fit (mean per comb point). */
export function bestPhase(o, period) {
  let best = { phase: 0, score: -1, fit: 0 };
  for (let ph = 0; ph < period; ph += 0.25) {
    let s = 0, n = 0;
    for (let x = ph; x < o.length; x += period) { s += at(o, x); n++; }
    if (s > best.score) best = { phase: ph, score: s, fit: n ? s / n : 0 };
  }
  return best;
}

/** The tempo the grid uses: the measured one, unless the hint settles an octave or fits at least as well (see the header). */
export function chooseTempo(o, measured, hintBpm) {
  if (!(Number.isFinite(hintBpm) && hintBpm > 0)) return measured;
  const near = (a) => Math.abs(a - hintBpm) / hintBpm <= HINT_TOLERANCE;
  for (const f of [2, 0.5]) if (near(measured * f)) return Math.round(measured * f * 100) / 100;
  if (!near(measured)) return measured;
  const fit = (bpm) => bestPhase(o, (60 * FPS) / bpm).fit;
  return fit(hintBpm) >= fit(measured) ? hintBpm : measured;
}

/** Tempo (BPM) from the envelope: autocorrelation peak over 70-180 BPM, refined by comb scoring. */
function measureTempo(o) {
  const mean = o.reduce((a, b) => a + b, 0) / o.length;
  const c = o.map((v) => v - mean);
  const lagOf = (bpm) => (60 * FPS) / bpm;
  const lo = Math.floor(lagOf(BPM_RANGE[1])), hi = Math.ceil(lagOf(BPM_RANGE[0]));
  let bestLag = -1, bestR = -Infinity;
  for (let L = lo; L <= hi; L++) {
    let r = 0;
    for (let i = L; i < c.length; i++) r += c[i] * c[i - L];
    r /= c.length - L;
    if (r > bestR) { bestR = r; bestLag = L; }
  }
  if (!(bestR > 0)) return null;
  // Refine: the integer lag is within one block of the true period; score combs 0.01 BPM apart around it.
  const b0 = 60 * FPS / (bestLag + 1), b1 = 60 * FPS / Math.max(bestLag - 1, 1);
  let best = { bpm: 60 * FPS / bestLag, score: -1 };
  for (let bpm = Math.max(b0, BPM_RANGE[0]); bpm <= Math.min(b1, BPM_RANGE[1]); bpm += 0.01) {
    const { score } = bestPhase(o, lagOf(bpm));
    if (score > best.score) best = { bpm, score };
  }
  return Math.round(best.bpm * 100) / 100;
}

/**
 * Beat grid of a track: { bpm, firstBeatS, beatsS }. `hintBpm` (a library's listed tempo) is used only as the header says.
 * Throws a plain message when the track has no beat to find (silence, or no repeating onsets in 70-180 BPM).
 */
export async function beatGrid(file, { hintBpm } = {}) {
  const samples = await decodeMono(file);
  const o = smooth(onsetEnvelope(samples));
  const peak = o.reduce((a, b) => Math.max(a, b), 0);
  const measured = peak > 1e-6 ? measureTempo(o) : null;
  if (measured === null) throw new Error(`Found no beat in ${file}: it is silent or has no steady pulse between 70 and 180 BPM.`);
  const bpm = chooseTempo(o, measured, hintBpm);
  const period = (60 * FPS) / bpm;
  const { phase } = bestPhase(o, period);
  // The music starts at the first block whose onset is a tenth of the loudest; a grid point up to a quarter beat
  // before it still counts (an onset is detected slightly after the hit when it builds over two blocks). The search
  // starts one period before the best phase, because that phase can land a few ms short of a full period (the beat
  // really sits at 0 s); a point at most 2 blocks (23 ms) before the file starts is that beat and is put at 0 s.
  let start = 0;
  while (start < o.length && o[start] < 0.1 * peak) start++;
  let x0 = phase - period;
  while (x0 < Math.max(start - period / 4, -2)) x0 += period;
  const durS = samples.length / SR;
  const beatsS = [];
  for (let x = x0; x / FPS < durS; x += period) beatsS.push(Math.max(0, Math.round((x / FPS) * 1000) / 1000));
  return { bpm, firstBeatS: beatsS[0], beatsS };
}
