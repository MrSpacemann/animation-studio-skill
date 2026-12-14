#!/usr/bin/env node
// critic-pack.mjs: prepares everything the critic sees (references/critic.md), in one command.
//
//   node scripts/critic-pack.mjs <film folder or .html> [--format 16x9,1x1] [--stills t,t,t] [--refs DfhNx3Lh0GP,DgM1tGJS1zX | <folder>]
//
// Writes <film>/critic/ (an earlier critic/ with a report.md is kept as critic-round<N>/; one nobody reported on is replaced):
//   sheet.jpg     the film, one frame a second
//   frames/       full-size key frames: frame 0, each line just after it lands (mark + 0.6 s), the last frame
//   phone.jpg     the key frames at 360 px wide, side by side (what a phone shows; on 9:16 the app's covered zones in red)
//   strips/       motion around every new line: 5 frames from 0.3 s before the mark to 0.7 s after it, left to right
//                 (a critic of stills alone cannot see a caption that changes over the old picture, or a move that lags)
//   refs/         frames from the chosen reference films' study packs (2 a film), or every image in a folder
//   brief.md      the beat sheet, the look card's numbers, the banned list (generic.md + look.md) and the honesty limits
// Several formats (--format 16x9,1x1) go in one pack and one critic round: frames/<format>/, sheet-<format>.jpg, ...
// --stills t,t,t makes a style-frames pack: those moments as the key frames and the sheet, no strips.
//   prompt.md     the critic prompt with this folder's path filled in: send it to a fresh Opus subagent
// The marks come from defineFilm({ marks }); without them, key frames are spread evenly and there are no strips.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { formatKey } from '../lib/film.js';
import { openFilm, seekAndShoot } from './lib/frames.mjs';
import { acquireRenderLock, assertOutsideGit } from './lib/guards.mjs';
import { packDir } from './compare.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const r2 = (t) => Math.round(t * 100) / 100;

/** The times to photograph: { sheet: [...], key: [...], strips: [{ mark, times }] }. */
export function plan(duration, marks) {
  const end = duration - 0.02;
  const clampT = (t) => r2(Math.min(end, Math.max(0, t)));
  const sheet = [];
  for (let t = 0.5; t < duration; t += 1) sheet.push(r2(t));
  const ms = [...new Set((marks ?? []).map(r2))].sort((a, b) => a - b);
  let key;
  if (ms.length) {
    key = [0, ...ms.map((m, i) => clampT(Math.min(m + 0.6, (ms[i + 1] ?? duration) - 0.05))), clampT(end)];
  } else {
    key = Array.from({ length: 8 }, (_, i) => clampT((i / 7) * end));
  }
  const strips = ms.filter((m) => m > 0.05).map((m) => ({ mark: m, times: [-0.3, 0, 0.15, 0.35, 0.7].map((d) => clampT(m + d)) }));
  return { sheet, key: [...new Set(key)].sort((a, b) => a - b), strips };
}

const PROMPT = (dir, formats) => `You are a motion designer and art director reviewing a short animated film made entirely in code, before the client
sees it. You see only frames. Read every file in ${dir}/ (contact sheet sheet.jpg, full-size frames in frames/ named
by their time in seconds, phone-size sheet phone.jpg, motion strips in strips/ (five frames around each new line, left
to right: 0.3 s before, the moment, then 0.15, 0.35 and 0.7 s after), the reference frames the client admires in refs/,
and the brief brief.md: the beats, the look's numbers, what is banned and what must never be shown or said).${formats.length > 1 ? `
The film comes in ${formats.join(' and ')}: each has its own sheet-<format>.jpg, phone-<format>.jpg, frames/<format>/ and
strips/<format>/; judge each format, and say which format a note is about.` : ''} Use the Read tool on each image. Judge the film as a stranger scrolling past on a phone, then
as a professional.

Report, in this order:
1. Verdict in two sentences: would a stranger think a person with taste made this, or that a machine filled in the
   defaults? Why?
2. The generic version: list every choice that a model would make by default from the bare brief (palette, font,
   layout, subject matter, effects, opening). Quote the frame time for each.
3. Notes, most severe first, each with: P0 (the client would reject it or call it AI slop), P1 (a clear craft flaw),
   or P2 (polish); the frame time; what is wrong in one sentence; the concrete fix (a number, a colour, a position,
   a timing), never "improve" or "consider".
Check at least: text over the subject or outside the middle band (centre 35–65 % of the height); captions too long
to read twice (2.5 s + 0.3 s per word); a new line that appears over the old picture, or a camera move that lags its
line (the strips); the subject not separating from its background at phone size; frames that are mostly empty or
mostly one colour; on 9:16, a face, key object or word under the red zones of phone.jpg (what the app covers with
its own text and buttons); more than one accent colour or an accent used as decoration; glow, bloom, particles, lens flares or
gradients used as filler; a cold monochrome or murky low-contrast picture; anything that contradicts the style card's
numbers; sentences that have no picture of their own; a picture that stays the same across two sentences; a weak
first frame; an ending that does not land; a hand or prop passing through another object, or a contact that slides
before its release; something passing in front of the subject or the key word as it is said; the camera losing the
subject; a jump in scale with nothing that stays in place to carry the eye across it; anything placeholder-like or unfinished; copy with insider terms or
generated-sounding phrases; no point of view (no hook, nobody to follow, nothing surprising).
4. What the reference frames do that this film does not (two or three things, concrete).
Never recommend anything on the brief's banned list or against its honesty limits: a note that does is not a fix.
Do not praise. Do not score out of 10. Do not suggest adding effects. Do not edit or create any files; report only.
`;

