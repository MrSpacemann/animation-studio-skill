// film.js: the helpers a film page imports (served to the page as /lib/film.js).
//
// The one rule: every picture is a pure function of the film's time t (seconds). Nothing here reads a clock,
// keeps state between frames, or calls Math.random. That is what lets scripts/render.mjs seek to any frame, render
// it twice and get the same pixels (its determinism check), and render frames in any order.
//
// Contents: clamp/lerp/progress, easing curves, a closed-form spring, keyframe tracks, stagger, a seeded random
// generator, smooth value noise, "on twos" stepping, seeking CSS animations, and defineFilm() (the page contract).

export const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const lerp = (a, b, k) => a + (b - a) * k;
/** 0 before `start`, 1 after `end`, linear in between. */
export const progress = (t, start, end) => (end <= start ? (t >= end ? 1 : 0) : clamp((t - start) / (end - start)));
/** Maps x from [a0,a1] to [b0,b1], clamped. */
export const remap = (x, a0, a1, b0, b1) => lerp(b0, b1, progress(x, a0, a1));

// Easing curves on k in [0,1]. Names and shapes match GSAP's: power1 = quad (k^2), power2 = cubic (k^3),
// power3 = quart (k^4), power4 = quint (k^5), so "power3.out" from any GSAP tutorial is ease.power3Out here.
const outOf = (f) => (k) => 1 - f(1 - k);
const inOutOf = (f) => (k) => (k < 0.5 ? f(2 * k) / 2 : 1 - f(2 - 2 * k) / 2);
const pow = (n) => (k) => k ** n;
const expoIn = (k) => (k <= 0 ? 0 : 2 ** (10 * k - 10));
const backIn = (s = 1.70158) => (k) => k * k * ((s + 1) * k - s);
export const ease = Object.freeze({
  linear: (k) => k,
  power1In: pow(2), power1Out: outOf(pow(2)), power1InOut: inOutOf(pow(2)),
  power2In: pow(3), power2Out: outOf(pow(3)), power2InOut: inOutOf(pow(3)),
  power3In: pow(4), power3Out: outOf(pow(4)), power3InOut: inOutOf(pow(4)),
  power4In: pow(5), power4Out: outOf(pow(5)), power4InOut: inOutOf(pow(5)),
  expoIn, expoOut: outOf(expoIn), expoInOut: inOutOf(expoIn),
  sineIn: (k) => 1 - Math.cos((k * Math.PI) / 2), sineOut: (k) => Math.sin((k * Math.PI) / 2),
  sineInOut: (k) => -(Math.cos(Math.PI * k) - 1) / 2,
  backIn: backIn(), backOut: outOf(backIn()), backInOut: inOutOf(backIn(1.70158 * 1.525)),
  circOut: (k) => Math.sqrt(1 - (k - 1) ** 2),
  // Material 3 (m3.material.io, read 2 Dec 2026): entering, leaving, and the standard curve.
  enter: cubicBezier(0.05, 0.7, 0.1, 1),
  exit: cubicBezier(0.3, 0, 0.8, 0.15),
  standard: cubicBezier(0.2, 0, 0, 1),
});

/**
 * A CSS-style cubic-bézier easing (x1, y1, x2, y2), solved for any k: cubicBezier(0.05, 0.7, 0.1, 1) is Material 3's
 * "emphasized decelerate" (things entering), cubicBezier(0.3, 0, 0.8, 0.15) its "emphasized accelerate" (leaving).
 */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (u) => ((ax * u + bx) * u + cx) * u;
  const Y = (u) => ((ay * u + by) * u + cy) * u;
  const dX = (u) => (3 * ax * u + 2 * bx) * u + cx;
  return (k) => {
    if (k <= 0) return 0;
    if (k >= 1) return 1;
    let u = k;
    for (let i = 0; i < 8; i++) { const d = dX(u); if (Math.abs(d) < 1e-6) break; u -= (X(u) - k) / d; }
    if (u < 0 || u > 1 || Math.abs(X(u) - k) > 1e-5) { // fall back to bisection
      let lo = 0, hi = 1; u = k;
      for (let i = 0; i < 40; i++) { if (X(u) < k) lo = u; else hi = u; u = (lo + hi) / 2; }
    }
    return Y(u);
  };
}

