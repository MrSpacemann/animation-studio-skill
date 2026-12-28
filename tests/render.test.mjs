// End-to-end tests of scripts/render.mjs on small test films (tests/fixtures/*). They launch the Mac's Chrome and
// ffmpeg for real, so they take a few seconds each. Output goes to a temporary folder outside any git checkout.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { pixelAt, probe } from '../scripts/lib/ffmpeg.mjs';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const RENDER = join(here, '..', 'scripts', 'render.mjs');
const fx = (name) => join(here, 'fixtures', name);
let tmp;

before(() => { tmp = mkdtempSync(join(tmpdir(), 'animation-studio-test-')); });
after(() => { if (tmp) rmSync(tmp, { recursive: true, force: true }); });

async function render(args) {
  try {
    const { stdout, stderr } = await run(process.execPath, [RENDER, ...args], { timeout: 180_000 });
    return { code: 0, out: stdout + stderr };
  } catch (e) {
    return { code: e.code ?? 1, out: (e.stdout ?? '') + (e.stderr ?? '') };
  }
}

const close = (got, want, tol, what) =>
  assert.ok(Math.abs(got - want) <= tol, `${what}: got ${got}, want ${want} ± ${tol}`);

test('renders a film to an MP4 with the right size, length and frame count, frame by frame from time', async () => {
  const out = join(tmp, 'square.mp4');
  const r = await render([fx('square'), '--out', out]);
  assert.equal(r.code, 0, r.out);
  const p = await probe(out);
  assert.equal(p.width, 160);
  assert.equal(p.height, 90);
  assert.equal(p.frames, 10);
  close(p.duration, 1, 0.05, 'duration');
  assert.equal(p.pixFmt, 'yuv420p');
  // Frame 5 is t = 0.5 s: background red = 200 * 0.5 = 100 (H.264 moves colours a few steps).
  const [red, green, blue] = await pixelAt(out, 4, 4, 5);
  close(red, 100, 8, 'red at t=0.5');
  close(green, 0, 8, 'green');
  close(blue, 0, 8, 'blue');
  // The square is at x = 40 + 0.5 * 80 = 80..100 at frame 5, and still at 40..60 on frame 0.
  const [sq] = await pixelAt(out, 90, 40, 5);
  assert.ok(sq > 200, `the square should be white at frame 5, red channel ${sq}`);
  const [notYet] = await pixelAt(out, 90, 40, 0);
  assert.ok(notYet < 60, `the square should not be there yet at frame 0, red channel ${notYet}`);
  assert.ok(existsSync(out.replace(/\.mp4$/, '.sheet.jpg')), 'a contact sheet is written next to the film');
});

test('refuses a film whose frames are not a pure function of time (unseeded Math.random)', async () => {
  const r = await render([fx('random'), '--out', join(tmp, 'random.mp4')]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /not a pure function of time/);
  assert.ok(!existsSync(join(tmp, 'random.mp4')), 'no video is left behind');
});

test('refuses a film that carries state from one frame to the next', async () => {
  const r = await render([fx('wallclock'), '--out', join(tmp, 'wallclock.mp4')]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /not a pure function of time/);
});

test('stops with the page\'s own error when a frame throws, and leaves no half video', async () => {
  const out = join(tmp, 'throws.mp4');
  const r = await render([fx('throws'), '--out', out, '--no-check']);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /scene 2 is missing its texture/);
  assert.ok(!existsSync(out));
});

test('explains the contract when the page never defines window.film', async () => {
  const r = await render([fx('nofilm'), '--out', join(tmp, 'nofilm.mp4'), '--wait', '3']);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /window\.film/);
  assert.match(r.out, /defineFilm/);
});

test('refuses a film that reaches for the internet, and names the address', async () => {
  const out = join(tmp, 'offline.mp4');
  const r = await render([fx('offline'), '--out', out]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /tried to load https:\/\/example\.com\/ from the internet/);
  assert.match(r.out, /copy that file/);
  assert.ok(!existsSync(out));
});

