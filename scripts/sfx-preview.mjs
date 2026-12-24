#!/usr/bin/env node
// Re-mixes a film's sound onto a video it already rendered, without rendering the picture again, and measures it.
//   node scripts/sfx-preview.mjs <film> --video <rendered.mp4> --out <preview.mp4> [--from 20 --to 37]
// Effects only: any music or voice in the video is NOT in the new file. A film with a voice or a music-licence.txt is
// refused for that reason (render.mjs mixes those); --effects-only goes ahead anyway. The video itself is never
// written over: --out must be another file, and it appears only when the mix has worked.
// --from/--to mix only that window, at the same levels as the full mix. The report prints film times; inside the window
// file, subtract --from.
// Same effect chains, gain, limiter and closing fade (--fade, 0.5 s) as the renderer, so what the owner hears in the
// preview is what the final gets.
// Prints the mix's loudness and true peak, and each effect's peak in the mix, so a click and a crash can be
// compared before anyone listens (an agent cannot listen; the owner's listen stop in references/music.md is the check).
import { spawnSync } from 'node:child_process';
import { existsSync, renameSync, rmSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { loadEffects, effectChain, effectsBus } from './lib/effects.mjs';
import { assertOutsideGit } from './lib/guards.mjs';

const TEXT = { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 }; // the loudness log of a 10 minute film is over the 1 MB default
const fail = (msg) => { console.error(msg); process.exit(1); };
const USAGE = 'usage: sfx-preview.mjs <film> --video <rendered.mp4> --out <preview.mp4> [--from s --to s] [--fade s] [--effects-only]';
let values, positionals;
try {
  ({ values, positionals } = parseArgs({ allowPositionals: true, options: { video: { type: 'string' }, out: { type: 'string' }, from: { type: 'string' },
    to: { type: 'string' }, fade: { type: 'string' }, 'effects-only': { type: 'boolean', default: false } } }));
} catch (e) { fail(`${e.message}\n${USAGE}`); }
if (positionals.length !== 1 || !values.video || !values.out) fail(USAGE);
const film = resolve(positionals[0]); const video = resolve(values.video); const out = resolve(values.out);
const seconds = (k, d) => { const n = Number(values[k] ?? d); if (!Number.isFinite(n) || n < 0) fail(`--${k} must be a number of seconds, got "${values[k]}"`); return n; };
if (!existsSync(video)) fail(`no video at ${video}`);
if (extname(out).toLowerCase() !== '.mp4') fail(`--out must end in .mp4, got ${out}`);
const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], TEXT);
if (probe.error) fail(`ffprobe could not start: ${probe.error.message}`);
const duration = Number(probe.stdout.trim());
if (!(duration > 0)) fail(`cannot read ${video}: ${probe.stderr.trim()}`);
const from = seconds('from', 0); const to = Math.min(seconds('to', duration), duration); const fade = seconds('fade', 0.5);
if (!(to > from)) fail(`nothing to mix: --from ${from} is not before the end (${to} s)`);
const length = to - from;
let sfx;
try { sfx = loadEffects(film, from); } catch (e) { fail(e.message); }
if (!sfx?.effects.length) fail(`no effects to mix in ${join(film, 'sound', 'effects.json')}`);
// by file, not by spelling: "film.mp4" and "./film.mp4", a link, or another case on a Mac are the same file
const same = (a, b) => { try { const x = statSync(a), y = statSync(b); return x.dev === y.dev && x.ino === y.ino; } catch { return false; } };
if (same(out, video)) fail('--out is the video itself: that would write over the rendered film. Give --out another name.');
try { assertOutsideGit(out); } catch (e) { fail(e.message); }
const more = [[join(film, 'voice', 'words.json'), 'a voice'], [join(film, 'voice', 'voice.mp3'), 'a voice'], [join(film, 'music-licence.txt'), 'music']]
  .filter(([f]) => existsSync(f)).map(([, what]) => what);
if (more.length && !values['effects-only']) fail(`this film has ${[...new Set(more)].join(' and ')}, and this script mixes effects only: the new file would lose it. Mix it with render.mjs, or add --effects-only to hear the effects alone.`);

