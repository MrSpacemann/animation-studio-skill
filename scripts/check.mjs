#!/usr/bin/env node
// check.mjs: the checks a script can do on every frame, so they never depend on someone noticing.
//
//   node scripts/check.mjs <film folder or .html> [--format 1x1] [--fps 6] [--tolerance 24] [--json out.json] [--wait s]
//
// It opens the film like render.mjs and samples frames (every 1/fps s, plus just after each of the film's marks, where
// camera moves and caption changes meet). For each sample it draws the frame twice: as seen, and with the caption layers
// ([data-captions]; lib/captions.js marks its own) hidden, to see the drawing underneath.
//
//   caption over the drawing  FAIL  a caption's text box covers drawing (pixels that are not the ground): > 4 % of the box
//   caption in a covered zone FAIL  9:16 only: a caption's text enters what the app covers (top 14 %, bottom 20 %, the
//                                   side 6 %, the button column on the lower right; scripts/lib/safezone.mjs)
//   palette                   FAIL  a colour the film declares (defineFilm({ palette })) never renders exactly (±3 per
//                                   channel); the report names the common colour nearest to it
//   off-palette colours       warn  colours rendered over 0.3 % of the pixels that the palette does not name. A colour-
//                                   pipeline bug once drew every outline #494949 instead of ink #111111 while solid black
//                                   parts stayed #111111; only this line shows that case
//   mostly empty              warn  frames that are ≥ 80 % ground (the critic's "template" frames were 81-88 %)
//   phone-size separation     warn  at 360 px wide, under half of the drawing differs from the ground by 1.5:1 contrast
//                                   or more (thin outlines vanish on a phone; the fills must carry the subject)
//   frozen picture            warn  2 s or more where every sampled frame is the same picture: a stalled scene, a seek
//                                   that stopped moving, or a hold that should be shorter (fine if the hold is meant)
//   black frames              warn  frames ≥ 98 % near-black when the film's ground is not dark: a scene that failed to
//                                   draw or a cut to nothing (both release checks from Finn Ardley's kit, 12 Dec 2026)
//
// The ground is the film's declared ground (palette.ground and the colours in defineFilm({ background })), the one that
// covers most of each frame (declared order when none covers 1 %); with none declared, each frame's most common colour (for black frames: the
// film's, by a light-or-dark vote across the samples). Exit 1 when a FAIL line
// is printed, else 0.
import { createHash } from 'node:crypto';
import { existsSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { formatKey } from '../lib/film.js';
import { decodePng, openFilm, seekAndShoot } from './lib/frames.mjs';
import { acquireRenderLock } from './lib/guards.mjs';
import { isPortrait, zonesEntered } from './lib/safezone.mjs';

export const FROZEN_WARN_S = 2, BLACK_SHARE = 0.98, NEAR_BLACK = 16;
export const OVERLAP_FAIL = 0.04, EMPTY_WARN = 0.8, SEPARATION_WARN = 0.5, PHONE_WIDTH = 360, CONTRAST_MIN = 1.5, FILL_COVERAGE = 0.25, FILL_CONTRAST = 1.3;

const dist2 = (r, g, b, c) => (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgbHex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const lum = (r, g, b) => {
  const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};

/**
 * Is a pixel ground? Within `tol` (RGB distance) of the ground colour AND not nearer to another palette colour
 * (`others`): pale wax at 19.8 from a cream page is drawing, not ground.
 */
export function groundTest(ground, tol, others = []) {
  const grounds = typeof ground[0] === 'number' ? [ground] : ground; // one colour, or the film's background colours
  const t2 = tol * tol;
  return (r, g, b) => {
    let d = Infinity;
    for (const c of grounds) d = Math.min(d, dist2(r, g, b, c));
    if (d > t2) return false;
    for (const o of others) if (dist2(r, g, b, o) < d) return false;
    return true;
  };
}

/** Share of pixels that are ground. */
export function groundShare(rgb, ground, tol, others = []) {
  const isGround = groundTest(ground, tol, others);
  let n = 0;
  for (let i = 0; i < rgb.length; i += 3) if (isGround(rgb[i], rgb[i + 1], rgb[i + 2])) n++;
  return n / (rgb.length / 3);
}

/** Share of the pixels inside rect {x, y, w, h} that are drawing (not ground). */
export function overlapShare(rgb, width, rect, ground, tol, others = []) {
  const isGround = groundTest(ground, tol, others);
  const height = rgb.length / 3 / width;
  const x0 = Math.max(0, Math.floor(rect.x)), y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(width, Math.ceil(rect.x + rect.w)), y1 = Math.min(height, Math.ceil(rect.y + rect.h));
  let n = 0, all = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * width + x) * 3;
    all++;
    if (!isGround(rgb[i], rgb[i + 1], rgb[i + 2])) n++;
  }
  return all ? n / all : 0;
}

