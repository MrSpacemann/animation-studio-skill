#!/usr/bin/env node
// compare.mjs: measures a film with the youtube-study yardstick (vendor/youtube_study.py) and sets it beside reference films.
//
//   node scripts/compare.mjs <film.mp4> --refs <pack dir or video id>,<...> [--out <pack dir>]
//
// A reference is a youtube-study pack folder (or the id of one under ~/animation-films/reference/ or
// ~/animation-films/reference/instagram/packs/). The film is measured into <film>.study/ (or --out) the same way,
// then every picture measure is placed against the references' range. A measure far outside that range is flagged.
// Flags are questions, not verdicts: a night scene may be darker than daytime references on purpose; say so.
//
// Exit 0 always when the measurement ran (the table is the output); 2 when it could not run.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const STUDY = fileURLToPath(new URL('../vendor/youtube_study.py', import.meta.url));
const SEARCH = [join(homedir(), 'animation-films', 'reference'), join(homedir(), 'animation-films', 'reference', 'instagram', 'packs')];

// How far outside the references' range counts as "far", per measure (in the measure's own units).
const MEASURES = [
  { key: 'brightness', label: 'Brightness (16 black, 235 white)', margin: 15 },
  { key: 'contrast', label: 'Contrast (luma p90 − p10)', margin: 15 },
  { key: 'saturation', label: 'Saturation (0 = grey)', margin: 6 },
  { key: 'warmth', label: 'Warmth (− blue, + warm)', margin: 8 },
  { key: 'motion', label: 'Motion (luma change / s)', margin: 25 },
  { key: 'still', label: 'Still (share of 0.1 s steps)', margin: 0.1, pct: true },
];

function die(msg) { console.error(msg); process.exit(2); }

