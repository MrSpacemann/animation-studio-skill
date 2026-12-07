// Unit tests for lib/film.js, the helpers every film page imports. Pure functions, so they run in Node.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cubicBezier, clamp, ease, easeFn, hash01, lerp, noise1, noise2, onTwos, progress, remap, rng, spring, stagger, track, tween,
} from '../lib/film.js';

const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);

test('progress, clamp, lerp and remap stay inside their ranges', () => {
  assert.equal(progress(-1, 0, 2), 0);
  assert.equal(progress(1, 0, 2), 0.5);
  assert.equal(progress(9, 0, 2), 1);
  assert.equal(progress(1, 1, 1), 1, 'a zero-length span counts as done at its end');
  assert.equal(clamp(5), 1);
  assert.equal(lerp(10, 20, 0.25), 12.5);
  assert.equal(remap(15, 10, 20, 0, 100), 50);
  assert.equal(remap(99, 10, 20, 0, 100), 100);
});

test('every easing starts at 0, ends at 1, and the GSAP names have GSAP shapes', () => {
  for (const [name, f] of Object.entries(ease)) {
    near(f(0), 0, 1e-9);
    near(f(1), 1, 1e-9);
    assert.ok(Number.isFinite(f(0.5)), name);
  }
  near(ease.power1In(0.5), 0.25); // quad
  near(ease.power2In(0.5), 0.125); // cubic
  near(ease.power3In(0.5), 0.0625); // quart
  near(ease.power4In(0.5), 0.03125); // quint
  near(ease.power3InOut(0.5), 0.5);
  assert.ok(ease.backOut(0.7) > 1, 'backOut overshoots');
});

test('easeFn refuses an unknown name instead of silently going linear', () => {
  assert.throws(() => easeFn('power3out'), /Unknown easing "power3out"/);
  assert.equal(easeFn(undefined)(0.3), 0.3);
});

test('tween moves numbers and arrays and holds outside its span', () => {
  assert.equal(tween(0, 1, 2, 10, 20), 10);
  assert.equal(tween(3, 1, 2, 10, 20), 20);
  assert.deepEqual(tween(2, 0, 2, [0, 10], [10, 20], 'linear'), [10, 20]);
  near(tween(1, 0, 2, 0, 10, 'linear'), 5);
});

test('spring starts at 0, overshoots when underdamped, and settles at 1; critical and overdamped never overshoot', () => {
  assert.equal(spring(0.5, { t0: 1 }), 0);
  const under = { stiffness: 200, damping: 10 };
  let peak = 0;
  for (let t = 0; t < 3; t += 0.005) peak = Math.max(peak, spring(t, under));
  assert.ok(peak > 1.05, `underdamped peak ${peak} should overshoot`);
  near(spring(10, under), 1, 1e-4);
  for (const cfg of [{ stiffness: 100, damping: 20 }, { stiffness: 100, damping: 60 }]) {
    let max = 0;
    for (let t = 0; t < 10; t += 0.01) max = Math.max(max, spring(t, cfg));
    assert.ok(max <= 1 + 1e-9, `damping ${cfg.damping} overshot to ${max}`);
    near(spring(30, cfg), 1, 1e-4);
  }
});

test('track holds before the first key and after the last, and eases each segment with the ending key\'s curve', () => {
  const keys = [[1, 0], [2, 10, 'linear'], [4, 0, 'power1In']];
  assert.equal(track(0, keys), 0);
  near(track(1.5, keys), 5);
  near(track(3, keys), 10 - 10 * 0.25);
  assert.equal(track(9, keys), 0);
  assert.throws(() => track(1, [[2, 0], [1, 1]]), /sorted/);
  assert.throws(() => track(1, []), /at least one key/);
});

test('stagger spaces starts evenly', () => {
  assert.equal(stagger(3, 0.08, 1), 1 + 0.24);
});

test('rng is seeded: same seed, same sequence; different seeds differ', () => {
  const a = rng(42), b = rng(42), c = rng(43);
  const sa = [a(), a(), a()], sb = [b(), b(), b()], sc = [c(), c(), c()];
  assert.deepEqual(sa, sb);
  assert.notDeepEqual(sa, sc);
  for (const v of sa) assert.ok(v >= 0 && v < 1);
});

test('noise is deterministic, continuous and within [-1,1]', () => {
  assert.equal(noise1(3.3, 7), noise1(3.3, 7));
  assert.notEqual(noise1(3.3, 7), noise1(3.3, 8));
  for (let x = 0; x < 20; x += 0.013) {
    const v = noise1(x, 1);
    assert.ok(v >= -1 && v <= 1);
    assert.ok(Math.abs(noise1(x + 0.001, 1) - v) < 0.01, `noise1 jumps at ${x}`);
    const w = noise2(x, x * 0.5, 2);
    assert.ok(w >= -1 && w <= 1);
  }
  assert.equal(hash01(1, 2, 3), hash01(1, 2, 3));
});

test('onTwos steps time to the drawing rate', () => {
  assert.equal(onTwos(0.04), 0);
  near(onTwos(0.09), 1 / 12);
  near(onTwos(1 / 12), 1 / 12, 1e-9);
  assert.equal(onTwos(0.26, 8), 0.25);
});

test('cubicBezier matches CSS: linear stays linear, ease endpoints hold, Material curves have their shapes', () => {
  const lin = cubicBezier(0, 0, 1, 1);
  for (const k of [0.1, 0.37, 0.9]) near(lin(k), k, 1e-4);
  const cssEase = cubicBezier(0.25, 0.1, 0.25, 1); // CSS "ease": 0.8024 at 50 % time (known value)
  near(cssEase(0.5), 0.8024, 2e-3);
  assert.ok(ease.enter(0.2) > 0.6, 'entering is mostly done early (long tail)');
  assert.ok(ease.exit(0.5) < 0.2, 'leaving starts slow and accelerates out');
  near(ease.enter(0), 0, 1e-9);
  near(ease.exit(1), 1, 1e-9);
});

test('defineFilm: formats pick the size, palette must be hex, marks are sorted times', async () => {
  const { defineFilm, filmFormat, formatKey } = await import('../lib/film.js');
  assert.equal(formatKey('9:16'), '9x16');
  const f = defineFilm({ formats: { '16x9': { width: 1920, height: 1080 }, '1x1': { width: 1080, height: 1080 } }, duration: 2, draw() {}, palette: { ink: '#111111' }, marks: [1.5, 0] });
  assert.equal(f.width, 1920); assert.equal(f.format, '16x9');
  assert.deepEqual(f.marks, [0, 1.5]);
  assert.equal(filmFormat({ a: { width: 1, height: 1 } }), 'a');
  assert.throws(() => defineFilm({ width: 10, height: 10, duration: 1, draw() {}, palette: { ink: 'black' } }), /#rrggbb/);
  assert.throws(() => defineFilm({ width: 10, height: 10, duration: 1, draw() {}, marks: [1, 'x'] }), /marks/);
});