/** The picture box-averaged down to about `phoneWidth` px wide: { w, h, px: [[r, g, b], ...] }. */
function phoneSize(rgb, width, height, phoneWidth) {
  const k = Math.max(1, Math.round(width / phoneWidth));
  const w = Math.floor(width / k), h = Math.floor(height / k), px = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0;
    for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) {
      const i = ((y * k + yy) * width + (x * k + xx)) * 3;
      r += rgb[i]; g += rgb[i + 1]; b += rgb[i + 2];
    }
    const n = k * k;
    px.push([r / n, g / n, b / n]);
  }
  return { w, h, px };
}
const mainGround = (ground) => (typeof ground[0] === 'number' ? ground : ground[0]); // contrast is against `ground` itself
const contrast = (L1, L2) => (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);

/**
 * At phone size (box-averaged down to `phoneWidth`), the share of the drawing's pixels whose contrast with the ground
 * is at least 1.5:1. null when nothing but ground is drawn.
 */
export function phoneSeparation(rgb, width, height, ground, tol, phoneWidth = PHONE_WIDTH, others = []) {
  const isGround = groundTest(ground, tol, others), Lg = lum(...mainGround(ground));
  let drawn = 0, apart = 0;
  for (const [r, g, b] of phoneSize(rgb, width, height, phoneWidth).px) {
    if (isGround(r, g, b)) continue;
    drawn++;
    if (contrast(lum(r, g, b), Lg) >= CONTRAST_MIN) apart++;
  }
  return drawn ? apart / drawn : null;
}

/**
 * At phone size, the drawing's largest colour (5-bit bins) and its contrast with the ground: { hex, coverage (share of
 * the drawing), ratio }. Outlines can lift phoneSeparation while the subject's main fill melts into the page (a pale
 * comb at 1.1:1 on cream passed at 70 %); this names the fill. null when nothing is drawn.
 */
export function dominantDrawn(rgb, width, height, ground, tol, others = [], phoneWidth = PHONE_WIDTH) {
  const isGround = groundTest(ground, tol, others);
  const bins = new Map();
  let drawn = 0;
  for (const [r, g, b] of phoneSize(rgb, width, height, phoneWidth).px) {
    if (isGround(r, g, b)) continue;
    drawn++;
    const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const e = bins.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n++; e.r += r; e.g += g; e.b += b;
    bins.set(k, e);
  }
  if (!drawn) return null;
  let best = null;
  for (const e of bins.values()) if (!best || e.n > best.n) best = e;
  const c = [best.r / best.n, best.g / best.n, best.b / best.n];
  return { hex: rgbHex((Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2])), coverage: best.n / drawn, ratio: contrast(lum(...c), lum(...mainGround(ground))) };
}

/**
 * Is colour c a shade of a palette colour (the same colour lit darker or lighter, or under grain)? c ≈ k × p with
 * 0.45 ≤ k ≤ 1.2 and at most 12 left over: { name, k } of the closest, or null.
 */
