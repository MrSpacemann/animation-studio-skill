// Sound effects (scripts/lib/effects.mjs) and their mix in startEncoder: needs ffmpeg, no Chrome.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { dipChain, effectChain, effectsBus, loadEffects, parseEffects } from '../scripts/lib/effects.mjs';
import { startEncoder } from '../scripts/lib/ffmpeg.mjs';

const PREVIEW = fileURLToPath(new URL('../scripts/sfx-preview.mjs', import.meta.url));
const preview = (args, cwd) => spawnSync('node', [PREVIEW, ...args], { encoding: 'utf8', timeout: 60_000, cwd });

let dir, sound;
before(() => {
  dir = mkdtempSync(join(tmpdir(), 'effects-'));
  sound = join(dir, 'sound');
  mkdirSync(sound);
  // a 50 ms click: the transient is at its very start
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=1000:duration=0.05:sample_rate=48000', join(sound, 'click.wav')]);
});
after(() => rmSync(dir, { recursive: true, force: true }));

test('parseEffects places the file so its transient lands on the hit', () => {
  const r = parseEffects({ impacts: [2], effects: [{ file: 'click.wav', hit: 1.5, lead: 0.25, gain: -3 }] }, sound);
  assert.equal(r.effects.length, 1);
  assert.equal(r.effects[0].start, 1.25);
  assert.equal(r.effects[0].gain, -3);
  assert.deepEqual(r.dips, [[2 - 0.14, 2]]);
  assert.equal(r.dipDb, -6);
});

test('a part render shifts the times and trims an effect that starts before it', () => {
  const r = parseEffects({ impacts: [0.5, 3], effects: [{ file: 'click.wav', hit: 1, lead: 0.5, out: 2 }] }, sound, 0.75);
  assert.equal(r.effects[0].start, 0);
  assert.equal(r.effects[0].in, 0.25);
  assert.deepEqual(r.dips.map(([a, b]) => [+a.toFixed(3), +b.toFixed(3)]), [[2.11, 2.25]]);
});

test('parseEffects refuses files outside the sound folder, missing files and bad numbers', () => {
  assert.throws(() => parseEffects({ effects: [{ file: '../x.wav', hit: 1 }] }, sound), /outside/);
  assert.throws(() => parseEffects({ effects: [{ file: 'nope.wav', hit: 1 }] }, sound), /no file/);
  assert.throws(() => parseEffects({ effects: [{ file: 'click.wav', hit: 'soon' }] }, sound), /"hit" must be a number/);
  assert.throws(() => parseEffects({ effects: [{ file: 'click.wav', hit: 1, in: 2, out: 1 }] }, sound), /must be after/);
});

test('loadEffects is null for a film without effects.json', () => {
  assert.equal(loadEffects(join(dir, 'nowhere')), null);
});

test('filter chains name the trim, gain, delay and dips', () => {
  const c = effectChain({ in: 0.1, out: 1, start: 2, gain: -4, fadeIn: 0, fadeOut: 0.2 });
  assert.match(c, /atrim=start=0.1:end=1/);
  assert.match(c, /volume=-4dB/);
  assert.match(c, /adelay=delays=2000:all=1/);
  assert.match(c, /afade=t=out:st=0.700:d=0.2/);
  assert.equal(dipChain([[1, 1.14]], -6), "volume=volume=-6dB:enable='between(t,1.000,1.140)'");
});

test('the encoder mixes an effect in and its loudest moment lands on the hit', async () => {
  const fps = 10, seconds = 3, hit = 2;
  writeFileSync(join(sound, 'effects.json'), JSON.stringify({ effects: [{ file: 'click.wav', hit }] }));
  const frame = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x64:d=0.1', '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', 'pipe:1']);
  const out = join(dir, 'fx.mp4');
  const enc = startEncoder({ out, fps, draft: true, audioLength: seconds, audioFade: 0, sfx: loadEffects(dir) });
  for (let i = 0; i < fps * seconds; i++) await enc.write(frame);
  await enc.finish();
  // per-50 ms RMS levels of the mixed audio; the loudest window must be the one that starts at the hit
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', out, '-ac', '1', '-ar', '1000', '-f', 'f32le', 'pipe:1']);
  const s = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  let best = 0, at = -1;
  for (let i = 0; i + 50 <= s.length; i += 10) {
    let e = 0;
    for (let k = i; k < i + 50; k++) e += s[k] * s[k];
    if (e > best) { best = e; at = i / 1000; }
  }
  assert.ok(best > 0, 'the mix has sound');
  assert.ok(Math.abs(at - hit) <= 0.06, `loudest at ${at}s, hit at ${hit}s`);
});

test('an effects-only film keeps its gains, takes one master gain and fades out; no loudness normalising', () => {
  assert.equal(parseEffects({ effects: [] }, sound).masterDb, 0);
  assert.throws(() => parseEffects({ masterDb: 'loud', effects: [] }, sound), /"masterDb" must be a number/);
  assert.deepEqual(effectsBus({ masterDb: 4 }), ['volume=4dB', 'alimiter=limit=0.7:level=0:attack=5:release=200']);
  assert.match(effectsBus({}, { length: 10, fade: 0.5 }).join(), /^volume=0dB,afade=t=out:st=9.500:d=0.5,alimiter/);
});

