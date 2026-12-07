// The dark-and-cold measure in compare.mjs: flags a dark teal/blue void, passes a dark warm frame and a bright one.
// Real-film calibration (3 bad, 10 good) is recorded in compare.mjs; these synthetic clips pin the definition.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DARK_COLD_FLAG, darkColdShare } from '../scripts/compare.mjs';

let tmp;
before(() => { tmp = mkdtempSync(join(tmpdir(), 'animation-studio-compare-')); });
after(() => rmSync(tmp, { recursive: true, force: true }));
const clip = (name, color) => {
  const f = join(tmp, `${name}.mp4`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=${color}:s=320x180:d=2`, '-pix_fmt', 'yuv420p', f]);
  return f;
};

test('a dark navy frame and a dark teal frame are flagged; dark warm and bright frames are not', () => {
  assert.ok(darkColdShare(clip('navy', '0x0a1630')) > DARK_COLD_FLAG, 'navy');
  assert.ok(darkColdShare(clip('teal', '0x08262a')) > DARK_COLD_FLAG, 'teal');
  assert.ok(darkColdShare(clip('warmdark', '0x161412')) < 0.05, 'warm near-black (the editorial look)');
  assert.ok(darkColdShare(clip('sky', '0x89a3d2')) < 0.05, 'a bright blue sky is not a dark void');
});