/** Resolves an easing given as a name ("power3Out") or a function; unknown names throw (a typo must not go linear). */
export function easeFn(e) {
  if (typeof e === 'function') return e;
  if (e === undefined || e === null) return ease.linear;
  const f = ease[e];
  if (!f) throw new Error(`Unknown easing "${e}". Use one of: ${Object.keys(ease).join(', ')}`);
  return f;
}

/** Tween from a to b between start and end (seconds) with an easing. Numbers or same-length arrays. */
export function tween(t, start, end, a, b, e = 'power3Out') {
  const k = easeFn(e)(progress(t, start, end));
  return Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], k)) : lerp(a, b, k);
}

/**
 * A damped spring's step response from 0 to 1, started at t0, in closed form (no state, any t on its own).
 * `stiffness`/`damping`/`mass` like react-spring/Framer Motion. Damping ratio below 1 overshoots; 1 is critical.
 * Returns 0 before t0. Multiply by the distance to travel: x = from + (to - from) * spring(t, {...}).
 */
export function spring(t, { t0 = 0, stiffness = 170, damping = 26, mass = 1 } = {}) {
  const s = t - t0;
  if (s <= 0) return 0;
  const w0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w0 * s) * (Math.cos(wd * s) + ((zeta * w0) / wd) * Math.sin(wd * s));
  }
  if (zeta === 1) return 1 - Math.exp(-w0 * s) * (1 + w0 * s);
  const r1 = -w0 * (zeta - Math.sqrt(zeta * zeta - 1));
  const r2 = -w0 * (zeta + Math.sqrt(zeta * zeta - 1));
  return 1 - (r2 * Math.exp(r1 * s) - r1 * Math.exp(r2 * s)) / (r2 - r1);
}

/**
 * Keyframe track. keys = [[time, value, easing?], ...] sorted by time; the easing on a key shapes the segment that
 * ENDS at that key (default power2InOut). Values are numbers or same-length arrays. Holds the first value before the
 * first key and the last value after the last key.
 */
export function track(t, keys) {
  if (!keys.length) throw new Error('track() needs at least one key');
  for (let i = 1; i < keys.length; i++) {
    if (!(keys[i][0] >= keys[i - 1][0])) throw new Error(`track() keys must be sorted by time (key ${i} at ${keys[i][0]} s)`);
  }
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1, e] = keys[i];
    if (t <= t1) {
      const [t0, v0] = keys[i - 1];
      return tween(t, t0, t1, v0, v1, e ?? 'power2InOut');
    }
  }
  return keys[keys.length - 1][1];
}

/** Start time of item i in a stagger: first + i * step (seconds). */
export const stagger = (i, step, first = 0) => first + i * step;

/** Seeded random generator (mulberry32). rng(seed)() returns numbers in [0,1); same seed, same sequence. */
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** A hash of integers to [0,1): the building block of noise. Pure. */
export function hash01(...ints) {
  let h = 2166136261 >>> 0;
  for (const n of ints) {
    h ^= (n | 0) >>> 0;
    h = Math.imul(h, 16777619) >>> 0;
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995) >>> 0;
    h ^= h >>> 15;
  }
  return (h >>> 0) / 4294967296;
}

/** Smooth 1D value noise in [-1,1], continuous in x. Use for secondary motion: noise1(t * 0.7, 3) * 0.02. */
export function noise1(x, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return lerp(hash01(i, seed), hash01(i + 1, seed), u) * 2 - 1;
}

/** Smooth 2D value noise in [-1,1]. */
export function noise2(x, y, seed = 0) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash01(ix, iy, seed), b = hash01(ix + 1, iy, seed);
  const c = hash01(ix, iy + 1, seed), d = hash01(ix + 1, iy + 1, seed);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy) * 2 - 1;
}

/** Steps time to a lower drawing rate: onTwos(t) holds each drawing for 2 frames at 24 fps (12 drawings a second). */
export const onTwos = (t, drawingsPerSecond = 12) => Math.floor(t * drawingsPerSecond + 1e-9) / drawingsPerSecond;

/** Pauses every CSS/Web Animation under root and sets it to time t (seconds). Call inside seek(t). */
export function seekCss(t, root = document) {
  for (const a of root.getAnimations({ subtree: true })) {
    a.pause();
    a.currentTime = t * 1000;
  }
}

const nextPaint = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

