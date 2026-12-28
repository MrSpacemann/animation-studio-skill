#!/usr/bin/env node
// render.mjs: turns a film page into an MP4 (or PNG stills), one frame at a time, from time alone.
//
//   node scripts/render.mjs <film folder or .html> [--out film.mp4] [--fps 30] [--from s] [--to s] [--draft]
//                           [--blur n] [--audio track.mp3] [--stills t,t,...] [--format 1x1] [--no-check] [--wait s]
//                           [--no-effects]
//   --format draws one of the film's declared formats (defineFilm({ formats })); default names get -<format>.
//
// The page declares itself with defineFilm() from /lib/film.js (window.film = {width, height, duration, fps, seek}).
// Before the first frame the renderer checks that seek(t) is a pure function of t: it draws one moment, another,
// then the first again, and the pictures must match; then a fresh second load must draw the same three moments. A
// film that reads the clock, calls Math.random inside draw or carries state between frames fails here, because such a
// film renders differently every time. Math.random is seeded per load, so props scattered at load time agree.
// The voice track: --voice, else the audio voice/words.json names (voice.mjs, also --align takes), else voice/voice.mp3.
// Sound effects: <film>/sound/effects.json, when there is one, places each effect on its hit and dips the music before
// impacts (scripts/lib/effects.mjs, references/music.md "Placing effects"); --no-effects leaves them out.
// A film with effects only keeps their gains as written ("masterDb" sets the level); it is not brought to --loudness.
// Music and voice are mixed before the first frame is drawn (scripts/lib/mix.mjs). After every video with a sound track
// the sound check runs (scripts/check-sound.mjs; its recipe is <out>.sound.json). A whole final that fails it is kept,
// and the command ends with an error; drafts and part renders only print the result.
// Default --out: <film>/out/film.mp4 or draft.mp4; a part render (--from/--to) gets -<from>s-<to>s in its name.
//
// State diagram (the source of truth for this file):
//
//   ARGS ─bad─▶ FAIL(usage)
//     │ok
//     ▼
//   GUARDS (disk, memory, output outside git — videos and stills) ─short─▶ FAIL(plain message)
//     │ok
//     ▼
//   LOCK (one render per machine; waits ≤ --lock-wait s, default 900; a dead holder's lock is taken over) ─timeout─▶ FAIL
//     │
//     ▼
//   OPEN (Chrome, page served offline, Math.random seeded) ─▶ WAIT window.film (≤ --wait s) ─missing─▶ FAIL(contract)
//     │ found; resize to film size and reload if needed
//     ▼
//   READY (setup + fonts) ─page error─▶ FAIL(page's own error)
//     │
//     ▼
//   CHECK (seek a, seek b, seek a again; pixels equal?) ─differ─▶ FAIL(not a pure function of time)   [--no-check skips]
//     │ then this load closes and a fresh one draws a, b and 0 (one Chrome at a time; the render continues in it):
//     │ pixels equal? ─differ─▶ FAIL(different picture on two loads)
//     │
//     ├─ --stills ─▶ STILLS (seek t, screenshot PNG, for each t) ─▶ DONE
//     ▼
//   FRAMES (for each frame [× blur sub-frames]: seek, screenshot, pipe to ffmpeg into <out>.partial-<pid>.mp4;
//           memory checked every 30 frames)
//     │ page error / ffmpeg error / memory short ─▶ ABORT (kill ffmpeg, delete the partial file; a previous --out stays) ─▶ FAIL
//     ▼
//   ENCODE done ─▶ COUNT (fewer frames than rendered? ─▶ ABORT) ─▶ RENAME partial over --out ─▶ SHEET (one frame a second)
//     ─▶ SOUND CHECK (films with a sound track) ─failed, whole final─▶ FAIL (the video stays; the report says what to change)
//     │ passed, or a draft or part render (printed only)
//     ▼
//   DONE (path, frames, seconds, time taken)
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { formatKey } from '../lib/film.js';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { diffBox, openFilm, seekAndShoot } from './lib/frames.mjs';
import { contactSheet, probe, startEncoder } from './lib/ffmpeg.mjs';
import { checkSound, recipeFor, soundReport } from './check-sound.mjs';
import { loadEffects } from './lib/effects.mjs';
import { acquireRenderLock, assertOutsideGit, assertRoom, freeMemGB } from './lib/guards.mjs';

