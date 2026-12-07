#!/usr/bin/env node
// music.mjs: fits a music track to the film, so the cut lands on the music (references/music.md: "cut to
// a change in the music once or twice per sequence; the main reveal gets a stripped-back bar before it").
//
//   node scripts/music.mjs fit <film> --track a.mp3 [--land 10.2] [--format 1x1]
//       the tempo, where the track's sections change (loudness steps), and the --audio-from that puts a section change
//       on the line at --land (default: the line nearest 40 % of the film, where launch films reveal), with how far
//       every line then sits from a beat
//   node scripts/music.mjs previews <film> --tracks a.mp3,b.mp3,c.mp3 [--land 10.2] [--from 26.3,6.3,18.6] [--format 1x1]
//       one draft per track (<film>/out/preview-<track>.mp4), each started by `fit`, with its loudness: the owner
//       listens and picks. The agent never picks the final track alone, and cannot judge how it sounds.
//
// Tempo and beats come from the beat finder in vendor/beats.mjs.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, realpathSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { formatKey } from '../lib/film.js';
import { openFilm } from './lib/frames.mjs';
import { acquireRenderLock } from './lib/guards.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const r3 = (x) => Math.round(x * 1000) / 1000;

async function beats() {
  try { return await import('../vendor/beats.mjs'); } catch (e) {
    throw new Error(`music.mjs uses the beat finder (vendor/beats.mjs), which did not load: ${e.message}`);
  }
}

/**
 * Where the music steps up: loudness in 0.1 s windows, then the rise from the 2 s before to the 2 s after each point.
 * Local peaks of at least 4 dB, at least 4 s apart, strongest first: [{ t, rise }].
 */
export function sectionChanges(samples, sr) {
  const win = Math.round(sr / 10), n = Math.floor(samples.length / win);
  const db = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i * win; j < (i + 1) * win; j++) s += samples[j] * samples[j];
    db[i] = 10 * Math.log10(s / win + 1e-12);
  }
  const span = 20; // 2 s each side
  const rise = new Float64Array(n);
  for (let i = span; i + span <= n; i++) {
    let a = 0, b = 0;
    for (let k = i - span; k < i; k++) a += db[k];
    for (let k = i; k < i + span; k++) b += db[k];
    rise[i] = (b - a) / span;
  }
  const peaks = [];
  for (let i = span; i + span <= n; i++) {
    if (rise[i] < 4) continue;
    let max = true;
    for (let k = Math.max(0, i - 10); k <= Math.min(n - 1, i + 10); k++) if (rise[k] > rise[i]) { max = false; break; }
    if (max) peaks.push({ t: r3(i / 10), rise: Math.round(rise[i] * 10) / 10 });
  }
  peaks.sort((a, b) => b.rise - a.rise);
  const kept = [];
  for (const p of peaks) if (kept.every((k) => Math.abs(k.t - p.t) >= 4)) kept.push(p);
  return kept;
}

const nearest = (beatsS, t) => beatsS.reduce((best, b) => (Math.abs(b - t) < Math.abs(best - t) ? b : best), beatsS[0]);

/**
 * For each section change: --audio-from = (change snapped to its beat) − land, if the film fits in the track from there;
 * then how far each line (mark) sits from a beat. Strongest change first.
 */
export function fitCandidates({ beats: beatsS, sections, marks, duration, trackLength, land }) {
  const out = [];
  for (const s of sections) {
    const S = nearest(beatsS, s.t);
    const audioFrom = r3(S - land);
    if (audioFrom < 0 || audioFrom + duration > trackLength + 1e-6) continue;
    const offsetsMs = (marks ?? []).map((m) => Math.round(Math.abs(nearest(beatsS, m + audioFrom) - (m + audioFrom)) * 1000));
    out.push({ audioFrom, section: r3(S), rise: s.rise, offsetsMs, meanMs: offsetsMs.length ? Math.round(offsetsMs.reduce((a, b) => a + b, 0) / offsetsMs.length) : 0 });
  }
  return out;
}

async function filmInfo(film, format) {
  const isHtml = film.endsWith('.html');
  const releaseLock = await acquireRenderLock({ waitS: 900 }); // opening the film runs its setup: one at a time, like renders
  try {
    const { session, info } = await openFilm({ filmRoot: isHtml ? dirname(film) : film, entry: isHtml ? basename(film) : 'index.html', format });
    await session.close();
    return info;
  } finally { releaseLock(); }
}

