// The final mix (scripts/lib/mix.mjs) and the sound check (scripts/check-sound.mjs): needs ffmpeg, no Chrome.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMix, duckExpr, level, measure, samples, speech, voiceClearance, windows } from '../scripts/lib/mix.mjs';
import { checkSound, differences, recipeFor, silences } from '../scripts/check-sound.mjs';
import { effectChain, effectsBus, loadEffects, parseEffects } from '../scripts/lib/effects.mjs';
import { startEncoder } from '../scripts/lib/ffmpeg.mjs';

const CHECK = fileURLToPath(new URL('../scripts/check-sound.mjs', import.meta.url));
const BLIND = fileURLToPath(new URL('../scripts/blind.mjs', import.meta.url));
const R = 16000;
let dir, voice, loud, build, png;
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
const make = (name, expr, d, layout = '') => { const f = join(dir, name); ff('-f', 'lavfi', '-i', `aevalsrc='${expr}':s=48000:d=${d}${layout}`, f); return f; };
before(() => {
  dir = mkdtempSync(join(tmpdir(), 'mix-'));
  // stands in for a voice: buzzy 130 Hz syllables, four a second, spoken at 1-4 s and 7-10 s, quiet file
  voice = make('voice.wav', '0.05*(between(t,1,4)+between(t,7,10))*(0.55+0.45*sin(2*PI*4*t))*(sin(2*PI*130*t)+0.8*sin(2*PI*520*t)+0.6*sin(2*PI*1170*t)+0.4*sin(2*PI*2470*t))', 12);
  // a loud track, full in the range that carries words
  loud = make('loud.wav', '0.3*(sin(2*PI*110*t)+sin(2*PI*440*t)+sin(2*PI*880*t)*(0.6+0.4*sin(2*PI*2*t))+0.5*sin(2*PI*1760*t))', 14);
  // a planned build: quiet, 12 dB louder from 4 to 8 s, quiet
  build = make('build.wav', '(0.06+0.18*between(t,4,8))*(sin(2*PI*220*t)+0.7*sin(2*PI*660*t))', 12);
  png = execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'color=c=gray:s=64x64:d=0.1', '-frames:v', '1', '-c:v', 'png', '-f', 'image2pipe', 'pipe:1']);
});
after(() => rmSync(dir, { recursive: true, force: true }));
const mixed = (o, look) => { const m = buildMix(o); try { return look(m); } finally { m.cleanup(); } };
async function film(name, o, seconds) {
  const root = join(dir, name), out = join(root, 'film.mp4');
  mkdirSync(root, { recursive: true });
  const enc = startEncoder({ out, fps: 10, draft: true, audioLength: seconds, ...o });
  for (let i = 0; i < seconds * 10; i++) await enc.write(png);
  await enc.finish();
  return { out, recipe: { film: root, from: 0, length: seconds, fade: 0.5, loudness: -14, audio: o.audio, audioFrom: 0, voice: o.voice, effects: Boolean(o.sfx) } };
}
const failed = (r) => r.rows.filter((x) => x.level === 'FAIL').map((x) => x.name);

test('a planned build in the music stays a build (one-pass loudnorm turned 12 dB into 2)', () => {
  mixed({ audio: build, length: 12 }, ({ file, report }) => {
    const s = samples(file), step = level(s, R, 4.2, 7.8) - level(s, R, 1, 3.8);
    assert.ok(step > 10, `the step is ${step.toFixed(1)} dB`);
    assert.ok(Math.abs(report.lufs + 14) <= 0.5, `${report.lufs} LUFS`);
  });
});

test('under a voice the music steps back as far as the words need, and comes back in the pause', () => {
  mixed({ voice, audio: loud, length: 12 }, (m) => {
    const gaps = voiceClearance(m);
    assert.ok(gaps.length >= 2 && gaps.every((g) => g.db >= 10), gaps.map((g) => g.db.toFixed(1)).join(' '));
    assert.ok(Math.abs(m.report.lufs + 14) <= 0.5 && m.report.peak <= -2, JSON.stringify(m.report));
    const s = samples(m.parts.music);
    assert.ok(level(s, R, 5.2, 6.2) - level(s, R, 2, 3) >= 4, 'louder in the pause');
    assert.deepEqual(m.report.duck.map((d) => [Math.round(d.from), Math.round(d.to)]), [[1, 4], [7, 10]]);
  });
});

test('the same voice over the same track at a tenth of the level gives the same mix: files are measured, not trusted', () => {
  const soft = join(dir, 'soft.wav'); ff('-i', loud, '-af', 'volume=-20dB', soft);
  const a = mixed({ voice, audio: loud, length: 12 }, (m) => level(samples(m.parts.music), R, 5.2, 6.2));
  const b = mixed({ voice, audio: soft, length: 12 }, (m) => level(samples(m.parts.music), R, 5.2, 6.2));
  assert.ok(Math.abs(a - b) < 0.5, `${a.toFixed(1)} and ${b.toFixed(1)} dB`);
});