const USAGE = `Usage: node scripts/render.mjs <film folder or .html> [--out film.mp4] [--fps 30] [--from s] [--to s]
       [--draft] [--blur n] [--voice file] [--audio file [--audio-from s] [--fade s] [--loudness LUFS]] [--stills t,t,...] [--format 16x9|1x1|9x16] [--no-check] [--no-effects] [--wait s] [--lock-wait s]`;

function fail(msg) {
  console.error(msg);
  process.exit(1);
}

function parse(argv) {
  const { values, positionals } = parseArgs({
    args: argv, allowPositionals: true,
    options: {
      out: { type: 'string' }, fps: { type: 'string' }, from: { type: 'string' }, to: { type: 'string' },
      draft: { type: 'boolean', default: false }, blur: { type: 'string' }, audio: { type: 'string' },
      voice: { type: 'string' }, 'audio-from': { type: 'string' }, fade: { type: 'string' }, loudness: { type: 'string' },
      stills: { type: 'string' }, 'no-check': { type: 'boolean', default: false }, 'no-effects': { type: 'boolean', default: false }, wait: { type: 'string' }, 'lock-wait': { type: 'string' },
      format: { type: 'string' },
      help: { type: 'boolean', default: false },
    },
  });
  if (values.help || positionals.length !== 1) fail(USAGE);
  const target = resolve(positionals[0]);
  if (!existsSync(target)) fail(`No film at ${target}`);
  const isDir = statSync(target).isDirectory();
  const filmRoot = isDir ? target : dirname(target);
  const entry = isDir ? 'index.html' : basename(target);
  if (!existsSync(join(filmRoot, entry))) fail(`No ${entry} in ${filmRoot}`);
  const num = (name, v, { min = -Infinity, int = false } = {}) => {
    if (v === undefined) return undefined;
    const n = Number(v);
    if (!Number.isFinite(n) || n < min || (int && !Number.isInteger(n))) fail(`--${name} must be a number${int ? ' (whole)' : ''} ≥ ${min}, got "${v}"`);
    return n;
  };
  const stills = values.stills === undefined ? null : values.stills.split(',').map((s) => num('stills', s.trim(), { min: 0 }));
  const opts = {
    filmRoot, entry, stills,
    fps: num('fps', values.fps, { min: 1 }), from: num('from', values.from, { min: 0 }), to: num('to', values.to, { min: 0 }),
    draft: values.draft, blur: num('blur', values.blur, { min: 1, int: true }) ?? 1,
    audio: values.audio ? resolve(values.audio) : undefined, check: !values['no-check'], waitS: num('wait', values.wait, { min: 1 }) ?? 30,
    lockWaitS: num('lock-wait', values['lock-wait'], { min: 0 }) ?? 900,
    audioFrom: num('audio-from', values['audio-from'], { min: 0 }) ?? 0, fadeS: num('fade', values.fade, { min: 0 }) ?? 0.5,
    loudness: num('loudness', values.loudness) ?? -14,
    format: values.format ? formatKey(values.format) : undefined,
  };
  if (opts.audio && !existsSync(opts.audio)) fail(`No audio file at ${opts.audio}`);
  opts.voice = values.voice ? resolve(values.voice) : (stills ? undefined : filmVoice(filmRoot));
  if (values.voice && !existsSync(opts.voice)) fail(`No voice file at ${opts.voice}`);
  opts.effects = !stills && !values['no-effects'];
  // a broken effects.json fails here, before Chrome opens
  if (opts.effects) { try { opts.effects = loadEffects(filmRoot) !== null; } catch (e) { fail(e.message); } }
  // said out loud, because the film is quieter than one with music or a voice, which render.mjs brings to -14 LUFS
  if (opts.effects && !opts.audio && !opts.voice) console.error(`Effects only (no music, no voice): the gains in sound/effects.json are kept, not brought to -14 LUFS; "masterDb" there sets the level${values.loudness === undefined ? '' : ', so --loudness does nothing here'} (references/music.md).`);
  else if (opts.effects && loadEffects(filmRoot)?.masterDb) console.error('"masterDb" in sound/effects.json is not used: it is for films with effects only, and this one has music or a voice.');
  // a part render gets its own name, so it never replaces the full draft or film
  const part = opts.from !== undefined || opts.to !== undefined ? `-${opts.from ?? 0}s-${opts.to !== undefined ? `${opts.to}s` : 'end'}` : '';
  const fmt = opts.format ? `-${opts.format}` : '';
  const defaultOut = stills ? join(filmRoot, 'out', `stills${fmt}`) : join(filmRoot, 'out', `${opts.draft ? 'draft' : 'film'}${fmt}${part}.mp4`);
  opts.out = resolve(values.out ?? defaultOut);
  if (!stills && extname(opts.out).toLowerCase() !== '.mp4') fail(`--out must end in .mp4 for a video, got ${opts.out}`);
  return opts;
}

