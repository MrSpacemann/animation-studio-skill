// End-to-end tests of scripts/check.mjs on small test films (tests/fixtures/check-*): it renders sampled frames in
// Chrome like render.mjs does, so each test takes a few seconds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { groundShare, overlapShare, phoneSeparation, nearestColours, offPalette, shadeOf, dominantDrawn, frameHash, frozenStretches, darkShare, blackFrames, frameGround } from '../scripts/check.mjs';

const run = promisify(execFile);
const here = dirname(fileURLToPath(import.meta.url));
const CHECK = join(here, '..', 'scripts', 'check.mjs');
const fx = (name) => join(here, 'fixtures', name);
async function check(args) {
  try { const { stdout, stderr } = await run(process.execPath, [CHECK, ...args], { timeout: 180_000 }); return { code: 0, out: stdout + stderr }; }
  catch (e) { return { code: e.code ?? 1, out: (e.stdout ?? '') + (e.stderr ?? '') }; }
}

test('a caption over the drawing fails, with when and which caption', async () => {
  const r = await check([fx('check-overlap')]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /FAIL\s+caption over the drawing/);
  assert.match(r.out, /0\.5\d?.*"Over the box\."/);
});

test('a clean film passes; a mostly empty frame and low phone-size separation are warnings, not failures', async () => {
  const r = await check([fx('check-clean')]);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /ok\s+caption over the drawing/);
  assert.match(r.out, /ok\s+palette/);
});

test('on 9:16, a caption in the app\'s covered zones fails and names the zone; a caption in the middle band passes', async () => {
  const r = await check([fx('check-safezone')]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /FAIL\s+caption in a covered zone: 1 moment/);
  assert.match(r.out, /"High up\."\s+enters the top bar/);
  assert.doesNotMatch(r.out, /"In the middle\."/);
  assert.match(r.out, /ok\s+caption over the drawing/);
});

test('on 9:16, a long caption on every createCaptions default stays clear of the button column (the default width was 0.84, reaching 92 % across)', async () => {
  const r = await check([fx('check-safezone-defaults')]);
  assert.match(r.out, /ok\s+caption in a covered zone/);
});

test('a 16:9 film has no covered-zone line', async () => {
  const r = await check([fx('check-clean')]);
  assert.doesNotMatch(r.out, /covered zone/);
});

test('a declared colour that never renders fails and names the colour that rendered instead', async () => {
  const r = await check([fx('check-palette')]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /ink #111111 never rendered.*#494949/);
});

// pure measures, on hand-made pixels (rgb24, row by row)
const img = (w, h, f) => { const b = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) b.set(f(x, y), (y * w + x) * 3); return b; };

test('measures: ground share, overlap share inside a box, phone-size separation, nearest colours', () => {
  const G = [32, 48, 64], W = 40, H = 20;
  const rgb = img(W, H, (x) => (x < 10 ? [240, 224, 160] : G)); // a light block on the left quarter
  assert.equal(groundShare(rgb, G, 24), 0.75);
  assert.equal(overlapShare(rgb, W, { x: 0, y: 0, w: 10, h: 20 }, G, 24), 1);
  assert.equal(overlapShare(rgb, W, { x: 20, y: 0, w: 10, h: 20 }, G, 24), 0);
  assert.ok(phoneSeparation(rgb, W, H, G, 24, 20) > 0.9, 'a light block on a dark ground stands out');
  const faint = img(W, H, (x) => (x < 10 ? [40, 56, 72] : G));
  assert.ok(phoneSeparation(faint, W, H, G, 4, 20) < 0.1, 'a near-ground block does not');
  const near = nearestColours(new Map([[0x494949, 500], [0xd9dad5, 9000]]), 9500, { ink: '#111111', ground: '#d9dad5' });
  assert.equal(near.ink.exact, 0); assert.equal(near.ink.nearest, '#494949');
  assert.equal(near.ground.exact, 9000);
});

