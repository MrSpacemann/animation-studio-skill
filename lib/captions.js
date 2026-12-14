// captions.js: on-screen text over any film (three.js, canvas, SVG), as a DOM layer the renderer photographs.
//
// Defaults follow the owner's rules: centred in the middle band of the frame (the block's centre at 60 % of the height
// by default, always between 35 % and 65 %), and the caller holds each caption long enough to read twice
// (holdFor(words): 2.5 s + 0.3 s per word). *Starred* words take the accent colour.
//
//   import { createCaptions, holdFor } from '/lib/captions.js';
//   const cap = createCaptions({ width: 1080, height: 1920, font: '"Fredoka"', weight: 700, outline: '#2a1d1a' });
//   // in draw(t):
//   cap.show(t, [
//     { text: 'A new pose on *every* sentence.', start: 0.4, end: 0.4 + holdFor(6) },
//     { text: 'Then it hears the drone.', start: 5.0, end: 5.0 + holdFor(5), mode: 'words' },
//   ]);

const BAND = [0.35, 0.65];

/**
 * Opacity of a 'line' caption at t (eased): ramps in over fade[0] s and out over fade[1] s. The fades come out of the
 * hold, so a caption timed at exactly holdFor(words) with the default fades is fully readable for 0.45 s less; [0, 0]
 * cuts on the frame (critic, example trailer, 2 Dec 2026).
 */
export function lineOpacity(t, it, fade = [0.25, 0.2]) {
  const [fin, fout] = fade;
  const fadeIn = fin > 0 ? Math.min(1, (t - it.start) / fin) : (t >= it.start ? 1 : 0);
  const fadeOut = fout > 0 ? Math.min(1, (it.end - t) / fout) : (t < it.end ? 1 : 0);
  const k = Math.max(0, Math.min(fadeIn, fadeOut));
  return 1 - (1 - k) ** 3;
}

/** Seconds a caption of `words` words must stay fully on screen (the owner's rule: read it twice). */
export const holdFor = (words) => 2.5 + 0.3 * words;

/** Splits a caption into drawable pieces: { text, accent, word } (word = counts as a word; spaces and line breaks do
 * not). Punctuation stays glued to its word, also right after an *accent* ("a *wallet*." is 2 words). */
export function tokens(text) {
  const out = [];
  for (const part of text.split(/(\*[^*]+\*)/).filter(Boolean)) {
    const accent = part.startsWith('*') && part.endsWith('*') && part.length > 1;
    for (const piece of (accent ? part.slice(1, -1) : part).split(/(\s+)/)) {
      if (!piece) continue;
      const isSpace = !/\S/.test(piece);
      // punctuation right after an accent belongs to the previous word: glue it on
      if (!isSpace && !accent && out.length && out[out.length - 1].word && !/^\s/.test(piece) && /^[^\p{L}\p{N}]+$/u.test(piece)) {
        out.push({ text: piece, accent: false, word: false });
        continue;
      }
      out.push({ text: piece, accent, word: !isSpace });
    }
  }
  return out;
}
export const wordCount = (text) => tokens(text).filter((t) => t.word).length;

/**
 * width/height: the film's size. font: a CSS font-family already loaded by the page (FontFace in setup()).
 * size: px (default 3.2 % of the height); y: centre of the block as a share of the height (0.35–0.65).
 * color/accent: text and accent colours. outline: a stroke colour for light text on busy pictures (null = none);
 * shadow: a soft halo (default on). maxWidth: share of the width a line may take (0.84; on a 9:16 frame 0.64, so a
 * centred line ends left of the like-and-share column the apps stack from 83 % across: scripts/lib/safezone.mjs).
 * x: centre of the block as a share of the width (0.5); put text beside the subject, never over it.
 */