const peakAt = (file, at) => {
  const e = spawnSync('ffmpeg', ['-hide_banner', '-ss', String(at), '-t', '0.1', '-i', file, '-vn', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  return Number(e.match(/max_volume: (-?[\d.]+)/)[1]);
};

test('the renderer and sfx-preview give an effects-only film the same sound, with the order of the gains kept', async () => {
  const film = join(dir, 'order'), fps = 10, seconds = 4;
  mkdirSync(join(film, 'sound'), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=1000:duration=0.3:sample_rate=48000', join(film, 'sound/beep.wav')]);
  writeFileSync(join(film, 'sound/effects.json'), JSON.stringify({ masterDb: 6, effects: [{ file: 'beep.wav', hit: 1 }, { file: 'beep.wav', hit: 2, gain: -12 }, { file: 'beep.wav', hit: 3.7 }] }));
  const frame = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x64:d=0.1', '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', 'pipe:1']);
  const rendered = join(film, 'rendered.mp4'), remixed = join(film, 'remixed.mp4');
  const enc = startEncoder({ out: rendered, fps, draft: true, audioLength: seconds, sfx: loadEffects(film) });
  for (let i = 0; i < fps * seconds; i++) await enc.write(frame);
  await enc.finish();
  const r = preview([film, '--video', rendered, '--out', remixed]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /effects only/); assert.doesNotMatch(r.stdout, /-120\.7/); // the hit 0.3 s before the end is measured too
  for (const at of [1.1, 2.1, 3.8]) assert.ok(Math.abs(peakAt(rendered, at) - peakAt(remixed, at)) < 0.6, `same level at ${at} s`);
  assert.ok(Math.abs(peakAt(rendered, 1.1) - peakAt(rendered, 2.1) - 12) < 1, 'the 12 dB between the two hits is kept');
});

test('a part that starts after the first effect has ended still finishes, in the renderer and in sfx-preview', async () => {
  const film = join(dir, 'late'), fps = 10; // ffmpeg 6.1 used to run forever here
  mkdirSync(join(film, 'sound'), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=1000:duration=0.2:sample_rate=48000', join(film, 'sound/beep.wav')]);
  writeFileSync(join(film, 'sound/effects.json'), JSON.stringify({ effects: [{ file: 'beep.wav', hit: 1 }, { file: 'beep.wav', hit: 4 }] }));
  const frame = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x64:d=0.1', '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', 'pipe:1']);
  const part = join(film, 'part.mp4'), whole = join(film, 'whole.mp4');
  for (const [out, n, from] of [[part, 30, 2], [whole, 50, 0]]) {
    const enc = startEncoder({ out, fps, draft: true, audioLength: n / fps, sfx: loadEffects(film, from) });
    const stop = setTimeout(() => enc.abort(), 20_000);
    for (let i = 0; i < n; i++) await enc.write(frame);
    await enc.finish(); clearTimeout(stop);
  }
  const r = preview([film, '--video', whole, '--out', join(film, 'window.mp4'), '--from', '2']);
  assert.equal(r.status, 0, r.stderr);
  for (const f of [part, join(film, 'window.mp4')]) assert.ok(peakAt(f, 2.05) > -30, `${f}: the second beep is there`);
});

test('sfx-preview never writes over the rendered film, and never drops a voice or music without being told to', () => {
  const film = join(dir, 'safe');
  mkdirSync(join(film, 'sound'), { recursive: true }); mkdirSync(join(film, 'voice'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=gray:s=64x64:r=10:d=2', '-f', 'lavfi', '-i', 'sine=frequency=1000:duration=2:sample_rate=48000', '-pix_fmt', 'yuv420p', join(film, 'film.mp4'), '-map', '1', join(film, 'sound/tone.wav')]);
  writeFileSync(join(film, 'sound/effects.json'), JSON.stringify({ effects: [{ file: 'tone.wav', hit: 0 }] }));
  symlinkSync(join(film, 'film.mp4'), join(film, 'link.mp4'));
  const before = readFileSync(join(film, 'film.mp4')), video = join(film, 'film.mp4');
  for (const out of ['film.mp4', './film.mp4', '../safe/film.mp4', 'link.mp4']) {
    const r = preview([film, '--video', video, '--out', out], film);
    assert.equal(r.status, 1, out); assert.match(r.stderr, /write over the rendered film/);
  }
  assert.ok(readFileSync(video).equals(before), 'the film is untouched');
  assert.match(preview([film, '--video', video, '--out', 'x.mp4', '--from', '5'], film).stderr, /nothing to mix/); // used to hang
  assert.match(preview([film, '--video', 'gone.mp4', '--out', 'x.mp4'], film).stderr, /no video at/);
  writeFileSync(join(film, 'music-licence.txt'), 'track: x');
  assert.match(preview([film, '--video', video, '--out', 'x.mp4'], film).stderr, /has music/);
  writeFileSync(join(film, 'voice/voice.mp3'), 'x');
  const r = preview([film, '--video', video, '--out', 'x.mp4'], film);
  assert.equal(r.status, 1); assert.match(r.stderr, /has a voice/); assert.ok(!existsSync(join(film, 'x.mp4')));
  assert.equal(preview([film, '--video', video, '--out', 'x.mp4', '--effects-only'], film).status, 0);
});