/** beats.md's table and look.md's numbers, nothing else (the critic gets no reasoning, no code). */
export function briefFrom(beatsMd, lookMd, { briefMd, genericMd } = {}) {
  const table = (md) => md.split('\n').filter((l) => l.trim().startsWith('|')).join('\n');
  const section = (md, title) => (md ? (md.split(/^## /m).find((s) => s.startsWith(title)) ?? '') : '');
  const numbers = section(lookMd, 'The numbers');
  const bullets = (md) => md.split('\n').filter((l) => /^\s*- /.test(l) && !/<[^>]*>/.test(l)).join('\n');
  const banned = [genericMd ? bullets(genericMd) : '', bullets(section(lookMd, 'Banned'))].filter(Boolean).join('\n');
  const honesty = (briefMd ?? '').split('\n').filter((l) => /honesty|never be (said|shown)/i.test(l) && !/<[^>]*>/.test(l)).join('\n');
  let out = `# Brief\n\n## Beats\n\n${beatsMd ? table(beatsMd) : '(no beats.md)'}\n\n## Style card\n\n${numbers ? table(numbers) : '(no look.md numbers)'}\n`;
  if (banned) out += `\n## Banned for this film (the generic version and the look card's list)\n\n${banned}\n`;
  if (honesty) out += `\n## Honesty limits\n\n${honesty}\n`;
  return out;
}

/** Two distinct frames from a reference pack's frames/ (one when it has a single shot). */
function refShots(frames) {
  const shots = readdirSync(frames).filter((x) => /\.(png|jpe?g)$/i.test(x)).sort();
  if (shots.length <= 2) return shots;
  const a = 1, b = Math.max(2, Math.floor(shots.length * 0.6));
  return [shots[a], shots[Math.min(b, shots.length - 1)]];
}

async function main() {
  const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true,
    options: { format: { type: 'string' }, stills: { type: 'string' }, refs: { type: 'string' }, wait: { type: 'string', default: '30' } } });
  if (positionals.length !== 1) { console.error('Usage: node scripts/critic-pack.mjs <film> [--format 16x9,1x1] [--stills t,t,t] [--refs id,id | <folder>]'); process.exit(1); }
  const target = resolve(positionals[0]);
  if (!existsSync(target)) { console.error(`No film at ${target}`); process.exit(1); }
  const isHtml = target.endsWith('.html');
  const filmRoot = isHtml ? dirname(target) : target, entry = isHtml ? basename(target) : 'index.html';
  const formats = values.format ? values.format.split(',').map((f) => formatKey(f)) : [undefined];
  const multi = formats.length > 1;
  const stills = values.stills ? values.stills.split(',').map((x) => r2(Number(x))).filter((x) => Number.isFinite(x)) : null;
  const dir = join(filmRoot, 'critic');
  assertOutsideGit(join(dir, 'brief.md'));
  if (existsSync(dir)) {
    if (existsSync(join(dir, 'report.md'))) {
      let n = 1;
      while (existsSync(`${dir}-round${n}`)) n++;
      renameSync(dir, `${dir}-round${n}`);
      console.log(`kept the last round (it has a report) as ${dir}-round${n}`);
    } else rmSync(dir, { recursive: true, force: true }); // nobody reported on it: replace it
  }
  mkdirSync(join(dir, 'refs'), { recursive: true });
  const sheet = (folder, out, width, cols, safe = false) => execFileSync(process.execPath, [join(HERE, 'sheet.mjs'), folder, '--out', out, '--width', String(width), '--cols', String(cols), ...(safe ? ['--safe'] : [])], { stdio: 'ignore' });
  const summary = [];

  for (const fmt of formats) {
    const tag = multi ? fmt : '';
    const shots = join(dir, '.shots', tag || 'one');
    mkdirSync(shots, { recursive: true });
    const releaseLock = await acquireRenderLock({ waitS: 900 });
    let session = null, p, info;
    try {
      const opened = await openFilm({ filmRoot, entry, waitS: Number(values.wait), format: fmt });
      session = opened.session;
      info = opened.info;
      p = stills ? { sheet: stills, key: stills, strips: [] } : plan(info.duration, info.marks);
      for (const t of stills ?? []) if (t > info.duration) throw new Error(`--stills ${t} is past the film's end (${info.duration} s)`);
      const all = [...new Set([...p.sheet, ...p.key, ...p.strips.flatMap((s) => s.times)])].sort((a, b) => a - b);
      for (const t of all) writeFileSync(join(shots, `${t.toFixed(2)}.png`), await seekAndShoot(session.page, info, t, session.errors));
    } finally {
      if (session) await session.close();
      releaseLock();
    }
    if (!stills && !info.marks) console.log('note: the film declares no marks (defineFilm({ marks })), so key frames are spread evenly and there are no strips');
    const shot = (t) => join(shots, `${t.toFixed(2)}.png`);
    const tmpDir = (name, times) => { const d = join(shots, name); mkdirSync(d); times.forEach((t, i) => cpSync(shot(t), join(d, `${String(i).padStart(3, '0')}-${t.toFixed(2)}s.png`))); return d; };
    const sfx = tag ? `-${tag}` : '';
    const frames = join(dir, 'frames', tag), strips = join(dir, 'strips', tag);
    mkdirSync(frames, { recursive: true });
    sheet(tmpDir('sheet', p.sheet), join(dir, `sheet${sfx}.jpg`), info.width >= info.height ? 320 : 200, 6);
    for (const t of p.key) cpSync(shot(t), join(frames, `still-${t.toFixed(2)}s.png`));
    sheet(frames, join(dir, `phone${sfx}.jpg`), 360, Math.min(6, p.key.length), true); // 9:16 frames get the covered zones in red
    if (p.strips.length) mkdirSync(strips, { recursive: true });
    for (const s of p.strips) sheet(tmpDir(`strip-${s.mark}`, s.times), join(strips, `strip-${s.mark.toFixed(2)}s.jpg`), 384, 5);
    summary.push(`${tag || info.format || `${info.width}×${info.height}`}: ${p.sheet.length} sheet frames, ${p.key.length} key frames, ${p.strips.length} strips`);
  }

  let refs = 0;
  if (values.refs) {
    const src = resolve(values.refs.replace(/^~/, homedir()));
    if (existsSync(src) && !existsSync(join(src, 'measurements.json'))) {
      for (const f of readdirSync(src).filter((x) => /\.(png|jpe?g)$/i.test(x))) { cpSync(join(src, f), join(dir, 'refs', f)); refs++; }
    } else {
      for (const id of values.refs.split(',').map((x) => x.trim()).filter(Boolean)) {
        const pack = packDir(id);
        if (!pack || !existsSync(join(pack, 'frames'))) { console.log(`warn: no study pack with frames for ${id} (make one with youtube-study)`); continue; }
        for (const f of refShots(join(pack, 'frames'))) { cpSync(join(pack, 'frames', f), join(dir, 'refs', `${basename(pack)}-${f}`)); refs++; }
      }
    }
  }
  const read = (f) => (existsSync(join(filmRoot, f)) ? readFileSync(join(filmRoot, f), 'utf8') : null);
  const filmTime = statSync(join(filmRoot, entry)).mtimeMs;
  for (const f of ['beats.md', 'look.md']) {
    if (existsSync(join(filmRoot, f)) && filmTime - statSync(join(filmRoot, f)).mtimeMs > 10 * 60_000) {
      console.log(`warn: ${f} was last changed ${Math.round((filmTime - statSync(join(filmRoot, f)).mtimeMs) / 60_000)} min older than the film (${entry}): update it so the critic judges the film you made`);
    }
  }
  writeFileSync(join(dir, 'brief.md'), briefFrom(read('beats.md'), read('look.md'), { briefMd: read('brief.md'), genericMd: read('generic.md') }));
  writeFileSync(join(dir, 'prompt.md'), PROMPT(dir, formats.filter(Boolean)));
  rmSync(join(dir, '.shots'), { recursive: true, force: true });
  console.log(`${dir}\n  ${summary.join('\n  ')}\n  refs/ (${refs}), brief.md, prompt.md` +
    `${refs ? '' : '\n  warn: no reference frames: pass --refs <study pack ids or a folder>'}\n` +
    '  next: send prompt.md to a fresh subagent (Agent tool, model "opus"; references/critic.md), and save its reply as critic/report.md');
}

// Run as a command (also through the ~/.claude/skills symlink), not when imported by the tests.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