test('three.js loads through the served import map and draws with WebGL', async () => {
  const stillsDir = join(tmp, 'three-stills');
  const r = await render([fx('three'), '--stills', '0,0.5', '--out', stillsDir]);
  assert.equal(r.code, 0, r.out);
  const f0 = join(stillsDir, 'still-0.00s.png');
  assert.ok(existsSync(f0), r.out);
  assert.ok(existsSync(join(stillsDir, 'still-0.50s.png')));
  // Background is sRGB (0, 0.5, 1) = (0, 128, 255); the corner is background.
  const [red, green, blue] = await pixelAt(f0, 2, 2);
  close(red, 0, 3, 'red');
  close(green, 128, 4, 'green');
  close(blue, 255, 3, 'blue');
  // The cube's centre is lit orange, not background.
  const [cr, , cb] = await pixelAt(f0, 160, 90);
  assert.ok(cr > 120 && cb < 120, `cube centre should be orange-ish, got r=${cr} b=${cb}`);
});

test('renders a part of the film with --from/--to', async () => {
  const out = join(tmp, 'part.mp4');
  const r = await render([fx('square'), '--out', out, '--from', '0.5', '--to', '0.8']);
  assert.equal(r.code, 0, r.out);
  const p = await probe(out);
  assert.equal(p.frames, 3);
  const [red] = await pixelAt(out, 4, 4, 0);
  close(red, 100, 8, 'first frame of the part is t=0.5');
});

test('motion blur averages sub-frames and keeps the frame count and length', async () => {
  const out = join(tmp, 'blur.mp4');
  const r = await render([fx('square'), '--out', out, '--blur', '4']);
  assert.equal(r.code, 0, r.out);
  const p = await probe(out);
  assert.equal(p.frames, 10);
  close(p.duration, 1, 0.05, 'duration');
  // At frame 5 the square covers x = 80..99 at t=0.5 and moves 8 px per frame. A 180° shutter averages 4 sub-frames
  // over t = 0.5..0.55 (x starts 80, 81, 82, 83), so pixel 101 is white in 2 of 4: about halfway between the red
  // background (~104) and white. Without blur it is plain background.
  const [edge] = await pixelAt(out, 101, 40, 5);
  assert.ok(edge > 130 && edge < 245, `blurred leading edge should be part-covered, red channel ${edge}`);
});

test('refuses to write the video inside a git checkout', async () => {
  const r = await render([fx('square'), '--out', join(here, 'tmp-in-git.mp4')]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /git/);
  assert.ok(!existsSync(join(here, 'tmp-in-git.mp4')));
});

test('captions sit in the middle band, show the accent word, and hold for the owner\'s reading time', async () => {
  const dir = join(tmp, 'caption-stills');
  const r = await render([fx('captions'), '--stills', '0.1,1.5,3.5,4.1', '--out', dir]);
  assert.equal(r.code, 0, r.out);
  const brightRows = async (file) => {
    // Scan the centre column for caption pixels and return the band of rows that have them.
    const rows = [];
    for (let y = 0; y < 568; y += 4) {
      let hit = false;
      for (const x of [110, 140, 160, 180, 210]) {
        const [rr, gg, bb] = await pixelAt(file, x, y);
        if (rr + gg + bb > 300) { hit = true; break; }
      }
      if (hit) rows.push(y);
    }
    return rows;
  };
  assert.deepEqual(await brightRows(join(dir, 'still-0.10s.png')), [], 'nothing before the caption starts');
  const rows = await brightRows(join(dir, 'still-1.50s.png'));
  assert.ok(rows.length > 0, 'the caption is visible at 1.5 s');
  const mid = (rows[0] + rows[rows.length - 1]) / 2 / 568;
  assert.ok(mid > 0.5 && mid < 0.7, `caption centre at ${mid.toFixed(2)} of the height`);
  // holdFor(3) = 3.4 s, so the first caption is still up at 3.5 s (0.2 + 3.4 = 3.6).
  assert.ok((await brightRows(join(dir, 'still-3.50s.png'))).length > 0, 'still readable at 3.5 s');
});