test('a frequent colour that is not in the palette is named (the ink bug when solid parts still render ink exactly)', async () => {
  const r = await check([fx('check-offpalette')]);
  assert.match(r.out, /ok\s+palette: 2 colours render exactly/);
  assert.match(r.out, /warn\s+off-palette colours.*#4[89a]4[89a]4[89a].*nearest ink #111111/);
});

test('measure: off-palette colours are grouped, ranked by share, and skip the palette and its near neighbours', () => {
  const counts = new Map([[0xd9dad5, 8000], [0xdadbd6, 500], [0x494949, 900], [0x4a4a4a, 100], [0x111111, 400], [0x777777, 5]]);
  const off = offPalette(counts, 9905, { ground: '#d9dad5', ink: '#111111' });
  assert.equal(off.length, 1, JSON.stringify(off));
  assert.match(off[0].hex, /^#4[89a]4[89a]4[89a]$/);
  assert.ok(Math.abs(off[0].share - 1000 / 9905) < 1e-9);
  assert.equal(off[0].nearest, 'ink');
});

// ---- from the v2 test films (2 Dec 2026) ----

test('a caption drawn into the canvas is checked too (it reports its box and hides while the drawing is looked at)', async () => {
  const r = await check([fx('check-canvas-caption')]);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /FAIL\s+caption over the drawing[\s\S]*"Over the box\."/);
});

test('a pale palette colour near the ground is drawing, not ground (pale wax on cream paper was counted as empty)', () => {
  const G = [236, 227, 207], WAX = [248, 240, 216];
  const rgb = Buffer.alloc(10 * 3);
  for (let i = 0; i < 10; i++) rgb.set(i < 6 ? WAX : G, i * 3);
  assert.equal(groundShare(rgb, G, 24), 1, 'without the palette, wax passes as ground (19.8 away)');
  assert.equal(groundShare(rgb, G, 24, [WAX]), 0.4, 'with it, wax is drawing');
});

test('shades of a palette colour (grain, a lit band) are named as shades, not as foreign colours', () => {
  assert.deepEqual(shadeOf([224, 216, 197], { ground: '#ece3cf', ink: '#111111' })?.name, 'ground');
  assert.equal(shadeOf([73, 73, 73], { ground: '#d9dad5', ink: '#111111' }), null, 'the ink bug is not a shade of anything');
  const off = offPalette(new Map([[0xece3cf, 8000], [0xe0d8c5, 1200], [0x494949, 400]]), 9600, { ground: '#ece3cf', ink: '#111111' });
  const grain = off.find((o) => o.shade), foreign = off.find((o) => !o.shade);
  assert.equal(grain.shade.name, 'ground');
  assert.match(foreign.hex, /^#4[89a]4[89a]4[89a]$/);
});

test('the largest drawn colour and its contrast with the ground (a pale comb at 1.1:1 is a subject that does not separate)', () => {
  const G = [236, 227, 207], WAX = [248, 240, 216], INK = [40, 30, 20];
  const rgb = Buffer.alloc(40 * 20 * 3);
  for (let y = 0; y < 20; y++) for (let x = 0; x < 40; x++) rgb.set(x < 20 ? WAX : x < 22 ? INK : G, (y * 40 + x) * 3);
  const d = dominantDrawn(rgb, 40, 20, G, 24, [WAX, INK], 40);
  assert.ok(d.coverage > 0.8, `coverage ${d.coverage}`);
  assert.ok(d.ratio < 1.2, `ratio ${d.ratio}`);
});

test('background colours the film names (a wall\'s grout lines) count as ground, other palette colours as drawing', () => {
  const WALL = [59, 38, 48], GROUT = [67, 48, 58], CLAW = [107, 63, 160];
  const rgb = Buffer.alloc(10 * 3);
  for (let i = 0; i < 10; i++) rgb.set(i < 3 ? GROUT : i < 5 ? CLAW : WALL, i * 3);
  assert.equal(groundShare(rgb, WALL, 24, [GROUT, CLAW]), 0.5, 'grout as a palette colour of its own: drawing');
  assert.equal(groundShare(rgb, [WALL, GROUT], 24, [CLAW]), 0.8, 'grout named as background: ground');
});

test('bad numbers stop at once (a negative --fps once meant a loop that never ended, holding the lock)', async () => {
  const r = await check([fx('check-clean'), '--fps=-6']);
  assert.notEqual(r.code, 0);
  assert.match(r.out, /--fps must be/);
});

test('measures: a picture that stops changing for 2 s or more is a frozen stretch; near-black share', () => {
  const a = frameHash(Buffer.from([1, 2, 3])), b = frameHash(Buffer.from([1, 2, 4]));
  assert.notEqual(a, b);
  const at = (hashes, step) => hashes.map((hash, i) => ({ t: i * step, hash }));
  // 6 samples a second: 13 equal samples span exactly 2 s
  assert.deepEqual(frozenStretches(at([b, ...Array(13).fill(a), b], 1 / 6)).map((f) => [+f.from.toFixed(3), +f.to.toFixed(3)]), [[0.167, 2.167]]);
  assert.deepEqual(frozenStretches(at([b, ...Array(12).fill(a), b], 1 / 6)), [], 'just under 2 s is a hold, not a stall');
  assert.deepEqual(frozenStretches(at([a, b, a, b], 1)), []);
  const rgb = img(10, 10, (x) => (x < 9 ? [5, 5, 5] : [200, 200, 200]));
  assert.equal(darkShare(rgb), 0.9);
});

test('black frames: found on a light film with no declared ground, never on a dark film', () => {
  const light = [250, 245, 235], black = [0, 0, 0];
  // a black frame's own most common colour is black; the film's ground comes from the other samples
  const film = [{ t: 0, ground: light, dark: 0 }, { t: 1, ground: black, dark: 1 }, { t: 2, ground: light, dark: 0.1 }];
  assert.deepEqual(blackFrames(film), [1]);
  assert.deepEqual(blackFrames(film.map((s) => ({ ...s, ground: [light] })), [light]), [1], 'a declared ground list works too');
  const night = [{ t: 0, ground: black, dark: 0.99 }, { t: 1, ground: black, dark: 1 }, { t: 2, ground: light, dark: 0 }];
  assert.deepEqual(blackFrames(night), [], 'a dark film is dark on purpose');
  assert.deepEqual(blackFrames([]), []);
  // a light ground's mode drifts by a unit between frames; the black frames must not outvote it
  const drift = [[250, 245, 235], [249, 245, 235], [250, 244, 235], [251, 245, 236]].map((g, i) => ({ t: i, ground: g, dark: 0 }));
  assert.deepEqual(blackFrames([...drift, { t: 4, ground: black, dark: 1 }, { t: 5, ground: black, dark: 1 }]), [4, 5]);
  // a film that opens on black: a tie is dark, more light frames is light
  assert.deepEqual(blackFrames([{ t: 0, ground: black, dark: 1 }, { t: 1, ground: light, dark: 0 }]), []);
  assert.deepEqual(blackFrames([{ t: 0, ground: black, dark: 1 }, ...drift]), [0]);
  // two declared places, cream and a near-black night: a black frame in the night place is meant; with cream alone it is not
  const cream = [245, 240, 230], nightSky = [10, 10, 14];
  // a frame as pixels: frame([colour, count], ...)
  const frame = (...parts) => parts.flatMap(([c, k]) => Array.from({ length: k }, () => c)).flat();
  const placed = (px, dark, t) => ({ t, ground: frameGround(px, [cream, nightSky], 30), dark });
  assert.deepEqual(blackFrames([placed(frame([cream, 10]), 0, 0), placed(frame([[0, 0, 0], 10]), 0.99, 1)], [cream, nightSky]), []);
  assert.deepEqual(blackFrames([{ t: 0, ground: [cream], dark: 0 }, { t: 1, ground: [cream], dark: 0.99 }], [cream]), [1]);
  // a dark second background colour that is not a place (grout): a failed black frame matches neither, so it still warns
  const grout = [50, 45, 40], gp = (px, dark, t) => ({ t, ground: frameGround(px, [cream, grout], 30), dark });
  assert.deepEqual(blackFrames([gp(frame([cream, 8], [grout, 2]), 0, 0), gp(frame([[0, 0, 0], 10]), 1, 1)], [cream, grout]), [1]);
  // a big navy coat in the cream place is drawing, not the night place's ground: the frame keeps cream
  const night2 = [20, 24, 48];
  assert.deepEqual(frameGround(frame([[34, 38, 70], 55], [cream, 45]), [cream, night2], 20), [cream, night2]);
  // the same coat as a palette drawing colour inside tol of night: still drawing, the frame keeps cream
  const coat = [30, 34, 60];
  assert.deepEqual(frameGround(frame([coat, 55], [cream, 45]), [cream, night2], 24, [coat]), [cream, night2]);
  // a face close-up in the night place: the face is the biggest colour, the frame is still judged against night
  assert.deepEqual(frameGround(frame([[224, 172, 140], 70], [[21, 24, 47], 30]), [cream, night2], 20), [night2, cream]);
  // none declared: the frame's most common colour
  assert.deepEqual(frameGround(frame([[1, 2, 3], 6], [cream, 4]), null, 20), [1, 2, 3]);
  // three grounds: the one that covers most goes first, the rest keep their order
  assert.deepEqual(frameGround(frame([grout, 6], [nightSky, 3], [[200, 0, 0], 1]), [cream, nightSky, grout], 20), [grout, cream, nightSky]);
});
