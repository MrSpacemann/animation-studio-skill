// storyboard.mjs: the beat sheet as timed cards (an animatic), before any art, and the reading rule checked per beat.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { probe } from '../scripts/lib/ffmpeg.mjs';
import { parseBeats, timeBeats, formatOf } from '../scripts/storyboard.mjs';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
let tmp;
before(() => { tmp = mkdtempSync(join(tmpdir(), 'animation-studio-sb-')); });
after(() => rmSync(tmp, { recursive: true, force: true }));

const BEATS = `# Beat sheet

| # | Words | What we SEE (concrete nouns) | What MOVES (one verb) | Text zone vs subject zone | Start–end (s) |
|---|---|---|---|---|---|
| 1 | Free *AI*. | a cyan drop forms at a server's spout | falls | right third / left 60 % | 0.0–3.1 |
| 2 | From real GPUs. | a rack of GPU servers | pulls back | right third | 3.1–5.0 |
| 3 | Meet the machine. | the machine assembles | snaps together | right third | 5.0–8.4 |
`;

test('the beat table is read, with times; a missing time follows the reading rule', () => {
  const beats = parseBeats(BEATS);
  assert.equal(beats.length, 3);
  assert.deepEqual([beats[0].words, beats[0].see, beats[0].moves, beats[0].start, beats[0].end], ['Free *AI*.', "a cyan drop forms at a server's spout", 'falls', 0, 3.1]);
  const timed = timeBeats(parseBeats(BEATS.replace('3.1–5.0', '').replace('5.0–8.4', '')));
  assert.equal(timed[1].start, 3.1);
  assert.ok(Math.abs(timed[1].end - (3.1 + 2.5 + 0.3 * 3)) < 1e-9, 'From real GPUs. = 3 words → 3.4 s');
});

test('storyboard renders timed cards and names a beat held under the reading time', async () => {
  const film = join(tmp, 'sb-film');
  mkdirSync(film);
  writeFileSync(join(film, 'beats.md'), BEATS);
  const r = await run(process.execPath, [join(here, '..', 'scripts', 'storyboard.mjs'), film, '--format', '16:9'], { timeout: 240_000 })
    .then((x) => ({ code: 0, out: x.stdout + x.stderr }), (e) => ({ code: e.code, out: (e.stdout ?? '') + (e.stderr ?? '') }));
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /beat 2 .*1\.9 s.*needs 3\.4 s/);
  const p = await probe(join(film, 'out', 'storyboard.mp4'));
  assert.ok(Math.abs(p.duration - 8.4) < 0.1, `storyboard lasts ${p.duration} s`);
  assert.ok(existsSync(join(film, 'out', 'storyboard.jpg')));
  // beats retimed: the sheet must show only the new cards (stills are named by time, so old ones would linger)
  writeFileSync(join(film, 'beats.md'), BEATS.replace('3.1–5.0', '3.1–6.5').replace('5.0–8.4', '6.5–9.9'));
  await run(process.execPath, [join(here, '..', 'scripts', 'storyboard.mjs'), film, '--format', '16:9'], { timeout: 240_000 });
  assert.equal(readdirSync(join(film, 'storyboard', 'frames')).length, 3);
});

test('the format comes from the brief\'s Formats line (not the recipe line\'s 9:16), else the page, else 16:9', () => {
  const brief = '- **Recipe:** launch (recipes/launch.md: ...; recipes/social.md: a short story, 9:16, voice-led)\n- **Formats and length:** 16:9 + 1:1, 15 s\n';
  assert.equal(formatOf({ brief }), '16x9');
  assert.equal(formatOf({ brief: '- **Formats and length:** <9:16 | 16:9 | 1:1, more than one if needed>, <seconds>\n', page: "const FORMATS = { '9x16': { width: 1080, height: 1920 } };" }), '9x16', 'an unfilled template line falls through to the page');
  assert.equal(formatOf({}), '16x9');
});
