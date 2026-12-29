#!/usr/bin/env node
// check-sound.mjs: measures the sound of a rendered film and FAILS it when something is wrong. Films with music or a
// voice; an effects-only film gets the checks that fit it. Needs ffmpeg, no Chrome, no set-up.
//
//   node scripts/check-sound.mjs <rendered.mp4>
//
// render.mjs runs it after every video and writes the recipe it reads, <rendered>.sound.json: which files went in, from
// when, at which loudness. The voice and the music are built again from that recipe, because they can't be told apart
// inside the finished video, and the video's own sound is compared with the result (an old or missing track shows up).
//
// FAIL (exit 1)
//   no sound               the video has none, or it is silent
//   loudness               more than 2 LU from the target (-14 LUFS: the owner's -16 to -12). Effects only: not judged
//   true peak              over -2 dBTP
//   voice over music       under 10 dB in the range that carries words (300 Hz to 4 kHz) on any stretch of speech
//   other sound            the video's sound is not the one the recipe makes
//   effect missing         an effect is silent, or over before its own hit
//   unplanned silence      1 s or more of nothing (-60 dB) while there is music. A planned one goes in sound/effects.json:
//                          "silences": [[12.0, 13.5]]
//   one speaker            left and right cancel: over 6 dB lost when they are added up, as on many phones (over 3.5 warns)
// warn: an effect's attack over 80 ms from its hit (a swell may lead on purpose), an effect louder than the words it
// falls on, loudness over 1 LU off, silence in a film without music.
// It measures. It can't say whether anything sounds good: the owner's listen stop stays (references/music.md).
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEffects } from './lib/effects.mjs';
import { PEAK_MAX, buildMix, level, measure, samples, voiceClearance } from './lib/mix.mjs';

const RATE = 16000;
export const VOICE_OVER_MUSIC = 10; // dB; the mix aims at 12
export const recipeFor = (video) => video.replace(/\.mp4$/i, '.sound.json');
const at = (a, b) => `${a.toFixed(1)}-${b.toFixed(1)} s`;

/** Stretches of at least `min` s under -60 dB, outside the planned ones: [[from, to]]. */
export function silences(s, rate, min, planned = []) {
  const step = 0.05, out = [];
  let run = null;
  const n = Math.floor(s.length / (rate * step));
  for (let i = 0; i <= n; i++) {
    const t = i * step, quiet = i < n && level(s, rate, t, t + step) < -60;
    if (quiet) run ??= t;
    else if (run !== null) { if (t - run >= min - 1e-6 && !planned.some(([a, b]) => run >= a - 0.1 && t <= b + 0.1)) out.push([run, t]); run = null; }
  }
  return out;
}

/** Where two sound tracks differ by more than 3 dB for a second or more, once lined up on overall level: [[from, to]]. */
export function differences(a, b, rate) {
  const n = Math.floor(Math.min(a.length, b.length) / rate * 2), out = [];
  for (let i = 0; i < n; i++) {
    const x = Math.max(-55, level(a, rate, i / 2, i / 2 + 0.5)), y = Math.max(-55, level(b, rate, i / 2, i / 2 + 0.5));
    if (Math.abs(x - y) <= 3) continue;
    const last = out[out.length - 1];
    if (last && i / 2 - last[1] < 0.01) last[1] = i / 2 + 0.5; else out.push([i / 2, i / 2 + 0.5]);
  }
  return out.filter(([p, q]) => q - p >= 1);
}

/** One effect on its own: { silent, over, off }: off is attack minus hit in s (first 10 ms within 6 dB of its loudest). */
export function effectTiming(e) {
  const chain = [`atrim=start=${e.in}${e.out !== undefined ? `:end=${e.out}` : ''}`, 'asetpts=PTS-STARTPTS'].join(',');
  const s = samples(e.file, { filter: chain, rate: RATE }), step = 0.01, n = Math.ceil(s.length / (RATE * step));
  const lv = Array.from({ length: n }, (_, i) => level(s, RATE, i * step, (i + 1) * step));
  const top = Math.max(-Infinity, ...lv);
  if (!(top > -70)) return { silent: true };
  const lead = e.hitAt - e.start;
  return { silent: false, over: s.length / RATE <= lead, off: lv.findIndex((x) => x >= top - 6) * step - lead };
}