test('only one render runs at a time: a second one waits, then stops with a plain message', async () => {
  const { LOCK_FILE, acquireRenderLock } = await import('../scripts/lib/guards.mjs');
  const { writeFileSync } = await import('node:fs');
  const release = await acquireRenderLock({ waitS: 600 }); // hold the real lock the way a render does
  try {
    const r = await render([fx('square'), '--out', join(tmp, 'locked.mp4'), '--lock-wait', '2']);
    assert.notEqual(r.code, 0);
    assert.match(r.out, /Another render \(process \d+\) is still running/);
  } finally {
    release();
  }
  // A lock left by a process that is gone is taken over (only written when nobody holds it).
  const again = await acquireRenderLock({ waitS: 600 });
  again();
  writeFileSync(LOCK_FILE, '999999', { flag: 'wx' });
  const r2 = await render([fx('square'), '--out', join(tmp, 'after-stale.mp4')]);
  assert.equal(r2.code, 0, r2.out);
});

test('a page that crashes before defineFilm stops the render at once, with the page\'s own error', async () => {
  const t0 = Date.now();
  const r = await render([fx('early'), '--out', join(tmp, 'early.mp4')]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /the scene file has a typo on line 3/);
  assert.ok(Date.now() - t0 < 15_000, `took ${Date.now() - t0} ms; it must not wait out the 30 s window`);
});

test('a determinism failure says where in the frame the pictures differ', async () => {
  const r = await render([fx('random'), '--out', join(tmp, 'random2.mp4')]);
  assert.match(r.out, /pixels differ, inside x \d+–\d+, y \d+–\d+/);
});

test('music is trimmed, faded and muxed to the film\'s length', async () => {
  const { execFileSync } = await import('node:child_process');
  const tone = join(tmp, 'tone.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=5', tone]);
  const out = join(tmp, 'with-music.mp4');
  const r = await render([fx('square'), '--out', out, '--audio', tone, '--audio-from', '1']);
  assert.equal(r.code, 0, r.out);
  const streams = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,duration', '-of', 'csv=p=0', out], { encoding: 'utf8' });
  assert.match(streams, /audio/);
  const audioDur = Number(streams.split('\n').find((l) => l.includes('audio')).split(',')[1]);
  assert.ok(Math.abs(audioDur - 1) < 0.15, `audio lasts ${audioDur} s, the film 1 s`);
});

