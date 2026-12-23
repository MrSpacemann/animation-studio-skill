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
});