export function createCaptions({
  width, height, font = 'serif', weight = 700, size = Math.round(height * 0.032), y = 0.6, x = 0.5,
  color = '#ffffff', accent = '#ffb000', outline = null, shadow = true, maxWidth: maxWidthAsked, align = 'center', root = document.body,
  fade = [0.25, 0.2],
} = {}) {
  // (a 9:16 frame: check.mjs fails a caption that reaches the button column, x >= 83 % from 60 % down; the default
  // 0.84 reached 92 %)
  const portrait = width > 0 && Math.abs(height / width - 16 / 9) / (16 / 9) < 0.02;
  // (and beside the subject, x off the middle, narrower still: the box stays between the left edge's 6 % and the column
  // at 83 %, with a pixel to spare: scripts/lib/safezone.mjs SAFE_9X16)
  const maxWidth = maxWidthAsked ?? (portrait ? Math.max(0.2, Math.min(0.64, 2 * (0.82 - x), 2 * (x - 0.07))) : 0.84);
  if (y < BAND[0] || y > BAND[1]) {
    throw new Error(`Captions sit in the middle band (centre between ${BAND[0] * 100}% and ${BAND[1] * 100}% of the height); y=${y} is outside it. ` +
      'Another place needs the owner\'s OK at the look stop; then give that one caption { y, allowOutsideBand: true }.');
  }
  const layer = document.createElement('div');
  Object.assign(layer.style, {
    position: 'absolute', left: '0', top: '0', width: `${width}px`, height: `${height}px`, pointerEvents: 'none', zIndex: '10',
  });
  layer.dataset.captions = ''; // check.mjs finds captions by these marks, and hides them to see the drawing underneath
  root.appendChild(layer);
  const el = document.createElement('div');
  el.dataset.captionBlock = '';
  Object.assign(el.style, {
    position: 'absolute', left: `${(x - maxWidth / 2) * width}px`, width: `${maxWidth * width}px`, textAlign: align,
    font: `${weight} ${size}px ${font}`, lineHeight: '1.18', color, whiteSpace: 'pre-line', textWrap: 'balance',
    textShadow: shadow ? `0 ${size * 0.04}px ${size * 0.35}px rgba(0,0,0,0.55)` : 'none',
    webkitTextStroke: outline ? `${Math.max(2, size * 0.09)}px ${outline}` : '0', paintOrder: 'stroke fill',
    // One compositing path from the first frame, so a caption that fades out and back in draws the same pixels
    // (without it Chrome re-rasterises at opacity 1 and the determinism check fails).
    willChange: 'opacity, transform', opacity: '0',
  });
  layer.appendChild(el);
  let lastKey = null;

  function render(text, wordsShown) {
    const key = `${text}|${wordsShown}`;
    if (key === lastKey) return;
    lastKey = key;
    el.textContent = '';
    let n = 0, lastHidden = false;
    for (const tk of tokens(text)) {
      const span = document.createElement('span');
      span.textContent = tk.text;
      if (tk.accent) span.style.color = accent;
      if (tk.word) { lastHidden = n >= wordsShown; n++; }
      if (/\S/.test(tk.text) && lastHidden) span.style.visibility = 'hidden';
      el.appendChild(span);
    }
  }

  return {
    layer, el,
    /**
     * Shows whichever caption is live at t. Each item: { text, start, end, mode?: 'line' | 'words', y?, rate?, fade? }.
     * 'line' fades and lifts the whole caption in and out (`fade` [in, out] s, default [0.25, 0.2]; [0, 0] cuts on the
     * frame, so the whole hold is reading time); 'words' reveals word by word at
     * `rate` words a second (default 2.5, the owner's maximum), then holds.
     */
    show(t, items) {
      const it = items.find((c) => t >= c.start && t < c.end);
      if (!it) { el.style.opacity = '0'; return null; }
      const cy = (it.y ?? y);
      if (!it.allowOutsideBand && (cy < BAND[0] || cy > BAND[1])) throw new Error(`Caption "${it.text}" is outside the middle band (y=${cy})`);
      const words = wordCount(it.text);
      const fd = it.fade ?? fade;
      const fadeOut = fd[1] > 0 ? Math.min(1, (it.end - t) / fd[1]) : 1;
      const shown = it.mode === 'words' ? Math.min(words, Math.floor((t - it.start) * (it.rate ?? 2.5)) + 1) : words;
      render(it.text, shown);
      const ease = lineOpacity(t, it, fd);
      el.style.opacity = String(it.mode === 'words' ? Math.min(1, fadeOut) : ease);
      el.style.transform = `translateY(${(1 - ease) * size * 0.3}px)`;
      el.style.top = '0px';
      const h = el.getBoundingClientRect().height;
      el.style.top = `${cy * height - h / 2}px`;
      return it;
    },
    /**
     * Captions that follow a voice (from /lib/voice.js): the line being spoken, held until the next line starts (or
     * `hold` s after the last), either whole ('line') or revealed word by word as each word is spoken ('words').
     * The owner's read-twice rule is for caption-only films; a voice-synced caption is the owner's call at the look stop.
     */
    showVoice(t, voice, { mode = 'words', hold = 0.8, y: vy } = {}) {
      const i = voice.lineAt(t);
      const last = voice.lines.length - 1;
      if (i < 0 || (i === last && t > voice.lines[last].end + hold)) { el.style.opacity = '0'; return null; }
      const line = voice.lines[i];
      const shown = mode === 'words' ? Math.max(1, voice.spokenIn(i, t)) : wordCount(line.text);
      render(line.text, shown);
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.top = '0px';
      const h = el.getBoundingClientRect().height;
      el.style.top = `${(vy ?? y) * height - h / 2}px`;
      return line;
    },
  };
}