test('a voice alone reaches the target, and no temporary files are left behind', () => {
  const before_ = readdirSync(tmpdir()).filter((f) => f.startsWith('film-mix-')).length;
  mixed({ voice, length: 12 }, ({ report }) => assert.ok(Math.abs(report.lufs + 14) <= 0.6 && report.peak <= -2, JSON.stringify(report)));
  assert.throws(() => buildMix({ audio: join(dir, 'gone.wav'), length: 3 }), /could not be mixed/);
  assert.equal(readdirSync(tmpdir()).filter((f) => f.startsWith('film-mix-')).length, before_);
});

test('odd input still makes a mix of the film\'s length: silent voice, short track, a part render, a hundred lines', () => {
  const none = make('none.wav', '0', 5), short = make('short.wav', '0.2*sin(2*PI*300*t)', 2);
  mixed({ voice: none, audio: loud, length: 5 }, ({ report }) => { assert.equal(report.voiceSilent, true); assert.ok(Math.abs(report.lufs + 14) < 1); });
  mixed({ audio: short, length: 5.0333 }, ({ file }) => assert.ok(Math.abs(samples(file).length / R - 5.034) < 0.01));
  mixed({ voice, voiceOffset: 6, audio: loud, length: 5 }, ({ report }) => assert.equal(Math.round(report.duck[0].from), 1)); // 7 s into the film
  const many = Array.from({ length: 100 }, (_, i) => ({ from: i * 3 + 1, to: i * 3 + 2, depth: 8 }));
  ff('-f', 'lavfi', '-i', 'sine=d=5', '-af', `asetnsamples=n=256,volume='${duckExpr(many)}':eval=frame`, '-f', 'null', '-');
});

test('speech is read from the voice itself; short pauses do not bring the music back', () => {
  const s = speech(samples(voice));
  assert.deepEqual([Math.round(s[0][0]), Math.round(s[s.length - 1][1])], [1, 10]);
  assert.deepEqual(windows([[0, 1], [1.5, 2], [4, 5]]), [[0, 2], [4, 5]]);
  assert.deepEqual(speech(new Float32Array(R)), []);
});