// The rejected default look, measured: the share of pixels that are dark (luma < 0.22) AND cold-tinted (hue
// 150–260°, teal through blue to indigo, saturation > 0.25), sampled once a second at 64 px wide. Calibrated
// 2 Dec 2026 on three known-bad films (a rejected tech launch trailer 92 %, two unguided agents' films: a navy
// lighthouse 74 %, a teal "Tidepool" teaser 79 %) and the four comparable films the owner calls good (1, 6, 12, 33 %;
// six more of the reference clips read 4–16 %, but their frames are mostly a poster's black template, which never counts). A first version that only
// counted navy (hue 195–250) missed the teal film (7 %): the default moves, so the measure names the property (dark +
// cold), not one colour. Over DARK_COLD_FLAG it is flagged. It catches that family of looks, nothing else.
export const DARK_COLD_FLAG = 0.5;
export function darkColdShare(file) {
  const [vw, vh] = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim().split(',').map(Number);
  const w = 64, h = 2 * Math.round((vh * w) / vw / 2);
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-vf', `fps=1,scale=${w}:${h}`, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 30 });
  let n = 0, hits = 0;
  for (let i = 0; i + 2 < buf.length; i += 3) {
    const r = buf[i] / 255, g = buf[i + 1] / 255, b = buf[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    let hue = 0;
    if (d > 0) { hue = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4; hue *= 60; if (hue < 0) hue += 360; }
    const sat = max === 0 ? 0 : d / max;
    n++;
    if (l < 0.22 && hue >= 150 && hue <= 260 && sat > 0.25) hits++;
  }
  return n ? hits / n : 0;
}

/** A youtube-study pack folder from a path or an id under the reference folders, or null. Shared with critic-pack.mjs. */
export function packDir(ref) {
  if (existsSync(join(resolve(ref), 'measurements.json'))) return resolve(ref);
  for (const root of SEARCH) {
    const p = join(root, ref);
    if (existsSync(join(p, 'measurements.json'))) return p;
  }
  return null;
}

function findPack(ref) {
  const found = packDir(ref);
  if (found) return found;
  die(`No youtube-study pack "${ref}" (looked for measurements.json in it, and under ${SEARCH.join(' and ')}). ` +
    `Make one first: python3 ${STUDY} '<youtube url>' or --from-file <video> --out <dir>`);
}

const measures = (pack) => {
  const j = JSON.parse(readFileSync(join(pack, 'measurements.json'), 'utf8'));
  return j.video ?? j;
};

function main() {
  const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: { refs: { type: 'string' }, out: { type: 'string' } } });
  if (positionals.length !== 1 || !values.refs) die('Usage: node scripts/compare.mjs <film.mp4> --refs <pack or id>,<pack or id> [--out <pack dir>]');
  if (!existsSync(STUDY)) die(`The study script is missing (${STUDY}).`);
  const film = resolve(positionals[0]);
  if (!existsSync(film)) die(`No film at ${film}`);
  const refs = values.refs.split(',').map((s) => s.trim()).filter(Boolean).map(findPack);
  const out = resolve(values.out ?? film.replace(/\.mp4$/i, '') + '.study');
  try {
    execFileSync('python3', [STUDY, '--from-file', film, '--out', out], { stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (e) {
    die(`youtube-study could not measure ${film}:\n${String(e.stderr ?? e.message).trim()}`);
  }
  const ours = measures(out);
  const theirs = refs.map((p) => ({ name: basename(p), m: measures(p) }));
  const fmt = (v, pct) => (v === null || v === undefined ? '–' : pct ? `${Math.round(v * 100)}%` : (Math.round(v * 10) / 10).toString());
  const rows = [];
  const flags = [];
  for (const { key, label, margin, pct } of MEASURES) {
    const vals = theirs.map((r) => r.m[key]).filter((v) => typeof v === 'number');
    if (!vals.length || typeof ours[key] !== 'number') continue;
    const lo = Math.min(...vals), hi = Math.max(...vals);
    let flag = '';
    if (ours[key] < lo - margin) flag = `far BELOW the references (${fmt(lo, pct)}–${fmt(hi, pct)})`;
    else if (ours[key] > hi + margin) flag = `far ABOVE the references (${fmt(lo, pct)}–${fmt(hi, pct)})`;
    if (flag) flags.push(`${label}: ${fmt(ours[key], pct)} is ${flag}`);
    rows.push(`| ${label} | **${fmt(ours[key], pct)}** | ${theirs.map((r) => fmt(r.m[key], pct)).join(' | ')} | ${flag ? '⚠ ' + flag : 'within range'} |`);
  }
  console.log(`| Measure | ${basename(film)} | ${theirs.map((r) => r.name).join(' | ')} | |`);
  console.log(`|---|---|${theirs.map(() => '---').join('|')}|---|`);
  console.log(rows.join('\n'));
  const cold = darkColdShare(film);
  const coldLine = `Dark-and-cold share: ${Math.round(cold * 100)}% (the rejected default looks measured 74–92 %; the owner's four comparable references 1–33 %)`;
  if (cold > DARK_COLD_FLAG) flags.push(`${coldLine}: most of the frame is a dark teal/blue "tech" void`);
  console.log(`\n${coldLine}${cold > DARK_COLD_FLAG ? '  ⚠' : ''}`);
  console.log(`Palette (ours): ${(ours.palette ?? []).slice(0, 6).map((p) => (Array.isArray(p) ? `${p[0]} ${Math.round(p[1] * 100)}%` : String(p))).join(' · ')}`);
  console.log(`Study pack: ${out}`);
  if (flags.length) {
    console.log(`\n${flags.length} measure${flags.length === 1 ? '' : 's'} far outside the references. For each, either fix the film or write down why it is deliberate:`);
    for (const f of flags) console.log(`  - ${f}`);
  } else console.log('\nEvery picture measure is within reach of the references.');
}

// Run as a command (also through the ~/.claude/skills symlink: Node gives import.meta.url the real path), not when imported.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) main();
