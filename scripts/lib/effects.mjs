// Sound effects placed on the picture: reads <film>/sound/effects.json and turns it into what the encoder mixes.
//
// effects.json (references/music.md, "Placing effects"):
//   {
//     "impacts": [18.3],          // film seconds where the music dips just before a hit (optional)
//     "dipDb": -6, "dipLead": 0.14, // how far and how long before each impact the music dips (optional)
//     "masterDb": 0,              // effects-only films: one fixed gain on the whole mix, no loudness normalising (optional)
//     "compress": { "thresholdDb": -30, "ratio": 2.5 }, // effects-only films: a gentle bus compressor before masterDb (optional)
//     "effects": [
//       { "file": "boom.wav", "hit": 18.3, "lead": 0.33, "gain": -2.5, "in": 0, "out": 3.2, "fadeIn": 0.01, "fadeOut": 0.6 }
//     ]
//   }
// hit: the film second the effect's transient must land on (the contact frame). lead: seconds from the start of the
// trimmed clip to its transient, so the file starts at hit - lead. in/out: trim of the source file (out optional).
// gain in dB. Files live in <film>/sound/; each one needs its licence record (references/music.md).
import { existsSync, readFileSync } from 'node:fs';
import { join, relative, resolve, isAbsolute } from 'node:path';

const num = (v, name, where, { min = -Infinity, fallback } = {}) => {
  if (v === undefined) {
    if (fallback !== undefined) return fallback;
    throw new Error(`${where}: "${name}" is missing`);
  }
  if (typeof v !== 'number' || !Number.isFinite(v) || v < min) throw new Error(`${where}: "${name}" must be a number ≥ ${min}, got ${JSON.stringify(v)}`);
  return v;
};

/**
 * Parses and checks effects.json. `offset` is where the rendered part starts in film seconds (a --from render), so
 * the times come out relative to the rendered video. Returns { effects: [{ file, start, in, out, gain, fadeIn, fadeOut }],
 * dips: [[from, to]], dipDb } or null when the film has no effects.json.
 */
export function loadEffects(filmRoot, offset = 0) {
  const dir = join(filmRoot, 'sound');
  const f = join(dir, 'effects.json');
  if (!existsSync(f)) return null;
  let j;
  try { j = JSON.parse(readFileSync(f, 'utf8')); } catch (e) { throw new Error(`${f} is not valid JSON: ${e.message}`); }
  return parseEffects(j, dir, offset, f);
}

