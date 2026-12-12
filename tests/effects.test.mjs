// Sound effects (scripts/lib/effects.mjs) and their mix in startEncoder: needs ffmpeg, no Chrome.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dipChain, effectChain, loadEffects, parseEffects } from '../scripts/lib/effects.mjs';
import { startEncoder } from '../scripts/lib/ffmpeg.mjs';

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