const partial = out.replace(/\.mp4$/i, `.partial-${process.pid}.mp4`); // renamed to --out only when it succeeds
const input = ['-v', 'error', '-y', '-ss', String(from), '-t', String(length), '-i', video];
const graph = [];
sfx.effects.forEach((e, i) => { input.push('-i', e.file); graph.push(`[${i + 1}:a]${effectChain(e)}[fx${i}]`); });
const mix = sfx.effects.map((_, i) => `[fx${i}]`).join('');
// a silent track first: ffmpeg 6.1 never ends when the first effect was already over before --from
graph.push(`anullsrc=r=48000:cl=stereo[base];[base]${mix}amix=inputs=${sfx.effects.length + 1}:duration=first:normalize=0,atrim=end=${length.toFixed(3)},${effectsBus(sfx, to >= duration - 0.001 ? { length, fade } : {}).join(',')},aresample=48000[a]`);
const r = spawnSync('ffmpeg', [...input, '-filter_complex', graph.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', partial], TEXT);
if (r.status !== 0) { rmSync(partial, { force: true }); fail(r.error ? `ffmpeg could not start: ${r.error.message}` : r.stderr); }
renameSync(partial, out);

const m = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], TEXT).stderr;
const summary = m.slice(m.lastIndexOf("Summary:")); const pick = (re) => (summary.match(re) ?? [])[1];
const peak = Number(pick(/Peak:\s+(-?[\d.]+) dBFS/));
console.log(`${out}\neffects only: any music or voice in ${values.video} is not in it`);
console.log(`mix: ${pick(/I:\s+(-?[\d.]+) LUFS/)} LUFS, true peak ${Number.isFinite(peak) ? `${peak} dBFS` : 'none (the mix is silent)'}${peak > -2 ? ' (over the -2 limit: the AAC encoder adds to sharp hits; lower masterDb or the loudest hit)' : ''}`);
// Quiet stretches: runs of 5 s or more where nothing in the mix gets louder than -30 LUFS (momentary), so only the room
// tone is left. On a phone speaker those read as the sound dropping out; give the longest ones a quiet sound for
// something on screen (water at a quay, a pen, a chair) rather than raising everything.
{
  const sec = new Map();
  for (const [, t, mm] of m.matchAll(/t:\s*([\d.]+)\s+.*?M:\s*(-?[\d.]+)/g)) { const k = Math.floor(Number(t)); sec.set(k, Math.max(sec.get(k) ?? -Infinity, Number(mm))); }
  const quiet = []; let run = null;
  for (let k = 0; k <= Math.floor(length); k++) {
    if ((sec.get(k) ?? -Infinity) < -30) run = run ?? k; else { if (run !== null && k - run >= 5) quiet.push([run, k]); run = null; }
  }
  if (run !== null && Math.floor(length) + 1 - run >= 5) quiet.push([run, Math.floor(length * 10) / 10]);
  console.log(quiet.length ? `quiet stretches (under -30 LUFS for 5 s or more): ${quiet.map(([a, b]) => `${a + from}-${b + from} s`).join(', ')}` : 'no quiet stretch of 5 s or more');
}
// Each effect as heard in the finished mix (limiter included), from its start to 0.6 s after its hit, so
// overlapping sounds count the way the ear gets them. Two numbers: the sample peak, and the loudest 400 ms
// (momentary loudness, LUFS). Judge the loud-to-quiet order by the loudness: a limiter can bring two hits to the same
// peak while one still sounds much bigger, and a short click can peak high yet sound small.
console.log('in the mix, from each effect\'s start to 0.6 s after its hit: peak dB, loudest 400 ms LUFS, the same on a phone speaker (nothing under 200 Hz)');
for (const e of sfx.effects) {
  if (e.hitAt < 0 || e.start >= length) continue; // outside the window
  const lead = e.hitAt !== undefined ? e.hitAt - e.start : 0;
  // the loudness meter needs 0.4 s of sound to give a reading: near the end of the film the window starts earlier
  const window = ['-ss', Math.max(0, Math.min(e.start, length - 0.7)).toFixed(3), '-t', (lead + 0.6 + Math.max(0, e.start - Math.max(0, length - 0.7))).toFixed(3)];
  const one = spawnSync('ffmpeg', ['-hide_banner', ...window, '-i', out, '-vn', '-af', 'volumedetect,ebur128', '-f', 'null', '-'], TEXT).stderr;
  const m = Math.max(...[...one.matchAll(/ M:\s*(-?[\d.]+)/g)].map((x) => Number(x[1])));
  // A phone speaker plays almost nothing under 150-200 Hz, so a hit whose weight is all low end vanishes there
  // (Alexandria: the Mars landing lost 11 dB and fell below a peg click). Measure the same window high-passed.
  const ph = spawnSync('ffmpeg', ['-hide_banner', ...window, '-i', out, '-vn', '-af', 'highpass=f=200,highpass=f=200,ebur128', '-f', 'null', '-'], TEXT).stderr;
  const mp = Math.max(...[...ph.matchAll(/ M:\s*(-?[\d.]+)/g)].map((x) => Number(x[1])));
  console.log(`  ${(e.start + from).toFixed(2).padStart(6)} s  peak ${((one.match(/max_volume: (-?[\d.]+)/) ?? [])[1] ?? '-').padStart(5)} dB  ${m.toFixed(1).padStart(5)} LUFS  phone ${mp.toFixed(1).padStart(5)}${m - mp > 6 ? ' (loses its weight on a phone)' : '                            '}  ${e.file.split('/').pop()}`);
}
