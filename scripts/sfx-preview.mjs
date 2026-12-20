#!/usr/bin/env node
// Re-mixes a film's sound onto a video it already rendered, without rendering the picture again, and measures it.
//   node scripts/sfx-preview.mjs <film> --video <rendered.mp4> --out <preview.mp4> [--from 20 --to 37]
// --from/--to mix only that window. Its hits peak exactly as in the full mix (checked 18 Dec 2026, without the
// limiter); an earlier "window is 7 dB off" came from reading the window file at film times. The report below prints
// film times; inside the window file, subtract --from.
// Uses the same effect chains and tail as the renderer, so what the owner hears in the preview is what the final gets.
// Prints the mix's loudness and true peak, and each effect's peak in the mix, so a click and a crash can be
// compared before anyone listens (an agent cannot listen; the owner's listen stop in references/music.md is the check).
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { loadEffects, effectChain, effectsBus } from './lib/effects.mjs';

const args = process.argv.slice(2);
const film = resolve(args[0] ?? '.');
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const video = opt('video'); const out = opt('out');
if (!video || !out) { console.error('usage: sfx-preview.mjs <film> --video <rendered.mp4> --out <preview.mp4> [--from s --to s]'); process.exit(1); }
const from = Number(opt('from', 0));
const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], { encoding: 'utf8' });
const length = Number(opt('to', probe.stdout.trim())) - from;
const sfx = loadEffects(film, from);
if (!sfx?.effects.length) { console.error('no sound/effects.json effects'); process.exit(1); }

const input = ['-v', 'error', '-y', '-ss', String(from), '-t', String(length), '-i', video];
const graph = [];
sfx.effects.forEach((e, i) => { input.push('-i', e.file); graph.push(`[${i + 1}:a]${effectChain(e)}[fx${i}]`); });
const mix = sfx.effects.map((_, i) => `[fx${i}]`).join('');
graph.push(`${mix}amix=inputs=${sfx.effects.length}:duration=longest:normalize=0,atrim=end=${length.toFixed(3)},${effectsBus(sfx).join(',')},aresample=48000[a]`);
const r = spawnSync('ffmpeg', [...input, '-filter_complex', graph.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', out], { encoding: 'utf8' });
if (r.status) { console.error(r.stderr); process.exit(1); }

const m = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const summary = m.slice(m.lastIndexOf("Summary:")); const pick = (re) => (summary.match(re) ?? [])[1];
console.log(`mix: ${pick(/I:\s+(-?[\d.]+) LUFS/)} LUFS, true peak ${pick(/Peak:\s+(-?[\d.]+) dBFS/)} dBFS`);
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
  if (run !== null && Math.floor(length) + 1 - run >= 5) quiet.push([run, Math.floor(length) + 1]);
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
  const one = spawnSync('ffmpeg', ['-hide_banner', '-ss', e.start.toFixed(3), '-t', (lead + 0.6).toFixed(3), '-i', out, '-vn', '-af', 'volumedetect,ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const m = Math.max(...[...one.matchAll(/ M:\s*(-?[\d.]+)/g)].map((x) => Number(x[1])));
  // A phone speaker plays almost nothing under 150-200 Hz, so a hit whose weight is all low end vanishes there
  // (Alexandria: the Mars landing lost 11 dB and fell below a peg click). Measure the same window high-passed.
  const ph = spawnSync('ffmpeg', ['-hide_banner', '-ss', e.start.toFixed(3), '-t', (lead + 0.6).toFixed(3), '-i', out, '-vn', '-af', 'highpass=f=200,highpass=f=200,ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const mp = Math.max(...[...ph.matchAll(/ M:\s*(-?[\d.]+)/g)].map((x) => Number(x[1])));
  console.log(`  ${(e.start + from).toFixed(2).padStart(6)} s  peak ${((one.match(/max_volume: (-?[\d.]+)/) ?? [])[1] ?? '-').padStart(5)} dB  ${m.toFixed(1).padStart(5)} LUFS  phone ${mp.toFixed(1).padStart(5)}${m - mp > 6 ? ' (loses its weight on a phone)' : '                            '}  ${e.file.split('/').pop()}`);
}
