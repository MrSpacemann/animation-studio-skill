#!/usr/bin/env node
// sheet.mjs: tiles every PNG/JPEG in a folder into one sheet, each image scaled to --width (360 = a phone screen).
//
//   node scripts/sheet.mjs <folder> --out <sheet.jpg> [--width 360] [--cols 6] [--safe]
//
// --safe tints in red, on every 9:16 image, what Reels/TikTok/Shorts cover with their own text and buttons
// (scripts/lib/safezone.mjs): a caption or a face in the red is hidden on a phone.
//
// Used for the critic's phone-size view of the stills, and for putting reference frames side by side with ours.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { coveredZones } from './lib/safezone.mjs';

const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true,
  options: { out: { type: 'string' }, width: { type: 'string', default: '360' }, cols: { type: 'string', default: '6' }, safe: { type: 'boolean', default: false } } });
if (positionals.length !== 1 || !values.out) { console.error('Usage: node scripts/sheet.mjs <folder> --out <sheet.jpg> [--width 360] [--cols 6]'); process.exit(2); }
const dir = resolve(positionals[0]);
if (!existsSync(dir)) { console.error(`No folder ${dir}`); process.exit(2); }
// Natural order, so still-2.00s comes before still-10.50s.
const files = readdirSync(dir).filter((f) => /\.(png|jpe?g)$/i.test(f)).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).map((f) => join(dir, f));
if (!files.length) { console.error(`No PNG or JPEG files in ${dir}`); process.exit(2); }
const width = Number(values.width), cols = Math.min(Number(values.cols), files.length), rows = Math.ceil(files.length / cols);
// Each input scaled to the same width and padded (centred) to the tallest; then tiled.
const sizeOf = (f) => execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim().split(',').map(Number);
const heights = files.map((f) => { const [w, h] = sizeOf(f); return 2 * Math.round((h * width) / w / 2); });
// the covered zones, worked out at the tile's own size (an empty list for images that are not 9:16)
const tint = (h) => (values.safe ? coveredZones(width, h).map((r) => `,drawbox=x=${r.x}:y=${r.y}:w=${r.w}:h=${r.h}:color=red@0.28:t=fill`).join('') : '');
const maxH = Math.max(...heights);
const inputs = files.flatMap((f) => ['-i', f]);
const scaled = files.map((_, i) => `[${i}:v]scale=${width}:${heights[i]}${tint(heights[i])},pad=${width}:${maxH}:0:(oh-ih)/2:black,setsar=1[s${i}]`).join(';');
const filler = rows * cols - files.length;
const stackIn = files.map((_, i) => `[s${i}]`).join('');
const graph = `${scaled};${stackIn}concat=n=${files.length}:v=1:a=0,setsar=1[c];[c]tile=${cols}x${rows}:padding=4:color=black[out]`;
try {
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...inputs, '-filter_complex', graph, '-map', '[out]', '-frames:v', '1', '-q:v', '3', resolve(values.out)]);
} catch (e) {
  console.error(`ffmpeg could not make the sheet (images of very different shapes?):\n${String(e.stderr ?? e.message)}`);
  process.exit(1);
}
console.log(`${resolve(values.out)}  (${files.length} images, ${cols}×${rows}${filler ? `, ${filler} empty` : ''})`);