/**
 * Declares the film to the renderer (scripts/render.mjs reads window.film).
 *   width, height: output size in CSS pixels (the page is shown at exactly this size, device scale 1)
 *   duration: seconds; fps: default frame rate (the render command can override it)
 *   setup(): optional, async; load fonts, textures, build the scene. Runs once before any frame.
 *   draw(t): draws the frame at time t. Must be a pure function of t.
 */
/**
 * Text drawn INTO the picture (canvas, WebGL) is invisible to check.mjs unless it says where it is: call
 * captionBox({ x, y, w, h }, text, opacity) for each caption you draw (pixels, from the canvas's top-left), and skip
 * drawing it while captionsHidden() is true (check.mjs redraws the frame that way to see the drawing underneath).
 * Captions from /lib/captions.js need neither: check.mjs finds and hides their DOM layer itself.
 */
export function captionBox(rect, text = '', opacity = 1) {
  if (typeof window === 'undefined') return;
  (window.__captionBoxes ??= []).push({ x: rect.x, y: rect.y, w: rect.w, h: rect.h, text: String(text), opacity });
}
export const captionsHidden = () => typeof window !== 'undefined' && !!window.__hideCaptions;

/** '9:16' or '9x16' → '9x16' (format keys are file-name safe). */
export const formatKey = (f) => String(f).trim().toLowerCase().replace(':', 'x');

/**
 * The format this page draws: window.FILM_FORMAT (set by `render.mjs --format`), else the first key of `formats`.
 * Call it before building the scene, so layout (camera, caption zone) can follow the format:
 *   const FORMATS = { '16x9': { width: 1920, height: 1080 }, '1x1': { width: 1080, height: 1080 } };
 *   const FMT = filmFormat(FORMATS); const { width: W, height: H } = FORMATS[FMT];
 */
export function filmFormat(formats) {
  const keys = Object.keys(formats ?? {});
  if (!keys.length) throw new Error('filmFormat needs the film\'s formats, e.g. { "16x9": { width: 1920, height: 1080 } }');
  const asked = typeof window !== 'undefined' && window.FILM_FORMAT ? formatKey(window.FILM_FORMAT) : keys[0];
  if (!formats[asked]) throw new Error(`This film has no format "${asked}"; it has ${keys.join(', ')}.`);
  return asked;
}

/**
 * Declares the film. Optional, read by the tools:
 *   formats  { key: { width, height } }: the film can draw several formats (width/height then come from the one drawn)
 *   palette  { name: '#rrggbb' }: the look card's colours; check.mjs verifies each is rendered exactly
 *   background [names]: palette colours that are background like `ground` (a wall's grout lines, paper grain), so
 *            check.mjs does not count them as drawing; `ground` is always background
 *   marks    [t, ...]: when each caption or beat starts; critic-pack.mjs and check.mjs look closely around them
 */
export function defineFilm({ width, height, duration, fps = 30, setup, draw, formats, palette, marks, background }) {
  let format = null;
  if (formats) {
    format = filmFormat(formats);
    ({ width, height } = formats[format]);
  }
  if (palette) for (const [k, v] of Object.entries(palette)) if (!/^#[0-9a-f]{6}$/i.test(v)) throw new Error(`palette.${k} must be #rrggbb, got ${v}`);
  if (marks && !(Array.isArray(marks) && marks.every((m) => Number.isFinite(m)))) throw new Error('marks must be a list of times in seconds');
  if (background && !(Array.isArray(background) && background.every((k) => palette && palette[k]))) throw new Error('background must list names from the palette');
  if (!(width > 0 && height > 0 && duration > 0)) throw new Error('defineFilm needs width, height and duration > 0');
  if (typeof draw !== 'function') throw new Error('defineFilm needs draw(t)');
  const ready = (async () => {
    if (setup) await setup();
    if (typeof document !== 'undefined' && document.fonts) await document.fonts.ready;
  })();
  const film = {
    width, height, duration, fps, ready, format,
    palette: palette ? { ...palette } : null, marks: marks ? [...marks].sort((a, b) => a - b) : null,
    background: palette ? [...new Set(['ground', ...(background ?? [])])].filter((k) => palette[k]) : null,
    async seek(t) {
      await ready;
      if (typeof window !== 'undefined') window.__captionBoxes = []; // filled again by this frame's captionBox() calls
      await draw(t);
      await nextPaint();
    },
  };
  if (typeof window !== 'undefined') window.film = film;
  return film;
}