test('the sound track keeps its true peak at or below -2 dBTP, even for spiky music (owner\'s loudness rule)', async () => {
  // Single-pass loudnorm alone let real Mixkit tracks out at -1.0 dBTP (2 Dec 2026): short loud hits under a quiet
  // average. This stands in for them: 20 ms bursts four times a second, quiet in between.
  const { execFileSync } = await import('node:child_process');
  const spiky = join(tmp, 'spiky.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', "aevalsrc='0.95*sin(2*PI*440*t)*lt(mod(t\\,0.25)\\,0.02)+0.02*sin(2*PI*220*t)':s=44100:d=6", spiky]);
  const out = join(tmp, 'spiky.mp4');
  const r = await render([fx('square'), '--out', out, '--audio', spiky]);
  assert.equal(r.code, 0, r.out);
  const { spawnSync } = await import('node:child_process');
  const { stderr } = spawnSync('ffmpeg', ['-nostdin', '-i', out, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const peak = Number(stderr.slice(stderr.lastIndexOf('True peak:')).match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
  assert.ok(Number.isFinite(peak), `no true-peak reading in: ${stderr.slice(-400)}`);
  assert.ok(peak <= -2.0, `true peak ${peak} dBTP is above -2`);
});

test('a voice is mixed under the film (and over music when both are given)', async () => {
  const { execFileSync } = await import('node:child_process');
  const voice = join(tmp, 'voice.wav'), music = join(tmp, 'music.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=0.6', voice]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=500:duration=4', music]);
  const out = join(tmp, 'voiced.mp4');
  const r = await render([fx('square'), '--out', out, '--voice', voice, '--audio', music]);
  assert.equal(r.code, 0, r.out);
  const s = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,duration', '-of', 'csv=p=0', out], { encoding: 'utf8' });
  const a = s.split('\n').find((l) => l.includes('audio'));
  assert.ok(a, 'has an audio stream');
  assert.ok(Math.abs(Number(a.split(',')[1]) - 1) < 0.15, `audio lasts the film's 1 s: ${a}`);
});

// ---- review fixes, 2 Dec 2026 (each test failed before its fix) ----

test('voice over music that is shorter than the film: the film keeps its full length (music padded with silence)', async () => {
  const { execFileSync } = await import('node:child_process');
  const voice = join(tmp, 'v-short.wav'), music = join(tmp, 'm-short.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=0.6', voice]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=500:duration=0.4', music]);
  const out = join(tmp, 'voiced-short-music.mp4');
  const r = await render([fx('square'), '--out', out, '--voice', voice, '--audio', music]);
  assert.equal(r.code, 0, r.out);
  const p = await probe(out);
  close(p.duration, 1, 0.1, 'film length');
});

test('Math.random read at load time gives the same picture on every load (the page is seeded)', async () => {
  const a = join(tmp, 'scatter-a'), b = join(tmp, 'scatter-b');
  for (const dir of [a, b]) { const r = await render([fx('scatter'), '--stills', '0.5', '--out', dir]); assert.equal(r.code, 0, r.out); }
  assert.ok(readFileSync(join(a, 'still-0.50s.png')).equals(readFileSync(join(b, 'still-0.50s.png'))), 'two loads drew different pictures');
});

test('a load-time clock read that shows only early in the film is refused too (the loads are compared at several moments)', async () => {
  const r = await render([fx('loadclock-early'), '--stills', '0.5', '--out', join(tmp, 'loadclock-early')]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /two loads/);
});

test('a film that reads the clock at load time is refused: two loads must draw the same frame', async () => {
  const r = await render([fx('loadclock'), '--stills', '0.5', '--out', join(tmp, 'loadclock')]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /two loads/);
});

test('a frame that uses Math.random inside draw is still refused (seeding the page does not hide it)', async () => {
  const r = await render([fx('random'), '--out', join(tmp, 'random-again.mp4')]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /not a pure function of time/);
});

test('the helper scripts run as commands through a symlinked folder (~/.claude/skills is one)', async () => {
  const link = join(tmp, 'skill-link');
  symlinkSync(join(here, '..'), link);
  for (const s of ['compare', 'voice']) {
    const r = await run(process.execPath, [join(link, 'scripts', `${s}.mjs`)]).then(() => ({ code: 0, out: '' }), (e) => ({ code: e.code, out: (e.stdout ?? '') + (e.stderr ?? '') }));
    assert.notEqual(r.code, 0, `${s}.mjs exited 0 without doing anything`);
    assert.match(r.out, /Usage/);
  }
});

test('a voice timed with --align (kept under its own file name) is the voice render plays', async () => {
  const { execFileSync } = await import('node:child_process');
  const film = join(tmp, 'aligned-film');
  cpSync(fx('square'), film, { recursive: true });
  mkdirSync(join(film, 'voice'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=0.6', join(film, 'voice', 'take.wav')]);
  writeFileSync(join(film, 'voice', 'words.json'), JSON.stringify({ audio: 'take.wav', duration: 0.6, lines: [], words: [] }));
  const out = join(tmp, 'aligned.mp4');
  const r = await render([film, '--out', out]);
  assert.equal(r.code, 0, r.out);
  const s = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'csv=p=0', out], { encoding: 'utf8' });
  assert.match(s, /audio/, 'the aligned take is in the film');
});

test('a failed render keeps the previous good video', async () => {
  const out = join(tmp, 'keep.mp4');
  writeFileSync(out, 'previous good render');
  const r = await render([fx('throws'), '--out', out, '--no-check']);
  assert.notEqual(r.code, 0);
  assert.equal(readFileSync(out, 'utf8'), 'previous good render');
});

test('a part render with no --out gets its own name, so it never replaces the full draft', async () => {
  const film = join(tmp, 'range-film');
  cpSync(fx('square'), film, { recursive: true });
  const r = await render([film, '--draft', '--from', '0.2', '--to', '0.6']);
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(join(film, 'out', 'draft-0.2s-0.6s.mp4')), r.out);
  assert.ok(!existsSync(join(film, 'out', 'draft.mp4')));
});

test('refuses to write stills inside a git checkout', async () => {
  const dir = join(here, 'tmp-stills-in-git');
  rmSync(dir, { recursive: true, force: true }); // a run from before the fix left one behind
  const r = await render([fx('square'), '--stills', '0.5', '--out', dir]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /git/);
  assert.ok(!existsSync(dir));
});

// ---- v2: formats ----

test('one film, several formats: --format draws the declared one at its size, and names the default output after it', async () => {
  const sq = join(tmp, 'formats-1x1.mp4');
  let r = await render([fx('formats'), '--format', '1x1', '--out', sq]);
  assert.equal(r.code, 0, r.out);
  let p = await probe(sq);
  assert.equal(p.width, 90); assert.equal(p.height, 90);
  const wide = join(tmp, 'formats-wide.mp4');
  r = await render([fx('formats'), '--out', wide]); // no --format: the first declared format
  assert.equal(r.code, 0, r.out);
  p = await probe(wide);
  assert.equal(p.width, 160);
  const film = join(tmp, 'formats-film');
  cpSync(fx('formats'), film, { recursive: true });
  r = await render([film, '--draft', '--format', '1:1']); // "1:1" is accepted as 1x1
  assert.equal(r.code, 0, r.out);
  assert.ok(existsSync(join(film, 'out', 'draft-1x1.mp4')), r.out);
});

test('--format the film does not declare stops with the formats it has', async () => {
  const r = await render([fx('formats'), '--format', '9x16', '--stills', '0.5', '--out', join(tmp, 'formats-none')]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /no format "9x16".*16x9, 1x1/);
});

test('a setup that never finishes stops the render after --wait, instead of hanging with the lock', async () => {
  const started = Date.now();
  const r = await render([fx('hangs-setup'), '--stills', '0.5', '--out', join(tmp, 'hangs'), '--wait', '3']);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /setup did not finish within 3 s/);
  assert.ok(Date.now() - started < 60_000, 'stopped in time');
});

