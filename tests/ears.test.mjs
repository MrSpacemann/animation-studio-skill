// The sound checker (scripts/ears.mjs). The recogniser tests need  bash scripts/setup-ears.sh  and are skipped without it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = join(dirname(fileURLToPath(import.meta.url)), '..');
const ears = (args, env = {}) => spawnSync('node', [join(SKILL, 'scripts/ears.mjs'), ...args], { encoding: 'utf8', timeout: 120_000, env: { ...process.env, ...env } });
const home = join(homedir(), '.cache/animation-studio/ears');
const skip = existsSync(join(home, 'yamnet.h5')) && existsSync(join(home, 'venv/bin/python')) ? false : 'needs bash scripts/setup-ears.sh';
let tmp, film;
const make = (name, filter, seconds) => {
  const f = join(tmp, name);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', filter, '-t', String(seconds), '-ar', '48000', f], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr); return f;
};
before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'animation-studio-ears-')); film = join(tmp, 'film'); mkdirSync(join(film, 'sound'), { recursive: true });
  make('noise.wav', 'anoisesrc=color=white:seed=1:amplitude=0.6', 3);
  make('hum.wav', 'sine=frequency=60', 3);
  // silence for 0.30 s, then a burst: its attack is 0.30 s into the file
  make('film/sound/burst.wav', "aevalsrc='if(gt(t,0.3),0.8*exp(-12*(t-0.3))*(random(0)*2-1),0)'", 1);
  make('film/sound/hiss.wav', 'anoisesrc=color=white:seed=2:amplitude=0.6', 3);
  writeFileSync(join(film, 'sound/effects.json'), JSON.stringify({ effects: [
    { file: 'burst.wav', hit: 1.0, lead: 0.3 },
    { file: 'burst.wav', hit: 3.0, lead: 0.1 }, // wrong on purpose: heard 200 ms late
    { file: 'hiss.wav', hit: 5.0, gain: -6, fadeIn: 1, out: 3, is: 'white noise' },
  ] }));
});
after(() => rmSync(tmp, { recursive: true, force: true }));

test('without the setup it says what to run', () => {
  const r = ears(['names'], { EARS_PYTHON: join(tmp, 'nowhere') });
  assert.equal(r.status, 1); assert.match(r.stderr, /setup-ears\.sh/);
});

test('it names noise and searches a folder by sound', { skip }, () => {
  assert.match(ears(['name', join(tmp, 'noise.wav')]).stdout, /White noise|Static|Noise/);
  const out = join(tmp, 's.npz');
  assert.match(ears(['index', tmp, '--out', out]).stdout, /4 of 4 recordings/);
  const top = ears(['find', 'White noise-Hum', '--n', '1', '--index', out]).stdout;
  assert.match(top, /noise\.wav|hiss\.wav/);
});

test('film gives each effect a verdict against what it is meant to be', { skip }, () => {
  const r = ears(['film', film]); assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /ok .*hiss\.wav/);
});

test('hits finds the one effect that is off its frame', { skip }, () => {
  const lines = ears(['hits', film]).stdout.split('\n').filter((l) => l.includes('burst.wav'));
  assert.equal(lines.length, 2); assert.doesNotMatch(lines[0], /LOOK/); assert.match(lines[1], /\+(1[89]|2[01])\d ms.*LOOK/);
});

test('mix marks a stretch that vanishes on a phone speaker, why names the cause', { skip }, () => {
  assert.match(ears(['mix', join(tmp, 'hum.wav'), '--step', '3']).stdout, /LOSES ITS WEIGHT/);
  const w = ears(['why', film, '--from', '5.5', '--to', '7.5', 'White noise']); assert.equal(w.status, 0, w.stderr);
  assert.match(w.stdout, /without hiss\.wav/);
});

