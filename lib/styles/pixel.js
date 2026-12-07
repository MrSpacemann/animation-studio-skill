// pixel.js: hand-made pixel art as code (style card: styles/pixel/STYLE.md).
//
// The look: a small picture (180×320 for 9:16, 320×180 for 16:9) drawn pixel by pixel from a fixed palette of
// hue-shifted colour ramps, shown scaled up with no smoothing; gradients made by ordered dithering, never blending;
// a 5×7 bitmap font for labels; motion that moves in whole pixels and animates "on twos".
// Everything is deterministic: no clock, no Math.random.

/** The default palette: ramps from dark to light, shadows shifted toward purple/blue, lights toward yellow. */
export const PALETTE = Object.freeze({
  ink: ['#14101e', '#2a2238', '#4a4458'],
  bone: ['#b9ab94', '#e8dcc2', '#fbf3e2'],
  soil: ['#2b1d1a', '#4a2f25', '#6e4630', '#93603d', '#b98a5a'],
  leaf: ['#1f3d2b', '#2f6b3a', '#4f9a45', '#8bc85a', '#cfe88a'],
  sky: ['#2a3466', '#3b5a9a', '#5f86c8', '#93b8e6', '#cfe3f5'],
  dusk: ['#3a2a5a', '#7a3f6e', '#d0686a', '#f4a76b', '#ffd59a'],
  red: ['#4a1a2a', '#7a2e3a', '#b8473a', '#e07b4a', '#f6c27a'],
  teal: ['#12303a', '#1b4b52', '#2c8c8c', '#6fd0c0', '#c8f4e4'],
});

/** Every colour in a palette, flattened (for palette checks). */
export const paletteColors = (pal = PALETTE) => [...new Set(Object.values(pal).flat().map((c) => c.toLowerCase()))];

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

// A 5×7 bitmap font. Each glyph is 7 rows of 5 bits (MSB = leftmost column).
const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 17, 25, 21, 19, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0],
  '-': [0, 0, 0, 31, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '/': [1, 1, 2, 4, 8, 16, 16], '!': [4, 4, 4, 4, 4, 0, 4],
  '?': [14, 17, 1, 2, 4, 0, 4], "'": [4, 4, 8, 0, 0, 0, 0], '%': [24, 25, 2, 4, 8, 19, 3], '(': [2, 4, 8, 8, 8, 4, 2],
  ')': [8, 4, 2, 2, 2, 4, 8], '>': [16, 8, 4, 2, 4, 8, 16], '<': [1, 2, 4, 8, 4, 2, 1], '=': [0, 0, 31, 0, 31, 0, 0],
  '$': [4, 15, 20, 14, 5, 30, 4], '#': [10, 10, 31, 10, 31, 10, 10], '*': [0, 4, 21, 14, 21, 4, 0],
};
export const GLYPH_W = 5, GLYPH_H = 7;

/**
 * A pixel canvas: draws at a small size into an offscreen buffer, shown on `canvas` scaled to width×height with no
 * smoothing. Coordinates are in art pixels; every coordinate is rounded to a whole pixel.
 *   canvas: the page's <canvas>; width/height: the film's output size; scale: output pixels per art pixel (6 → 180×320 at 1080×1920)
 */
