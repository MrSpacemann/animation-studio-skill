#!/usr/bin/env node
// Re-mixes a film's sound onto a video it already rendered, without rendering the picture again, and measures it.
//   node scripts/sfx-preview.mjs <film> --video <rendered.mp4> --out <preview.mp4>
// Always the whole film: a --from window gave other levels than the full mix (18 Dec 2026), so cut a preview from the output.
// Uses the same effect chains and tail as the renderer, so what the owner hears in the preview is what the final gets.
// Prints the mix's loudness and true peak, and each effect's own peak at its gain, so a click and a crash can be
// compared before anyone listens (an agent cannot listen; the owner's listen stop in references/music.md is the check).
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { loadEffects, effectChain } from './lib/effects.mjs';

const args = process.argv.slice(2);
const film = resolve(args[0] ?? '.');
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1]; };
const video = opt('video'); const out = opt('out');
if (!video || !out) { console.error('usage: sfx-preview.mjs <film> --video <rendered.mp4> --out <preview.mp4> '); process.exit(1); }
const from = 0;
const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video], { encoding: 'utf8' });
const length = Number(probe.stdout.trim());
const sfx = loadEffects(film, from);
if (!sfx?.effects.length) { console.error('no sound/effects.json effects'); process.exit(1); }

const input = ['-v', 'error', '-y', '-ss', String(from), '-t', String(length), '-i', video];
const graph = [];
sfx.effects.forEach((e, i) => { input.push('-i', e.file); graph.push(`[${i + 1}:a]${effectChain(e)}[fx${i}]`); });
const mix = sfx.effects.map((_, i) => `[fx${i}]`).join('');
graph.push(`${mix}amix=inputs=${sfx.effects.length}:duration=longest:normalize=0,atrim=end=${length.toFixed(3)},volume=${sfx.masterDb}dB,alimiter=limit=0.7:level=0:attack=5:release=200,aresample=48000[a]`);
const r = spawnSync('ffmpeg', [...input, '-filter_complex', graph.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-movflags', '+faststart', out], { encoding: 'utf8' });
if (r.status) { console.error(r.stderr); process.exit(1); }

const m = spawnSync('ffmpeg', ['-hide_banner', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
const summary = m.slice(m.lastIndexOf("Summary:")); const pick = (re) => (summary.match(re) ?? [])[1];
console.log(`mix: ${pick(/I:\s+(-?[\d.]+) LUFS/)} LUFS, true peak ${pick(/Peak:\s+(-?[\d.]+) dBFS/)} dBFS`);
for (const e of sfx.effects) {
  const one = spawnSync('ffmpeg', ['-hide_banner', '-i', e.file, '-af', `${effectChain({ ...e, start: 0 })},atrim=end=${((e.out ?? 30) - e.in).toFixed(3)},volume=${sfx.masterDb}dB,volumedetect`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  console.log(`  ${(e.start + from).toFixed(2).padStart(6)} s  peak ${(one.match(/max_volume: (-?[\d.]+)/) ?? [])[1]} dB  ${e.file.split('/').pop()}`);
}
