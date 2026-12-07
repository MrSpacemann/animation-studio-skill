// critic-pack.mjs: the critic's folder in one command, including motion strips around every new line.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { plan, briefFrom } from '../scripts/critic-pack.mjs';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
let tmp;
before(() => { tmp = mkdtempSync(join(tmpdir(), 'animation-studio-critic-')); });
after(() => rmSync(tmp, { recursive: true, force: true }));

test('plan: key frames land just after each line, strips straddle every line change after the first', () => {
  const p = plan(26, [0, 3.1, 6.5]);
  assert.deepEqual(p.key, [0, 0.6, 3.7, 7.1, 25.98]);
  assert.deepEqual(p.strips.map((s) => s.mark), [3.1, 6.5]);
  assert.deepEqual(p.strips[0].times, [2.8, 3.1, 3.25, 3.45, 3.8]);
  assert.equal(p.sheet.length, 26);
  assert.equal(plan(4, null).strips.length, 0, 'no marks, no strips');
});

test('brief: the beat table and the look card numbers only', () => {
  const b = briefFrom('# Beats\n\nnotes I wrote\n\n| # | Words |\n|---|---|\n| 1 | Hi. |\n', '# Look\n\nwhy I chose it\n\n## The numbers\n\n| Thing | Value |\n|---|---|\n| Palette | #111111 |\n\n## Layout plan\n\ntext\n');
  assert.match(b, /\| 1 \| Hi\. \|/);
  assert.match(b, /\| Palette \| #111111 \|/);
  assert.doesNotMatch(b, /notes I wrote|why I chose it|Layout plan/);
});

test('makes critic/ with sheet, frames, phone sheet, strips, brief and prompt; keeps a round only once a critic reported on it', async () => {
  const film = join(tmp, 'film');
  cpSync(join(here, 'fixtures', 'formats'), film, { recursive: true });
  writeFileSync(join(film, 'beats.md'), '| # | Words | What we SEE |\n|---|---|---|\n| 1 | One. | a box |\n| 2 | Two. | the box moves |\n');
  const go = (...extra) => run(process.execPath, [join(here, '..', 'scripts', 'critic-pack.mjs'), film, ...extra], { timeout: 180_000 });
  await go();
  const c = join(film, 'critic');
  for (const f of ['sheet.jpg', 'phone.jpg', 'brief.md', 'prompt.md']) assert.ok(existsSync(join(c, f)), f);
  assert.ok(readdirSync(join(c, 'frames')).length >= 3);
  assert.deepEqual(readdirSync(join(c, 'strips')), ['strip-0.50s.jpg']);
  assert.match(readFileSync(join(c, 'prompt.md'), 'utf8'), new RegExp(c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.ok(!existsSync(join(c, '.shots')), 'no working files left behind');
  await go();
  assert.ok(!existsSync(join(film, 'critic-round1')), 'nobody read the first pack: it is replaced, not kept');
  writeFileSync(join(c, 'report.md'), 'the critic said...');
  await go();
  assert.ok(existsSync(join(film, 'critic-round1', 'report.md')), 'a pack with a report is kept as a round');
});

test('one pack for two formats, and a style-frames pack from chosen times', async () => {
  const film = join(tmp, 'film2');
  cpSync(join(here, 'fixtures', 'formats'), film, { recursive: true });
  const go = (...extra) => run(process.execPath, [join(here, '..', 'scripts', 'critic-pack.mjs'), film, ...extra], { timeout: 180_000 });
  await go('--format', '16x9,1x1');
  const c = join(film, 'critic');
  for (const f of ['sheet-16x9.jpg', 'sheet-1x1.jpg', 'phone-16x9.jpg', 'phone-1x1.jpg']) assert.ok(existsSync(join(c, f)), f);
  assert.ok(readdirSync(join(c, 'frames', '1x1')).length >= 3);
  assert.match(readFileSync(join(c, 'prompt.md'), 'utf8'), /16x9 and 1x1/);
  await go('--stills', '0.2,0.7');
  assert.deepEqual(readdirSync(join(c, 'frames')).sort(), ['still-0.20s.png', 'still-0.70s.png']);
  assert.ok(!existsSync(join(c, 'strips')) || readdirSync(join(c, 'strips')).length === 0, 'style frames have no strips');
});

test('the brief carries the banned list and the honesty limits; stale plan files are named', async () => {
  const film = join(tmp, 'film3');
  cpSync(join(here, 'fixtures', 'formats'), film, { recursive: true });
  writeFileSync(join(film, 'brief.md'), '- **Honesty limits, and what must never be said on screen:** never say "airdrop"\n');
  writeFileSync(join(film, 'generic.md'), '# The generic version\n\n- **Palette:** dark navy with glowing cyan\n');
  writeFileSync(join(film, 'beats.md'), '| # | Words |\n|---|---|\n| 1 | One. |\n');
  const old = new Date(Date.now() - 3600_000);
  utimesSync(join(film, 'beats.md'), old, old);
  const { stdout } = await run(process.execPath, [join(here, '..', 'scripts', 'critic-pack.mjs'), film], { timeout: 180_000 });
  const b = readFileSync(join(film, 'critic', 'brief.md'), 'utf8');
  assert.match(b, /never say "airdrop"/);
  assert.match(b, /dark navy with glowing cyan/);
  assert.match(stdout, /beats\.md .*older than the film/);
});
