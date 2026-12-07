// decodePng reads Chrome's screenshots in Node (no ffmpeg per frame: one once hung for 6 minutes holding the render lock).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decodePng } from '../scripts/lib/frames.mjs';

const viaFfmpeg = (png) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'png_pipe', '-i', 'pipe:0', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { input: png, maxBuffer: 1 << 28 });

test('decodes RGB and RGBA PNGs (every row filter) exactly as ffmpeg does', () => {
  const dir = mkdtempSync(join(tmpdir(), 'as-png-'));
  try {
    for (const [fmt, pred] of [['rgb24', 'none'], ['rgba', 'paeth'], ['rgb24', 'mixed'], ['rgba', 'avg'], ['rgb24', 'sub'], ['rgb24', 'up']]) {
      const f = join(dir, `${fmt}-${pred}.png`);
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=size=176x100:rate=1', '-vf', 'scale=173:97', '-frames:v', '1', '-pix_fmt', fmt, '-pred', pred, f]);
      const png = readFileSync(f);
      const d = decodePng(png);
      assert.equal(d.width, 173); assert.equal(d.height, 97);
      assert.ok(d.rgb.equals(viaFfmpeg(png)), `${fmt} ${pred}`);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
