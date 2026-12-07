// music.mjs: where a track's sections change, and where to start it so its main section lands on a chosen line.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { sectionChanges, fitCandidates } from '../scripts/music.mjs';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
let tmp, track;
before(() => {
  tmp = mkdtempSync(join(tmpdir(), 'animation-studio-music-'));
  // 120 BPM clicks (one every 0.5 s); quiet until 10 s, loud after: one section change, at 10 s
  track = join(tmp, 'track.wav');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i',
    "aevalsrc='(if(lt(t,10),0.08,0.7))*sin(2*PI*880*t)*lt(mod(t,0.5),0.03)+(if(lt(t,10),0.02,0.25))*sin(2*PI*110*t)':s=22050:d=30", track]);
});
after(() => rmSync(tmp, { recursive: true, force: true }));

test('sectionChanges finds the step up in loudness', async () => {
  const { decodeMono, SR } = await import('../vendor/beats.mjs');
  const s = sectionChanges(await decodeMono(track), SR);
  assert.ok(s.length >= 1, 'found one');
  assert.ok(Math.abs(s[0].t - 10) < 0.3, `at ${s[0].t} s`);
  assert.ok(s[0].rise > 10, `rises ${s[0].rise} dB`);
});

test('fitCandidates puts the section on the chosen line and scores how the other lines sit on the beat', () => {
  const beats = Array.from({ length: 60 }, (_, i) => i * 0.5);
  const c = fitCandidates({ beats, sections: [{ t: 10, rise: 12 }], marks: [0, 2, 4, 6.25], duration: 8, trackLength: 30, land: 4 });
  assert.equal(c[0].audioFrom, 6);
  assert.deepEqual(c[0].offsetsMs, [0, 0, 0, 250]);
});

test('fit on a real file names the tempo and the start time', async () => {
  const film = join(here, 'fixtures', 'formats'); // marks [0, 0.5], 1 s long
  const { stdout } = await run(process.execPath, [join(here, '..', 'scripts', 'music.mjs'), 'fit', film, '--track', track, '--land', '0.5'], { timeout: 120_000 });
  const bpm = Number(stdout.match(/([\d.]+) BPM/)?.[1]), from = Number(stdout.match(/--audio-from ([\d.]+)/)?.[1]);
  assert.ok(Math.abs(bpm - 120) < 0.5, `tempo ${bpm}`);
  assert.ok(Math.abs(from - 9.5) < 0.03, `--audio-from ${from}: the step at 10 s lands on the line at 0.5 s`);
});
