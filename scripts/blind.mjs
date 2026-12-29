#!/usr/bin/env node
// blind.mjs: is the new one really better? Copies two or more takes of the same thing (a sound, a voice line, a mix, a whole
// film) to A, B, ... in random order and at the same loudness, so nobody can tell which tool made which.
//
//   node scripts/blind.mjs <now.wav> <new.wav> [more] --out <folder>
//
// Louder sounds better, so every copy is lowered to the quietest one (never raised: that could clip). A film keeps its
// picture; sounds become WAV. The answers go in <folder>/answers.json: open it after the pick. When a new tool or model is worth
// a test, and what happens to the winner: references/upgrades.md.
import { execFileSync } from 'node:child_process';
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { measure } from './lib/mix.mjs';

const STEREO = 'aformat=channel_layouts=stereo'; // a mono take and a stereo one are only comparable as the same thing
const fail = (m) => { console.error(m); process.exit(1); };
let values, positionals;
try { ({ values, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: 'string' } } })); } catch (e) { fail(e.message); }
const files = positionals.map((f) => resolve(f));
if (files.length < 2 || files.length > 26 || !values.out) fail('usage: blind.mjs <now> <new> [more] --out <folder>');
for (const f of files) if (!existsSync(f)) fail(`no file at ${f}`);
const out = resolve(values.out);
if (existsSync(out) && readdirSync(out).length) fail(`${out} is not empty: give each test its own folder`);

try {
  const probe = (f, entries) => execFileSync('ffprobe', ['-v', 'error', '-show_entries', entries, '-of', 'csv=p=0', f], { encoding: 'utf8' });
  const takes = files.map((file) => ({ file, film: /video/.test(probe(file, 'stream=codec_type')) && /\.(mp4|mov|m4v|webm)$/i.test(file), lufs: measure(file, { filter: STEREO }).lufs }));
  for (const t of takes) if (t.lufs === -Infinity) {
    // the loudness meter needs 0.4 s: a shorter click is measured on a padded copy
    t.lufs = measure(t.file, { filter: `${STEREO},apad=pad_dur=0.5` }).lufs;
    if (t.lufs === -Infinity) fail(`${t.file} is silent`);
  }
  const target = Math.min(...takes.map((t) => t.lufs));
  for (let i = takes.length - 1; i > 0; i--) { const j = randomInt(i + 1); [takes[i], takes[j]] = [takes[j], takes[i]]; }
  mkdirSync(out, { recursive: true });
  const answers = {};
  takes.forEach((t, i) => {
    const letter = String.fromCharCode(65 + i), name = `${letter}.${t.film ? 'mp4' : 'wav'}`;
    // no tags: a file's own title would give the answer away
    execFileSync('ffmpeg', ['-v', 'error', '-nostdin', '-i', t.file, '-map_metadata', '-1', '-map_chapters', '-1', '-af', `${STEREO},volume=${(target - t.lufs).toFixed(2)}dB`,
      ...(t.film ? ['-map', '0:v:0', '-map', '0:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k'] : ['-map', '0:a:0', '-c:a', 'pcm_s16le', '-ar', '48000']), join(out, name)]);
    answers[letter] = t.file;
    console.log(join(out, name));
  });
  writeFileSync(join(out, 'answers.json'), `${JSON.stringify(answers, null, 2)}\n`);
  console.log(`all at ${target.toFixed(1)} LUFS; which is which: ${join(out, 'answers.json')} (after the pick)`);
} catch (e) { fail(String(e.stderr || e.message).trim()); }
