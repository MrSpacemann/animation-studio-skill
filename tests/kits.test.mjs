// Every kit's demo renders (with the determinism check), and the kits keep their own contracts:
// pixel art uses only its palette in whole 6×6 blocks; the PS1 picture is whole 4×4 blocks.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { paletteColors } from '../lib/styles/pixel.js';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const SKILL = join(here, '..');
let tmp;
before(() => { tmp = mkdtempSync(join(tmpdir(), 'animation-studio-kits-')); });
after(() => rmSync(tmp, { recursive: true, force: true }));

function rgb(file) {
  const [w, h] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file], { encoding: 'utf8' }).trim().split(',').map(Number);
  const buf = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 });
  return { w, h, buf };
}
const hex = (b, i) => '#' + [b[i], b[i + 1], b[i + 2]].map((v) => v.toString(16).padStart(2, '0')).join('');
/** Share of block×block tiles (aligned to the frame) that are not one single colour. */
function mixedBlocks({ w, h, buf }, block) {
  let mixed = 0, total = 0;
  for (let by = 0; by + block <= h; by += block) for (let bx = 0; bx + block <= w; bx += block) {
    total++;
    const first = hex(buf, (by * w + bx) * 3);
    outer: for (let y = by; y < by + block; y++) for (let x = bx; x < bx + block; x++) {
      if (hex(buf, (y * w + x) * 3) !== first) { mixed++; break outer; }
    }
  }
  return mixed / total;
}

const kits = readdirSync(join(SKILL, 'styles')).filter((k) => existsSync(join(SKILL, 'styles', k, 'demo', 'index.html')));

for (const kit of kits) {
  test(`the ${kit} demo renders and is deterministic`, async () => {
    const out = join(tmp, kit);
    const { stdout } = await run(process.execPath, [join(SKILL, 'scripts', 'render.mjs'), join(SKILL, 'styles', kit, 'demo'), '--stills', '1.5', '--out', out], { timeout: 120_000 });
    assert.match(stdout, /still-1\.50s\.png/);
  });
}

test('pixel kit: every pixel is a palette colour, in whole 6×6 blocks', () => {
  const img = rgb(join(tmp, 'pixel', 'still-1.50s.png'));
  const allowed = new Set(paletteColors());
  const off = new Set();
  for (let i = 0; i < img.buf.length; i += 3) { const c = hex(img.buf, i); if (!allowed.has(c)) off.add(c); }
  assert.deepEqual([...off].slice(0, 5), [], `colours outside the palette: ${[...off].slice(0, 5).join(' ')}`);
  assert.equal(mixedBlocks(img, 6), 0, 'every 6×6 block is one colour');
});

test('ps1 kit: the picture is whole 4×4 blocks (270×480 shown ×4, no smoothing)', () => {
  const img = rgb(join(tmp, 'ps1', 'still-1.50s.png'));
  assert.equal(img.w, 1080);
  assert.ok(mixedBlocks(img, 4) < 0.001, `mixed 4×4 blocks: ${(mixedBlocks(img, 4) * 100).toFixed(2)} %`);
});

test('manual kit: the demo passes check.mjs in both formats (no caption on the drawing, every palette colour exact)', async () => {
  for (const format of ['16x9', '1x1']) {
    const r = await run(process.execPath, [join(SKILL, 'scripts', 'check.mjs'), join(SKILL, 'styles', 'manual', 'demo', 'index.html'), '--format', format, '--fps', '3'], { timeout: 180_000 })
      .then((x) => ({ code: 0, out: x.stdout }), (e) => ({ code: e.code, out: (e.stdout ?? '') + (e.stderr ?? '') }));
    assert.equal(r.code, 0, `${format}:\n${r.out}`);
    assert.match(r.out, /ok\s+caption over the drawing/);
    assert.match(r.out, /ok\s+palette: \d+ colours render exactly/);
  }
});

test('manual kit: throughGlass gives the colour a fill shows through the glass tint', async () => {
  const { throughGlass } = await import('../lib/styles/manual.js');
  assert.equal(throughGlass('#E8590C'), '#e86823'); // measured in the demo's frames by check.mjs
  assert.equal(throughGlass('#000000', { opacity: 0 }), '#000000');
});

test('manual kit: each part keeps its own outline width (three.js would otherwise share one compiled shell)', async () => {
  const THREE = await import('three');
  const { createManual } = await import('../lib/styles/manual.js');
  const M = createManual({ width: 100, height: 100 });
  const hullOf = (g) => g.children[g.children.length - 1].material;
  const a = hullOf(M.part(new THREE.BoxGeometry(), M.flat('#ffffff'), { hull: 0.01 }));
  const b = hullOf(M.part(new THREE.BoxGeometry(), M.flat('#ffffff'), { hull: 0.014 }));
  assert.equal(typeof a.customProgramCacheKey, 'function');
  assert.notEqual(a.customProgramCacheKey(), b.customProgramCacheKey());
});
