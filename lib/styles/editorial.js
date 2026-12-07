// editorial.js: the newspaper-explainer look as code (style card: styles/editorial/STYLE.md).
//
// The look (owner's reference: Belltake, "Radar misses them. A phone on a pole hears them.", Nov 2026): flat
// illustration with a two-tone light/shadow on each shape, thin linework for diagrams, a few neutrals plus ONE accent
// colour that marks both the key word in the caption and the key thing on screen, a book serif for captions,
// typewriter "source" tags, year chips, and paper grain that boils slowly. Canvas 2D at full output size.
// Everything is deterministic: no clock, no Math.random.
import { captionBox, captionsHidden } from '../film.js';

/** Palettes: three or four neutrals for the world, one accent that means "this is the point". Make your own the same way. */
export const PALETTES = Object.freeze({
  // Night: warm near-black, khaki, bone; orange-red accent (the Belltake value structure).
  night: { ground: '#161412', shade: '#24211d', mid: '#4a4740', light: '#9d978d', paper: '#e9e2d3', ink: '#f4efe4', accent: '#e0603a' },
  // Day: newsprint paper, dark ink, a slate and a sage; vermilion accent.
  day: { ground: '#efe8da', shade: '#d9d0bd', mid: '#8b8a7c', light: '#5d6b73', paper: '#fbf7ee', ink: '#1d1b18', accent: '#d1452b' },
});

const FONT_FACES = [
  ['Newsreader', '/lib/fonts/Newsreader-Variable.ttf', { weight: '200 800' }],
  ['Newsreader', '/lib/fonts/Newsreader-Italic-Variable.ttf', { weight: '200 800', style: 'italic' }],
  ['IBM Plex Mono', '/lib/fonts/IBMPlexMono-Regular.ttf', { weight: '400' }],
  ['IBM Plex Mono', '/lib/fonts/IBMPlexMono-Bold.ttf', { weight: '700' }],
];

/** Loads the kit's fonts (call in setup()). The renderer waits for document.fonts after setup. */
export async function loadEditorialFonts() {
  await Promise.all(FONT_FACES.map(async ([family, url, desc]) => {
    const f = new FontFace(family, `url(${url})`, desc);
    await f.load();
    document.fonts.add(f);
  }));
}