/** Checks one video. recipe: what render.mjs wrote. Returns { ok, rows: [{ level: 'ok'|'warn'|'FAIL', name, text }] }. */
export function checkSound(video, recipe) {
  const rows = [];
  const add = (lv, name, text) => rows.push({ level: lv, name, text });
  const done = () => ({ ok: !rows.some((r) => r.level === 'FAIL'), rows });
  const sfx = recipe.effects ? loadEffects(recipe.film, recipe.from) : null;
  let plan = sfx; // the planned silences count for a render with --no-effects too
  if (!plan) { try { plan = loadEffects(recipe.film, recipe.from); } catch { plan = null; } }
  const whole = recipe.part ? 'warn' : 'FAIL'; // a part render can fall in a pause or a quiet intro
  const full = Boolean(recipe.audio || recipe.voice);
  if (!full && !sfx?.effects.length) { add('ok', 'sound', 'this film has no music, voice or effects'); return done(); }

  let heard;
  try { heard = samples(video, { rate: RATE }); } catch { heard = new Float32Array(0); }
  const got = heard.length ? measure(video) : { lufs: -Infinity, peak: -Infinity };
  if (got.peak === -Infinity || got.peak < -60) { add(whole, 'no sound', 'the video is silent, and its recipe says it has a sound track'); return done(); }

  if (full) {
    const off = got.lufs - recipe.loudness;
    add(Math.abs(off) > 2.05 ? whole : Math.abs(off) > 1.05 ? 'warn' : 'ok', 'loudness', `${got.lufs} LUFS, target ${recipe.loudness}${off < -1.05 ? ' (short loud hits hold it down: a steadier track, or a calmer effect, gets louder)' : ''}`);
  } else add('ok', 'loudness', `${got.lufs} LUFS (effects only: set by "masterDb" and the hits, not judged)`);
  add(got.peak > PEAK_MAX + 0.05 ? 'FAIL' : 'ok', 'true peak', `${got.peak} dBTP, at most ${PEAK_MAX}`);

  const mono = measure(video, { filter: 'aformat=channel_layouts=stereo,pan=mono|c0=0.5*c0+0.5*c1' }).lufs;
  // the meter counts one channel 3 LU quieter than the same sound in both, so 3 is no loss at all
  const lost = got.lufs - mono - 3;
  add(lost > 6 ? 'FAIL' : lost > 3.5 ? 'warn' : 'ok', 'one speaker', lost > 3.5 ? `loses ${lost.toFixed(1)} dB when both channels are added up: left and right cancel${lost > 6 ? ' (a widened track?)' : ' in part, as in some wide recordings: listen on a phone'}` : 'holds up on a phone with one speaker');

  const planned = (plan?.silences ?? []);
  const dead = silences(heard, RATE, 1, planned).filter(([a]) => a < recipe.length - Math.max(1, recipe.fade ?? 0));
  if (dead.length) add(recipe.audio ? 'FAIL' : 'warn', 'silence', `nothing at ${dead.map(([a, b]) => at(a, b)).join(', ')}: ${recipe.audio ? 'the track may be too short; or list it under "silences" in sound/effects.json' : 'a quiet room tone keeps it from sounding broken'}`);
  else add('ok', 'silence', 'no unplanned silence of 1 s or more');

  let mix = null;
  try {
    if (full) {
      for (const [f, what] of [[recipe.audio, 'music'], [recipe.voice, 'voice']]) if (f && !existsSync(f)) { add('FAIL', 'recipe', `the ${what} file is gone: ${f}. Render again.`); return done(); }
      mix = buildMix({ audio: recipe.audio, audioFrom: recipe.audioFrom, voice: recipe.voice, voiceOffset: recipe.from, sfx, length: recipe.length, fade: recipe.fade, loudness: recipe.loudness });
      const diff = differences(heard, samples(mix.file, { rate: RATE }), RATE);
      add(diff.length ? 'FAIL' : 'ok', 'right sound', diff.length ? `the video does not have the sound its files make now, at ${diff.map(([a, b]) => at(a, b)).join(', ')}: a file changed after the render, or the track was replaced. Render again.` : 'the video has the sound its files make');
      if (mix.report.voiceSilent) add('FAIL', 'voice', 'the voice file is silent');
      const gaps = voiceClearance(mix);
      if (gaps.length) {
        const low = gaps.filter((g) => g.db < VOICE_OVER_MUSIC), worst = Math.min(...gaps.map((g) => g.db));
        add(low.length ? 'FAIL' : 'ok', 'voice over music', low.length ? `only ${worst.toFixed(1)} dB (at least ${VOICE_OVER_MUSIC}) at ${low.map((g) => at(g.from, g.to)).join(', ')}: take a calmer track or a louder voice take` : `at least ${worst.toFixed(1)} dB on every line (needs ${VOICE_OVER_MUSIC})`);
      }
    }
    let late = 0;
    const words = mix?.parts.voice && sfx?.effects.length ? samples(mix.parts.voice, { filter: 'highpass=f=300,lowpass=f=4000' }) : null;
    for (const e of sfx?.effects ?? []) {
      if (e.hitAt < 0 || e.hitAt >= recipe.length) continue;
      const name = `effect ${basename(e.file)} at ${(e.hitAt + recipe.from).toFixed(2)} s`, t = effectTiming(e);
      if (t.silent || t.over) { add('FAIL', name, t.silent ? 'is silent: check "in" and "out"' : 'is over before its own hit: check "lead" and "out"'); continue; }
      if (Math.abs(t.off) > 0.08) { late++; add('warn', name, `its attack is ${Math.abs(t.off * 1000).toFixed(0)} ms ${t.off > 0 ? 'late' : 'early'}: check "lead" (fine for a swell or a bed)`); }
      const a = e.hitAt, b = a + 0.4;
      if (words && mix.report.spoken.some(([p, q]) => p < b && q > a)) {
        const own = samples(e.file, { filter: `atrim=start=${e.in}${e.out !== undefined ? `:end=${e.out}` : ''},asetpts=PTS-STARTPTS,highpass=f=300,lowpass=f=4000,volume=${e.gain}dB` });
        const over = level(own, RATE, a - e.start, b - e.start) - level(words, RATE, a, b);
        if (over > 0) add('warn', name, `is ${over.toFixed(0)} dB louder than the words it falls on: lower it, or move it into a pause`);
      }
    }
    if (sfx?.effects.length && !late) add('ok', 'effects', `${sfx.effects.length} on their hits (against the times in effects.json; the frames still need a look)`);
  } finally { mix?.cleanup(); }
  return done();
}

export const soundReport = ({ ok, rows }) => [`sound check: ${ok ? 'passed' : 'FAILED'}`, ...rows.map((r) => `  ${r.level.padEnd(4)}  ${r.name}: ${r.text}`)].join('\n');

function main() {
  const fail = (m) => { console.error(m); process.exit(1); };
  const args = process.argv.slice(2);
  if (args.length !== 1 || args[0].startsWith('-')) fail('usage: check-sound.mjs <rendered.mp4>');
  const video = resolve(args[0]), file = recipeFor(video);
  if (!existsSync(video)) fail(`no video at ${video}`);
  if (video === file || !existsSync(file)) fail(`no ${basename(file)} beside the video: render.mjs writes it. Render the film again to check its sound.`);
  let recipe;
  try { recipe = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { fail(`${file} is not valid JSON: ${e.message}`); }
  const r = checkSound(video, recipe);
  console.log(soundReport(r));
  if (!r.ok) process.exit(1);
}

const direct = (() => { try { return realpathSync(process.argv[1] ?? '') === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } })();
if (direct) { try { main(); } catch (e) { console.error(e.message); process.exit(1); } }