export function parseEffects(j, dir, offset = 0, where = 'effects.json') {
  if (!j || typeof j !== 'object') throw new Error(`${where} must hold an object with "effects"`);
  const list = j.effects ?? [];
  if (!Array.isArray(list)) throw new Error(`${where}: "effects" must be a list`);
  const effects = [];
  list.forEach((e, i) => {
    const w = `${where} effect ${i + 1}`;
    if (!e || typeof e.file !== 'string' || !e.file) throw new Error(`${w}: "file" (a file in the film's sound folder) is missing`);
    const file = resolve(dir, e.file);
    const rel = relative(dir, file);
    if (rel.startsWith('..') || isAbsolute(rel)) throw new Error(`${w}: "${e.file}" is outside the film's sound folder`);
    if (!existsSync(file)) throw new Error(`${w}: no file at ${file}`);
    const hit = num(e.hit, 'hit', w, { min: 0 });
    const lead = num(e.lead, 'lead', w, { min: 0, fallback: 0 });
    let from = num(e.in, 'in', w, { min: 0, fallback: 0 });
    const out = e.out === undefined ? undefined : num(e.out, 'out', w, { min: 0 });
    if (out !== undefined && out <= from) throw new Error(`${w}: "out" (${out}) must be after "in" (${from})`);
    let start = hit - lead - offset;
    if (start < 0) { from += -start; start = 0; } // a part render that begins inside the effect
    if (out !== undefined && from >= out) return; // the whole effect is before the rendered part
    effects.push({ file, start, hitAt: hit - offset, in: from, out, gain: num(e.gain, 'gain', w, { fallback: 0 }),
      fadeIn: num(e.fadeIn, 'fadeIn', w, { min: 0, fallback: 0 }), fadeOut: num(e.fadeOut, 'fadeOut', w, { min: 0, fallback: 0 }) });
  });
  const impacts = j.impacts ?? [];
  if (!Array.isArray(impacts)) throw new Error(`${where}: "impacts" must be a list of film seconds`);
  const dipLead = num(j.dipLead, 'dipLead', where, { min: 0, fallback: 0.14 });
  const dipDb = num(j.dipDb, 'dipDb', where, { fallback: -6 });
  const dips = impacts.map((t, i) => num(t, `impacts[${i}]`, where, { min: 0 }) - offset)
    .filter((t) => t > 0).map((t) => [Math.max(0, t - dipLead), t]);
  const masterDb = num(j.masterDb, 'masterDb', where, { fallback: 0 });
  let compress = null;
  if (j.compress !== undefined) {
    const c = j.compress, w = `${where} compress`;
    if (!c || typeof c !== 'object') throw new Error(`${w} must be an object like { "thresholdDb": -30, "ratio": 2.5 }`);
    compress = { thresholdDb: num(c.thresholdDb, 'thresholdDb', w, { fallback: -30 }), ratio: num(c.ratio, 'ratio', w, { min: 1, fallback: 2.5 }),
      attack: num(c.attack, 'attack', w, { min: 0.01, fallback: 15 }), release: num(c.release, 'release', w, { min: 0.01, fallback: 300 }),
      knee: num(c.knee, 'knee', w, { min: 1, fallback: 6 }) };
    if (compress.knee > 8) throw new Error(`${w}: "knee" must be 1-8`);
  }
  return { effects, dips, dipDb, masterDb, compress };
}

/** ffmpeg filter chain for one effect, from its input to a stereo 48 kHz stream that starts at the right time. */
export function effectChain(e) {
  const f = [`atrim=start=${e.in}${e.out !== undefined ? `:end=${e.out}` : ''}`, 'asetpts=PTS-STARTPTS'];
  if (e.fadeIn > 0) f.push(`afade=t=in:d=${e.fadeIn}`);
  if (e.fadeOut > 0 && e.out !== undefined) f.push(`afade=t=out:st=${Math.max(0, e.out - e.in - e.fadeOut).toFixed(3)}:d=${e.fadeOut}`);
  f.push('aformat=sample_rates=48000:channel_layouts=stereo', `volume=${e.gain}dB`);
  if (e.start > 0) f.push(`adelay=delays=${Math.round(e.start * 1000)}:all=1`);
  f.push('apad');
  return f.join(',');
}

/**
 * The bus after the effects are mixed, for an effects-only film (no music, no voice). No loudnorm: its dynamic mode
 * lifts the quiet gaps, and the limiter then flattened every hit to one peak, so a lamp click was as loud as a roof
 * caving in (Alexandria film, 18 Dec 2026). Instead: an optional gentle compressor (effects.json "compress"), one fixed
 * gain (masterDb) and a limiter that only catches stray peaks. Without the compressor the film keeps every gain as
 * written but came out at -24 LUFS, quiet on a phone; a slow 2.5:1 compressor lifts the beds and small sounds a few dB
 * against the hits and keeps their order. The renderer and scripts/sfx-preview.mjs both use this, so they never drift.
 */
export function effectsBus(sfx) {
  const f = [];
  const c = sfx?.compress;
  if (c) f.push(`acompressor=threshold=${c.thresholdDb}dB:ratio=${c.ratio}:attack=${c.attack}:release=${c.release}:knee=${c.knee}:detection=rms`);
  f.push(`volume=${sfx?.masterDb ?? 0}dB`, 'alimiter=limit=0.7:level=0:attack=5:release=200');
  return f;
}

/** The music's dips before each impact, as volume filters (empty when there are none). */
export function dipChain(dips, dipDb) {
  return dips.map(([a, b]) => `volume=volume=${dipDb}dB:enable='between(t,${a.toFixed(3)},${b.toFixed(3)})'`).join(',');
}