/** The film's voice track: the audio named in voice/words.json (voice.mjs writes it, also for an --align take kept under its
 * own name), else voice/voice.mp3, else none. */
function filmVoice(filmRoot) {
  const dir = join(filmRoot, 'voice');
  const words = join(dir, 'words.json');
  if (existsSync(words)) {
    let audio;
    try { audio = JSON.parse(readFileSync(words, 'utf8')).audio; } catch { fail(`${words} is not valid JSON; run scripts/voice.mjs again.`); }
    if (audio) {
      const f = join(dir, basename(String(audio)));
      if (!existsSync(f)) fail(`${words} names the audio ${audio}, which is not in ${dir}.`);
      return f;
    }
  }
  return existsSync(join(dir, 'voice.mp3')) ? join(dir, 'voice.mp3') : undefined;
}

/**
 * Draws a, b, 0 and a again in this load (must match), then closes it and opens a fresh load (one Chrome at a time),
 * which must draw a, b and 0 the same. Returns the fresh session, which the render continues in.
 */
async function checkDeterminism(session, info, reopen) {
  const { page, errors } = session;
  try { return await checkLoads(session, page, errors, info, reopen); } catch (e) { await session.close(); throw e; } // close() is safe twice
}

async function checkLoads(session, page, errors, info, reopen) {
  const a = Math.min(info.duration * 0.83, info.duration - 1e-3);
  const b = info.duration * 0.31;
  const moments = [a, b, 0];
  const shots = [];
  for (const t of moments) shots.push(await seekAndShoot(page, info, t, errors));
  const first = shots[0];
  const again = await seekAndShoot(page, info, a, errors);
  if (!first.equals(again)) {
    const where = (() => { try { return diffBox(first, again); } catch { return ''; } })();
    throw new Error(`The film is not a pure function of time: the frame at ${a.toFixed(2)} s came out different when drawn a second time${where}. ` +
      'draw(t) must not read the clock (Date.now, performance.now, requestAnimationFrame timestamps), call Math.random ' +
      '(use rng(seed) from /lib/film.js), or carry state from one frame to the next (step a simulation from t = 0 inside draw, ' +
      'or precompute it in setup). Run with --no-check only to look at a broken film, never to deliver one.');
  }
  // Stills, drafts, part renders and the final are separate loads: the same frames must come out of a fresh page too.
  await session.close();
  const other = await reopen();
  try {
    for (let i = 0; i < moments.length; i++) {
      const fresh = await seekAndShoot(other.page, info, moments[i], other.errors);
      if (!shots[i].equals(fresh)) {
        const where = (() => { try { return diffBox(shots[i], fresh); } catch { return ''; } })();
        throw new Error(`The film draws a different picture on two loads: the frame at ${moments[i].toFixed(2)} s differs between two page loads${where}. ` +
          'Something read at load time changes from load to load: the clock (Date.now, performance.now) or data that is not in the film folder. ' +
          'Math.random is seeded by the renderer; use rng(seed) from /lib/film.js for anything else random. Otherwise stills, drafts and the final do not match.');
      }
    }
  } catch (e) { await other.close(); throw e; }
  return other;
}