test('bad input is named, not a crash', { skip }, () => {
  assert.match(ears(['find', 'Trane whistle', '--index', join(tmp, 'none.npz')]).stderr, /score a folder/);
  assert.match(ears(['why', film, '--from', '5', '--to', '7', 'steam wh']).stderr, /did you mean: Steam whistle/);
  assert.match(ears(['film', tmp]).stderr, /no .*effects\.json/);
  const bad = join(tmp, 'bad'); mkdirSync(join(bad, 'sound'), { recursive: true });
  writeFileSync(join(bad, 'sound/effects.json'), JSON.stringify({ effects: [{ file: 'burst.wav' }] }));
  assert.match(ears(['hits', bad]).stderr, /effect 1: "hit" is missing/);
  assert.match(ears(['mix', join(tmp, 'hum.wav'), '--cuts', '1,x']).stderr, /--cuts must be numbers/);
  assert.match(ears(['mix', join(tmp, 'hum.wav'), '--cut', '1']).stderr, /mix has no --cut/);
});

test('hits marks a forgotten lead, also when background noise starts right on the hit time', { skip }, () => {
  const far = join(tmp, 'far'); mkdirSync(join(far, 'sound'), { recursive: true });
  make('far/sound/late.wav', "aevalsrc='if(gt(t,0.7),0.8*exp(-12*(t-0.7))*(random(0)*2-1),0)'", 1.2);
  make('far/sound/noisy.wav', "aevalsrc='(random(1)*2-1)*0.01+if(gt(t,0.4),0.8*exp(-12*(t-0.4))*(random(0)*2-1),0)'", 1.2);
  make('far/sound/steady.wav', "aevalsrc='0.1*(random(0)*2-1)'", 3);
  writeFileSync(join(far, 'sound/effects.json'), JSON.stringify({ effects: [{ file: 'late.wav', hit: 4 }, { file: 'noisy.wav', hit: 6 },
    { file: 'noisy.wav', hit: 7, lead: 0.4 }, { file: 'steady.wav', hit: 9 }] }));
  const [late, noisy, right, steady] = ears(['hits', far]).stdout.split('\n').filter((l) => l.includes('.wav'));
  assert.match(late, /loudest moment is at \+(69|70|71)\d ms.*LOOK/); assert.match(noisy, /loudest moment is at \+(39|40|41)\d ms.*LOOK/);
  assert.doesNotMatch(right, /LOOK/); assert.doesNotMatch(steady, /LOOK/);
  make('quiet.wav', 'anoisesrc=amplitude=0.0001', 8); // a mix the effects are missing from, and that ends before the last one
  const inMix = ears(['hits', far, '--mix', join(tmp, 'quiet.wav')]).stdout.split('\n').filter((l) => l.includes('.wav'));
  writeFileSync(join(far, 'sound/effects.json'), JSON.stringify({ effects: [{ file: 'steady.wav', hit: 4, lead: 3.1 }] }));
  assert.match(ears(['hits', far]).stdout, /over before its hit.*LOOK/);
  // another effect's attack right on the hit time must not cover for one that is late by itself
  writeFileSync(join(far, 'sound/effects.json'), JSON.stringify({ effects: [{ file: 'late.wav', hit: 2, in: 0.5 }] }));
  make('click.wav', "aevalsrc='if(gt(t,2),0.8*exp(-12*(t-2))*(random(0)*2-1),0)'", 4);
  assert.match(ears(['hits', far, '--mix', join(tmp, 'click.wav')]).stdout, /late\.wav.*the effect alone is \+(19|20)\d ms off.*LOOK/);
  assert.match(inMix[2], /missing, or under something louder.*LOOK/); assert.match(inMix[3], /ends at 8\.0 s.*LOOK/);
});

test('film: words like "small" or "sound" never earn an ok, and .opus recordings are indexed', { skip }, () => {
  const f = join(tmp, 'words'); mkdirSync(join(f, 'sound'), { recursive: true });
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', join(tmp, 'noise.wav'), '-c:a', 'libopus', join(f, 'sound/noise.opus')], { encoding: 'utf8' });
  if (r.status === 0) assert.match(ears(['index', join(f, 'sound'), '--out', join(f, 'o.npz')]).stdout, /1 of 1 recordings/);
  make('words/sound/hiss.wav', 'anoisesrc=color=white:seed=2:amplitude=0.6', 2);
  writeFileSync(join(f, 'sound/effects.json'), JSON.stringify({ effects: [{ file: 'hiss.wav', hit: 0, is: 'the sound of a small effect in the room, noise outside' }] }));
  assert.match(ears(['film', f]).stdout, /LOOK .*hiss\.wav/);
});