test('an effects-only film gets the same sound as before the new mix, sample for sample', async () => {
  const root = join(dir, 'fxonly'); mkdirSync(join(root, 'sound'), { recursive: true });
  make('fxonly/sound/beep.wav', 'sin(2*PI*1000*t)', 0.3);
  writeFileSync(join(root, 'sound/effects.json'), JSON.stringify({ masterDb: 6, effects: [{ file: 'beep.wav', hit: 1 }, { file: 'beep.wav', hit: 2, gain: -12 }] }));
  const sfx = loadEffects(root), { out, recipe } = await film('fxonly', { sfx }, 4);
  // the mix as the renderer made it up to 24 Dec 2026
  const old = join(root, 'old.m4a');
  ff(...sfx.effects.flatMap((e) => ['-i', e.file]), '-filter_complex',
    `anullsrc=r=48000:cl=stereo[base];${sfx.effects.map((e, i) => `[${i}:a]${effectChain(e)}[fx${i}]`).join(';')};[base][fx0][fx1]amix=inputs=3:duration=first:normalize=0,atrim=end=4.000,${effectsBus(sfx, { length: 4, fade: 0.5 }).join(',')},aresample=48000[a]`,
    '-map', '[a]', '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', old);
  const hash = (f) => createHash('sha256').update(execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-vn', '-f', 's16le', '-t', '3.9', '-'], { maxBuffer: 1e8 })).digest('hex');
  assert.equal(hash(out), hash(old));
  assert.deepEqual(failed(checkSound(out, recipe)), []);
});

test('the sound check passes a good film and names what is wrong with a bad one', async () => {
  const good = await film('good', { voice, audio: loud }, 12);
  const r = checkSound(good.out, good.recipe);
  assert.equal(r.ok, true, JSON.stringify(r.rows));
  assert.match(r.rows.find((x) => x.name === 'voice over music').text, /at least 1\d\.\d dB/);
  // the way films were mixed before: music a fixed 14 dB down, one-pass loudnorm
  const old = join(dir, 'good/old.mp4');
  ff('-i', good.out, '-i', voice, '-i', loud, '-filter_complex', '[1:a]apad[v];[2:a]volume=-14dB[m];[m][v]amix=inputs=2:duration=first:normalize=0,atrim=end=12,loudnorm=I=-14:TP=-2:LRA=11,alimiter=limit=0.6:level=0,aresample=48000[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', old);
  assert.ok(failed(checkSound(old, good.recipe)).includes('right sound'));
  const variant = (name, ...af) => { const f = join(dir, `good/${name}.mp4`); ff('-i', good.out, '-c:v', 'copy', ...af, f); return failed(checkSound(f, good.recipe)); };
  assert.deepEqual(variant('mute', '-an'), ['no sound']);
  assert.ok(variant('quiet', '-af', 'volume=-6dB').includes('loudness'));
  assert.ok(variant('hot', '-af', 'volume=3dB').includes('true peak'));
  assert.ok(variant('flip', '-af', 'pan=stereo|c0=c0|c1=-1*c1').includes('one speaker'));
  assert.ok(variant('hole', '-af', "volume=0:enable='between(t,5,6.5)'").includes('silence'));
});

test('a voice that cannot be cleared fails the check', async () => {
  // a voice that is all low hum: hardly anything where words live, so no step back of the music can clear it
  const thin = make('thin.wav', '0.2*between(t,1,4)*sin(2*PI*100*t)', 5); // almost nothing where words live
  const f = await film('thin', { voice: thin, audio: loud }, 5);
  assert.ok(failed(checkSound(f.out, f.recipe)).includes('voice over music'));
});

test('silences can be planned; a silent effect, or one over before its hit, fails; a late one warns', async () => {
  const s = new Float32Array(R * 5).fill(0.1).fill(0, R * 2, R * 3.5);
  assert.deepEqual(silences(s, R, 1).map((x) => x.map((t) => +t.toFixed(1))), [[2, 3.5]]);
  assert.deepEqual(silences(s, R, 1, [[1.9, 3.6]]), []);
  assert.deepEqual(differences(s, s, R), []);
  const root = join(dir, 'fx'); mkdirSync(join(root, 'sound'), { recursive: true });
  make('fx/sound/late.wav', '0.5*gt(t,0.3)*sin(2*PI*900*t)', 0.8); make('fx/sound/none.wav', '0', 0.5);
  assert.throws(() => parseEffects({ silences: [1, 2] }, join(root, 'sound')), /"silences" must be a list/);
  const effects = [{ file: 'late.wav', hit: 1, gain: -6 }, { file: 'none.wav', hit: 2 }, { file: 'late.wav', hit: 4, lead: 0.5, out: 0.4, gain: -6 }];
  writeFileSync(join(root, 'sound/effects.json'), JSON.stringify({ effects }));
  const f = await film('fx', { audio: loud, sfx: loadEffects(root) }, 6);
  const { rows } = checkSound(f.out, f.recipe);
  assert.match(rows.find((r) => /late.wav at 1.00/.test(r.name)).text, /300 ms late|310 ms late|290 ms late/);
  assert.deepEqual(rows.filter((r) => r.level === 'FAIL').map((r) => r.name), ['effect none.wav at 2.00 s', 'effect late.wav at 4.00 s']);
});

test('check-sound.mjs as a command: exit 0 or 1, and a plain message without a recipe', async () => {
  const f = await film('cli', { audio: loud }, 5), run = (v) => spawnSync('node', [CHECK, v], { encoding: 'utf8' });
  assert.match(run(f.out).stderr, /no film\.sound\.json beside the video/);
  writeFileSync(recipeFor(f.out), JSON.stringify(f.recipe));
  const ok = run(f.out); assert.equal(ok.status, 0, ok.stdout + ok.stderr); assert.match(ok.stdout, /sound check: passed/);
  writeFileSync(recipeFor(f.out), JSON.stringify({ ...f.recipe, audio: build }));
  const bad = run(f.out); assert.equal(bad.status, 1); assert.match(bad.stdout, /FAIL {2}right sound/);
  assert.ok(existsSync(f.out)); assert.ok(measure(f.out).peak <= -2);
});

test('blind.mjs: same loudness, no names in the files, the answers apart, never into a used folder', () => {
  const soft = join(dir, 'soft.wav'); ff('-i', loud, '-af', 'volume=-12dB', '-metadata', 'title=soft', soft);
  const click = make('click.wav', 'exp(-60*t)*sin(2*PI*900*t)', 0.15), out = join(dir, 'blind');
  const run = (...a) => spawnSync('node', [BLIND, ...a], { encoding: 'utf8' });
  const r = run(loud, soft, click, '--out', out); assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /loud|soft|click/);
  const answers = JSON.parse(readFileSync(join(out, 'answers.json'), 'utf8'));
  assert.deepEqual(Object.values(answers).sort(), [click, loud, soft].sort());
  const at = (f) => measure(join(out, `${Object.keys(answers).find((k) => answers[k] === f)}.wav`)).lufs;
  assert.ok(Math.abs(at(loud) - at(soft)) < 0.3, `${at(loud)} and ${at(soft)}`);
  const wide = join(dir, 'wide.wav'), two = join(dir, 'blind2'); ff('-i', loud, '-af', 'pan=stereo|c0=c0|c1=c0', wide);
  assert.equal(run(loud, wide, '--out', two).status, 0);
  const both = ['A', 'B'].map((x) => level(samples(join(two, `${x}.wav`)), R, 1, 9));
  assert.ok(Math.abs(both[0] - both[1]) < 0.3, `mono and stereo: ${both}`);
  assert.match(run(loud, soft, '--out', out).stderr, /not empty/);
  assert.match(run(loud).stderr, /usage/);
});