async function fit(film, track, landArg, format) {
  const { beatGrid, decodeMono, SR } = await beats();
  const info = await filmInfo(film, format);
  const marks = info.marks ?? [];
  const land = landArg ?? (marks.length ? marks.reduce((b, m) => (Math.abs(m - info.duration * 0.4) < Math.abs(b - info.duration * 0.4) ? m : b), marks[0]) : r3(info.duration * 0.4));
  const g = await beatGrid(track);
  const samples = await decodeMono(track);
  const trackLength = samples.length / SR;
  const sections = sectionChanges(samples, SR);
  let cands = fitCandidates({ beats: g.beatsS, sections, marks, duration: info.duration, trackLength, land });
  if (!cands.length) cands = [{ audioFrom: r3(g.firstBeatS ?? 0), section: null, rise: 0, offsetsMs: [], meanMs: 0 }];
  return { info, land, bpm: g.bpm, trackLength, sections, cands };
}

function printFit(track, f) {
  const beat = 60 / f.bpm;
  console.log(`${basename(track)}: ${f.bpm} BPM (beat ${beat.toFixed(3)} s, bar ${(4 * beat).toFixed(2)} s), ${f.trackLength.toFixed(1)} s long`);
  console.log(`  section changes: ${f.sections.slice(0, 5).map((s) => `${s.t.toFixed(1)} s (+${s.rise} dB)`).join(', ') || 'none clear (a track with no steps; it will start at its first beat)'}`);
  for (const c of f.cands.slice(0, 3)) {
    console.log(`  --audio-from ${c.audioFrom}  ` + (c.section !== null ? `the change at ${c.section.toFixed(2)} s (+${c.rise} dB) lands on the line at ${f.land} s` : 'from the first beat') +
      (c.offsetsMs.length ? `; lines from the beat: ${c.offsetsMs.join(' ')} ms (mean ${c.meanMs}; half a beat is ${Math.round(500 * beat)})` : ''));
  }
}

/** "−14.2 LUFS, true peak −3.9 dBTP" for a rendered file (ffmpeg's ebur128 summary). */
function loudness(file) {
  const { stderr } = spawnSync('ffmpeg', ['-nostdin', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const tail = String(stderr ?? '').slice(String(stderr ?? '').lastIndexOf('Summary:'));
  const I = tail.match(/I:\s+(-?[\d.]+) LUFS/)?.[1], P = tail.slice(tail.indexOf('True peak:')).match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1];
  return I ? `${I} LUFS, true peak ${P ?? '?'} dBTP` : 'loudness not measured';
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const { values, positionals } = parseArgs({ args: rest, allowPositionals: true, options: {
    track: { type: 'string' }, tracks: { type: 'string' }, land: { type: 'string' }, from: { type: 'string' }, format: { type: 'string' } } });
  const usage = 'Usage: node scripts/music.mjs fit <film> --track a.mp3 [--land s] | previews <film> --tracks a.mp3,b.mp3 [--land s] [--from s,s]';
  if (!['fit', 'previews'].includes(cmd) || positionals.length !== 1) { console.error(usage); process.exit(1); }
  const film = resolve(positionals[0]);
  const format = values.format ? formatKey(values.format) : undefined;
  const land = values.land !== undefined ? Number(values.land) : undefined;
  if (cmd === 'fit') {
    if (!values.track) { console.error(usage); process.exit(1); }
    const track = resolve(values.track);
    printFit(track, await fit(film, track, land, format));
    return;
  }
  const tracks = (values.tracks ?? '').split(',').map((t) => t.trim()).filter(Boolean).map((t) => resolve(t));
  if (!tracks.length) { console.error(usage); process.exit(1); }
  const froms = values.from ? values.from.split(',').map(Number) : [];
  const filmRoot = film.endsWith('.html') ? dirname(film) : film;
  for (const [i, track] of tracks.entries()) {
    if (!existsSync(track)) throw new Error(`No track at ${track}`);
    let from = froms[i];
    if (from === undefined) { const f = await fit(film, track, land, format); printFit(track, f); from = f.cands[0].audioFrom; }
    const out = join(filmRoot, 'out', `preview-${basename(track, extname(track))}${format ? `-${format}` : ''}.mp4`);
    execFileSync(process.execPath, [join(HERE, 'render.mjs'), film, '--draft', '--audio', track, '--audio-from', String(from), '--out', out, ...(format ? ['--format', format] : [])], { stdio: ['ignore', 'ignore', 'inherit'] });
    console.log(`  → ${out} (from ${from} s; ${loudness(out)})`);
  }
  console.log('Listen to each and pick one by ear; listen for AI-music signs too (smeared highs, metallic ringing, no development).');
}

// Run as a command (also through the ~/.claude/skills symlink), not when imported by the tests.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