function luminance(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = Math.imul(a ^ (a >>> 15), a | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A full-size 2D canvas with the kit's drawing helpers.
 *   palette: a PALETTES entry or your own object with the same keys
 *   grain: paper grain strength 0..1 (0.5 default); grainFps: how often the grain changes (8 = a slow boil)
 */
export function createEditorialCanvas({ canvas, width, height, palette = PALETTES.night, grain = 0.5, grainFps = 8 }) {
  canvas.width = width;
  canvas.height = height;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d', { alpha: false });
  const P = palette;

  // Four grain tiles, made once; draw(t) picks one by time, so the paper boils slowly and deterministically.
  const TILE = 256;
  const tiles = [0, 1, 2, 3].map((k) => {
    const c = document.createElement('canvas');
    c.width = c.height = TILE;
    const g = c.getContext('2d');
    const img = g.createImageData(TILE, TILE);
    const r = mulberry(101 + k);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.round(128 + (r() - 0.5) * 255 * 0.9);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return c;
  });

  const api = {
    ctx, width, height, P,
    clear(color = P.ground) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fillRect(0, 0, width, height); },
    /** Paper grain over everything; call last in draw(t). */
    grain(t, strength = grain) {
      if (strength <= 0) return;
      const tile = tiles[Math.floor(t * grainFps) % tiles.length];
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // Overlay grain vanishes on light paper (it only pushes mid-tones), so light grounds darken with multiply.
      const light = luminance(P.ground) > 0.5;
      ctx.globalCompositeOperation = light ? 'multiply' : 'overlay';
      ctx.globalAlpha = (light ? 0.1 : 0.16) * strength;
      ctx.fillStyle = ctx.createPattern(tile, 'repeat');
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    },
    /** A vignette that darkens the corners a little (dark palettes only; keep it subtle). */
    vignette(amount = 0.35) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const g = ctx.createRadialGradient(width / 2, height * 0.45, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, `rgba(0,0,0,${amount})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    },
    /** Fill a closed path given as [[x,y],...]. */
    shape(points, fill, { stroke, lineWidth = 2, alpha = 1 } = {}) {
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.lineJoin = 'round'; ctx.stroke(); }
      ctx.restore();
    },
    /** An open line through points; `draw` in [0,1] reveals it along its length (a line being drawn). */
    line(points, color, { width: lw = 2, dash, draw = 1, alpha = 1 } = {}) {
      if (draw <= 0) return;
      let total = 0;
      const seg = [];
      for (let i = 1; i < points.length; i++) {
        const d = Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
        seg.push(d);
        total += d;
      }
      let left = total * Math.min(1, draw);
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length && left > 0; i++) {
        const k = Math.min(1, left / seg[i - 1]);
        ctx.lineTo(points[i - 1][0] + (points[i][0] - points[i - 1][0]) * k, points[i - 1][1] + (points[i][1] - points[i - 1][1]) * k);
        left -= seg[i - 1];
      }
      ctx.stroke();
      ctx.restore();
    },
    /**
     * A caption in the book serif. Words wrapped in *stars* take the accent colour. Lines are given by "\n".
     * Centred on (x, y) = the caption block's centre. `reveal` 0..1 fades and lifts it in; `size` in px.
     */
    caption(text, { x = width / 2, y = height * 0.6, size = Math.round(height * 0.03), reveal = 1, color = P.ink, accent = P.accent, weight = 600, leading = 1.22 } = {}) {
      if (reveal <= 0) return;
      const lines = text.split('\n');
      ctx.save();
      ctx.font = `${weight} ${size}px Newsreader`;
      ctx.textBaseline = 'middle';
      ctx.globalAlpha *= Math.min(1, reveal * 1.4);
      const lift = (1 - Math.min(1, reveal)) * size * 0.35;
      const alpha = ctx.globalAlpha;
      lines.forEach((line, i) => {
        const parts = line.split(/(\*[^*]+\*)/).filter(Boolean).map((s) => (s.startsWith('*') ? { s: s.slice(1, -1), a: true } : { s, a: false }));
        const w = parts.reduce((sum, p) => sum + ctx.measureText(p.s).width, 0);
        let cx = x - w / 2;
        const cy = y + (i - (lines.length - 1) / 2) * size * leading + lift;
        // tell check.mjs where this line is, and leave it out while check.mjs looks at the drawing underneath
        captionBox({ x: cx, y: cy - size * 0.6, w, h: size * 1.2 }, line.replace(/\*/g, ''), alpha);
        if (captionsHidden()) return;
        // a soft dark halo keeps light captions legible over busy art, without a box
        ctx.shadowColor = 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = size * 0.35;
        for (const p of parts) {
          ctx.fillStyle = p.a ? accent : color;
          ctx.fillText(p.s, cx, cy);
          cx += ctx.measureText(p.s).width;
        }
      });
      ctx.restore();
    },
    /** A typewriter source tag on a paper slip: lines of small mono capitals, slightly rotated. */
    tag(lines, { x, y, size = Math.round(height * 0.0105), rotate = -0.02, reveal = 1, paper = P.paper, ink = '#2a2620' } = {}) {
      if (reveal <= 0) return;
      const ls = (Array.isArray(lines) ? lines : [lines]).map((s) => s.toUpperCase());
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rotate);
      ctx.globalAlpha *= Math.min(1, reveal * 1.5);
      ctx.font = `700 ${size}px "IBM Plex Mono"`;
      const pad = size * 0.8;
      const w = Math.max(...ls.map((s) => ctx.measureText(s).width)) + pad * 2;
      const h = ls.length * size * 1.35 + pad * 1.4;
      // a flat offset shadow (the style card allows no gradients; a blurred one was flagged by the critic)
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(size * 0.22, size * 0.28, w, h);
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = ink;
      ctx.textBaseline = 'top';
      ls.forEach((s, i) => {
        ctx.font = `${i === 0 ? 700 : 400} ${size}px "IBM Plex Mono"`;
        ctx.fillText(s, pad, pad * 0.7 + i * size * 1.35);
      });
      ctx.restore();
      return { w, h };
    },
    /** A year chip: a small paper square with a year (or any short date), top-left by default. */
    chip(text, { x = width * 0.07, y = height * 0.08, size = Math.round(height * 0.016), reveal = 1 } = {}) {
      return api.tag([text], { x, y, size, rotate: 0, reveal });
    },
    /** Hatching inside a rectangle: parallel thin lines at an angle (shadow or "not to scale" areas). */
    hatch(x, y, w, h, color, { gap = 10, angle = Math.PI / 4, lineWidth = 1.5, alpha = 0.6 } = {}) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      ctx.globalAlpha *= alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      const diag = Math.hypot(w, h);
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(angle);
      ctx.beginPath();
      for (let d = -diag; d <= diag; d += gap) { ctx.moveTo(d, -diag); ctx.lineTo(d, diag); }
      ctx.stroke();
      ctx.restore();
    },
    /** Runs fn with a 2D camera: centre (cx, cy) in world units, zoom, rotation. */
    camera({ cx = width / 2, cy = height / 2, zoom = 1, rotate = 0 }, fn) {
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(rotate);
      ctx.scale(zoom, zoom);
      ctx.translate(-cx, -cy);
      fn();
      ctx.restore();
    },
  };
  return api;
}
