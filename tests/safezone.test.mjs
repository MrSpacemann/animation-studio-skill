// The app's covered zones on 9:16 (scripts/lib/safezone.mjs), and sheet.mjs --safe drawing them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { coveredZones, isPortrait, zonesEntered } from '../scripts/lib/safezone.mjs';

const here = dirname(fileURLToPath(import.meta.url));

test('only 9:16 frames have covered zones', () => {
  assert.ok(isPortrait(1080, 1920) && isPortrait(360, 640) && isPortrait(720, 1280));
  assert.ok(!isPortrait(1920, 1080) && !isPortrait(1080, 1080) && !isPortrait(1080, 1350));
  assert.deepEqual(coveredZones(1920, 1080), []);
  assert.deepEqual(zonesEntered({ x: 0, y: 0, w: 1920, h: 100 }, 1920, 1080), []);
});

test('the zones at 1080×1920: top 269 px, bottom 384 px, sides 65 px, the button column from x 896 and y 1152', () => {
  const z = Object.fromEntries(coveredZones(1080, 1920).map((r) => [r.name, r]));
  assert.equal(z['top bar'].h, 269);
  assert.equal(z['bottom caption area'].y, 1536);
  assert.equal(z['left edge'].w, 65);
  assert.equal(z['right edge'].x, 1015);
  assert.deepEqual([z['button column'].x, z['button column'].y], [896, 1152]);
});

test('a caption in the middle band passes; one in each covered zone is named', () => {
  assert.deepEqual(zonesEntered({ x: 140, y: 800, w: 700, h: 120 }, 1080, 1920), []); // the skill's caption band, 35–65 %
  assert.deepEqual(zonesEntered({ x: 140, y: 200, w: 700, h: 100 }, 1080, 1920), ['top bar']);
  assert.deepEqual(zonesEntered({ x: 140, y: 1600, w: 700, h: 100 }, 1080, 1920), ['bottom caption area']);
  assert.deepEqual(zonesEntered({ x: 20, y: 900, w: 500, h: 100 }, 1080, 1920), ['left edge']);
  assert.deepEqual(zonesEntered({ x: 500, y: 1200, w: 450, h: 80 }, 1080, 1920), ['button column']);
  assert.deepEqual(zonesEntered({ x: 500, y: 1000, w: 450, h: 80 }, 1080, 1920), []); // right of 896 but above the buttons
  assert.deepEqual(zonesEntered({ x: 140, y: 268.5, w: 700, h: 100 }, 1080, 1920), []); // touching the line is fine
});

test('sheet.mjs --safe tints the covered zones red on 9:16 images and leaves the rest alone', () => {
  const dir = mkdtempSync(join(tmpdir(), 'animation-studio-safe-'));
  mkdirSync(join(dir, 'in'));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=white:s=1080x1920', '-frames:v', '1', join(dir, 'in', 'a.png')]);
  const out = join(dir, 'sheet.jpg');
  execFileSync(process.execPath, [join(here, '..', 'scripts', 'sheet.mjs'), join(dir, 'in'), '--out', out, '--width', '360', '--safe']);
  const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', out, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  const w = 360, at = (x, y) => [...raw.subarray((y * w + x) * 3, (y * w + x) * 3 + 3)];
  const [tr, tg] = at(180, 40), [cr, cg, cb] = at(180, 320), [br, bg] = at(340, 450);
  assert.ok(tr > 230 && tg < 210, `top band tinted: ${at(180, 40)}`);
  assert.ok(cr > 240 && cg > 240 && cb > 240, `middle stays white: ${at(180, 320)}`);
  assert.ok(br > 230 && bg < 210, `button column tinted: ${at(340, 450)}`);
});