export function shadeOf(c, palette) {
  let best = null;
  for (const [name, hex] of Object.entries(palette)) {
    const p = hexToRgb(hex), pp = p[0] ** 2 + p[1] ** 2 + p[2] ** 2;
    if (!pp) continue;
    const k = (c[0] * p[0] + c[1] * p[1] + c[2] * p[2]) / pp;
    if (k < 0.45 || k > 1.2) continue;
    const res = Math.sqrt((c[0] - k * p[0]) ** 2 + (c[1] - k * p[1]) ** 2 + (c[2] - k * p[2]) ** 2);
    if (res <= 12 && (!best || res < best.res)) best = { name, k: Math.round(k * 100) / 100, res };
  }
  return best ? { name: best.name, k: best.k } : null;
}

/** The frame's most common colour (5-bit bins, then the mean of that bin): the ground when none is declared. */
export function modeColour(rgb) {
  const bins = new Uint32Array(1 << 15);
  for (let i = 0; i < rgb.length; i += 3) bins[((rgb[i] >> 3) << 10) | ((rgb[i + 1] >> 3) << 5) | (rgb[i + 2] >> 3)]++;
  let best = 0;
  for (let i = 1; i < bins.length; i++) if (bins[i] > bins[best]) best = i;
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i < rgb.length; i += 3) {
    if ((((rgb[i] >> 3) << 10) | ((rgb[i + 1] >> 3) << 5) | (rgb[i + 2] >> 3)) !== best) continue;
    r += rgb[i]; g += rgb[i + 1]; b += rgb[i + 2]; n++;
  }
  return [r / n, g / n, b / n].map(Math.round);
}

/**
 * The ground a frame is judged against. Declared grounds: the one that covers the most of the caption-free frame (pixels
 * within `tol`, each counted for its nearest declared ground) goes first, so a film that moves between places is judged
 * in each place against that place, even in a close-up where a face is the biggest colour. When none covers 1 % (a frame
 * that failed to draw), the declared order stands. None declared: the frame's most common colour.
 */
export function frameGround(rgb, declaredGround, tol, others = []) {
  if (!declaredGround) return modeColour(rgb);
  const n = new Array(declaredGround.length).fill(0), t2 = tol * tol;
  for (let i = 0; i < rgb.length; i += 3) {
    let best = -1, bd = t2;
    for (let k = 0; k < declaredGround.length; k++) {
      const d = dist2(rgb[i], rgb[i + 1], rgb[i + 2], declaredGround[k]);
      if (d <= bd) { bd = d; best = k; }
    }
    // a pixel nearer another palette colour is drawing (a navy coat beside a navy night), as in groundTest
    if (best >= 0 && !others.some((o) => dist2(rgb[i], rgb[i + 1], rgb[i + 2], o) < bd)) n[best]++;
  }
  let top = 0;
  for (let k = 1; k < n.length; k++) if (n[k] > n[top]) top = k;
  if (n[top] < 0.01 * (rgb.length / 3)) return declaredGround;
  return [declaredGround[top], ...declaredGround.filter((_, k) => k !== top)];
}

/**
 * The samples that are near-black on a film whose ground is light. Each sample is { t, ground, dark }: that frame's
 * own ground (declared, or its most common colour) and its darkShare. A black frame's own most common colour is black,
 * so with declared grounds each sample is judged by its own nearest one, and otherwise the film counts as light when
 * most samples' grounds are light; a dark film has none.
 */
export function blackFrames(samples, declaredGround = null, share = BLACK_SHARE) {
  if (!samples.length) return [];
  if (declaredGround) {
    // each sample's ground is the declared one that covers most of it: a black frame in a film with a dark place is
    // that place, on purpose; with only light grounds it is a frame that failed to draw
    return samples.filter((s) => s.dark >= share && lum(...mainGround(s.ground)) > 0.05).map((s) => s.t);
  } else {
    // vote light against dark, not on exact colours: a light ground's mode drifts by a unit or two between frames,
    // while black frames all agree, so an exact vote can let a few black frames outvote the film; a tie counts as dark
    const light = samples.filter((s) => lum(...mainGround(s.ground)) > 0.05).length;
    if (light * 2 <= samples.length) return [];
  }
  return samples.filter((s) => s.dark >= share).map((s) => s.t);
}

