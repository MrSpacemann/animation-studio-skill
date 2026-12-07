// new-film.mjs makes a film folder for a recipe (launch or social) whose blank page already draws every format asked for.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { probe } from '../scripts/lib/ffmpeg.mjs';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const S = (n) => join(here, '..', 'scripts', n);
let tmp;
before(() => { tmp = mkdtempSync(join(tmpdir(), 'animation-studio-newfilm-')); });
after(() => rmSync(tmp, { recursive: true, force: true }));
const go = (script, args) => run(process.execPath, [S(script), ...args], { timeout: 180_000 }).then((r) => ({ code: 0, out: r.stdout + r.stderr }), (e) => ({ code: e.code, out: (e.stdout ?? '') + (e.stderr ?? '') }));

test('a social film: the social beat sheet, the recipe in the brief, a 9:16 page that renders', async () => {
  const r = await go('new-film.mjs', ['reel-one', '--recipe', 'social', '--dir', tmp]);
  assert.equal(r.code, 0, r.out);
  const film = join(tmp, 'reel-one');
  assert.match(readFileSync(join(film, 'brief.md'), 'utf8'), /\*\*Recipe:\*\* social/);
  assert.match(readFileSync(join(film, 'beats.md'), 'utf8'), /social short/);
  for (const f of ['generic.md', 'look.md', 'NOTES.md', 'index.html']) assert.ok(existsSync(join(film, f)), f);
  const out = join(tmp, 'reel-one.mp4');
  const rr = await go('render.mjs', [film, '--draft', '--to', '0.5', '--out', out]);
  assert.equal(rr.code, 0, rr.out);
  const p = await probe(out);
  assert.equal(p.width, 1080); assert.equal(p.height, 1920);
});

test('a launch film in two formats: both render from the one page', async () => {
  const r = await go('new-film.mjs', ['launch-one', '--recipe', 'launch', '--format', '16:9,1:1', '--dir', tmp]);
  assert.equal(r.code, 0, r.out);
  const film = join(tmp, 'launch-one');
  assert.match(readFileSync(join(film, 'beats.md'), 'utf8'), /launch film/);
  const rr = await go('render.mjs', [film, '--format', '1x1', '--stills', '0.5', '--out', join(tmp, 'launch-one-sq')]);
  assert.equal(rr.code, 0, rr.out);
  assert.equal(readFileSync(join(tmp, 'launch-one-sq', 'still-0.50s.png')).readUInt32BE(16), 1080);
});

test('the recipe is required, and a kit starts from its demo', async () => {
  let r = await go('new-film.mjs', ['no-recipe', '--dir', tmp]);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /--recipe launch\|social/);
  r = await go('new-film.mjs', ['kit-one', '--recipe', 'launch', '--kit', 'manual', '--dir', tmp]);
  assert.equal(r.code, 0, r.out);
  assert.match(readFileSync(join(tmp, 'kit-one', 'index.html'), 'utf8'), /Manual kit demo/);
  assert.match(readFileSync(join(tmp, 'kit-one', 'look.md'), 'utf8'), /\*\*Kit:\*\* manual/);
});