test('every frame survives when the film ends between two milliseconds (3046 frames at 30 fps end at 101.5333 s): the mix is cut at or after the last frame, never 0.3 ms before it, where -shortest dropped it (14 Dec 2026)', async () => {
  const { execFileSync } = await import('node:child_process'); const { startEncoder } = await import('../scripts/lib/ffmpeg.mjs');
  const png = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=red:s=64x64', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-']);
  // count / fps = 1.0333..., 101.5333... and 1.0833...: toFixed(3) rounded each down (at 24 and 60 fps other counts)
  for (const [fps, count] of [[30, 31], [30, 3046], [24, 26]]) {
    const seconds = count / fps; const voice = join(tmp, `v-end${fps}-${count}.wav`), music = join(tmp, `m-end${fps}-${count}.wav`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc='0.08*sin(2*PI*300*t)':s=48000:d=${seconds.toFixed(4)}`, voice]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `aevalsrc='0.3*sin(2*PI*500*t)':s=48000:d=${seconds + 20}`, music]);
    const out = join(tmp, `end${fps}-${count}.mp4`);
    const enc = startEncoder({ out, fps, draft: true, audio: music, voice, audioLength: seconds });
    for (let i = 0; i < count; i++) await enc.write(png);
    await enc.finish();
    assert.equal((await probe(out)).frames, count, `${count} frames at ${fps} fps`);
  }
});

test('a film with music gets its sound checked: a whole final that fails ends with an error and keeps the video, a draft only says so', async () => {
  const { execFileSync } = await import('node:child_process');
  const good = join(tmp, 'steady.wav'), flipped = join(tmp, 'flipped.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=3', good]);
  // left and right cancel each other on a phone with one speaker
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', "aevalsrc='0.3*sin(2*PI*440*t)|-0.3*sin(2*PI*440*t)':c=stereo:d=3", flipped]);
  const out = join(tmp, 'checked.mp4');
  const ok = await render([fx('square'), '--out', out, '--audio', good]);
  assert.equal(ok.code, 0, ok.out); assert.match(ok.out, /sound check: passed/); assert.ok(existsSync(join(tmp, 'checked.sound.json')));
  const bad = await render([fx('square'), '--out', out, '--audio', flipped]);
  assert.equal(bad.code, 1); assert.match(bad.out, /FAIL {2}one speaker/); assert.match(bad.out, /its sound check failed/); assert.ok(existsSync(out));
  const draft = await render([fx('square'), '--draft', '--out', out, '--audio', flipped]);
  assert.equal(draft.code, 0, draft.out); assert.match(draft.out, /sound check: FAILED/);
  const silent = await render([fx('square'), '--draft', '--out', out]);
  assert.equal(silent.code, 0, silent.out); assert.ok(!existsSync(join(tmp, 'checked.sound.json')), 'no recipe left from the render before');
});