/**
 * For each declared colour: how many pixels render it exactly (±3 per channel), and the most common colour near it.
 * `counts` maps 0xRRGGBB → pixels; colours under 0.05 % of `total` are too rare to name as "what rendered instead".
 */
export function nearestColours(counts, total, palette) {
  const common = [...counts].filter(([, n]) => n / total >= 0.0005);
  const out = {};
  for (const [name, hex] of Object.entries(palette)) {
    const c = hexToRgb(hex);
    let exact = 0;
    for (const [col, n] of counts) {
      const r = col >> 16, g = (col >> 8) & 255, b = col & 255;
      if (Math.abs(r - c[0]) <= 3 && Math.abs(g - c[1]) <= 3 && Math.abs(b - c[2]) <= 3) exact += n;
    }
    let nearest = null, best = Infinity;
    for (const [col, n] of common) {
      const d = dist2(col >> 16, (col >> 8) & 255, col & 255, c);
      if (d < best) { best = d; nearest = { col, n }; }
    }
    out[name] = { hex: hex.toLowerCase(), exact, nearest: nearest ? rgbHex(nearest.col) : null, nearestShare: nearest ? nearest.n / total : 0 };
  }
  return out;
}

/**
 * Colours the film renders a lot of that are not in its palette: grouped into 8-level bins (antialiasing and grain
 * spread thinly and stay under the share), ranked by share. A bin within 12 of a palette colour counts as that colour.
 * Returns [{ hex, share, nearest (palette name), distance }]. This is how a converted colour shows up when the true one
 * is still rendered elsewhere: outlines at #494949 while solid black parts stay #111111.
 */