export function createPixelCanvas({ canvas, width, height, scale = 6 }) {
  const w = Math.round(width / scale), h = Math.round(height / scale);
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  canvas.style.imageRendering = 'pixelated';
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;
  const R = Math.round;

  const api = {
    ctx, w, h, scale,
    clear(color) { ctx.fillStyle = color; ctx.fillRect(0, 0, w, h); },
    px(x, y, color) { ctx.fillStyle = color; ctx.fillRect(R(x), R(y), 1, 1); },
    rect(x, y, rw, rh, color) { ctx.fillStyle = color; ctx.fillRect(R(x), R(y), R(rw), R(rh)); },
    /** Bresenham line, one pixel wide. */
    line(x0, y0, x1, y1, color) {
      x0 = R(x0); y0 = R(y0); x1 = R(x1); y1 = R(y1);
      ctx.fillStyle = color;
      const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        ctx.fillRect(x0, y0, 1, 1);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    },
    /** Filled disc with a hard pixel edge. */
    disc(cx, cy, r, color) {
      ctx.fillStyle = color;
      const rr = r * r;
      for (let y = Math.floor(-r); y <= Math.ceil(r); y++) {
        const half = Math.floor(Math.sqrt(Math.max(0, rr - y * y)));
        ctx.fillRect(R(cx) - half, R(cy) + y, half * 2 + 1, 1);
      }
    },
    /** Filled ellipse with a hard pixel edge. */
    ellipse(cx, cy, rx, ry, color) {
      ctx.fillStyle = color;
      for (let y = Math.floor(-ry); y <= Math.ceil(ry); y++) {
        const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry))));
        ctx.fillRect(R(cx) - half, R(cy) + y, half * 2 + 1, 1);
      }
    },
    /** Ordered (Bayer 4×4) dither between two colours; level 0 = all a, 16 = all b. Never blends. */
    dither(x, y, rw, rh, a, b, level) {
      x = R(x); y = R(y); rw = R(rw); rh = R(rh);
      const lv = Math.max(0, Math.min(16, Math.round(level)));
      ctx.fillStyle = a;
      ctx.fillRect(x, y, rw, rh);
      if (lv === 0) return;
      ctx.fillStyle = b;
      for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) {
        if (BAYER4[((y + j) & 3) * 4 + ((x + i) & 3)] < lv) ctx.fillRect(x + i, y + j, 1, 1);
      }
    },
    /** A vertical gradient through a ramp of colours, banded and dithered (the pixel-art way to shade a sky). */
    rampV(x, y, rw, rh, ramp) {
      const bands = ramp.length - 1;
      for (let j = 0; j < R(rh); j++) {
        const k = (j / Math.max(1, R(rh) - 1)) * bands;
        const i = Math.min(bands - 1, Math.floor(k));
        api.dither(x, y + j, rw, 1, ramp[i], ramp[i + 1], (k - i) * 16);
      }
    },
    /** A sprite from strings: rows of characters, each mapped to a colour in `keys` ('.' or ' ' is transparent). */
    sprite(rows, keys, x, y, { flip = false } = {}) {
      const ox = R(x), oy = R(y);
      for (let j = 0; j < rows.length; j++) {
        const row = rows[j];
        for (let i = 0; i < row.length; i++) {
          const ch = row[flip ? row.length - 1 - i : i];
          if (ch === '.' || ch === ' ') continue;
          const c = keys[ch];
          if (!c) throw new Error(`sprite: no colour for "${ch}"`);
          ctx.fillStyle = c;
          ctx.fillRect(ox + i, oy + j, 1, 1);
        }
      }
    },
    /** Text in the 5×7 bitmap font (upper case; lower case is drawn as upper case). Returns the width in pixels. */
    text(str, x, y, color, { shadow, spacing = 1 } = {}) {
      const s = String(str).toUpperCase();
      if (shadow) api.text(s, x + 1, y + 1, shadow, { spacing });
      ctx.fillStyle = color;
      let cx = R(x);
      for (const ch of s) {
        const g = FONT[ch] ?? FONT['?'];
        for (let row = 0; row < GLYPH_H; row++) for (let col = 0; col < GLYPH_W; col++) {
          if (g[row] & (1 << (GLYPH_W - 1 - col))) ctx.fillRect(cx + col, R(y) + row, 1, 1);
        }
        cx += GLYPH_W + spacing;
      }
      return cx - R(x) - spacing;
    },
    textWidth: (str, spacing = 1) => String(str).length * (GLYPH_W + spacing) - spacing,
    /**
     * A technical label with a leader line, as in a textbook diagram: a dot on the thing, a line, then the word.
     * `reveal` in [0,1] draws the line first, then the text.
     */
    label(str, { at, to, color = PALETTE.bone[2], line = PALETTE.bone[1], reveal = 1 }) {
      if (reveal <= 0) return;
      api.px(at.x, at.y, color);
      const k = Math.min(1, reveal * 2);
      api.line(at.x, at.y, at.x + (to.x - at.x) * k, at.y + (to.y - at.y) * k, line);
      if (reveal > 0.5) {
        const chars = Math.ceil(String(str).length * Math.min(1, (reveal - 0.5) * 2));
        const right = to.x >= at.x;
        const tw = api.textWidth(String(str).slice(0, chars));
        api.text(String(str).slice(0, chars), right ? to.x + 3 : to.x - 3 - tw, to.y - 3, color, { shadow: PALETTE.ink[0] });
      }
    },
  };
  return api;
}
