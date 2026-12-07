#!/usr/bin/env node
// storyboard.mjs: the beat sheet as timed cards (an animatic), the cheap stop before any art.
//
//   node scripts/storyboard.mjs <film> [--format 16:9|9:16|1:1]
//
// Reads <film>/beats.md (the table with Words, What we SEE, What MOVES, Start–end), and makes a film of cards: each
// beat's words as the real caption, held for its real time, with the intended picture and action written around it, and
// a strip of the beats along the bottom. Renders <film>/out/storyboard.mp4 (draft) and <film>/out/storyboard.jpg (one
// card per beat). Prints every beat held under the owner's reading time (2.5 s + 0.3 s per word). The owner sees the
// story and its pace here, before a single frame is drawn: on the example trailer an unclear opening picture cost a 3D
// rebuild that a card would have shown. The words sit in the middle of every card: layout (text zone vs subject) is the
// look stage's job, and each card shows the beat's planned zone as text.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { formatKey } from '../lib/film.js';
import { holdFor, wordCount } from '../lib/captions.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const SIZES = { '9x16': [1080, 1920], '16x9': [1920, 1080], '1x1': [1080, 1080], '4x5': [1080, 1350] };

/** The beat table → [{ n, words, see, moves, zone, start, end }] (times null when the row has none). */
export function parseBeats(md) {
  const rows = md.split('\n').filter((l) => l.trim().startsWith('|')).map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim()));
  const WORDS = /^(words|card|caption|line|voice)/i; // the column with what is said or shown as text
  const hi = rows.findIndex((r) => r.some((c) => WORDS.test(c)));
  if (hi < 0) throw new Error('beats.md has no table with a "Words" column (the template\'s columns: # | Words | What we SEE | What MOVES | Text zone | Start–end (s))');
  const head = rows[hi].map((c) => c.toLowerCase());
  const col = (re) => head.findIndex((c) => re.test(c));
  const ci = { n: col(/^#/), words: col(WORDS), see: col(/see|picture/), moves: col(/moves|action/), zone: col(/zone/), time: col(/start|\(s\)/) };
  const beats = [];
  for (const r of rows.slice(hi + 1)) {
    if (r.every((c) => /^:?-{3,}:?$/.test(c) || c === '')) continue;
    const get = (k) => (ci[k] >= 0 ? (r[ci[k]] ?? '') : '');
    if (!get('words') && !get('see')) continue;
    const m = get('time').match(/(\d+(?:\.\d+)?)\s*[–-]\s*(\d+(?:\.\d+)?)/);
    beats.push({ n: get('n') || String(beats.length + 1), words: get('words'), see: get('see'), moves: get('moves'), zone: get('zone'),
      start: m ? Number(m[1]) : null, end: m ? Number(m[2]) : null });
  }
  if (!beats.length) throw new Error('beats.md\'s table has no filled rows yet');
  return beats;
}

/** Fills missing times: each beat starts where the last ended and lasts its reading time (at least 2.5 s). */
export function timeBeats(beats) {
  let at = 0;
  return beats.map((b) => {
    const start = b.start ?? at;
    const end = b.end ?? start + holdFor(Math.max(0, wordCount(b.words.replace(/\*/g, ''))));
    at = end;
    return { ...b, start, end };
  });
}

/**
 * The storyboard's format: the brief's "Formats and length" line when filled in (not the first 9:16 anywhere: the
 * template's recipe line mentions one), else the page's first declared format, else 16:9.
 */
export function formatOf({ brief, page } = {}) {
  const line = (brief ?? '').split('\n').find((l) => /\*\*Formats? and length:\*\*/i.test(l));
  if (line && !/<[^>]*\|[^>]*>/.test(line)) {
    const m = line.match(/\b(9:16|16:9|1:1|4:5)\b/);
    if (m) return formatKey(m[1]);
  }
  const p = (page ?? '').match(/'(\d+x\d+)'\s*:\s*\{\s*width/);
  return p ? p[1] : '16x9';
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function page(beats, [W, H]) {
  const total = beats[beats.length - 1].end;
  const tall = H > W;
  return `<!doctype html>
<html><head><meta charset="utf-8">
<style>
html,body{margin:0;background:#f2efe8;overflow:hidden;width:${W}px;height:${H}px;font-family:"Archivo",sans-serif;color:#1a1a1a}
.note{position:absolute;left:${W * 0.07}px;width:${W * 0.86}px;font-size:${Math.round(H * (tall ? 0.022 : 0.03))}px;line-height:1.3}
.note b{display:block;font:700 ${Math.round(H * (tall ? 0.013 : 0.018))}px "IBM Plex Mono",monospace;letter-spacing:.08em;color:#8a8478;margin-bottom:.4em}
#see{top:${H * 0.07}px} #moves{top:${H * 0.72}px} #meta{position:absolute;right:${W * 0.07}px;top:${H * 0.035}px;font:700 ${Math.round(H * (tall ? 0.013 : 0.018))}px "IBM Plex Mono",monospace;color:#8a8478}
#strip{position:absolute;left:${W * 0.07}px;width:${W * 0.86}px;bottom:${H * 0.06}px;height:${Math.round(H * 0.012)}px;display:flex;gap:4px}
#strip div{background:#d6d0c4;height:100%} #strip div.on{background:#1a1a1a}
#frame{position:absolute;left:${W * 0.05}px;top:${H * 0.05}px;width:${W * 0.9}px;height:${H * 0.9}px;border:2px dashed #cfc8ba;box-sizing:border-box}
</style></head>
<body><div id="frame"></div><div id="meta"></div><div class="note" id="see"><b>WE SEE</b><span></span></div>
<div class="note" id="moves"><b>WHAT MOVES · TEXT ZONE</b><span></span></div>
<div id="strip">${beats.map((b) => `<div style="flex:${(b.end - b.start).toFixed(3)}"></div>`).join('')}</div>
<script type="module">
import { defineFilm } from '/lib/film.js';
import { createCaptions } from '/lib/captions.js';
const BEATS = ${JSON.stringify(beats)};
const cap = createCaptions({ width: ${W}, height: ${H}, font: '"Archivo"', weight: 800, size: ${Math.round(H * (tall ? 0.045 : 0.075))}, color: '#1a1a1a', accent: '#c2410c', shadow: false, y: 0.5, maxWidth: 0.8, fade: [0.06, 0] });
const $ = (s) => document.querySelector(s);
defineFilm({
  width: ${W}, height: ${H}, duration: ${total.toFixed(3)}, fps: 30, marks: BEATS.map((b) => b.start),
  async setup() {
    for (const [fam, url, d] of [['Archivo', '/lib/fonts/Archivo-Variable.ttf', { weight: '100 900' }], ['IBM Plex Mono', '/lib/fonts/IBMPlexMono-Bold.ttf', { weight: '700' }]]) {
      const f = new FontFace(fam, 'url(' + url + ')', d); await f.load(); document.fonts.add(f);
    }
  },
  draw(t) {
    const i = Math.max(0, BEATS.findIndex((b) => t >= b.start && t < b.end) === -1 ? BEATS.length - 1 : BEATS.findIndex((b) => t >= b.start && t < b.end));
    const b = BEATS[i];
    $('#meta').textContent = 'BEAT ' + b.n + '  ·  ' + b.start.toFixed(1) + '–' + b.end.toFixed(1) + ' s  ·  ' + (b.end - b.start).toFixed(1) + ' s';
    $('#see span').textContent = b.see || '—';
    $('#moves span').textContent = [b.moves, b.zone].filter(Boolean).join('  ·  ') || '—';
    document.querySelectorAll('#strip div').forEach((d, k) => d.classList.toggle('on', k <= i));
    cap.show(t, BEATS.filter((x) => x.words).map((x) => ({ text: x.words, start: x.start, end: x.end })));
  },
});
</script></body></html>
`;
}

function main() {
  const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: { format: { type: 'string' } } });
  if (positionals.length !== 1) { console.error('Usage: node scripts/storyboard.mjs <film> [--format 16:9|9:16|1:1]'); process.exit(1); }
  const film = resolve(positionals[0]);
  const beatsFile = join(film, 'beats.md');
  if (!existsSync(beatsFile)) { console.error(`No beats.md in ${film}`); process.exit(1); }
  const beats = timeBeats(parseBeats(readFileSync(beatsFile, 'utf8')));
  const read = (f) => (existsSync(join(film, f)) ? readFileSync(join(film, f), 'utf8') : '');
  const fmt = values.format ? formatKey(values.format) : formatOf({ brief: read('brief.md'), page: read('index.html') });
  if (!SIZES[fmt]) { console.error(`--format must be among ${Object.keys(SIZES).join(', ')}`); process.exit(1); }

  for (const b of beats) {
    const words = wordCount(b.words.replace(/\*/g, ''));
    const need = words ? holdFor(words) : 0;
    if (words && b.end - b.start + 1e-6 < need) console.log(`warn  beat ${b.n} "${b.words}" is on screen ${(b.end - b.start).toFixed(1)} s; ${words} words needs ${need.toFixed(1)} s (2.5 s + 0.3 s per word)`);
  }
  const dir = join(film, 'storyboard');
  rmSync(join(dir, 'frames'), { recursive: true, force: true }); // stills are named by time: old cards would linger in the sheet
  mkdirSync(join(dir, 'frames'), { recursive: true });
  writeFileSync(join(dir, 'index.html'), page(beats, SIZES[fmt]));
  const out = join(film, 'out', 'storyboard.mp4');
  const node = process.execPath;
  const opts = { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' };
  execFileSync(node, [join(HERE, 'render.mjs'), join(dir, 'index.html'), '--draft', '--out', out], opts);
  const mids = beats.map((b) => ((b.start + b.end) / 2).toFixed(2)).join(',');
  execFileSync(node, [join(HERE, 'render.mjs'), join(dir, 'index.html'), '--stills', mids, '--out', join(dir, 'frames')], opts);
  execFileSync(node, [join(HERE, 'sheet.mjs'), join(dir, 'frames'), '--out', join(film, 'out', 'storyboard.jpg'), '--width', fmt === '9x16' ? '270' : '480'], opts);
  console.log(`${out}\n${join(film, 'out', 'storyboard.jpg')}  (${beats.length} beats, ${beats[beats.length - 1].end.toFixed(1)} s, ${fmt})`);
}

// Run as a command (also through the ~/.claude/skills symlink), not when imported by the tests.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  try { main(); } catch (e) { console.error(e.message); process.exit(1); }
}