export function offPalette(counts, total, palette, { minShare = 0.003, near = 12 } = {}) {
  const pal = Object.entries(palette).map(([name, hex]) => [name, hexToRgb(hex)]);
  const bins = new Map();
  for (const [col, n] of counts) {
    const r = col >> 16, g = (col >> 8) & 255, b = col & 255;
    const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const e = bins.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
    e.n += n; e.r += r * n; e.g += g * n; e.b += b * n;
    bins.set(k, e);
  }
  const out = [];
  for (const [k, e] of bins) {
    const c = [e.r / e.n, e.g / e.n, e.b / e.n];
    let best = null, bd = Infinity;
    for (const [name, p] of pal) { const d = Math.sqrt(dist2(...c, p)); if (d < bd) { bd = d; best = name; } }
    if (bd <= near) continue;
    let n = e.n, isMax = true;
    const kr = k >> 10, kg = (k >> 5) & 31, kb = k & 31;
    for (let dr = -1; dr <= 1; dr++) for (let dg = -1; dg <= 1; dg++) for (let db = -1; db <= 1; db++) {
      if (!dr && !dg && !db) continue;
      const r2 = kr + dr, g2 = kg + dg, b2 = kb + db;
      if (r2 < 0 || g2 < 0 || b2 < 0 || r2 > 31 || g2 > 31 || b2 > 31) continue;
      const o = bins.get((r2 << 10) | (g2 << 5) | b2);
      if (!o) continue;
      const oc = [o.r / o.n, o.g / o.n, o.b / o.n];
      if (pal.some(([, p]) => Math.sqrt(dist2(...oc, p)) <= near)) continue;
      if (o.n > e.n) isMax = false;
      n += o.n;
    }
    if (!isMax || n / total < minShare) continue;
    out.push({ hex: rgbHex((Math.round(c[0]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[2])), share: n / total, nearest: best, distance: Math.round(bd), shade: shadeOf(c, palette) });
  }
  return out.sort((a, b) => b.share - a.share);
}

/** A short fingerprint of a frame's pixels: equal pictures, equal prints. */
export const frameHash = (rgb) => createHash('sha1').update(rgb).digest('hex');

/**
 * Stretches where the picture does not change: `frames` is [{ t, hash }] in time order; returns [{ from, to }] for each
 * run of equal hashes lasting at least `minS` seconds (from the run's first sample to its last).
 */
export function frozenStretches(frames, minS = FROZEN_WARN_S) {
  const out = [];
  let i = 0;
  while (i < frames.length) {
    let j = i;
    while (j + 1 < frames.length && frames[j + 1].hash === frames[i].hash) j++;
    if (frames[j].t - frames[i].t >= minS - 1e-6) out.push({ from: frames[i].t, to: frames[j].t });
    i = j + 1;
  }
  return out;
}

/** Share of pixels that are near-black (every channel ≤ `max`). */
export function darkShare(rgb, max = NEAR_BLACK) {
  let n = 0;
  for (let i = 0; i < rgb.length; i += 3) if (rgb[i] <= max && rgb[i + 1] <= max && rgb[i + 2] <= max) n++;
  return n / (rgb.length / 3);
}

const pct = (x) => `${Math.round(x * 100)}%`;

async function main() {
  const { values, positionals } = parseArgs({ args: process.argv.slice(2), allowPositionals: true, options: {
    format: { type: 'string' }, fps: { type: 'string', default: '6' }, tolerance: { type: 'string', default: '24' },
    json: { type: 'string' }, wait: { type: 'string', default: '30' }, 'lock-wait': { type: 'string', default: '900' },
  } });
  if (positionals.length !== 1) { console.error('Usage: node scripts/check.mjs <film folder or .html> [--format 1x1] [--fps 6] [--tolerance 24] [--json out.json]'); process.exit(1); }
  const target = resolve(positionals[0]);
  if (!existsSync(target)) { console.error(`No film at ${target}`); process.exit(1); }
  const isDir = !target.endsWith('.html');
  const filmRoot = isDir ? target : dirname(target), entry = isDir ? 'index.html' : basename(target);
  const num = (name, min, gt = false) => { const n = Number(values[name]); if (!Number.isFinite(n) || n < min || (gt && n === min)) { console.error(`--${name} must be a number ${gt ? '>' : '≥'} ${min}, got "${values[name]}"`); process.exit(1); } return n; };
  const fps = num('fps', 0, true), tol = num('tolerance', 0), waitS = num('wait', 0, true), lockWaitS = num('lock-wait', 0);
  const format = values.format ? formatKey(values.format) : undefined;

  const releaseLock = await acquireRenderLock({ waitS: lockWaitS });
  let session = null;
  try {
    const opened = await openFilm({ filmRoot, entry, waitS, format });
    session = opened.session;
    const { info } = opened;
    const { page, errors } = session;
    const end = info.duration - 1e-3;
    const times = new Set();
    for (let t = 0; t < end; t += 1 / fps) times.add(Math.round(t * 1000) / 1000);
    for (const m of info.marks ?? []) for (const d of [0.04, 0.3]) if (m + d < end) times.add(Math.round((m + d) * 1000) / 1000);
    const samples = [...times].sort((a, b) => a - b);
    // background = ground plus what the film names in defineFilm({ background }); every other palette colour is drawing
    const bg = new Set(info.background ?? ['ground']);
    // palette.ground first: the fallback order when no declared ground covers 1 % of a frame
    const declaredGround = info.palette?.ground ? Object.entries(info.palette).filter(([k]) => bg.has(k))
      .sort(([a], [b]) => (b === 'ground') - (a === 'ground')).map(([, v]) => hexToRgb(v)) : null;
    const others = info.palette ? Object.entries(info.palette).filter(([k]) => !bg.has(k)).map(([, v]) => hexToRgb(v)) : [];
    const dominants = [];

    const counts = new Map();
    let total = 0, captionsSeen = 0;
    const portrait = isPortrait(info.width, info.height), covered = [];
    const overlaps = [], empties = [], seps = [], prints = [], darks = [];
    for (const t of samples) {
      const full = decodePng(await seekAndShoot(page, info, t, errors));
      for (let i = 0; i < full.rgb.length; i += 3) {
        const col = (full.rgb[i] << 16) | (full.rgb[i + 1] << 8) | full.rgb[i + 2];
        counts.set(col, (counts.get(col) ?? 0) + 1);
      }
      total += full.rgb.length / 3;
      prints.push({ t, hash: frameHash(full.rgb) });
      // captions: DOM ones (lib/captions.js marks them) and ones drawn into the picture that report themselves (captionBox)
      const boxes = await page.evaluate(() => [...[...document.querySelectorAll('[data-captions] [data-caption-block]')].map((el) => {
        let o = 1;
        for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none') o = 0; o *= Number(s.opacity); }
        const rects = [...el.querySelectorAll('span')].filter((s) => /\S/.test(s.textContent) && getComputedStyle(s).visibility !== 'hidden')
          .flatMap((s) => [...s.getClientRects()].map((r) => ({ x: r.x, y: r.y, w: r.width, h: r.height })));
        return { text: el.textContent, opacity: o, rects };
      }), ...(window.__captionBoxes ?? []).map((b) => ({ text: b.text, opacity: b.opacity, rects: [{ x: b.x, y: b.y, w: b.w, h: b.h }] }))]
        .filter((b) => b.opacity > 0.3 && b.rects.length));
      // the drawing underneath: hide the DOM captions and redraw the frame with captionsHidden() true
      await page.evaluate(() => { window.__hideCaptions = true; document.querySelectorAll('[data-captions]').forEach((l) => { l.dataset.checkWas = l.style.visibility; l.style.visibility = 'hidden'; }); });
      const bare = decodePng(await seekAndShoot(page, info, t, errors));
      await page.evaluate(() => { window.__hideCaptions = false; document.querySelectorAll('[data-captions]').forEach((l) => { l.style.visibility = l.dataset.checkWas ?? ''; delete l.dataset.checkWas; }); });
      const ground = frameGround(bare.rgb, declaredGround, tol, others);
      darks.push({ t, ground, dark: darkShare(full.rgb) });
      for (const b of boxes) {
        captionsSeen++;
        let drawn = 0, area = 0, x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
        for (const r of b.rects) {
          const a = r.w * r.h;
          drawn += overlapShare(bare.rgb, bare.width, r, ground, tol, others) * a; area += a;
          x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y); x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h);
        }
        const share = area ? drawn / area : 0;
        if (share > OVERLAP_FAIL) overlaps.push({ t, text: b.text, share, box: [x0, y0, x1, y1].map(Math.round) });
        const zones = portrait ? [...new Set(b.rects.flatMap((r) => zonesEntered(r, info.width, info.height)))] : [];
        if (zones.length) covered.push({ t, text: b.text, zones, box: [x0, y0, x1, y1].map(Math.round) });
      }
      empties.push({ t, share: groundShare(bare.rgb, ground, tol, others) });
      const s = phoneSeparation(bare.rgb, bare.width, bare.height, ground, tol, PHONE_WIDTH, others);
      if (s !== null) seps.push({ t, s });
      const d = dominantDrawn(bare.rgb, bare.width, bare.height, ground, tol, others);
      if (d) dominants.push({ t, ...d });
    }

    // report
    const lines = [], fails = [];
    const say = (level, what, detail) => { lines.push(`${level.padEnd(5)} ${what}${detail ? `: ${detail}` : ''}`); if (level === 'FAIL') fails.push(what); };
    console.log(`check: ${target}${format ? ` (${format})` : ''}, ${info.width}×${info.height}, ${info.duration} s, ${samples.length} frames sampled`);
    if (!captionsSeen) say('note', 'caption over the drawing', 'no captions found (lib/captions.js marks its layer; text drawn into the picture reports itself with captionBox() from /lib/film.js, as the editorial kit does)');
    else if (!overlaps.length) say('ok', 'caption over the drawing');
    else {
      const ranges = [];
      for (const o of overlaps) {
        const last = ranges[ranges.length - 1];
        if (last && last.text === o.text && o.t - last.to <= 1 / fps + 0.35) { last.to = o.t; last.worst = Math.max(last.worst, o.share); if (o.share >= last.worst) last.box = o.box; }
        else ranges.push({ text: o.text, from: o.t, to: o.t, worst: o.share, box: o.box });
      }
      say('FAIL', 'caption over the drawing', `${ranges.length} moment${ranges.length > 1 ? 's' : ''}`);
      for (const r of ranges) lines.push(`        ${r.from.toFixed(2)}${r.to > r.from ? `–${r.to.toFixed(2)}` : ''} s  "${r.text.replace(/\s+/g, ' ').trim()}"  up to ${pct(r.worst)} of its text box covers drawing (x ${r.box[0]}–${r.box[2]}, y ${r.box[1]}–${r.box[3]})`);
    }
    if (portrait && captionsSeen) {
      if (!covered.length) say('ok', 'caption in a covered zone', 'every caption stays clear of the app\'s own text and buttons');
      else {
        const ranges = [];
        for (const c of covered) {
          const last = ranges[ranges.length - 1];
          if (last && last.text === c.text && c.t - last.to <= 1 / fps + 0.35) { last.to = c.t; for (const z of c.zones) if (!last.zones.includes(z)) last.zones.push(z); }
          else ranges.push({ text: c.text, from: c.t, to: c.t, zones: [...c.zones], box: c.box });
        }
        say('FAIL', 'caption in a covered zone', `${ranges.length} moment${ranges.length > 1 ? 's' : ''} where the app's own text or buttons would cover a caption`);
        for (const r of ranges) lines.push(`        ${r.from.toFixed(2)}${r.to > r.from ? `–${r.to.toFixed(2)}` : ''} s  "${r.text.replace(/\s+/g, ' ').trim()}"  enters the ${r.zones.join(', ')} (x ${r.box[0]}–${r.box[2]}, y ${r.box[1]}–${r.box[3]})`);
      }
    }
    let palette = null;
    if (!info.palette) say('warn', 'palette', 'the film declares none (defineFilm({ palette: { ground, ink, ... } }) with the look card\'s exact colours), so colours were not checked');
    else {
      palette = nearestColours(counts, total, info.palette);
      const misses = Object.entries(palette).filter(([, p]) => p.exact / total < 0.00005);
      if (!misses.length) say('ok', 'palette', `${Object.keys(palette).length} colours render exactly`);
      const off = offPalette(counts, total, info.palette);
      const foreign = off.filter((o) => !o.shade), shades = off.filter((o) => o.shade);
      if (foreign.length) {
        say('warn', 'off-palette colours', foreign.slice(0, 4).map((o) => `${o.hex} (${(o.share * 100).toFixed(1)}% of pixels; nearest ${o.nearest} ${info.palette[o.nearest]}, ${o.distance} away)`).join(', ') +
          '. A colour the look card does not name: a converted colour (in three.js, a built-in material given raw sRGB numbers turns ink #111111 into #494949), a tint (glass over a fill), or one to add to the palette on purpose.');
      }
      if (shades.length) {
        say('note', 'shades of palette colours', shades.slice(0, 4).map((o) => `${o.hex} (${(o.share * 100).toFixed(1)}%) = ${o.shade.name} × ${o.shade.k}`).join(', ') +
          ' (lit bands, grain, shadow: fine if the look card means them)');
      }
      for (const [name, p] of misses) {
        say('FAIL', 'palette', `${name} ${p.hex} never rendered${p.nearest ? `; the common colour nearest to it is ${p.nearest} (${(p.nearestShare * 100).toFixed(1)}% of pixels)` : ''}. ` +
          'Either the film does not use it (take it off the palette) or something converts it on the way (e.g. a built-in three.js material given raw sRGB numbers).');
      }
    }
    const empty = empties.filter((e) => e.share >= EMPTY_WARN);
    const worst = empties.reduce((a, b) => (b.share > a.share ? b : a), { t: 0, share: 0 });
    const meanEmpty = empties.reduce((a, b) => a + b.share, 0) / empties.length;
    say(empty.length / empties.length > 0.2 ? 'warn' : 'ok', 'mostly empty', `${empty.length} of ${empties.length} frames are ≥ ${pct(EMPTY_WARN)} ground (worst ${pct(worst.share)} at ${worst.t.toFixed(2)} s; mean ${pct(meanEmpty)})`);
    const meanSep = seps.length ? seps.reduce((a, b) => a + b.s, 0) / seps.length : null;
    if (meanSep !== null) say(meanSep < SEPARATION_WARN ? 'warn' : 'ok', 'phone-size separation', `${pct(meanSep)} of the drawing differs from the ground by ${CONTRAST_MIN}:1 or more at ${PHONE_WIDTH} px wide (aim ≥ ${pct(SEPARATION_WARN)}; thin outlines vanish on a phone)`);
    // the subject's main fill: outlines can carry the share above while the biggest drawn colour melts into the page
    const faint = dominants.filter((d) => d.coverage >= FILL_COVERAGE && d.ratio < FILL_CONTRAST);
    // (the warn bar is 10 % of frames: the bees test's 15 % were the frames its critic called P0)
    if (dominants.length) {
      const w = faint.length ? faint.reduce((a, b) => (b.ratio < a.ratio ? b : a)) : null;
      say(faint.length / dominants.length > 0.1 ? 'warn' : 'ok', 'main fill vs ground', w
        ? `in ${faint.length} of ${dominants.length} frames the drawing's largest colour is under ${FILL_CONTRAST}:1 against the ground (worst ${w.hex}, ${pct(w.coverage)} of the drawing, ${w.ratio.toFixed(2)}:1 at ${w.t.toFixed(2)} s): the subject melts into the page at phone size`
        : `the drawing's largest colour stays at ${FILL_CONTRAST}:1 or more against the ground`);
    }
    // near-black frames count only on a film whose ground is light enough that black means nothing was drawn
    const blacks = blackFrames(darks, declaredGround);
    const frozen = frozenStretches(prints);
    say(frozen.length ? 'warn' : 'ok', 'frozen picture', frozen.length
      ? `${frozen.map((f) => `${f.from.toFixed(2)}–${f.to.toFixed(2)} s`).join(', ')} the picture does not change for ${FROZEN_WARN_S} s or more (a stalled scene or seek, or a hold to shorten; fine if the hold is meant)`
      : `no stretch of ${FROZEN_WARN_S} s or more without change`);
    if (blacks.length) say('warn', 'black frames', `${blacks.length} frame${blacks.length > 1 ? 's are' : ' is'} ≥ ${pct(BLACK_SHARE)} near-black on a light ground (first at ${blacks[0].toFixed(2)} s): a scene that failed to draw, or a cut to nothing`);
    console.log(lines.join('\n'));
    if (values.json) writeFileSync(resolve(values.json), JSON.stringify({ film: target, format: format ?? info.format, samples: samples.length, overlaps, coveredZones: covered, palette, offPalette: info.palette ? offPalette(counts, total, info.palette) : null, empties, separation: seps, mainFill: dominants, frozen, blackFrames: blacks }, null, 1));
    process.exitCode = fails.length ? 1 : 0;
  } finally {
    if (session) await session.close();
    releaseLock();
  }
}

// Run as a command (also through the ~/.claude/skills symlink: Node gives import.meta.url the real path), not when imported.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