async function main() {
  const o = parse(process.argv.slice(2));
  assertOutsideGit(o.stills ? join(o.out, 'still.png') : o.out);
  assertRoom({ path: o.stills ? o.out : dirname(o.out) });
  const releaseLock = await acquireRenderLock({ waitS: o.lockWaitS });

  let session = null, encoder = null, partial = null;
  const started = Date.now();
  try {
    const opened = await openFilm({ filmRoot: o.filmRoot, entry: o.entry, waitS: o.waitS, format: o.format });
    session = opened.session;
    const { info } = opened;
    if (o.check) {
      const closed = session; // the check closes it before the fresh load opens: one Chrome at a time
      session = null;
      session = await checkDeterminism(closed, info, async () => (await openFilm({ filmRoot: o.filmRoot, entry: o.entry, waitS: o.waitS,
        format: o.format, width: info.width, height: info.height })).session);
    }
    const { page, errors } = session;

    if (o.stills) {
      mkdirSync(o.out, { recursive: true });
      for (const t of o.stills) {
        if (t > info.duration) throw new Error(`--stills ${t} is past the film's end (${info.duration} s)`);
        const png = await seekAndShoot(page, info, t, errors);
        const f = join(o.out, `still-${t.toFixed(2)}s.png`);
        writeFileSync(f, png);
        console.log(f);
      }
      return;
    }

    const fps = o.fps ?? info.fps ?? 30;
    const from = o.from ?? 0;
    const to = Math.min(o.to ?? info.duration, info.duration);
    if (!(to > from)) throw new Error(`Nothing to render: --from ${from} is not before --to ${to}`);
    const first = Math.round(from * fps);
    const count = Math.round(to * fps) - first;
    mkdirSync(dirname(o.out), { recursive: true });
    const type = o.draft ? 'jpeg' : 'png';
    partial = o.out.replace(/\.mp4$/i, `.partial-${process.pid}.mp4`); // renamed over --out only when it succeeds
    encoder = startEncoder({ out: partial, fps, blur: o.blur, draft: o.draft, audio: o.audio, imageCodec: type === 'jpeg' ? 'mjpeg' : 'png',
      audioFrom: o.audioFrom, audioFade: o.fadeS, audioLength: count / fps, loudness: o.loudness, voice: o.voice, voiceOffset: first / fps,
      sfx: o.effects ? loadEffects(o.filmRoot, first / fps) : null });
    const recipe = o.audio || o.voice || o.effects ? { film: o.filmRoot, from: first / fps, length: count / fps, fade: o.fadeS, loudness: o.loudness,
      audio: o.audio, audioFrom: o.audioFrom, voice: o.voice, effects: o.effects } : null;
    const shutter = 0.5; // 180°: sub-frames spread over half a frame, like a film camera
    for (let i = 0; i < count; i++) {
      const t0 = (first + i) / fps;
      for (let j = 0; j < o.blur; j++) {
        const t = o.blur > 1 ? t0 + (j / o.blur) * (shutter / fps) : t0;
        await encoder.write(await seekAndShoot(page, info, t, errors, type));
      }
      if (i % 30 === 29 && freeMemGB() < 1) throw new Error('Free memory fell below 1 GB during the render, so it was stopped before the Mac runs out. Close other apps or renders, then try again.');
      if (i % 60 === 59) console.error(`  ${i + 1}/${count} frames`);
    }
    await encoder.finish();
    encoder = null;
    const made = await probe(partial);
    if (made.frames < count) throw new Error(`The video came out short: ${made.frames} of ${count} frames (ffmpeg stopped early; check the audio inputs).`);
    renameSync(partial, o.out);
    partial = null;
    if (recipe) writeFileSync(recipeFor(o.out), `${JSON.stringify(recipe, null, 2)}\n`);
    else rmSync(recipeFor(o.out), { force: true }); // an older render's recipe would not fit this video
    const p = await probe(o.out);
    const sheet = o.out.replace(/\.mp4$/i, '.sheet.jpg');
    await contactSheet(o.out, sheet, { every: Math.max(0.5, Math.round(p.duration / 24 * 2) / 2), cols: info.width >= info.height ? 4 : 6, cellWidth: info.width >= info.height ? 400 : 200, duration: p.duration });
    const secs = ((Date.now() - started) / 1000).toFixed(1);
    console.log(`${o.out}\n  ${p.width}×${p.height}, ${p.frames} frames at ${fps} fps, ${p.duration.toFixed(2)} s${o.blur > 1 ? `, motion blur ×${o.blur}` : ''}; rendered in ${secs} s\n  contact sheet: ${sheet}`);
    if (recipe) {
      const sound = checkSound(o.out, recipe);
      console.log(soundReport(sound));
      const whole = first === 0 && to === info.duration;
      if (!sound.ok && !o.draft && whole) throw new Error(`The video is at ${o.out}, but its sound check failed (above). Fix the sound and render again before delivering it.`);
    }
  } catch (e) {
    if (encoder) encoder.abort();
    if (partial) rmSync(partial, { force: true }); // the previous good --out stays
    throw e;
  } finally {
    if (session) await session.close();
    releaseLock();
  }
}

main().catch((e) => fail(e.message));
